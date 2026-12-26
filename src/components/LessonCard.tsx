import { useEffect, useState } from 'react';
import type { PracticeMode } from '../types/tutor';
import {
  LESSONS,
  UNVERIFIED_ITEMS,
  getLesson,
  lessonTwinVisibility,
  type LessonDef,
  type LessonDrillLink,
  type LessonShape,
} from '../utils/lessons';
import { modeConfig, starsForMistakes, xpForDrill } from '../utils/workbench';

export interface LessonCompleteInfo {
  lessonId: string;
  stars: number;
  xp: number;
  mistakes: number;
}

export interface LessonsScreenProps {
  mode: PracticeMode;
  lessonId: string | null;
  onSelectLesson: (id: string | null) => void;
  onStartDrill: (link: LessonDrillLink, lessonId: string) => void;
  onLessonComplete: (info: LessonCompleteInfo) => void;
}

/* ------------------------------------------------------------------ */
/* Blueprint drawing (training shapes only, made-up numbers)           */
/* ------------------------------------------------------------------ */

function LessonDrawing({ shape, lesson }: { shape: LessonShape; lesson: LessonDef }) {
  const top = `${lesson.chips.datum} → ${lesson.chips.piece}`;
  const dim = lesson.handMath.result;
  const stroke = '#5f8fb0';
  const accent = '#ff7a00';
  const hot = '#a78bfa';
  const text = '#cfe4f2';
  const soft = '#8fb0c8';

  return (
    <svg
      className="ls-blue-svg"
      viewBox="0 0 340 122"
      role="img"
      aria-label={`Training drawing: ${lesson.title}. ${lesson.handMath.lineA}. ${lesson.handMath.lineB}. Result ${dim}.`}
    >
      <defs>
        <marker id="ls-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill={soft} />
        </marker>
      </defs>
      <rect x="0" y="0" width="340" height="122" rx="10" fill="#0b1520" stroke="#24384a" />

      {(shape === 'span' || shape === 'dimension' || shape === 'direction') && (
        <>
          <line x1="34" y1="30" x2="34" y2="96" stroke={accent} strokeWidth="3" />
          <line x1="304" y1="34" x2="304" y2="92" stroke={lesson.shape === 'direction' ? hot : stroke} strokeWidth="2.5" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const x = 34 + ((i + 1) * 270) / 7;
            return <line key={i} x1={x} y1="42" x2={x} y2="86" stroke={stroke} strokeWidth="1.2" opacity="0.65" />;
          })}
          <line x1="40" y1="24" x2="298" y2="24" stroke={soft} strokeWidth="1.4" markerStart="url(#ls-arrow)" markerEnd="url(#ls-arrow)" />
          <text x="170" y="16" fill={text} fontSize="11" textAnchor="middle" fontFamily="ui-monospace, monospace">
            7 spaces × spacing
          </text>
          <rect x="52" y="100" width="236" height="16" rx="5" fill="#101f2c" stroke={stroke} strokeWidth="1" />
          <text x="170" y="112" fill={lesson.shape === 'direction' ? hot : text} fontSize="10.5" textAnchor="middle" fontFamily="ui-monospace, monospace">
            {dim}
          </text>
        </>
      )}

      {shape === 'cut' && (
        <>
          <rect x="34" y="44" width="272" height="34" rx="4" fill="#13283a" stroke={stroke} strokeWidth="1.6" />
          <line x1="34" y1="36" x2="34" y2="90" stroke={accent} strokeWidth="3" />
          <line x1="272" y1="36" x2="272" y2="90" stroke={hot} strokeWidth="2.6" strokeDasharray="5 4" />
          <line x1="40" y1="24" x2="266" y2="24" stroke={soft} strokeWidth="1.4" markerStart="url(#ls-arrow)" markerEnd="url(#ls-arrow)" />
          <text x="153" y="16" fill={text} fontSize="11" textAnchor="middle" fontFamily="ui-monospace, monospace">
            cut mark minus offset
          </text>
          <text x="34" y="102" fill={soft} fontSize="10" fontFamily="ui-monospace, monospace">
            DATUM
          </text>
          <rect x="150" y="98" width="160" height="18" rx="5" fill="#211a2e" stroke={hot} strokeWidth="1.2" />
          <text x="230" y="111" fill="#d9ccff" fontSize="10.5" textAnchor="middle" fontFamily="ui-monospace, monospace">
            {dim}
          </text>
        </>
      )}

      {shape === 'tape' && (
        <>
          <rect x="24" y="46" width="292" height="30" rx="2" fill="#16283a" stroke={stroke} strokeWidth="1.4" />
          {Array.from({ length: 33 }).map((_, i) => {
            const x = 24 + i * (292 / 32);
            const long = i % 16 === 0;
            const mid = i % 8 === 0;
            const short = i % 2 === 0;
            const h = long ? 22 : mid ? 17 : short ? 12 : 8;
            const active = i === 12 || i === 15 || i === 22;
            return (
              <line
                key={i}
                x1={x}
                y1={46}
                x2={x}
                y2={46 + h}
                stroke={active ? hot : stroke}
                strokeWidth={active ? 2.6 : 1}
              />
            );
          })}
          <line x1="24" y1="46" x2="316" y2="46" stroke={stroke} strokeWidth="1.4" />
          <text x="24" y="88" fill={soft} fontSize="10" fontFamily="ui-monospace, monospace">
            0"
          </text>
          <text x="170" y="88" fill={soft} fontSize="10" textAnchor="middle" fontFamily="ui-monospace, monospace">
            1/32" per small tick
          </text>
          <text x="316" y="88" fill={soft} fontSize="10" textAnchor="end" fontFamily="ui-monospace, monospace">
            1"
          </text>
          <rect x="60" y="98" width="220" height="18" rx="5" fill="#211a2e" stroke={hot} strokeWidth="1.2" />
          <text x="170" y="111" fill="#d9ccff" fontSize="10.5" textAnchor="middle" fontFamily="ui-monospace, monospace">
            {dim}
          </text>
        </>
      )}

      {shape === 'center' && (
        <>
          <line x1="54" y1="26" x2="54" y2="92" stroke={accent} strokeWidth="3" />
          <line x1="102" y1="34" x2="102" y2="86" stroke={stroke} strokeWidth="2.4" />
          <line x1="286" y1="34" x2="286" y2="86" stroke={stroke} strokeWidth="2.4" />
          <line x1="194" y1="28" x2="194" y2="92" stroke={hot} strokeWidth="2.4" strokeDasharray="6 4" />
          <text x="54" y="108" fill={soft} fontSize="9.5" textAnchor="middle" fontFamily="ui-monospace, monospace">
            DATUM
          </text>
          <text x="102" y="108" fill={text} fontSize="9.5" textAnchor="middle" fontFamily="ui-monospace, monospace">
            A
          </text>
          <text x="194" y="108" fill="#d9ccff" fontSize="9.5" textAnchor="middle" fontFamily="ui-monospace, monospace">
            C
          </text>
          <text x="286" y="108" fill={text} fontSize="9.5" textAnchor="middle" fontFamily="ui-monospace, monospace">
            B
          </text>
          <line x1="102" y1="22" x2="286" y2="22" stroke={soft} strokeWidth="1.3" markerStart="url(#ls-arrow)" markerEnd="url(#ls-arrow)" />
          <text x="194" y="16" fill={text} fontSize="10.5" textAnchor="middle" fontFamily="ui-monospace, monospace">
            span ÷ 2 → centerline
          </text>
        </>
      )}

      <text x="12" y="14" fill={soft} fontSize="8.5" fontFamily="ui-monospace, monospace" opacity="0">
        {top}
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Phone lesson card                                                   */
/* ------------------------------------------------------------------ */

type WhyTab = 'why' | 'how';
type InfoTab = 'teach' | 'tape' | 'cheat' | 'blueprint';

const INFO_TABS: Array<{ id: InfoTab; label: string }> = [
  { id: 'teach', label: 'Teach' },
  { id: 'tape', label: 'Tape Rule' },
  { id: 'cheat', label: 'Cheat' },
  { id: 'blueprint', label: 'Blueprint' },
];

function LessonCard({
  lesson,
  mode,
  onClose,
  onStartDrill,
  onComplete,
}: {
  lesson: LessonDef;
  mode: PracticeMode;
  onClose: () => void;
  onStartDrill: (link: LessonDrillLink, lessonId: string) => void;
  onComplete: (info: LessonCompleteInfo) => void;
}) {
  const twinVis = lessonTwinVisibility(mode);
  const [tab, setTab] = useState<WhyTab>('why');
  const [whyIndex, setWhyIndex] = useState(0);
  const [answered, setAnswered] = useState<Record<string, true>>({});
  const [wrongPick, setWrongPick] = useState<Record<string, number>>({});
  const [checkPick, setCheckPick] = useState<number | null>(null);
  const [checkPassed, setCheckPassed] = useState(false);
  const [wrongTries, setWrongTries] = useState(0);
  const [howIndex, setHowIndex] = useState(0);
  const [infoTab, setInfoTab] = useState<InfoTab>('teach');
  const [spotOpen, setSpotOpen] = useState(true);
  const [twinOpen, setTwinOpen] = useState(twinVis === 'open');

  useEffect(() => {
    setTwinOpen(twinVis === 'open');
  }, [twinVis]);

  const whyStep = whyIndex < 5 ? lesson.why[whyIndex] : null;
  const whyDone = lesson.why.filter((w) => answered[w.id]).length;
  const checkUnlocked = whyDone === 5;
  const onCheck = tab === 'why' && whyIndex === 5;

  const correctOption = whyIndex % 2 === 0 ? 0 : 1;
  const whyOptions = whyStep
    ? whyIndex % 2 === 0
      ? [whyStep.answer, whyStep.wrong]
      : [whyStep.wrong, whyStep.answer]
    : [];

  const handleWhyPick = (option: number) => {
    if (!whyStep) return;
    if (answered[whyStep.id]) return;
    if (option === correctOption) {
      setAnswered((prev) => ({ ...prev, [whyStep.id]: true }));
      setWrongPick((prev) => {
        const next = { ...prev };
        delete next[whyStep.id];
        return next;
      });
      return;
    }
    setWrongPick((prev) => ({ ...prev, [whyStep.id]: option }));
    setWrongTries((n) => n + 1);
  };

  const handleCheck = (option: number) => {
    if (!checkUnlocked || checkPassed) return;
    if (option === lesson.check.correctIndex) {
      setCheckPick(null);
      setCheckPassed(true);
      onComplete({
        lessonId: lesson.id,
        stars: starsForMistakes(wrongTries),
        xp: xpForDrill(6, wrongTries),
        mistakes: wrongTries,
      });
      return;
    }
    setCheckPick(option);
    setWrongTries((n) => n + 1);
  };

  const progressNow = whyDone + (checkPassed ? 1 : 0);
  const progressPct = Math.round((progressNow / 6) * 100);
  const howStep = lesson.how[howIndex];

  const canForward =
    tab === 'how' ? true : onCheck ? checkPassed : whyStep ? Boolean(answered[whyStep.id]) : false;
  const forwardHint =
    tab === 'how'
      ? 'Next worked step'
      : onCheck
        ? checkPassed
          ? 'Finish the lesson'
          : 'Pass the check to finish'
        : 'Answer this Why step first. Forward does not advance until it passes.';

  const handleForward = () => {
    if (!canForward) return;
    if (tab === 'how') {
      if (howIndex + 1 < lesson.how.length) {
        setHowIndex(howIndex + 1);
      } else {
        setTab('why');
        setWhyIndex(5);
      }
      return;
    }
    if (whyIndex < 5) {
      setWhyIndex(whyIndex + 1);
      return;
    }
    if (lesson.linkedDrill) onStartDrill(lesson.linkedDrill, lesson.id);
    else onClose();
  };

  const handleBack = () => {
    if (tab === 'how') {
      if (howIndex > 0) setHowIndex(howIndex - 1);
      else onClose();
      return;
    }
    if (whyIndex > 0) setWhyIndex(whyIndex - 1);
    else onClose();
  };

  const handleSkip = () => {
    if (tab === 'how') {
      setTab('why');
      return;
    }
    if (whyIndex < 5) {
      setWhyIndex(whyIndex + 1);
      return;
    }
    setTab('how');
    setHowIndex(0);
  };

  const spotlightText = tab === 'how' ? howStep.label : onCheck ? 'SCORED CHECK' : whyStep?.spotlight ?? '';
  const spotlightNote =
    tab === 'how'
      ? `Worked step: ${howStep.work} = ${howStep.result}. ${lesson.shopRule}`
      : onCheck
        ? 'This check is scored. A wrong answer gets exact coaching and stays locked until it passes.'
        : whyStep
          ? `Rule: ${whyStep.rule}`
          : '';

  const handLines =
    tab === 'how'
      ? [howStep.work, `= ${howStep.result}`]
      : onCheck
        ? [lesson.check.prompt]
        : whyStep
          ? whyStep.math
          : [];
  const handResult = tab === 'how' ? howStep.result : onCheck ? lesson.check.options[lesson.check.correctIndex] : whyStep?.answer ?? '';

  const speech =
    tab === 'how'
      ? lesson.leadFitter.answer
      : onCheck
        ? checkPassed
          ? 'Check passed. Now start the linked drill and do it on your own.'
          : 'Show me the check. Read every step before you pick.'
        : lesson.leadFitter.problem;

  return (
    <article className="ls-phone" aria-label={`${lesson.title} lesson`}>
      <header className="ls-top">
        <span className="ls-badge">
          <span aria-hidden="true">◉</span> {lesson.tag.toUpperCase()}
        </span>
        <div className="ls-switch" role="tablist" aria-label="Lesson view">
          <button
            type="button"
            role="tab"
            id="ls-tab-why"
            aria-selected={tab === 'why'}
            className={`ls-switch-btn${tab === 'why' ? ' is-on' : ''}`}
            onClick={() => setTab('why')}
          >
            5 Whys
          </button>
          <button
            type="button"
            role="tab"
            id="ls-tab-how"
            aria-selected={tab === 'how'}
            className={`ls-switch-btn${tab === 'how' ? ' is-on' : ''}`}
            onClick={() => setTab('how')}
          >
            1 How
          </button>
        </div>
        <button type="button" className="ls-close" aria-label="Close lesson" onClick={onClose}>
          ×
        </button>
      </header>

      <div
        className="ls-progress"
        role="progressbar"
        aria-label="Lesson progress"
        aria-valuemin={0}
        aria-valuemax={6}
        aria-valuenow={progressNow}
        aria-valuetext={`${progressNow} of 6 lesson steps complete`}
      >
        <div className="ls-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <section className="ls-hero">
        <span className="ls-shield" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="44" height="44">
            <path d="M24 4 L42 11 V25 C42 36 33 42 24 45 C15 42 6 36 6 25 V11 Z" fill="#17314a" stroke="#4d8fc4" strokeWidth="2" />
            <path d="M15 30 L22 20 L26 26 L30 18 L34 30 Z" fill="#3fa7ff" />
            <rect x="13" y="31" width="22" height="3" rx="1.5" fill="#8fd0ff" />
          </svg>
        </span>
        <div className="ls-hero-text">
          <h1 className="ls-title">{lesson.title}</h1>
          <p className="ls-sub">{lesson.subtitle}</p>
        </div>
        <span className={`ls-status is-${lesson.status}`}>{lesson.tag}</span>
      </section>

      <div className="ls-fitter">
        <span className="ls-avatar" aria-hidden="true">
          <svg viewBox="0 0 56 56" width="52" height="52">
            <circle cx="28" cy="28" r="27" fill="#122a3d" stroke="#5ea8db" strokeWidth="2" />
            <path d="M22 14 C22 8 34 8 34 14" fill="none" stroke="#ffffff" strokeWidth="3" />
            <circle cx="28" cy="22" r="9" fill="#e8c39e" />
            <path d="M17 21 C17 10 39 10 39 21 L39 23 L17 23 Z" fill="#ffffff" />
            <rect x="15" y="29" width="26" height="20" rx="7" fill="#f2a13c" />
            <path d="M24 31 L28 36 L32 31" fill="none" stroke="#0e2233" strokeWidth="2" />
          </svg>
          <span className="ls-avatar-tag">LEAD FITTER</span>
        </span>
        <div className="ls-speech">
          <span className="ls-speech-tag">LEAD FITTER</span>
          <p>{speech}</p>
        </div>
      </div>

      <div className="ls-chips">
        <div className="ls-chip">
          <span className="ls-chip-label">Datum Point</span>
          <strong>{lesson.chips.datum}</strong>
        </div>
        <div className="ls-chip">
          <span className="ls-chip-label">Piece ID</span>
          <strong>{lesson.chips.piece}</strong>
        </div>
        <div className="ls-chip">
          <span className="ls-chip-label">Material</span>
          <strong>{lesson.chips.material}</strong>
        </div>
      </div>

      <section className="ls-blue" aria-label="Blueprint and hand calculation">
        <header className="ls-blue-head">
          <span>▣ BLUEPRINT &amp; HAND CALCULATION</span>
          <span className="ls-blue-src">made-up training</span>
        </header>
        <LessonDrawing shape={lesson.shape} lesson={lesson} />
        <button type="button" className="ls-spot" aria-expanded={spotOpen} onClick={() => setSpotOpen((v) => !v)}>
          <span aria-hidden="true">◉</span> SPOTLIGHT: {spotlightText}
        </button>
        {spotOpen && <p className="ls-spot-note">{spotlightNote}</p>}
        <div className="ls-hand" aria-label="Step by step hand math">
          <span className="ls-hand-label">
            {tab === 'how'
              ? `1 HOW · STEP ${howIndex + 1} OF ${lesson.how.length}`
              : onCheck
                ? 'CHECK · SHOW YOUR WORK'
                : `5 WHYS · STEP ${whyIndex + 1} OF 5`}
          </span>
          {handLines.map((line, i) => (
            <code key={`${i}-${line}`}>{line}</code>
          ))}
          <div className="ls-result">
            <span>Result</span>
            <strong>{handResult}</strong>
          </div>
        </div>
      </section>

      {tab === 'how' && (
        <section className="ls-step" aria-label={`How step ${howIndex + 1} of ${lesson.how.length}`}>
          <div className="ls-step-top">
            <span>1 HOW · {howStep.label.toUpperCase()}</span>
            <span className="ls-count">
              {howIndex + 1}/{lesson.how.length}
            </span>
          </div>
          <h2 className="ls-q">{howStep.label}</h2>
          <p className="ls-how-work">
            <code>{howStep.work}</code> <span aria-hidden="true">→</span> <strong>{howStep.result}</strong>
          </p>
          {howIndex + 1 === lesson.how.length && (
            <div className="ls-answer">
              <p>
                <strong>Answer: {lesson.howAnswer}</strong>
              </p>
              <p>Manufacturing comes before installation. Now prove it on the scored check.</p>
              <button
                type="button"
                className="ls-btn ls-btn-accent"
                onClick={() => {
                  setTab('why');
                  setWhyIndex(5);
                }}
              >
                Go to the check →
              </button>
            </div>
          )}
        </section>
      )}

      {tab === 'why' && whyStep && (
        <section className="ls-step" aria-label={`Why ${whyIndex + 1} of 5`}>
          <div className="ls-step-top">
            <span>WHY {whyIndex + 1} OF 5</span>
            {answered[whyStep.id] ? <span className="ls-ok">✓ Verified</span> : null}
          </div>
          <h2 className="ls-q">{whyStep.question}</h2>
          {!answered[whyStep.id] && (
            <div className="ls-opts" role="group" aria-label="Choose the reason that matches the shop rule">
              {whyOptions.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  className={`ls-opt${wrongPick[whyStep.id] === i ? ' is-wrong' : ''}`}
                  onClick={() => handleWhyPick(i)}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
          {!answered[whyStep.id] && wrongPick[whyStep.id] !== undefined && (
            <div className="ls-coach" role="alert">
              <strong>
                Step {whyIndex + 1} · {whyStep.question} — this step is not verified yet.
              </strong>
              <p>
                You picked “{whyOptions[wrongPick[whyStep.id]]}”. Correct value: <strong>“{whyStep.answer}”</strong>
              </p>
              <p>Why: {whyStep.rule}</p>
              <p>Pick the correct reason to continue. This step does not advance until it passes.</p>
            </div>
          )}
          {answered[whyStep.id] && (
            <div className="ls-answer">
              <p>
                <strong>{whyStep.answer}</strong>
              </p>
              <p>Rule: {whyStep.rule}</p>
            </div>
          )}
        </section>
      )}

      {onCheck && (
        <section className="ls-step" aria-label="Scored check">
          <div className="ls-step-top">
            <span>CHECK · SCORED</span>
            {checkPassed ? <span className="ls-ok">✓ Passed</span> : null}
          </div>
          <h2 className="ls-q">{lesson.check.prompt}</h2>
          {!checkUnlocked && (
            <p className="ls-locked">
              🔒 Complete all 5 Whys to unlock the check. {whyDone} of 5 done. Use Back to return to a skipped Why.
            </p>
          )}
          {checkUnlocked && !checkPassed && (
            <div className="ls-opts" role="group" aria-label="Choose the correct value">
              {lesson.check.options.map((opt, i) => (
                <button
                  key={opt}
                  type="button"
                  className={`ls-opt${checkPick === i ? ' is-wrong' : ''}`}
                  onClick={() => handleCheck(i)}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
          {checkUnlocked && !checkPassed && checkPick !== null && (
            <div className="ls-coach" role="alert">
              <strong>
                Step: {lesson.check.step} — this check is not verified yet.
              </strong>
              <p>
                You entered “{lesson.check.options[checkPick]}”. Correct value:{' '}
                <strong>{lesson.check.options[lesson.check.correctIndex]}</strong>.
              </p>
              {lesson.check.wrongWhy[checkPick] && <p>{lesson.check.wrongWhy[checkPick]}</p>}
              <p>Method: {lesson.check.method}</p>
              <p>Try again. Nothing is awarded until the check passes.</p>
            </div>
          )}
          {checkPassed && (
            <div className="ls-complete" role="status">
              <p>
                <strong>Lesson passed.</strong> {lesson.check.method}
              </p>
              <p className="ls-complete-meta">
                ★ {starsForMistakes(wrongTries)} · +{xpForDrill(6, wrongTries)} XP ·{' '}
                {wrongTries === 0 ? 'No wrong tries.' : `${wrongTries} wrong ${wrongTries === 1 ? 'try' : 'tries'} fixed.`}
              </p>
              <div className="ls-complete-actions">
                {lesson.linkedDrill && (
                  <button
                    type="button"
                    className="ls-btn ls-btn-accent"
                    onClick={() => onStartDrill(lesson.linkedDrill!, lesson.id)}
                  >
                    Start linked drill →
                  </button>
                )}
                <button
                  type="button"
                  className="ls-btn"
                  onClick={() => {
                    setTab('how');
                    setHowIndex(0);
                  }}
                >
                  Review 1 How
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {twinVis !== 'hidden' && (
        <section className={`ls-twin is-${twinVis}`} aria-label="Worked Twin (different numbers)">
          <div className="ls-twin-head">
            <span>Worked Twin · different numbers</span>
            {twinVis !== 'open' && (
              <button type="button" className="ls-link" aria-expanded={twinOpen} onClick={() => setTwinOpen((v) => !v)}>
                {twinOpen ? 'Hide twin' : 'Show worked twin'}
              </button>
            )}
          </div>
          {twinOpen ? (
            <>
              <p className="ls-twin-q">{lesson.twin.question}</p>
              <ol className="ls-twin-steps">
                {lesson.twin.byHand.map((s) => (
                  <li key={s.label}>
                    <span>{s.label}</span>
                    <code>{s.work}</code>
                    <b>{s.result}</b>
                  </li>
                ))}
              </ol>
              <p className="ls-twin-a">
                <strong>Answer:</strong> {lesson.twin.answer}
              </p>
              <p className="ls-twin-note">
                Different numbers from your check. The twin never counts as your answer.
              </p>
            </>
          ) : (
            <p className="ls-twin-q">
              {twinVis === 'folded'
                ? 'Same method, new numbers. Open it if you want a model before the check.'
                : 'The twin is faded in this mode. Open it to review the method.'}
            </p>
          )}
        </section>
      )}

      <section className="ls-sheet" aria-label="Lesson reference">
        <div className="ls-sheet-tabs" role="tablist" aria-label="Reference tabs">
          {INFO_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`ls-info-${t.id}`}
              className={`ls-sheet-tab${infoTab === t.id ? ' is-on' : ''}`}
              aria-selected={infoTab === t.id}
              aria-controls="ls-sheet-body"
              onClick={() => setInfoTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="ls-sheet-body" id="ls-sheet-body" role="tabpanel" aria-labelledby={`ls-info-${infoTab}`}>
          {infoTab === 'teach' && (
            <>
              <h3>What to check on the tape</h3>
              <p className="ls-sheet-sub">Confirm the rule, then answer the step before you press Forward.</p>
              <ul className="ls-rule-list">
                {lesson.tapeRule.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          )}
          {infoTab === 'tape' && (
            <>
              <h3>Tape rule</h3>
              <ul className="ls-rule-list">
                {lesson.tapeRule.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          )}
          {infoTab === 'cheat' && (
            <>
              <h3>Cheat sheet</h3>
              <dl className="ls-cheat">
                {lesson.cheat.map((row) => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>
                      {row.work} = <strong>{row.result}</strong>
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {infoTab === 'blueprint' && (
            <>
              <h3>Blueprint notes</h3>
              <ul className="ls-rule-list">
                {lesson.blueprint.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <p className="ls-source">{lesson.source}</p>
              {lesson.linkedDrill && (
                <button
                  type="button"
                  className="ls-btn ls-btn-accent"
                  onClick={() => onStartDrill(lesson.linkedDrill!, lesson.id)}
                >
                  {lesson.linkedDrill.label} →
                </button>
              )}
            </>
          )}
          <p className="ls-shoprule">
            <span aria-hidden="true">✓</span> <strong>Shop Rule:</strong> {lesson.shopRule}
          </p>
        </div>
      </section>

      <footer className="ls-nav">
        <button type="button" className="ls-nav-btn" onClick={handleBack}>
          ← Back
        </button>
        <button type="button" className="ls-skip" onClick={handleSkip}>
          Skip
        </button>
        <button
          type="button"
          className="ls-nav-btn ls-nav-next"
          disabled={!canForward}
          aria-disabled={!canForward}
          title={forwardHint}
          onClick={handleForward}
        >
          Forward →
        </button>
      </footer>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Lessons screen: topic list (from registry) or one lesson card       */
/* ------------------------------------------------------------------ */

export function LessonsScreen({
  mode,
  lessonId,
  onSelectLesson,
  onStartDrill,
  onLessonComplete,
}: LessonsScreenProps) {
  const selected = getLesson(lessonId);
  const modeLabel = modeConfig(mode).label;

  if (selected) {
    return (
      <div className="ls-screen">
        <div className="ls-phone-col">
          <div className="ls-phone-bar">
            <button type="button" className="ls-link" onClick={() => onSelectLesson(null)}>
              ← All lessons
            </button>
            <span className="ls-mode">
              Mode: {modeLabel} · twin {lessonTwinVisibility(mode)}
            </span>
          </div>
          <LessonCard
            key={selected.id}
            lesson={selected}
            mode={mode}
            onClose={() => onSelectLesson(null)}
            onStartDrill={onStartDrill}
            onComplete={onLessonComplete}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="ls-screen">
      <header className="ls-list-head">
        <p className="col-kicker">Lessons · phone-first · {modeLabel} mode</p>
        <h1 className="ls-list-title">Shop math lessons</h1>
        <p className="ls-list-sub">
          Five Whys and one How for each topic. Help fades with the mode: Learn, Guided, Practice, Challenge, Review.
          All numbers are made-up training values.
        </p>
      </header>

      <div className="ls-grid">
        {LESSONS.map((lesson) => (
          <button
            key={lesson.id}
            type="button"
            className="ls-card"
            aria-label={`Open lesson: ${lesson.title}`}
            onClick={() => onSelectLesson(lesson.id)}
          >
            <span className="ls-card-top">
              <span className="ls-tag">{lesson.tag}</span>
              <span className={`ls-status is-${lesson.status}`}>
                {lesson.status === 'unverified' ? 'UNVERIFIED · not scored' : 'Training · scored'}
              </span>
            </span>
            <span className="ls-card-title">{lesson.title}</span>
            <span className="ls-card-sub">{lesson.subtitle}</span>
            <span className="ls-card-chips">
              <span>
                <b>Datum</b>
                {lesson.chips.datum}
              </span>
              <span>
                <b>Piece</b>
                {lesson.chips.piece}
              </span>
              <span>
                <b>Material</b>
                {lesson.chips.material}
              </span>
            </span>
            <span className="ls-card-link">{lesson.linkedDrill ? lesson.linkedDrill.label : 'No scored drill'}</span>
          </button>
        ))}
      </div>

      <aside className="ls-unverified" role="note" aria-label="Unverified items are not scored">
        <strong>UNVERIFIED · not scored · no drills · does not gate progress</strong>
        <ul>
          {UNVERIFIED_ITEMS.map((item) => (
            <li key={item.id}>
              <b>{item.label}</b> — {item.note}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
