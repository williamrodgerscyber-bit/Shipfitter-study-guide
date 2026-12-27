import { useState } from 'react';
import { TOPICS } from '../utils/registry';

const GATED_TOPIC_TITLES = TOPICS.filter((topic) => topic.install_gate).map((topic) => topic.title);

const GATE = [
  'First manufacturing check — piece examined and measured. (Detail UNVERIFIED, unscored.)',
  'Second manufacturing check — piece marked so the next person knows what it is and where it goes. (Detail UNVERIFIED, unscored.)',
  'Third manufacturing check — marks checked against the blueprint / packet before install. (Detail UNVERIFIED, unscored.)',
];

const CLOSED_MSG =
  'Finish the three manufacturing checks above, in order, to open the gate. The install detail itself is UNVERIFIED and unscored.';
const OPEN_MSG =
  'Gate open: manufacturing checks done, in order. The install detail itself is UNVERIFIED and unscored — orient by frame lines first (low forward, high aft).';

export function OrientScreen({
  initialMode,
  onHome,
}: {
  initialMode: 'classroom' | 'boat';
  onHome: () => void;
}) {
  const [mode, setMode] = useState<'classroom' | 'boat'>(initialMode);
  const [gateDone, setGateDone] = useState<boolean[]>([false, false, false]);
  const [gateMsg, setGateMsg] = useState(CLOSED_MSG);
  const [workMsg, setWorkMsg] = useState<string | null>(null);
  const open = gateDone.every(Boolean);

  const toggleGate = (index: number) => {
    setWorkMsg(null);
    if (!gateDone[index] && index > 0 && !gateDone[index - 1]) {
      setGateMsg(`Order matters: finish check ${index} before check ${index + 1}. Manufacturing first, installation after.`);
      return;
    }
    const next = [...gateDone];
    next[index] = !next[index];
    if (!next[index]) {
      for (let j = index + 1; j < 3; j += 1) next[j] = false;
    }
    setGateDone(next);
    setGateMsg(next.every(Boolean) ? OPEN_MSG : CLOSED_MSG);
  };

  return (
    <div className="sf-page">
      <button type="button" className="sf-back" onClick={onHome}>
        ← Back to Home
      </button>
      <h1>Orient first</h1>
      <p className="sf-lede">Two different places. They are not the same size, and they do not share a scale.</p>

      <div className="sf-seg" role="group" aria-label="Choose place">
        <button type="button" aria-pressed={mode === 'classroom'} onClick={() => setMode('classroom')}>
          Classroom Cell
        </button>
        <button type="button" aria-pressed={mode === 'boat'} onClick={() => setMode('boat')}>
          Boat Scale
        </button>
      </div>

      {mode === 'classroom' ? (
        <div className="sf-scene" id="sf-scene-classroom" data-scene-mode="CLASSROOM_CELL">
          <svg
            viewBox="0 0 640 360"
            role="img"
            aria-label="Classroom cell: a small four-wall room, whole cell visible. Low frame numbers at the forward end, high frame numbers at the aft end."
          >
            <rect x="70" y="60" width="500" height="240" fill="#0b1d33" stroke="#38d6f5" strokeWidth="3" />
            <line x1="70" y1="60" x2="140" y2="120" stroke="#1e3a5c" strokeWidth="3" />
            <line x1="570" y1="60" x2="500" y2="120" stroke="#1e3a5c" strokeWidth="3" />
            <line x1="70" y1="300" x2="140" y2="240" stroke="#1e3a5c" strokeWidth="3" />
            <line x1="570" y1="300" x2="500" y2="240" stroke="#1e3a5c" strokeWidth="3" />
            <rect x="140" y="120" width="360" height="120" fill="none" stroke="#1e3a5c" strokeWidth="3" />
            <line x1="220" y1="60" x2="220" y2="300" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
            <line x1="320" y1="60" x2="320" y2="300" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
            <line x1="420" y1="60" x2="420" y2="300" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
            <circle cx="320" cy="180" r="13" fill="#ffb020" />
            <text x="320" y="205" fill="#f2f7ff" fontSize="17" fontWeight="700" textAnchor="middle">
              your piece
            </text>
            <text x="70" y="26" fill="#35d99a" fontSize="19" fontWeight="800">
              ← FORWARD
            </text>
            <text x="70" y="50" fill="#35d99a" fontSize="16" fontWeight="700">
              low frame numbers
            </text>
            <text x="570" y="26" fill="#ffb020" fontSize="19" fontWeight="800" textAnchor="end">
              AFT →
            </text>
            <text x="570" y="50" fill="#ffb020" fontSize="16" fontWeight="700" textAnchor="end">
              high frame numbers
            </text>
            <text x="320" y="335" fill="#a9c2dd" fontSize="17" textAnchor="middle">
              Small 4-wall cell — you can see the whole thing
            </text>
          </svg>
          <p className="sf-scene-note">
            <strong>Classroom Cell:</strong> small, four walls, whole cell visible at once. First action: find the frame
            lines. <strong>Low numbers = forward (bow side). High numbers = aft (stern side).</strong> Then port /
            starboard. Then your piece.
          </p>
        </div>
      ) : (
        <div className="sf-scene" id="sf-scene-boat" data-scene-mode="BOAT_ORIENT">
          <svg
            viewBox="0 0 640 360"
            role="img"
            aria-label="Boat scale: a huge curved compartment. Only the local bulkhead near you is visible; the rest runs beyond the screen. Low frame numbers forward, high frame numbers aft."
          >
            <path d="M -80 330 Q 320 -160 720 330" fill="none" stroke="#38d6f5" strokeWidth="5" />
            <path d="M -80 290 Q 320 -110 720 290" fill="none" stroke="#1e3a5c" strokeWidth="3" />
            <line x1="320" y1="38" x2="320" y2="330" stroke="#ffb020" strokeWidth="6" />
            <line x1="150" y1="96" x2="150" y2="330" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
            <line x1="490" y1="96" x2="490" y2="330" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
            <rect x="288" y="238" width="64" height="44" fill="#ffb020" rx="4" />
            <text x="320" y="310" fill="#f2f7ff" fontSize="17" fontWeight="700" textAnchor="middle">
              your piece (small, local work)
            </text>
            <text x="320" y="26" fill="#ffb020" fontSize="19" fontWeight="800" textAnchor="middle">
              local bulkhead
            </text>
            <text x="24" y="60" fill="#35d99a" fontSize="19" fontWeight="800">
              ← FORWARD · low frames
            </text>
            <text x="616" y="60" fill="#ffb020" fontSize="19" fontWeight="800" textAnchor="end">
              AFT · high frames →
            </text>
            <text x="320" y="350" fill="#a9c2dd" fontSize="17" textAnchor="middle">
              Huge curved compartment — the rest runs beyond the screen
            </text>
          </svg>
          <p className="sf-scene-note">
            <strong>Boat Scale:</strong> huge curved compartment. You see your local bulkhead; the rest is beyond the
            screen. Same first action: frame lines first — <strong>low = forward, high = aft</strong> — then port /
            starboard, then your piece. Exact boat dimensions are <strong>UNVERIFIED</strong> here, so none are shown.
          </p>
        </div>
      )}

      <h2 className="sf-orient-h2">Manufacturing before installation</h2>
      <p className="sf-lede">
        Orient is always open. Work / install stays blocked until the manufacturing checks are done, in order.
      </p>
      <p className="sf-sub sf-gate-topics">
        The gate applies to these UNVERIFIED blueprint topics: {GATED_TOPIC_TITLES.join(', ')}. They stay unscored.
      </p>
      <div className="sf-gate-steps">
        {GATE.map((text, index) => (
          <button
            key={text}
            type="button"
            className="sf-gate-step"
            aria-pressed={gateDone[index]}
            onClick={() => toggleGate(index)}
          >
            <span className="sf-gate-box" aria-hidden="true">
              {gateDone[index] ? '✓' : ''}
            </span>
            <span>{text}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="sf-work-btn"
        disabled={!open}
        aria-disabled={!open}
        onClick={() =>
          setWorkMsg(
            'Orient first: low frame numbers forward, high numbers aft, then port / starboard, then your piece. Install procedure detail is UNVERIFIED here, so this prototype stops at the gate instead of inventing steps.',
          )
        }
      >
        {open ? 'Work / install — gate open' : 'Work / install — blocked'}
      </button>
      <p className="sf-gate-msg" aria-live="polite">
        {gateMsg}
      </p>
      {workMsg && (
        <p className="sf-gate-msg is-work" role="status">
          {workMsg}
        </p>
      )}
    </div>
  );
}
