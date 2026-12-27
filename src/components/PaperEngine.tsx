import { useCallback, useEffect, useRef, useState } from 'react';
import type { Topic } from '../utils/registry';
import {
  analyzeDecimal,
  calcMatchesDecimal,
  emptyPaperBoxes,
  evaluateCalculator,
  fieldStep,
  isVerifyExpression,
  loadPaperLedger,
  makeSoloDecimal,
  savePaperLedger,
  twinSteps,
  wrongCoachText,
  type DecimalParts,
  type PaperBoxes,
  type PaperField,
  type PaperStage,
  type Rational,
  type SoloDraft,
  type TwinStep,
} from '../utils/paperEngine';

const TWIN: DecimalParts = analyzeDecimal('0.625')!;
const GUIDED: DecimalParts = analyzeDecimal('0.375')!;

function digitsOnly(value: string): string {
  return value.replace(/[^0-9]/g, '').slice(0, 6);
}

/* ------------------------------------------------------------------ */
/* Twin paper (filled example, different numbers)                      */
/* ------------------------------------------------------------------ */

function TwinPaper({ problem, stepIndex }: { problem: DecimalParts; stepIndex: number }) {
  const showNum = stepIndex >= 0;
  const showDen = stepIndex >= 1;
  const showReduce = stepIndex >= 2;
  const showVerify = stepIndex >= 3;
  return (
    <div className="sf-paper sf-twin-paper">
      <div className="sf-paper-top">
        <div className="sf-sideways" aria-label={`Problem: ${problem.decimal}, sideways`}>
          <span aria-hidden="true">{problem.decimal}</span>
        </div>
        <p className="sf-paper-cue">
          Twin decimal: <strong>{problem.decimal}</strong>. Watch each step.
        </p>
      </div>
      <div className="sf-stack">
        <div className={`sf-stack-row${stepIndex === 0 ? ' is-current' : ''}`}>
          <span className={`sf-box sf-box-big sf-box-static${showReduce ? ' is-crossed' : ''}`}>
            {showNum ? problem.numerator : ''}
          </span>
        </div>
        <div className="sf-slash" aria-hidden="true" />
        <div className={`sf-stack-row${stepIndex === 1 ? ' is-current' : ''}`}>
          <span className={`sf-box sf-box-big sf-box-static${showReduce ? ' is-crossed' : ''}`}>
            {showDen ? problem.denominator : ''}
          </span>
        </div>
      </div>
      {showReduce && (
        <div className="sf-twin-reduce">
          <p className="sf-rule-line">
            Common divisor: <strong>{problem.divisor}</strong>
          </p>
          <p className="sf-rule-line">
            Cross out {problem.numerator} and {problem.denominator}.
          </p>
          <div className="sf-stack sf-stack-reduced" aria-label="Reduced stack">
            <span className="sf-box sf-box-sm sf-box-static">{problem.reducedNum}</span>
            <div className="sf-slash sf-slash-sm" aria-hidden="true" />
            <span className="sf-box sf-box-sm sf-box-static">{problem.reducedDen}</span>
          </div>
        </div>
      )}
      {showVerify && (
        <p className="sf-verify-line">
          Verify: <strong>{problem.verifyText}</strong>
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Basic calculator: 0-9 . + - × ÷ C backspace = only                  */
/* ------------------------------------------------------------------ */

const CALC_KEYS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', 'C', '+', '⌫', '='];

function keyLabel(key: string): string {
  if (key === '⌫') return 'Backspace';
  if (key === 'C') return 'Clear';
  if (key === '÷') return 'Divide';
  if (key === '×') return 'Multiply';
  if (key === '+') return 'Add';
  if (key === '−') return 'Subtract';
  if (key === '=') return 'Equals';
  return key;
}

function BasicCalculator({
  onEvaluated,
  onChange,
}: {
  onEvaluated: (result: Rational, expression: string) => void;
  onChange: () => void;
}) {
  const [buffer, setBuffer] = useState('');
  const [display, setDisplay] = useState('0');
  const [error, setError] = useState<string | null>(null);

  const press = (key: string) => {
    setError(null);
    if (key === 'C') {
      setBuffer('');
      setDisplay('0');
      onChange();
      return;
    }
    if (key === '⌫') {
      setBuffer((prev) => prev.slice(0, -1));
      setDisplay('0');
      onChange();
      return;
    }
    if (key === '=') {
      const outcome = evaluateCalculator(buffer);
      if (!outcome.ok) {
        setError(outcome.reason);
        setDisplay('—');
        onChange();
        return;
      }
      setDisplay(outcome.result.display);
      onEvaluated(outcome.result.rational, buffer.trim());
      return;
    }
    setBuffer((prev) => prev + key);
    onChange();
  };

  return (
    <div className="sf-calc" aria-label="Basic calculator">
      <div className="sf-calc-display" aria-live="polite">
        <div className="sf-calc-expr">{buffer || '0'}</div>
        <div className="sf-calc-result">{display}</div>
      </div>
      {error && (
        <p className="sf-calc-error" role="alert">
          {error}
        </p>
      )}
      <div className="sf-calc-keys" role="group" aria-label="Calculator keys">
        {CALC_KEYS.map((key) => {
          const isOp = key === '÷' || key === '×' || key === '+' || key === '−' || key === 'C' || key === '⌫';
          return (
            <button
              key={key}
              type="button"
              className={`sf-calc-key${key === '=' ? ' is-eq' : isOp ? ' is-op' : ''}`}
              aria-label={keyLabel(key)}
              onClick={() => press(key)}
            >
              {key}
            </button>
          );
        })}
      </div>
      <p className="sf-calc-note">Keys: 0–9, decimal point, + − × ÷, C, backspace, =. No conversion keys.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Paper problem: guided checklist or solo blank                       */
/* ------------------------------------------------------------------ */

interface PaperProblemProps {
  problem: DecimalParts;
  mode: 'guided' | 'solo';
  checklist?: string[];
  initialStep?: number;
  highlightTarget?: string;
  coachBrokenStep?: number;
  initialDraft?: SoloDraft | null;
  calcVerified: boolean;
  weak: Record<string, number>;
  showWeakHint?: boolean;
  onIssue: (ledgerStep: number) => void;
  onSolved: (info: { clean: boolean }) => void;
  onStepChange?: (step: number) => void;
  onDraftChange?: (draft: { boxes: PaperBoxes; done: boolean[]; step: number }) => void;
  onStartSolo?: () => void;
  onNewNumbers?: () => void;
  testMode?: boolean;
}

function buildInitialBoxes(problem: DecimalParts, mode: 'guided' | 'solo', startStep: number): PaperBoxes {
  if (mode !== 'guided' || startStep <= 0) return emptyPaperBoxes();
  const boxes: PaperBoxes = emptyPaperBoxes();
  const s = Math.min(startStep, 3);
  if (s >= 1) boxes.num = String(problem.numerator);
  if (s >= 2) boxes.den = String(problem.denominator);
  if (s >= 3) {
    boxes.div = String(problem.divisor);
    boxes.crossNum = true;
    boxes.crossDen = true;
    boxes.redNum = String(problem.reducedNum);
    boxes.redDen = String(problem.reducedDen);
  }
  return boxes;
}

function buildInitialDone(mode: 'guided' | 'solo', startStep: number): boolean[] {
  if (mode !== 'guided') return [false, false, false, false];
  const s = Math.min(Math.max(startStep, 0), 3);
  return [s >= 1, s >= 2, s >= 3, false];
}

function PaperProblem({
  problem,
  mode,
  checklist,
  initialStep,
  highlightTarget,
  coachBrokenStep,
  initialDraft,
  calcVerified,
  weak,
  showWeakHint,
  onIssue,
  onSolved,
  onStepChange,
  onDraftChange,
  onStartSolo,
  onNewNumbers,
  testMode,
}: PaperProblemProps) {
  const restored = mode === 'solo' && initialDraft && initialDraft.decimal === problem.decimal ? initialDraft : null;
  const startStep = mode === 'guided' ? Math.min(Math.max(initialStep ?? 0, 0), 3) : 0;
  const [boxes, setBoxes] = useState<PaperBoxes>(() =>
    restored ? { ...restored.boxes } : buildInitialBoxes(problem, mode, startStep),
  );
  const [done, setDone] = useState<boolean[]>(() =>
    restored ? [...restored.done] : buildInitialDone(mode, startStep),
  );
  const [step, setStep] = useState(startStep);
  const [frozenField, setFrozenField] = useState<PaperField | null>(null);
  const [coach, setCoach] = useState<{ kind: 'bad' | 'good' | 'info'; text: string } | null>(null);
  const [solved, setSolved] = useState(() => Boolean(restored && restored.done.every(Boolean)));
  const [skipped, setSkipped] = useState(false);
  const [soloChecked, setSoloChecked] = useState(false);
  const showVerifyBlock = mode !== 'solo' || soloChecked || Boolean(boxes.redNum && boxes.redDen);
  const topLabel = boxes.num;
  const bottomLabel = boxes.den;
  const issuesRef = useRef(0);

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  useEffect(() => {
    if (mode !== 'solo' || !onDraftChange) return;
    const firstOpen = done.findIndex((value) => !value);
    onDraftChange({ boxes, done: [...done], step: firstOpen === -1 ? 4 : firstOpen });
  }, [mode, boxes, done, onDraftChange]);

  useEffect(() => {
    if (frozenField === 'verify' && calcVerified) {
      setFrozenField(null);
      setCoach({
        kind: 'info',
        text: `Calculator result matches ${problem.verifyDecimal}. Tap Check to finish this step.`,
      });
    }
  }, [calcVerified, frozenField, problem.verifyDecimal]);

  function stepIsRight(target: number): boolean {
    if (target === 0) return boxes.num !== '' && Number(boxes.num) === problem.numerator;
    if (target === 1) return boxes.den !== '' && Number(boxes.den) === problem.denominator;
    if (target === 2) {
      return (
        boxes.div !== '' &&
        Number(boxes.div) === problem.divisor &&
        boxes.crossNum &&
        boxes.crossDen &&
        boxes.redNum !== '' &&
        Number(boxes.redNum) === problem.reducedNum &&
        boxes.redDen !== '' &&
        Number(boxes.redDen) === problem.reducedDen
      );
    }
    return calcVerified;
  }

  function brokenField(target: number): PaperField {
    if (target === 0) return 'num';
    if (target === 1) return 'den';
    if (target === 2) {
      if (boxes.div === '' || Number(boxes.div) !== problem.divisor) return 'div';
      if (!boxes.crossNum || !boxes.crossDen) return 'cross';
      if (boxes.redNum === '' || Number(boxes.redNum) !== problem.reducedNum) return 'redNum';
      return 'redDen';
    }
    return 'verify';
  }

  function isDisabled(stepIndex: number): boolean {
    if (solved || frozenField !== null) return true;
    if (done[stepIndex]) return true;
    if (mode === 'guided' && step !== stepIndex) return true;
    return false;
  }

  function checkGuided() {
    if (frozenField !== null || solved) return;
    const target = step;
    if (stepIsRight(target)) {
      const nextDone = done.map((value, index) => (index === target ? true : value));
      setDone(nextDone);
      if (target < 3) {
        setCoach({ kind: 'good', text: `Step ${target + 1} correct. Next: Step ${target + 2}.` });
        setStep(target + 1);
      } else {
        setCoach({
          kind: 'good',
          text: 'Guided complete. All 4 steps verified. Now try Solo — blank paper, no checklist.',
        });
        setSolved(true);
        onSolved({ clean: issuesRef.current === 0 && !skipped });
      }
      return;
    }
    const field = brokenField(target);
    issuesRef.current += 1;
    setFrozenField(field);
    setCoach({ kind: 'bad', text: wrongCoachText(problem, field) });
    onIssue(fieldStep(field));
  }

  function skipCurrent() {
    if (frozenField !== null || solved) return;
    const target = step;
    setSkipped(true);
    if (target === 0) setBoxes((prev) => ({ ...prev, num: String(problem.numerator) }));
    else if (target === 1) setBoxes((prev) => ({ ...prev, den: String(problem.denominator) }));
    else if (target === 2) {
      setBoxes((prev) => ({
        ...prev,
        div: String(problem.divisor),
        crossNum: true,
        crossDen: true,
        redNum: String(problem.reducedNum),
        redDen: String(problem.reducedDen),
      }));
    }
    const nextDone = done.map((value, index) => (index === target ? true : value));
    setDone(nextDone);
    if (target < 3) {
      setCoach({ kind: 'good', text: `Step ${target + 1} skipped — correct values filled. Next: Step ${target + 2}.` });
      setStep(target + 1);
    } else {
      setCoach({ kind: 'good', text: 'Guided complete. The verify step was skipped.' });
      setSolved(true);
      onSolved({ clean: false });
    }
  }

  function checkSolo() {
    setSoloChecked(true);
    if (frozenField !== null || solved) return;
    const nextDone = [...done];
    for (let i = 0; i < 4; i += 1) {
      if (nextDone[i]) continue;
      if (!stepIsRight(i)) {
        setDone(nextDone);
        const field = brokenField(i);
        issuesRef.current += 1;
        setFrozenField(field);
        setCoach({ kind: 'bad', text: wrongCoachText(problem, field) });
        onIssue(fieldStep(field));
        return;
      }
      nextDone[i] = true;
    }
    setDone(nextDone);
    setCoach({ kind: 'good', text: 'No checklist. All 4 steps verified on the paper.' });
    setSolved(true);
    onSolved({ clean: issuesRef.current === 0 });
  }

  function retry() {
    if (frozenField === null) return;
    const field = frozenField;
    setFrozenField(null);
    setBoxes((prev) => {
      switch (field) {
        case 'num':
          return { ...prev, num: '' };
        case 'den':
          return { ...prev, den: '' };
        case 'div':
          return { ...prev, div: '' };
        case 'cross':
          return { ...prev, crossNum: false, crossDen: false };
        case 'redNum':
          return { ...prev, redNum: '' };
        case 'redDen':
          return { ...prev, redDen: '' };
        case 'verify':
          return prev;
      }
    });
    setCoach({
      kind: 'info',
      text:
        field === 'verify'
          ? 'Step 4 cleared. Use the calculator, then check again.'
          : `The frozen box is cleared. Fix only Step ${fieldStep(field)}, then check again.`,
    });
  }

  const weakLine =
    mode === 'solo' && showWeakHint && !testMode
      ? (() => {
          const entries = Object.entries(weak)
            .filter(([, count]) => count > 0)
            .sort((a, b) => b[1] - a[1]);
          if (entries.length === 0) return null;
          const [key, count] = entries[0];
          return `Mistake ledger: Step ${key} was missed ${count} time${count === 1 ? '' : 's'} before. Watch that step.`;
        })()
      : null;

  return (
    <div className="sf-problem" data-mode={mode} data-coach-step={coachBrokenStep}>
      {mode === 'guided' && checklist && (
        <ol className="sf-checklist" aria-label="Guided checklist">
          {checklist.map((text, index) => (
            <li
              key={text}
              id={`step-${index + 1}`}
              data-highlight={highlightTarget === `step-${index + 1}` ? 'true' : undefined}
              className={`sf-check-item${done[index] ? ' is-done' : ''}${!done[index] && index === step ? ' is-current' : ''}${
                !done[index] && index > step ? ' is-waiting' : ''
              }`}
            >
              <span className="sf-check-n" aria-hidden="true">
                {done[index] ? '✓' : index + 1}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      )}

      {weakLine && <p className="sf-weak-line">{weakLine}</p>}

      <div className="sf-paper">
        <div className="sf-paper-top">
          <div className="sf-sideways" aria-label={`Problem: ${problem.decimal}, sideways`}>
            <span aria-hidden="true">{problem.decimal}</span>
          </div>
          <p className="sf-paper-cue">
            Problem: <strong>{problem.decimal}</strong>. Write the fraction on the paper below.
          </p>
        </div>

        <div className="sf-stack" aria-label="Paper work stack">
          <div className={`sf-stack-row${step === 0 && mode === 'guided' ? ' is-current' : ''}`}>
            <input
              className={`sf-box sf-box-big${frozenField === 'num' ? ' is-frozen' : ''}${
                done[0] ? ' is-done' : ''
              }${boxes.crossNum ? ' is-crossed' : ''}`}
              inputMode="numeric"
              autoComplete="off"
              aria-label="Numerator box: decimal digits"
              placeholder="?"
              value={boxes.num}
              disabled={isDisabled(0)}
              onChange={(event) => setBoxes((prev) => ({ ...prev, num: digitsOnly(event.target.value) }))}
            />
          </div>
          <div className="sf-slash" aria-hidden="true" />
          <div className={`sf-stack-row${step === 1 && mode === 'guided' ? ' is-current' : ''}`}>
            <input
              className={`sf-box sf-box-big${frozenField === 'den' ? ' is-frozen' : ''}${
                done[1] ? ' is-done' : ''
              }${boxes.crossDen ? ' is-crossed' : ''}`}
              inputMode="numeric"
              autoComplete="off"
              aria-label="Denominator box: place value"
              placeholder="?"
              value={boxes.den}
              disabled={isDisabled(1)}
              onChange={(event) => setBoxes((prev) => ({ ...prev, den: digitsOnly(event.target.value) }))}
            />
          </div>
        </div>

        <div className={`sf-step3${frozenField === 'div' || frozenField === 'cross' || frozenField === 'redNum' || frozenField === 'redDen' ? ' is-frozen-area' : ''}`}>
          <label className="sf-field">
            <span>Common divisor</span>
            <input
              className={`sf-box sf-box-div${frozenField === 'div' ? ' is-frozen' : ''}${done[2] ? ' is-done' : ''}`}
              inputMode="numeric"
              autoComplete="off"
              aria-label="Common divisor box"
              placeholder="?"
              value={boxes.div}
              disabled={isDisabled(2)}
              onChange={(event) => setBoxes((prev) => ({ ...prev, div: digitsOnly(event.target.value) }))}
            />
          </label>

          <div className="sf-cross-row" role="group" aria-label="Cross out old numbers">
            <button
              type="button"
              className={`sf-cross-btn${boxes.crossNum ? ' is-crossed' : ''}${frozenField === 'cross' ? ' is-frozen' : ''}`}
              aria-pressed={boxes.crossNum}
              disabled={isDisabled(2)}
              onClick={() => setBoxes((prev) => ({ ...prev, crossNum: !prev.crossNum }))}
            >
              {boxes.crossNum ? `✓ Old top crossed out${topLabel ? ` (${topLabel})` : ''}` : `Cross out old top${topLabel ? ` (${topLabel})` : ''}`}
            </button>
            <button
              type="button"
              className={`sf-cross-btn${boxes.crossDen ? ' is-crossed' : ''}${frozenField === 'cross' ? ' is-frozen' : ''}`}
              aria-pressed={boxes.crossDen}
              disabled={isDisabled(2)}
              onClick={() => setBoxes((prev) => ({ ...prev, crossDen: !prev.crossDen }))}
            >
              {boxes.crossDen
                ? `✓ Old bottom crossed out${bottomLabel ? ` (${bottomLabel})` : ''}`
                : `Cross out old bottom${bottomLabel ? ` (${bottomLabel})` : ''}`}
            </button>
          </div>

          <div className="sf-stack sf-stack-reduced" aria-label="Reduced stack">
            <input
              className={`sf-box sf-box-sm${frozenField === 'redNum' ? ' is-frozen' : ''}${
                done[2] ? ' is-done' : ''
              }`}
              inputMode="numeric"
              autoComplete="off"
              aria-label="Reduced numerator box"
              placeholder="?"
              value={boxes.redNum}
              disabled={isDisabled(2)}
              onChange={(event) => setBoxes((prev) => ({ ...prev, redNum: digitsOnly(event.target.value) }))}
            />
            <div className="sf-slash sf-slash-sm" aria-hidden="true" />
            <input
              className={`sf-box sf-box-sm${frozenField === 'redDen' ? ' is-frozen' : ''}${
                done[2] ? ' is-done' : ''
              }`}
              inputMode="numeric"
              autoComplete="off"
              aria-label="Reduced denominator box"
              placeholder="?"
              value={boxes.redDen}
              disabled={isDisabled(2)}
              onChange={(event) => setBoxes((prev) => ({ ...prev, redDen: digitsOnly(event.target.value) }))}
            />
          </div>
        </div>

        {showVerifyBlock && (
        <div
          className={`sf-verify${frozenField === 'verify' ? ' is-frozen' : ''}${
            done[3] || calcVerified ? ' is-done' : ''
          }`}
          aria-label="Verify step"
        >
          <strong>Step 4 · Verify</strong>
          <p>
            On the calculator, press your reduced top ÷ your reduced bottom =. The result must equal{' '}
            <strong>{problem.verifyDecimal}</strong>.
          </p>
          <p className={calcVerified ? 'sf-verify-ok' : 'sf-verify-wait'}>
            {calcVerified
              ? `✓ Calculator result matches ${problem.verifyDecimal}.`
              : 'Not verified yet. Tap = on the calculator.'}
          </p>
        </div>
        )}

        {coach && (
          <div
            className={`sf-coach ${coach.kind === 'good' ? 'is-good' : coach.kind === 'bad' ? 'is-bad' : 'is-info'}`}
            role={coach.kind === 'bad' ? 'alert' : 'status'}
            aria-live="polite"
          >
            <strong>{coach.kind === 'bad' ? 'Time-Freeze' : coach.kind === 'good' ? 'Correct' : 'Note'}</strong>{' '}
            <span>{coach.text}</span>
          </div>
        )}

        {!solved && (
          <div className="sf-controls">
            {frozenField !== null ? (
              <button type="button" className="sf-btn sf-btn-amber" onClick={retry}>
                Retry this step
              </button>
            ) : mode === 'guided' ? (
              <>
                <button type="button" className="sf-btn sf-btn-amber" onClick={checkGuided}>
                  Check step {step + 1}
                </button>
                <button type="button" className="sf-btn sf-btn-ghost" onClick={skipCurrent}>
                  Skip known — fill this step
                </button>
              </>
            ) : (
              <button type="button" className="sf-btn sf-btn-amber" onClick={checkSolo}>
                Check
              </button>
            )}
          </div>
        )}

        {solved && (
          <div className="sf-controls">
            {mode === 'guided' && onStartSolo && (
              <button type="button" className="sf-btn sf-btn-go" onClick={onStartSolo}>
                Start Solo blank →
              </button>
            )}
            {mode === 'solo' && onNewNumbers && (
              <button type="button" className="sf-btn sf-btn-amber" onClick={onNewNumbers}>
                New numbers →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Twin panel                                                          */
/* ------------------------------------------------------------------ */

function TwinPanel({
  steps,
  step,
  twinId,
  onStep,
  onStartGuided,
}: {
  steps: TwinStep[];
  step: number;
  twinId: string;
  onStep: (next: number) => void;
  onStartGuided?: () => void;
}) {
  const current = steps[step];
  return (
    <div className="sf-twin" data-twin-id={twinId}>
      <div className="sf-kicker">Twin — watch this one first (different numbers)</div>
      <TwinPaper problem={TWIN} stepIndex={step} />
      <div className="sf-twin-step">
        <p className="sf-twin-count">
          Step {step + 1} of {steps.length}
        </p>
        <h3>{current.title}</h3>
        <p>{current.body}</p>
      </div>
      <div className="sf-twin-nav">
        <button type="button" className="sf-btn sf-btn-ghost" disabled={step === 0} onClick={() => onStep(step - 1)}>
          ◀ Back
        </button>
        <button
          type="button"
          className="sf-btn sf-btn-accent"
          disabled={step === steps.length - 1}
          onClick={() => onStep(step + 1)}
        >
          Next ▶
        </button>
      </div>
      {step === steps.length - 1 && onStartGuided && (
        <button type="button" className="sf-btn sf-btn-go" onClick={onStartGuided}>
          Start Guided checklist →
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Paper Engine entry                                                  */
/* ------------------------------------------------------------------ */

export interface PaperEngineProps {
  topic: Topic;
  initialStage: PaperStage;
  initialStep: number;
  initialSolo?: SoloDraft | null;
  testMode?: boolean;
  onHome: () => void;
  onProgress: (stage: PaperStage, step: number, solo?: SoloDraft | null) => void;
}

export function PaperEngine({
  topic,
  initialStage,
  initialStep,
  initialSolo = null,
  testMode = false,
  onHome,
  onProgress,
}: PaperEngineProps) {
  const steps = twinSteps(TWIN);
  const restoredSolo =
    !testMode && initialStage === 'solo' && initialSolo && analyzeDecimal(initialSolo.decimal) ? initialSolo : null;
  const [stage, setStage] = useState<PaperStage>(testMode ? 'solo' : initialStage);
  const [twinStep, setTwinStep] = useState(() => Math.min(Math.max(initialStep, 0), steps.length - 1));
  const [guidedStep, setGuidedStep] = useState(initialStage === 'guided' ? Math.min(Math.max(initialStep, 0), 3) : 0);
  const [solo, setSolo] = useState(() =>
    restoredSolo
      ? { decimal: restoredSolo.decimal, seed: restoredSolo.seed }
      : makeSoloDecimal(((Date.now() & 0xffff) + 7) >>> 0, ['0.625', '0.375']),
  );
  const [soloDraft, setSoloDraft] = useState<SoloDraft | null>(() => restoredSolo);
  const [ledger, setLedger] = useState(() => loadPaperLedger());
  const [soloClean, setSoloClean] = useState(0);
  const [calcOpen, setCalcOpen] = useState(true);
  const [calcOutcome, setCalcOutcome] = useState<{ rational: Rational; expression: string } | null>(null);

  const playable = topic.source_status === 'VERIFIED' && topic.scored && topic.scene_mode === 'PAPER';
  const progressCb = useRef(onProgress);
  progressCb.current = onProgress;
  useEffect(() => {
    // UNVERIFIED placeholders and Test mode never replace the Resume card.
    if (!playable || testMode) return;
    if (stage === 'solo') {
      const draft: SoloDraft =
        soloDraft && soloDraft.decimal === solo.decimal
          ? soloDraft
          : {
              decimal: solo.decimal,
              seed: solo.seed,
              boxes: emptyPaperBoxes(),
              done: [false, false, false, false],
              step: 0,
            };
      progressCb.current('solo', draft.step, draft);
      return;
    }
    progressCb.current(stage, stage === 'twin' ? twinStep : guidedStep, null);
  }, [stage, twinStep, guidedStep, soloDraft, solo.decimal, solo.seed, playable, testMode]);

  useEffect(() => {
    setCalcOutcome(null);
  }, [stage, solo.seed]);
  if (!playable) {
    return (
      <div className="sf-paper-page">
        <button type="button" className="sf-back" onClick={onHome}>
          ← Back to Home
        </button>
        <div className="sf-drill-head">
          <h1>{topic.title}</h1>
          <span className="sf-tag sf-tag-unv">UNVERIFIED · unscored</span>
        </div>
        <p className="sf-lede">{topic.desc}</p>
        <ol className="sf-checklist" aria-label="What waits on the book">
          {topic.checklist.map((text, index) => (
            <li key={text} className="sf-check-item is-waiting">
              <span className="sf-check-n" aria-hidden="true">
                {index + 1}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
        <div className="sf-unv-box">
          <p>
            <strong>UNVERIFIED — unscored.</strong>
          </p>
          <p>{topic.unv}</p>
          <p>
            When the rule is confirmed from the book, blueprint, or instructor, this topic gets a twin first, then your
            turn — same as the playable topics. Until then, nothing here is taught as fact and nothing is scored.
          </p>
        </div>
      </div>
    );
  }

  const soloParts: DecimalParts = analyzeDecimal(solo.decimal) ?? analyzeDecimal('0.875')!;
  const activeDecimal = stage === 'guided' ? GUIDED.decimal : stage === 'solo' ? soloParts.decimal : null;
  const checkParts = stage === 'guided' ? GUIDED : stage === 'solo' ? soloParts : null;
  const calcVerified = Boolean(
    checkParts &&
      calcOutcome &&
      calcMatchesDecimal(calcOutcome.rational, checkParts.decimal) &&
      isVerifyExpression(calcOutcome.expression, checkParts.reducedNum, checkParts.reducedDen),
  );

  const handleIssue = (ledgerStep: number) => {
    setLedger((prev) => {
      const weak = { ...prev.weak, [String(ledgerStep)]: (prev.weak[String(ledgerStep)] ?? 0) + 1 };
      const next = { weak, cleanStreak: 0 };
      savePaperLedger(next);
      return next;
    });
  };

  const handleSoloSolved = (info: { clean: boolean }) => {
    if (!info.clean) return;
    setSoloClean((n) => n + 1);
    setLedger((prev) => {
      const next = { ...prev, cleanStreak: prev.cleanStreak + 1 };
      savePaperLedger(next);
      return next;
    });
  };

  const handleGuidedSolved = () => undefined;

  const startNewSolo = () => {
    setSolo((prev) => makeSoloDecimal((prev.seed + 101) >>> 0, ['0.625', '0.375', prev.decimal]));
    setSoloDraft(null);
  };

  const handleSoloDraft = useCallback(
    (draft: { boxes: PaperBoxes; done: boolean[]; step: number }) => {
      setSoloDraft({ decimal: solo.decimal, seed: solo.seed, boxes: draft.boxes, done: draft.done, step: draft.step });
    },
    [solo.decimal, solo.seed],
  );

  const handleEvaluated = (result: Rational, expression: string) => {
    setCalcOutcome({ rational: result, expression });
  };

  return (
    <div className="sf-paper-page" data-scene-mode={topic.scene_mode}>
      <button type="button" className="sf-back" onClick={onHome}>
        ← Back to Home
      </button>
      <div className="sf-drill-head">
        <h1>{topic.title}</h1>
        <span className="sf-tag sf-tag-play">{testMode ? 'Test · Solo, no help' : 'Playable · paper'}</span>
      </div>
      <p className="sf-lede">{topic.desc}</p>

      {!testMode && (
        <div className="sf-tabs" role="group" aria-label="Lesson stage">
          <button type="button" className="sf-tab" aria-pressed={stage === 'twin'} onClick={() => setStage('twin')}>
            1 · Watch Twin
          </button>
          <button type="button" className="sf-tab" aria-pressed={stage === 'guided'} onClick={() => setStage('guided')}>
            2 · Guided
          </button>
          <button
            type="button"
            className="sf-tab"
            aria-pressed={stage === 'solo'}
            onClick={() => setStage('solo')}
          >
            3 · Solo blank
          </button>
        </div>
      )}

      {stage === 'twin' && (
        <TwinPanel
          steps={steps}
          step={twinStep}
          twinId={topic.twin_id}
          onStep={setTwinStep}
          onStartGuided={
            testMode
              ? undefined
              : () => {
                  setStage('guided');
                }
          }
        />
      )}

      {stage === 'guided' && (
        <PaperProblem
          key="guided"
          problem={GUIDED}
          mode="guided"
          checklist={topic.checklist}
          initialStep={guidedStep}
          highlightTarget={topic.highlight_target}
          coachBrokenStep={topic.coach_broken_step}
          onStepChange={setGuidedStep}
          calcVerified={calcVerified}
          weak={ledger.weak}
          onIssue={handleIssue}
          onSolved={handleGuidedSolved}
          onStartSolo={() => setStage('solo')}
        />
      )}

      {stage === 'solo' && (
        <>
          <p className="sf-sub">
            Solo blank: fresh numbers, no checklist, no twin. A wrong box freezes and names the exact step.
          </p>
          <p className="sf-rep-line">
            Reps without help: <strong>{soloClean}</strong>
          </p>
          <PaperProblem
            key={`solo-${solo.seed}`}
            problem={soloParts}
            mode="solo"
            initialDraft={soloDraft && soloDraft.decimal === solo.decimal ? soloDraft : null}
            calcVerified={calcVerified}
            weak={ledger.weak}
            showWeakHint={!testMode && ledger.cleanStreak < 2 && Object.keys(ledger.weak).length > 0}
            onIssue={handleIssue}
            onSolved={handleSoloSolved}
            onDraftChange={handleSoloDraft}
            onNewNumbers={startNewSolo}
            testMode={testMode}
          />
        </>
      )}

      <div className="sf-calc-head">
        <h2>Basic calculator</h2>
        <button
          type="button"
          className="sf-btn sf-btn-ghost sf-btn-small"
          aria-expanded={calcOpen}
          onClick={() => setCalcOpen((open) => !open)}
        >
          {calcOpen ? 'Hide calculator' : 'Show calculator'}
        </button>
      </div>
      {calcOpen && (
        <BasicCalculator
          key={`${stage}-${solo.seed}`}
          onEvaluated={handleEvaluated}
          onChange={() => setCalcOutcome(null)}
        />
      )}
      {activeDecimal && calcVerified && (
        <p className="sf-calc-match" role="status">
          ✓ Calculator result matches {activeDecimal}. Step 4 is verified.
        </p>
      )}
    </div>
  );
}
