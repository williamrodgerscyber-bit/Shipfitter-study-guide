import { useEffect, useState, type FormEvent } from 'react';
import type { ProblemSpec } from './types/tutor';
import { AtomicTutor } from './components/AtomicTutor';
import { PRESET_PROBLEMS, buildCustomFrameProblem, type CustomDrillForm } from './utils/problems';
import { generateAtomicSteps, isJitAvailable } from './services/jitTutor';

const TAB_NAMES: Record<string, string> = {
  'blueprint-fwd': 'FR 64 → 71',
  'compartment-aft': 'FR 52 → 47',
  'blueprint-fraction': 'FR 40 → 46',
};

interface ActiveProblem {
  problem: ProblemSpec;
  nonce: number;
}

export default function App() {
  const [active, setActive] = useState<ActiveProblem>({ problem: PRESET_PROBLEMS[0], nonce: 0 });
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

  useEffect(() => {
    let alive = true;
    void isJitAvailable().then((ok) => {
      if (alive) setJitAvailable(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const chooseProblem = (problem: ProblemSpec) => {
    setNotice(null);
    setActive((prev) => ({ problem, nonce: prev.nonce + 1 }));
  };

  const activeIsPreset = PRESET_PROBLEMS.some((p) => p.id === active.problem.id);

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
          {PRESET_PROBLEMS.map((problem) => (
            <button
              key={problem.id}
              type="button"
              className="drill-tab"
              aria-pressed={active.problem.id === problem.id}
              onClick={() => chooseProblem(problem)}
            >
              <span className="drill-tab-tag">{problem.tag}</span>
              {TAB_NAMES[problem.id] ?? problem.title}
            </button>
          ))}
          {!activeIsPreset && (
            <span className="drill-tab is-current" aria-current="true">
              <span className="drill-tab-tag">{active.problem.aiAuthored ? 'AI' : 'Custom'}</span>
              FR {active.problem.datumFrame} → {active.problem.targetFrame}
            </span>
          )}
          <button type="button" className="drill-tab drill-tab-new" onClick={() => setDrillOpen(true)}>
            + New drill
          </button>
        </nav>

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
        <AtomicTutor key={`${active.problem.id}:${active.nonce}`} problem={active.problem} jitAvailable={jitAvailable} />
      </main>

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
