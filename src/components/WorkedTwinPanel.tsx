import type { WorkedTwin } from '../types/tutor';

export interface WorkedTwinPanelProps {
  twin: WorkedTwin;
  /** Faded = collapsed by default (Guided and Review). Learn shows it open. */
  faded: boolean;
  open: boolean;
  onToggle: () => void;
}

/**
 * Worked Twin (different numbers, same shop rule).
 * In Learn it is unlocked and open before the learner's first guess.
 * The calculator keys and the by-hand method are both visible.
 */
export function WorkedTwinPanel({ twin, faded, open, onToggle }: WorkedTwinPanelProps) {
  if (!open) {
    return (
      <section className="twin-panel is-faded" aria-label="Worked Twin (faded)">
        <div className="twin-head">
          <span className="twin-kicker">Worked Twin · different numbers · {faded ? 'faded' : 'ready'}</span>
          <button type="button" className="btn-link" aria-expanded={false} onClick={onToggle}>
            Show worked twin
          </button>
        </div>
        <p className="twin-question">Same shop rule, new numbers. Open it if you want a model before you try the drill.</p>
      </section>
    );
  }

  return (
    <section className="twin-panel" aria-label="Worked Twin (different numbers)">
      <div className="twin-head">
        <span className="twin-kicker">Worked Twin · different numbers</span>
        {faded && (
          <button type="button" className="btn-link" aria-expanded={true} onClick={onToggle}>
            Hide worked twin
          </button>
        )}
      </div>
      <p className="twin-question">{twin.question}</p>

      <div className="twin-cols">
        <div className="twin-col">
          <h5>By hand</h5>
          <ol className="twin-steps">
            {twin.byHand.map((s) => (
              <li key={s.label}>
                <span className="twin-step-label">{s.label}</span>
                <code>{s.work}</code>
                <span className="twin-step-result">{s.result}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="twin-col">
          <h5>On the calculator</h5>
          <ol className="twin-steps">
            {twin.calculator.map((s) => (
              <li key={s.label}>
                <span className="twin-step-label">{s.label}</span>
                <code>{s.work}</code>
                <span className="twin-step-result">{s.result}</span>
              </li>
            ))}
          </ol>
          <p className="twin-answer">
            <strong>Answer:</strong> {twin.answer}
          </p>
        </div>
      </div>
      <p className="twin-note">
        These numbers are different from your drill. Use the same rule on your drill. The Worked Twin never counts
        as your answer.
      </p>
    </section>
  );
}
