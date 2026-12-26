import { useRef, useState } from 'react';
import type {
  AtomicStep,
  ChatContext,
  MistakeInfo,
  MistakeRecord,
  ProblemSpec,
  RemedialDrill,
  StepPhase,
  TapeEntry,
} from '../types/tutor';
import { directionOf } from '../utils/problems';
import { classifyMistake, formatInchesFrom32nds, formatStepValue, type MistakeContext } from '../utils/shopMath';
import { buildLocalRemedial, generateRemedialDrill } from '../services/jitTutor';
import { WorkbenchLayout } from './WorkbenchLayout';
import { VisualStage } from './VisualStage';
import { ShopCalculator } from './ShopCalculator';
import { InstructorChat } from './InstructorChat';

export interface AtomicTutorProps {
  problem: ProblemSpec;
  /** true = Gemini key is set on the server, false = local only, null = checking. */
  jitAvailable: boolean | null;
}

let tapeSeq = 0;

function doSuccessText(step: AtomicStep): string {
  const target = step.doTarget ?? '';
  if (target.startsWith('mark:')) return `Chalk mark placed on FR ${target.slice(5)}.`;
  if (target.startsWith('tick:')) return `Tape tick confirmed (${formatInchesFrom32nds(Number(target.slice(5)))}).`;
  if (target === 'spacing') return 'Spacing callout confirmed on the training chart.';
  if (target === 'span') return 'Overall span dimension confirmed.';
  if (target.startsWith('station:')) return `FR ${target.slice(8)} confirmed as the target station.`;
  return 'Action complete.';
}

function wrongActionText(id: string, step: AtomicStep): string {
  if (id.startsWith('mark:')) return `You marked FR ${id.slice(5)}. ${step.fallbackHint}`;
  if (id.startsWith('station:')) return `That is FR ${id.slice(8)}, not the target for this step. ${step.fallbackHint}`;
  if (id.startsWith('tick:')) {
    const units = Number(id.slice(5));
    const label = Number.isFinite(units) ? formatInchesFrom32nds(units) : 'that tick';
    return `You tapped ${label}. ${step.fallbackHint}`;
  }
  return `That is not the target for this step. ${step.fallbackHint}`;
}

export function AtomicTutor({ problem, jitAvailable }: AtomicTutorProps) {
  const steps = problem.steps;
  const totalSteps = steps.length;

  const [runId, setRunId] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [thinkUnlocked, setThinkUnlocked] = useState(false);
  const [thinkWrongIndex, setThinkWrongIndex] = useState<number | null>(null);
  const [writeSolved, setWriteSolved] = useState(false);
  const [doSolved, setDoSolved] = useState(false);
  const [finished, setFinished] = useState(false);
  const [tape, setTape] = useState<TapeEntry[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [doFeedback, setDoFeedback] = useState<string | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [remedial, setRemedial] = useState<RemedialDrill | null>(null);
  const [remedialLoading, setRemedialLoading] = useState(false);
  const [remedialWrongIndex, setRemedialWrongIndex] = useState<number | null>(null);
  const [remedialCleared, setRemedialCleared] = useState(false);
  const remedialShown = useRef<Set<number>>(new Set());
  const remedialRequest = useRef(0);

  const step = steps[Math.min(stepIndex, totalSteps - 1)];
  const spaces = Math.abs(problem.targetFrame - problem.datumFrame);
  const direction = directionOf(problem.datumFrame, problem.targetFrame);
  const stepValueDisplay = formatStepValue(step.expectedValue32nds, step.unitMode);

  // THINK -> WRITE -> DO -> NEXT_STEP (step-complete) -> done
  const phase: StepPhase = finished
    ? 'done'
    : !thinkUnlocked
      ? 'think'
      : !writeSolved
        ? 'write'
        : !doSolved
          ? 'do'
          : 'step-complete';

  const mistakeContext: MistakeContext = {
    topic: step.stepNumber === 1 ? 'frame-spacing' : 'frame-offset',
    unitMode: step.unitMode,
    spacing32nds: problem.spacing32nds,
    frameSpaces: spaces,
    datumFrame: problem.datumFrame,
    targetFrame: problem.targetFrame,
    expectedDirection: direction,
    forwardIsIncreasing: problem.forwardIsIncreasing,
  };

  const stepKey = `${problem.id}:${runId}:${stepIndex}`;
  const remedialBlocking = remedialLoading || remedial !== null;
  const calcLocked = finished || !thinkUnlocked || remedialBlocking;
  const lockNote = finished
    ? 'Problem complete. Pick another drill above or press Practice again.'
    : !thinkUnlocked
      ? undefined
      : 'Remedial drill first: clear or skip the quick check in the middle column to return to this step.';

  const invalidateRemedial = () => {
    remedialRequest.current += 1;
  };

  const clearRemedialState = () => {
    setRemedial(null);
    setRemedialLoading(false);
    setRemedialWrongIndex(null);
    setRemedialCleared(false);
  };

  /* ---------------- THINK ---------------- */

  const handleThinkAnswer = (index: number) => {
    if (thinkUnlocked || finished || remedialBlocking) return;
    const check = step.thinkCheckQuestion;
    if (!check) return;
    if (index === check.correctIndex) {
      setThinkUnlocked(true);
      setThinkWrongIndex(null);
    } else {
      setThinkWrongIndex(index);
    }
  };

  const confirmRule = () => {
    if (thinkUnlocked || finished || remedialBlocking) return;
    setThinkUnlocked(true);
    setThinkWrongIndex(null);
  };

  /* ---------------- WRITE ---------------- */

  const handleStepSolved = (value32nds: number, rawExpr: string) => {
    if (writeSolved) return;
    invalidateRemedial();
    clearRemedialState();
    setWriteSolved(true);
    setDoFeedback(null);
    setHintOpen(false);
    tapeSeq += 1;
    const entry: TapeEntry = {
      id: `${problem.id}-${runId}-${step.stepNumber}-${tapeSeq}`,
      problemId: problem.id,
      stepNumber: step.stepNumber,
      label: step.tapeLabel ?? `STEP ${step.stepNumber}`,
      value: value32nds,
      unitMode: step.unitMode,
      display: formatStepValue(value32nds, step.unitMode),
      rawExpr,
    };
    setTape((prev) => [...prev, entry]);
  };

  const runRemedial = async (record: MistakeRecord, attempt: number) => {
    const requestId = ++remedialRequest.current;
    const ctx = mistakeContext;
    const currentStep = step;
    setRemedial(null);
    setRemedialWrongIndex(null);
    setRemedialCleared(false);
    setRemedialLoading(true);

    let drill: RemedialDrill | null = null;
    if (jitAvailable !== false) {
      try {
        drill = await generateRemedialDrill({
          problem,
          step: currentStep,
          mistake: record,
          context: ctx,
          attempts: attempt,
        });
      } catch {
        drill = null;
      }
    }
    if (remedialRequest.current !== requestId) return;
    setRemedial(drill ?? buildLocalRemedial(currentStep, record.trapCode, ctx));
    setRemedialLoading(false);
  };

  const handleMistake = (info: MistakeInfo) => {
    const diagnosis = classifyMistake(info.userValue, info.expectedValue, mistakeContext);
    const record: MistakeRecord = {
      stepNumber: step.stepNumber,
      userValue: info.userValue,
      expectedValue: info.expectedValue,
      rawExpr: info.rawExpr,
      instantFeedback: info.instantFeedback,
      trapCode: diagnosis?.code ?? null,
    };
    setMistakes((prev) => [...prev, record]);

    const attempt = mistakes.filter((m) => m.stepNumber === step.stepNumber).length + 1;
    const unrecognized = info.instantFeedback === null;
    if ((unrecognized || attempt >= 2) && !remedialShown.current.has(step.stepNumber)) {
      remedialShown.current.add(step.stepNumber);
      setHintOpen(false);
      void runRemedial(record, attempt);
    }
  };

  const handleRemedialAnswer = (index: number) => {
    if (!remedial || remedialCleared) return;
    if (index === remedial.correctIndex) {
      setRemedialCleared(true);
      setRemedialWrongIndex(null);
    } else {
      setRemedialWrongIndex(index);
    }
  };

  const dismissRemedial = () => {
    invalidateRemedial();
    clearRemedialState();
  };

  /* ---------------- DO ---------------- */

  const handleVisualAction = (id: string) => {
    if (!writeSolved || doSolved || finished) return;
    const target = step.doTarget ?? '';
    if (id === target) {
      setDoSolved(true);
      setDoFeedback(null);
    } else {
      setDoFeedback(wrongActionText(id, step));
    }
  };

  const handleNext = () => {
    if (!doSolved || finished) return;
    if (stepIndex + 1 >= totalSteps) {
      setFinished(true);
      return;
    }
    invalidateRemedial();
    clearRemedialState();
    setStepIndex(stepIndex + 1);
    setThinkUnlocked(false);
    setThinkWrongIndex(null);
    setWriteSolved(false);
    setDoSolved(false);
    setDoFeedback(null);
    setHintOpen(false);
  };

  const restart = () => {
    invalidateRemedial();
    clearRemedialState();
    remedialShown.current = new Set<number>();
    setRunId((value) => value + 1);
    setStepIndex(0);
    setThinkUnlocked(false);
    setThinkWrongIndex(null);
    setWriteSolved(false);
    setDoSolved(false);
    setFinished(false);
    setTape([]);
    setMistakes([]);
    setDoFeedback(null);
    setHintOpen(false);
  };

  const completedSteps = finished ? totalSteps : stepIndex + (doSolved ? 1 : 0);
  const progressPct = Math.round((completedSteps / totalSteps) * 100);

  const recentMistakes = mistakes.slice(-3).map((m) => {
    const unitMode = steps.find((s) => s.stepNumber === m.stepNumber)?.unitMode ?? step.unitMode;
    return `Step ${m.stepNumber}: entered "${m.rawExpr}" -> ${formatStepValue(m.userValue, unitMode)} (${
      m.instantFeedback ?? 'no instant diagnosis'
    })`;
  });

  const chatContext: ChatContext = {
    problemTitle: problem.title,
    problemPrompt: problem.prompt,
    step,
    stepNumber: stepIndex + 1,
    totalSteps,
    phase,
    tape,
    recentMistakes,
  };

  return (
    <WorkbenchLayout
      left={
        <VisualStage
          problem={problem}
          step={step}
          writeSolved={writeSolved}
          doSolved={doSolved}
          onAction={handleVisualAction}
        />
      }
      center={
        <div className="tutor-shell">
          <div className="tutor-scroll">
            <header className="col-head">
              <div>
                <p className="col-kicker">Column 2 · Atomic tutor</p>
                <h2 className="col-title">Step-by-Step Tutor</h2>
              </div>
              <div className="chip-row">
                <span className="chip chip-muted">{problem.tag}</span>
                <span className={`chip ${problem.aiAuthored ? 'chip-ai' : 'chip-muted'}`}>
                  {problem.aiAuthored ? 'AI wording · math verified' : 'Math verified'}
                </span>
              </div>
            </header>

            <div className="problem-brief">
              <span className="brief-label">PROBLEM</span>
              <p>{problem.prompt}</p>
            </div>

            {finished ? (
              <section className="complete-panel" aria-live="polite">
                <div className="complete-mark" aria-hidden="true">
                  ✓
                </div>
                <h3>Problem complete</h3>
                <p>
                  You worked all {totalSteps} atomic steps for <strong>{problem.title}</strong>. Say each rule out loud
                  once, then pick a new drill.
                </p>
                <ol className="complete-steps">
                  {steps.map((s) => (
                    <li key={s.stepNumber}>
                      <span>{s.title}</span>
                      <code>{formatStepValue(s.expectedValue32nds, s.unitMode)}</code>
                    </li>
                  ))}
                </ol>
                <button type="button" className="btn btn-accent btn-block" onClick={restart}>
                  Practice this problem again
                </button>
              </section>
            ) : (
              <>
                <div className="step-head">
                  <div className="step-head-row">
                    <span className="step-count">
                      STEP {stepIndex + 1} OF {totalSteps}
                    </span>
                    <span className={`chip ${phase === 'step-complete' ? 'chip-ok' : 'chip-phase'}`}>
                      {phase === 'step-complete' ? 'Step complete' : `${phase.toUpperCase()} phase`}
                    </span>
                  </div>
                  <h3 className="step-title">{step.title}</h3>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label="Problem progress"
                    aria-valuemin={0}
                    aria-valuemax={totalSteps}
                    aria-valuenow={completedSteps}
                    aria-valuetext={`${completedSteps} of ${totalSteps} steps complete`}
                  >
                    <div className="progress-fill" style={{ width: `${progressPct}%` }} />
                  </div>
                </div>

                {/* 1 · THINK */}
                <section
                  className={`card card-think${thinkUnlocked ? ' is-done' : ' is-active'}`}
                  aria-labelledby="card-think-title"
                >
                  <header className="card-head">
                    <span className="card-num">1</span>
                    <h4 id="card-think-title">THINK</h4>
                    {thinkUnlocked && <span className="card-status ok">Rule confirmed</span>}
                  </header>
                  <p className="card-text">{step.think}</p>

                  {!thinkUnlocked && step.thinkCheckQuestion && (
                    <div className="think-check">
                      <p className="think-question">{step.thinkCheckQuestion.prompt}</p>
                      <div className="think-options">
                        {step.thinkCheckQuestion.options.map((option, index) => (
                          <button
                            key={option}
                            type="button"
                            className={`think-opt${thinkWrongIndex === index ? ' is-wrong' : ''}`}
                            onClick={() => handleThinkAnswer(index)}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                      {thinkWrongIndex !== null && (
                        <p className="card-feedback bad" role="alert">
                          Not yet. Re-read the THINK rule and pick the answer that matches it.
                        </p>
                      )}
                    </div>
                  )}

                  {!thinkUnlocked && !step.thinkCheckQuestion && (
                    <button type="button" className="btn btn-accent btn-block" onClick={confirmRule}>
                      I checked the rule — unlock WRITE
                    </button>
                  )}
                  {!thinkUnlocked && (
                    <p className="card-locked">The calculator stays locked until this rule check is confirmed.</p>
                  )}
                </section>

                {/* 2 · WRITE */}
                <section
                  className={`card card-write${thinkUnlocked ? (writeSolved ? ' is-done' : ' is-active') : ' is-locked'}`}
                  aria-labelledby="card-write-title"
                >
                  <header className="card-head">
                    <span className="card-num">2</span>
                    <h4 id="card-write-title">WRITE</h4>
                    {writeSolved ? (
                      <span className="card-status ok">Verified · {stepValueDisplay}</span>
                    ) : !thinkUnlocked ? (
                      <span className="card-status">Locked</span>
                    ) : null}
                  </header>

                  <div className="formula-box">
                    <span className="formula-label">Formula template</span>
                    <code>{step.writeFormula}</code>
                  </div>

                  {!thinkUnlocked ? (
                    <p className="card-locked">🔒 Confirm the THINK rule to unlock the calculator.</p>
                  ) : writeSolved ? (
                    <p className="card-feedback ok">
                      ✓ The calculator accepted {stepValueDisplay}. The result is saved on the Memory Tape.
                    </p>
                  ) : (
                    <p className="card-hintline">
                      Type this formula on the keypad at right, then press <kbd>=</kbd>. The calculator checks your
                      value against this step.
                    </p>
                  )}

                  {thinkUnlocked && writeSolved && (
                    <p className="card-hintline">Read the DO card next. The action on the drawing is now unlocked.</p>
                  )}

                  {thinkUnlocked && !writeSolved && !remedialBlocking && (
                    <div className="hint-row">
                      <button
                        type="button"
                        className="btn-link"
                        aria-expanded={hintOpen}
                        onClick={() => setHintOpen((value) => !value)}
                      >
                        {hintOpen ? 'Hide hint' : 'Need a hint?'}
                      </button>
                      {hintOpen && <p className="hint-text">{step.fallbackHint}</p>}
                    </div>
                  )}

                  {remedialLoading && (
                    <div className="remedial-card is-loading" role="status">
                      <span className="remedial-kicker">QUICK REMEDIAL DRILL</span>
                      <p>Building a short rule check for this trap…</p>
                    </div>
                  )}

                  {remedial && (
                    <div
                      className={`remedial-card${remedialCleared ? ' is-cleared' : ''}`}
                      role="group"
                      aria-label="Remedial micro-drill"
                    >
                      <div className="remedial-head">
                        <span className="remedial-kicker">QUICK REMEDIAL DRILL</span>
                        <span className={`chip ${remedial.source === 'ai' ? 'chip-ai' : 'chip-muted'}`}>
                          {remedial.source === 'ai' ? 'Master Shipfitter AI' : 'Coach'}
                        </span>
                      </div>
                      <h5>{remedial.title}</h5>
                      <p className="remedial-question">{remedial.prompt}</p>
                      <div className="remedial-options">
                        {remedial.options.map((option, index) => {
                          const right = remedialCleared && index === remedial.correctIndex;
                          const wrong = remedialWrongIndex === index;
                          return (
                            <button
                              key={option}
                              type="button"
                              className={`remedial-opt${right ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}
                              disabled={remedialCleared}
                              onClick={() => handleRemedialAnswer(index)}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                      {remedialWrongIndex !== null && !remedialCleared && (
                        <p className="card-feedback bad" role="alert">
                          Not quite. {remedial.explanation}
                        </p>
                      )}
                      {remedialCleared && (
                        <p className="card-feedback ok" role="status">
                          ✓ Drill cleared. {remedial.explanation}
                        </p>
                      )}
                      <div className="remedial-actions">
                        {remedialCleared ? (
                          <button type="button" className="btn btn-accent" onClick={dismissRemedial}>
                            Resume step
                          </button>
                        ) : (
                          <button type="button" className="btn-link" onClick={dismissRemedial}>
                            Skip drill and go back to the step
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </section>

                {/* 3 · DO */}
                <section
                  className={`card card-do${writeSolved ? (doSolved ? ' is-done' : ' is-active') : ' is-locked'}`}
                  aria-labelledby="card-do-title"
                >
                  <header className="card-head">
                    <span className="card-num">3</span>
                    <h4 id="card-do-title">DO</h4>
                    {doSolved && <span className="card-status ok">Action done</span>}
                  </header>
                  <p className="card-text">{step.doAction}</p>

                  {!writeSolved ? (
                    <p className="card-locked">🔒 Verify the math on the calculator first.</p>
                  ) : doSolved ? (
                    <div className="do-done">
                      <p className="card-feedback ok">✓ {doSuccessText(step)}</p>
                      <button type="button" className="btn btn-accent btn-block" onClick={handleNext}>
                        {stepIndex + 1 >= totalSteps ? 'Finish problem' : 'Next step →'}
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="card-hintline">
                        Go to the left column.{' '}
                        {step.doMode === 'mark'
                          ? 'The chalk tool is active: click the frame to mark.'
                          : 'Tap the item that the step spotlights.'}
                      </p>
                      {doFeedback && (
                        <p className="card-feedback bad" role="alert">
                          {doFeedback}
                        </p>
                      )}
                      <div className="hint-row">
                        <button
                          type="button"
                          className="btn-link"
                          aria-expanded={hintOpen}
                          onClick={() => setHintOpen((value) => !value)}
                        >
                          {hintOpen ? 'Hide hint' : 'Need a hint?'}
                        </button>
                        {hintOpen && <p className="hint-text">{step.fallbackHint}</p>}
                      </div>
                    </>
                  )}
                </section>
              </>
            )}
          </div>

          <InstructorChat context={chatContext} jitAvailable={jitAvailable} />
        </div>
      }
      right={
        <ShopCalculator
          activeStepPrompt={step.writeFormula}
          unitMode={step.unitMode}
          isLocked={calcLocked}
          lockNote={lockNote}
          expectedValue32nds={step.expectedValue32nds}
          stepKey={stepKey}
          memoryTape={tape}
          mistakeContext={mistakeContext}
          fallbackHint={step.fallbackHint}
          onStepSolved={handleStepSolved}
          onMistake={handleMistake}
        />
      }
    />
  );
}
