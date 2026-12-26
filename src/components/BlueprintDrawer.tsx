import { useState } from 'react';
import type { ProblemSpec } from '../types/tutor';
import { directionOf } from '../utils/problems';

export interface BlueprintDrawerProps {
  open: boolean;
  problem: ProblemSpec;
  onClose: () => void;
}

type DrawerTab = 'mfg' | 'epl' | 'jsi' | 'install';

const TABS: Array<{ id: DrawerTab; label: string }> = [
  { id: 'mfg', label: 'Manufacturing' },
  { id: 'epl', label: 'EPL' },
  { id: 'jsi', label: 'JSI' },
  { id: 'install', label: 'Installation' },
];

/**
 * Blueprint drawer: Manufacturing, EPL, JSI, Installation.
 * Closing returns to the same step. It never shows the answer.
 */
export function BlueprintDrawer({ open, problem, onClose }: BlueprintDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('mfg');
  if (!open) return null;

  const direction = directionOf(problem.datumFrame, problem.targetFrame, problem.forwardIsIncreasing);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <header className="modal-head">
          <h2 id="drawer-title">Blueprint drawer</h2>
          <button type="button" className="modal-close" aria-label="Close Blueprint drawer" onClick={onClose}>
            ×
          </button>
        </header>

        <div className="drawer-tabs" role="tablist" aria-label="Blueprint drawer tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`drawer-tab-${t.id}`}
              className="drawer-tab"
              aria-selected={tab === t.id}
              aria-controls="drawer-body"
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="drawer-body" id="drawer-body" role="tabpanel" aria-labelledby={`drawer-tab-${tab}`}>
          {tab === 'mfg' && (
            <>
              <h3>Manufacturing</h3>
              <p>Build the pieces one at a time. Measure the piece, then mark its identity before your instructor checks it.</p>
              <ul>
                <li>Piece number and reference</li>
                <li>Material: steel or HSS</li>
                <li>Weld symbol and arrow</li>
              </ul>
              <p>Identity labels are a multiple-choice check. They can be wrong. Your instructor checks every piece.</p>
              <p className="drawer-given">
                Training data: datum FR {problem.datumFrame} · target FR {problem.targetFrame} · chart spacing{' '}
                {problem.spacingChartValue}
              </p>
            </>
          )}
          {tab === 'epl' && (
            <>
              <h3>EPL (equipment piece list)</h3>
              <p>Find the piece by frame number and reference. The EPL lists the piece; it does not give the layout length.</p>
              <ul>
                <li>Search frame: FR {problem.targetFrame}</li>
                <li>Find the reference that matches the piece</li>
                <li>Check the piece number on the steel before you mark it</li>
              </ul>
              <p className="drawer-given">Training data only. Made-up numbers.</p>
            </>
          )}
          {tab === 'jsi' && (
            <>
              <h3>JSI (job sequence instruction)</h3>
              <p>Follow the step order. Manufacturing steps come before installation steps.</p>
              <ol>
                {problem.steps.map((s) => (
                  <li key={s.stepNumber}>{s.title}</li>
                ))}
              </ol>
              <p className="drawer-given">The JSI lists the order, not the answers.</p>
            </>
          )}
          {tab === 'install' && (
            <>
              <h3>Installation</h3>
              <p>Install only after the piece is manufactured and checked.</p>
              <ol>
                <li>
                  Orient: {problem.forwardIsIncreasing ? 'higher FR = FWD' : 'lower FR = FWD (real-boat view)'}. FR{' '}
                  {problem.targetFrame} is {direction} of datum FR {problem.datumFrame}.
                </li>
                <li>Draw the level cross yourself. No ghost and no target are shown in Work mode.</li>
                <li>Fit the manufactured piece and check it against the datum.</li>
              </ol>
              <p className="drawer-given">Marking: {problem.visual === 'boat' ? 'real steel uses a paint pen.' : 'classroom wood uses masking tape.'} Soapstone or chalk only where the book says.</p>
            </>
          )}
        </div>

        <footer className="drawer-foot">
          <p>The drawer never shows the answer. Close it to return to your step.</p>
          <button type="button" className="btn btn-accent" onClick={onClose}>
            Back to step
          </button>
        </footer>
      </section>
    </div>
  );
}
