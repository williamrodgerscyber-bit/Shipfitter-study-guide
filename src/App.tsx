import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { PracticeMode, ProblemSpec, StoredMistake } from './types/tutor';
import { AtomicTutor } from './components/AtomicTutor';
import { LessonsScreen } from './components/LessonCard';
import {
  PRESET_PROBLEMS,
  buildCustomFrameProblem,
  buildDecimalFractionProblem,
  type CustomDrillForm,
} from './utils/problems';
import { generateAtomicSteps, isJitAvailable } from './services/jitTutor';
import type { LessonDrillLink } from './utils/lessons';
import {
  MODES,
  decimalFractionFromQuery,
  loadSaved,
  saveState,
  searchWorkbench,
  type SearchResult,
} from './utils/workbench';

const TAB_NAMES: Record<string, string> = {
  'blueprint-fwd': 'FR 64 → 71',
  'compartment-aft': 'FR 52 → 47',
  'blueprint-fraction': 'FR 40 → 46',
  'boat-orient': 'Boat FR 26 → 18',
};

interface ActiveProblem {
  problem: ProblemSpec;
  nonce: number;
}

type CardResult = Extract<SearchResult, { kind: 'card' }>;

export default function App() {
  const [saved] = useState(() => loadSaved());
  const [active, setActive] = useState<ActiveProblem>(() => ({
    problem: PRESET_PROBLEMS.find((p) => p.id === saved.lastProblemId) ?? PRESET_PROBLEMS[0],
    nonce: 0,
  }));
  const [mode, setMode] = useState<PracticeMode>(saved.mode);
  const [xp, setXp] = useState(saved.xp);
  const [stars, setStars] = useState<Record<string, number>>(saved.stars);
  const [mistakeLog, setMistakeLog] = useState<StoredMistake[]>(saved.mistakes);
  const [jitAvailable, setJitAvailable] = useState<boolean | null>(null);
  const [drillOpen, setDrillOpen] = useState(false);
  const [form, setForm] = useState<CustomDrillForm>({
    datumFrame: '30',
    targetFrame: '36',
    spacingText: `4' 0"`,
    visual: 'blueprint',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [searchFocus, setSearchFocus] = useState(false);
  const [card, setCard] = useState<CardResult | null>(null);
  const [view, setView] = useState<'workbench' | 'lessons'>('workbench');
  const [lessonId, setLessonId] = useState<string | null>(saved.lastLessonId);

  const results = useMemo(() => searchWorkbench(query), [query]);

  useEffect(() => {
    let alive = true;
    void isJitAvailable().then((ok) => {
      if (alive) setJitAvailable(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const presetId = PRESET_PROBLEMS.some((p) => p.id === active.problem.id) ? active.problem.id : null;
    saveState({ xp, stars, mode, mistakes: mistakeLog, lastProblemId: presetId, lastLessonId: lessonId });
  }, [xp, stars, mode, mistakeLog, active.problem.id, lessonId]);

  const chooseProblem = (problem: ProblemSpec) => {
    setNotice(null);
    setActive((prev) => ({ problem, nonce: prev.nonce + 1 }));
  };

  const chooseById = (problemId: string) => {
    const preset = PRESET_PROBLEMS.find((p) => p.id === problemId);
    if (preset) {
      chooseProblem(preset);
    } else {
      setNotice('That saved miss came from a custom drill. Use + New drill to build it again.');
    }
  };

  const pickResult = (result: SearchResult) => {
    setSearchFocus(false);
    setQuery('');
    if (result.kind === 'decimal') {
      const problem = buildDecimalFractionProblem(result.decimal, result.ticks);
      if (problem) {
        setView('workbench');
        chooseProblem(problem);
      }
      return;
    }
    if (result.kind === 'lesson') {
      setLessonId(result.lessonId);
      setView('lessons');
      return;
    }
    if (result.kind === 'drill') {
      setView('workbench');
      chooseById(result.problemId);
      return;
    }
    if (result.kind === 'new') {
      setDrillOpen(true);
      return;
    }
    setCard(result);
  };

  const handleDrillComplete = (info: { problemId: string; stars: number; xp: number; mistakes: number }) => {
    setXp((value) => value + info.xp);
    setStars((prev) => ({ ...prev, [info.problemId]: Math.max(prev[info.problemId] ?? 0, info.stars) }));
    setNotice(`Drill complete: ★ ${info.stars} · +${info.xp} XP. Saved in this browser.`);
  };

  const handleLessonComplete = (info: { lessonId: string; stars: number; xp: number; mistakes: number }) => {
    const key = `lesson:${info.lessonId}`;
    setXp((value) => value + info.xp);
    setStars((prev) => ({ ...prev, [key]: Math.max(prev[key] ?? 0, info.stars) }));
    setNotice(`Lesson passed: ★ ${info.stars} · +${info.xp} XP. Saved in this browser.`);
  };

  const handleStartLessonDrill = (link: LessonDrillLink, id: string) => {
    setLessonId(id);
    setView('workbench');
    if (link.kind === 'preset') {
      chooseById(link.id);
      return;
    }
    const dec = decimalFractionFromQuery(link.id);
    const problem = dec ? buildDecimalFractionProblem(dec.decimal, dec.ticks) : null;
    if (problem) {
      chooseProblem(problem);
    } else {
      setNotice(`The value ${link.id} is not an exact 32nd, so no scored drill was built.`);
    }
  };

  const activeIsPreset = PRESET_PROBLEMS.some((p) => p.id === active.problem.id);
  const bestStars = stars[active.problem.id] ?? 0;

  const submitCustom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (generating) return;
    setFormError(null);
    const built = buildCustomFrameProblem(form);
    if (!built.ok) {
      setFormError(built.error);
      return;
    }

    setGenerating(true);
    let finalProblem = built.problem;
    let aiUsed = false;
    if (jitAvailable !== false) {
      try {
        const aiSteps = await generateAtomicSteps(built.problem);
        if (aiSteps) {
          finalProblem = { ...built.problem, steps: aiSteps, aiAuthored: true };
          aiUsed = true;
        }
      } catch {
        // Keep the deterministic steps.
      }
    }
    setGenerating(false);
    setDrillOpen(false);
    setNotice(
      aiUsed
        ? 'AI wording generated. Every number was checked against the shop-math step plan.'
        : 'Drill built with the deterministic tutor. AI wording was not available, so the standard steps are used.',
    );
    setActive((prev) => ({ problem: finalProblem, nonce: prev.nonce + 1 }));
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            SF
          </span>
          <span className="brand-text">
            Shipfitter <span className="brand-accent">Trainer</span>
            <span className="brand-sub">Workbench</span>
          </span>
        </div>

        <nav className="drill-tabs" aria-label="Choose a training drill">
          <button
            type="button"
            className="drill-tab lessons-tab"
            aria-pressed={view === 'lessons'}
            onClick={() => setView('lessons')}
          >
            <span className="drill-tab-tag">5 Whys</span>
            Lessons
          </button>
          {PRESET_PROBLEMS.map((problem) => (
            <button
              key={problem.id}
              type="button"
              className="drill-tab"
              aria-pressed={view === 'workbench' && active.problem.id === problem.id}
              onClick={() => {
                setView('workbench');
                chooseProblem(problem);
              }}
            >
              <span className="drill-tab-tag">{problem.tag}</span>
              {TAB_NAMES[problem.id] ?? problem.title}
            </button>
          ))}
          {view === 'workbench' && !activeIsPreset && (
            <span className="drill-tab is-current" aria-current="true">
              <span className="drill-tab-tag">{active.problem.aiAuthored ? 'AI' : 'Custom'}</span>
              {active.problem.datumFrame === 0 && active.problem.targetFrame === 0
                ? active.problem.title
                : `FR ${active.problem.datumFrame} → ${active.problem.targetFrame}`}
            </span>
          )}
          <button
            type="button"
            className="drill-tab drill-tab-new"
            onClick={() => {
              setView('workbench');
              setDrillOpen(true);
            }}
          >
            + New drill
          </button>
        </nav>

        <div
          className="topbar-search"
          onFocus={() => setSearchFocus(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setSearchFocus(false);
          }}
        >
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              if (results[0]) pickResult(results[0]);
            }}
          >
            <label htmlFor="wb-search" className="sr-only">
              Search drills, fractions and topics in your own words
            </label>
            <input
              id="wb-search"
              className="search-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="Search: .375, tape, AFT, torch…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchFocus(true);
              }}
            />
          </form>
          {searchFocus && (
            <div className="search-results" aria-label="Search results">
              {results.length === 0 && (
                <p className="search-empty">
                  No match. Try “frame”, “tape”, “boat”, “torch”, or a decimal like .375.
                </p>
              )}
              {results.map((result) => (
                <button
                  key={`${result.kind}-${result.id}`}
                  type="button"
                  className={`search-result${result.kind === 'card' && result.flagged ? ' is-flagged' : ''}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pickResult(result)}
                >
                  <span className="search-result-kind">
                    {result.kind === 'decimal'
                      ? 'Fraction · one tap'
                      : result.kind === 'lesson'
                        ? 'Lesson · one tap'
                        : result.kind === 'drill'
                        ? 'Drill · one tap'
                        : result.kind === 'new'
                          ? 'Build'
                          : result.flagged
                            ? 'UNVERIFIED · not scored'
                            : 'Topic'}
                  </span>
                  <span className="search-title">{result.title}</span>
                  <span className="search-sub">{result.subtitle}</span>
                </button>
              ))}
              <p className="search-hint">
                Decimals become fractions in one tap. One-tap drill results start the drill at once.
              </p>
            </div>
          )}
        </div>

        <label className="mode-select-wrap">
          <span className="sr-only">Practice mode</span>
          <select
            className="mode-select"
            value={mode}
            title={MODES.find((m) => m.id === mode)?.desc}
            onChange={(event) => setMode(event.target.value as PracticeMode)}
          >
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>

        <div className="topbar-xp" title="Stars and XP are saved in this browser.">
          <span aria-label={`Best stars for this drill: ${bestStars} of 3`}>★ {bestStars}</span>
          <span aria-label={`Total XP: ${xp}`}>{xp} XP</span>
        </div>

        <div className="topbar-status" title="The JIT tutor uses GEMINI_API_KEY on the server. Offline, a local coach answers.">
          <span className={`jit-dot${jitAvailable === true ? ' is-on' : ''}`} aria-hidden="true" />
          <span>{jitAvailable === null ? 'Checking AI…' : jitAvailable ? 'JIT tutor ready' : 'AI offline'}</span>
        </div>
      </header>

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button type="button" className="notice-x" aria-label="Dismiss notice" onClick={() => setNotice(null)}>
            ×
          </button>
        </div>
      )}

      <main className="workbench-main">
        {view === 'lessons' ? (
          <LessonsScreen
            mode={mode}
            lessonId={lessonId}
            onSelectLesson={(id) => setLessonId(id)}
            onStartDrill={handleStartLessonDrill}
            onLessonComplete={handleLessonComplete}
          />
        ) : (
          <AtomicTutor
            key={`${active.problem.id}:${active.nonce}`}
            problem={active.problem}
            jitAvailable={jitAvailable}
            mode={mode}
            reviewMistakes={mistakeLog}
            onChooseProblem={chooseById}
            onDrillComplete={handleDrillComplete}
            onMistakeLogged={(record) => setMistakeLog((prev) => [...prev, record].slice(-50))}
          />
        )}
      </main>

      {card && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setCard(null);
          }}
        >
          <section className={`modal card-modal${card.flagged ? ' is-flagged' : ''}`} role="dialog" aria-modal="true" aria-labelledby="topic-card-title">
            <header className="modal-head">
              <h2 id="topic-card-title">{card.title}</h2>
              <button type="button" className="modal-close" aria-label="Close topic card" onClick={() => setCard(null)}>
                ×
              </button>
            </header>
            <p className="modal-sub">{card.subtitle}</p>
            {card.body.map((line) => (
              <p key={line} className="card-modal-line">
                {line}
              </p>
            ))}
            <div className="modal-actions">
              <button type="button" className="btn btn-accent" onClick={() => setCard(null)}>
                Back to workbench
              </button>
            </div>
          </section>
        </div>
      )}

      {drillOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !generating) setDrillOpen(false);
          }}
        >
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="new-drill-title">
            <header className="modal-head">
              <h2 id="new-drill-title">New training drill</h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Close new drill form"
                disabled={generating}
                onClick={() => setDrillOpen(false)}
              >
                ×
              </button>
            </header>
            <p className="modal-sub">
              Shop math sets every target value. With AI online, the Master Shipfitter rewrites the step wording, and
              the app checks every number against the step plan before it shows the drill.
            </p>
            <form className="modal-form" onSubmit={submitCustom}>
              <div className="field-row">
                <label className="field">
                  Datum frame
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.datumFrame}
                    onChange={(event) => setForm({ ...form, datumFrame: event.target.value })}
                  />
                </label>
                <label className="field">
                  Target frame
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.targetFrame}
                    onChange={(event) => setForm({ ...form, targetFrame: event.target.value })}
                  />
                </label>
              </div>
              <label className="field">
                Spacing (one frame space)
                <input
                  type="text"
                  placeholder={`4' 0" or 46 1/2"`}
                  value={form.spacingText}
                  onChange={(event) => setForm({ ...form, spacingText: event.target.value })}
                />
              </label>
              <fieldset className="modal-visual">
                <legend>View</legend>
                <label className="radio">
                  <input
                    type="radio"
                    name="drill-visual"
                    checked={form.visual === 'blueprint'}
                    onChange={() => setForm({ ...form, visual: 'blueprint' })}
                  />
                  Blueprint
                </label>
                <label className="radio">
                  <input
                    type="radio"
                    name="drill-visual"
                    checked={form.visual === 'compartment'}
                    onChange={() => setForm({ ...form, visual: 'compartment' })}
                  />
                  3D compartment
                </label>
              </fieldset>
              <p className="modal-note">
                Frame numbers increase FWD on every training drawing. Use up to 12 frame spaces. Made-up practice numbers
                only.
              </p>
              {formError && (
                <p className="modal-error" role="alert">
                  {formError}
                </p>
              )}
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" disabled={generating} onClick={() => setDrillOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-accent" disabled={generating}>
                  {generating ? 'Building steps…' : jitAvailable === false ? 'Build drill' : 'Build drill with AI wording'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
