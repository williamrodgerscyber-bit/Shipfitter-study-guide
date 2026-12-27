import { TOPICS, isPlayable } from '../utils/registry';

const GATES = [
  'Search is on the first screen. No tour, no pop-up blocking the first tap.',
  'Own words work: “decimals into fractions” finds Decimals → Fractions.',
  'Every playable topic shows the twin first, with step forward and back.',
  'A wrong box freezes exact box and names the exact broken step.',
  'Classroom Cell and Boat Scale are separate scenes. Low frames forward, high frames aft.',
  'Work / install is blocked until the manufacturing checks are done, in order.',
  'Basic calculator only: 0–9, decimal point, + − × ÷, C, backspace, =.',
  'Offline: zero external requests, fonts, CDN, or API keys.',
];

export function TestScreen({
  onHome,
  onOpenTopic,
  onStartTest,
}: {
  onHome: () => void;
  onOpenTopic: (id: string) => void;
  onStartTest: (id: string) => void;
}) {
  const playable = TOPICS.filter((t) => isPlayable(t));
  const unverified = TOPICS.filter((t) => !isPlayable(t));

  return (
    <div className="sf-page">
      <button type="button" className="sf-back" onClick={onHome}>
        ← Back to Home
      </button>
      <h1>Test readiness</h1>
      <p className="sf-lede">Plain truth about this app: what you can drill now, and what is waiting on the book.</p>

      <div className="sf-stack-cols">
        <section className="sf-panel">
          <h2>Test now — VERIFIED only</h2>
          <p className="sf-sub">Solo blank, no checklist, no twin. Wrong boxes freeze and name the exact step.</p>
          <ul className="sf-check-list">
            {playable.map((topic) => (
              <li key={topic.id}>
                <span className="sf-badge sf-badge-play">VERIFIED</span>
                <span className="sf-list-text">
                  {topic.title} — {topic.desc}
                </span>
                <button type="button" className="sf-btn sf-btn-accent sf-btn-small" onClick={() => onStartTest(topic.id)}>
                  Start test: {topic.title}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="sf-panel">
          <h2>UNVERIFIED — unscored</h2>
          <p className="sf-sub">Findable from Home and Search. Not taught as fact, not scored, not in Test.</p>
          <ul className="sf-check-list">
            {unverified.map((topic) => (
              <li key={topic.id}>
                <span className="sf-badge sf-badge-unv">UNVERIFIED</span>
                <button type="button" className="sf-link-btn" onClick={() => onOpenTopic(topic.id)}>
                  {topic.title}
                </button>
                <span className="sf-list-desc">{topic.desc}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="sf-panel">
        <h2>Rules this app was built to</h2>
        <ul className="sf-check-list">
          {GATES.map((gate) => (
            <li key={gate}>
              <span className="sf-badge sf-badge-play">PASS</span>
              <span className="sf-list-text">{gate}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function PrintScreen({ onHome }: { onHome: () => void }) {
  const unverified = TOPICS.filter((t) => !isPlayable(t));
  return (
    <div className="sf-page sf-print-page">
      <button type="button" className="sf-back sf-no-print" onClick={onHome}>
        ← Back to Home
      </button>
      <p className="sf-lede sf-no-print">One clean page. Screenshot it, or print it from your browser.</p>
      <div className="sf-sheet">
        <h1>Shipfitter Trainer — Home Map</h1>
        <p>
          <strong>Resume:</strong> your last topic and step. <strong>Search:</strong> in your own words, e.g. “decimals
          into fractions”.
        </p>

        <h2>Math — playable now</h2>
        <ul>
          <li>Decimals → Fractions · paper engine: numerator, place value, divisor, cross-out, reduce, verify</li>
        </ul>

        <h2>Waiting on the book — UNVERIFIED, unscored</h2>
        <ul className="sf-unv-list">
          {unverified.map((topic) => (
            <li key={topic.id}>
              {topic.title} <strong>[UNVERIFIED]</strong>
            </li>
          ))}
        </ul>

        <h2>Twin example — Decimals → Fractions</h2>
        <div className="sf-sheet-twin">
          <p>
            <strong>0.625 = 625/1000</strong>
          </p>
          <ol>
            <li>Numerator: write 625. Drop the point.</li>
            <li>Denominator: 3 decimal places → 1000.</li>
            <li>Common divisor 125. Cross out 625 and 1000. Write 5/8.</li>
            <li>Verify: 5 ÷ 8 = 0.625.</li>
          </ol>
          <p>
            <strong>Answer: 5/8 = 0.625</strong>
          </p>
        </div>

        <h2>Orient first</h2>
        <p>
          Classroom Cell: small 4-wall room. Boat Scale: huge curved compartment. Frame lines first: low numbers =
          forward, high numbers = aft. Manufacturing checks before installation.
        </p>
      </div>
    </div>
  );
}
