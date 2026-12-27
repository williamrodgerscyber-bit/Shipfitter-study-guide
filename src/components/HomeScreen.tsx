import { useMemo, useState } from 'react';
import { getTopic, isPlayable, searchTopics, type Topic } from '../utils/registry';
import type { PaperProgress, PaperStage } from '../utils/paperEngine';

export interface HomeScreenProps {
  resume: PaperProgress;
  onResume: () => void;
  onOpenTopic: (id: string) => void;
  onOpenOrient: (mode: 'classroom' | 'boat') => void;
  onOpenTest: () => void;
  onOpenPrint: () => void;
}

function stageName(stage: PaperStage): string {
  if (stage === 'twin') return 'Watch Twin';
  if (stage === 'guided') return 'Guided checklist';
  return 'Solo blank';
}

function resumeDetail(progress: PaperProgress): string {
  if (progress.stage === 'solo') {
    if (progress.step >= 4) return 'Solo blank · all 4 steps verified — start a new rep';
    return `Solo blank · Step ${Math.min(Math.max(progress.step, 0), 3) + 1} of 4 · no checklist`;
  }
  const step = Math.min(Math.max(progress.step, 0), 3) + 1;
  return `${stageName(progress.stage)} · Step ${step} of 4`;
}

function TopicCard({ topic, onOpen }: { topic: Topic; onOpen: (id: string) => void }) {
  const playable = isPlayable(topic);
  return (
    <button
      type="button"
      className="sf-topic"
      aria-label={`${topic.title}${playable ? ', playable' : ', UNVERIFIED, unscored'}`}
      data-scene={topic.scene_mode}
      data-scored={String(playable)}
      onClick={() => onOpen(topic.id)}
    >
      <span className="sf-topic-text">
        <span className="sf-topic-name">{topic.title}</span>
        <span className="sf-topic-desc">{topic.desc}</span>
      </span>
      <span className={`sf-tag ${playable ? 'sf-tag-play' : 'sf-tag-unv'}`}>{playable ? 'Playable' : 'UNVERIFIED'}</span>
      <span className="sf-arrow" aria-hidden="true">
        ›
      </span>
    </button>
  );
}

export function HomeScreen({
  resume,
  onResume,
  onOpenTopic,
  onOpenOrient,
  onOpenTest,
  onOpenPrint,
}: HomeScreenProps) {
  const [query, setQuery] = useState('');
  const hits = useMemo(() => searchTopics(query), [query]);
  const mathTopics = hits.filter((t) => t.group === 'math');
  const bpTopics = hits.filter((t) => t.group === 'bp');
  const q = query.trim();
  const countText = q ? `${hits.length} match${hits.length === 1 ? '' : 'es'} — tap one to start.` : '';
  const resumeTopic = getTopic(resume.topicId) ?? getTopic('dec-to-frac')!;
  const resumeLine = resumeDetail(resume);

  return (
    <div className="sf-home">
      <h1>Pick one skill. Start.</h1>
      <p className="sf-lede">
        Every skill is listed in plain words. Tap one and you go straight to the paper work — a worked twin first, then
        your turn.
      </p>

      <section className="sf-resume" aria-label="Resume">
        <div className="sf-kicker">Resume</div>
        <h2>{resumeTopic.title}</h2>
        <p>{resumeLine}</p>
        <button type="button" className="sf-big-btn" onClick={onResume}>
          <span>▶ Resume {resumeTopic.title}</span>
          <small>{resumeLine}</small>
        </button>
      </section>

      <section className="sf-search-box" aria-label="Search">
        <label htmlFor="sf-search-input">Search in your own words</label>
        <div className="sf-search-row">
          <input
            id="sf-search-input"
            type="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="Try: decimals into fractions"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button
            type="button"
            onClick={() => {
              setQuery('');
              document.getElementById('sf-search-input')?.focus();
            }}
          >
            Clear
          </button>
        </div>
        <p className="sf-search-hint">
          Examples: “decimals into fractions”, “reduce”, “ruler”, “frames”, “weld”.
        </p>
        <p className="sf-search-count" aria-live="polite">
          {countText}
        </p>
      </section>

      <div className="sf-map">
        <section className="sf-panel" aria-labelledby="sf-math-head">
          <h2 id="sf-math-head">Math</h2>
          <p className="sf-sub">Decimals and fractions, one operation at a time.</p>
          {mathTopics.length > 0 ? (
            mathTopics.map((topic) => <TopicCard key={topic.id} topic={topic} onOpen={onOpenTopic} />)
          ) : (
            <div className="sf-empty">No math skill matches those words.</div>
          )}
        </section>

        <section className="sf-panel" aria-labelledby="sf-bp-head">
          <h2 id="sf-bp-head">Blueprint &amp; book math</h2>
          <p className="sf-sub">
            These need the book / blueprint / instructor rule first. They are listed so you can find them — not scored,
            not taught as fact yet.
          </p>
          {bpTopics.length > 0 ? (
            bpTopics.map((topic) => <TopicCard key={topic.id} topic={topic} onOpen={onOpenTopic} />)
          ) : (
            <div className="sf-empty">No blueprint topic matches those words.</div>
          )}
        </section>
      </div>

      {q !== '' && hits.length === 0 && (
        <div className="sf-empty">
          Nothing matched those words. Try one word, like <strong>decimals</strong>, <strong>fractions</strong>,{' '}
          <strong>ruler</strong>, or <strong>frames</strong>.
        </div>
      )}

      <div className="sf-doors">
        <button type="button" className="sf-door" onClick={() => onOpenOrient('classroom')}>
          <strong>Boat / Classroom</strong>
          <span>Orient first: low frame numbers forward, high numbers aft.</span>
        </button>
        <button type="button" className="sf-door" onClick={onOpenTest}>
          <strong>Test</strong>
          <span>What you can test now, and what is still UNVERIFIED.</span>
        </button>
        <button type="button" className="sf-door" onClick={onOpenPrint}>
          <strong>One-page sheet</strong>
          <span>One clean page to screenshot or save.</span>
        </button>
      </div>

      <footer className="sf-footer">
        Green “Playable” = twin + your turn, checked on this page. Amber “UNVERIFIED” = findable, but unscored until the
        book / blueprint / instructor rule is in hand.
      </footer>
    </div>
  );
}
