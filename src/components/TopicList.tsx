import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Lock, Search, ShieldCheck } from 'lucide-react';
import topicsData from '../data/topics.json';
import { getDoor } from '../engine/registry';

type Topic = {
  id: string;
  title: string;
  group: string;
  source_status: string;
  scored: boolean;
  note: string;
  registry_id?: string;
};
type TopicGroup = { id: string; title: string; topics: Topic[] };
type TopicFile = { meta: { title: string; scoringRule: string }; groups: TopicGroup[] };

const DATA = topicsData as unknown as TopicFile;
const GROUPS = DATA.groups;
const ALL = GROUPS.flatMap((g) => g.topics);
const LOCK_PREFIX = 'LOCKED:';
const REFERENCE_GROUP = 'unverified-do-not-score';

function isLocked(t: Topic): boolean {
  return t.note.startsWith(LOCK_PREFIX) || t.group === REFERENCE_GROUP;
}

function isBuilt(t: Topic): boolean {
  return t.scored && !!t.registry_id && !!getDoor(t.registry_id);
}

function statusTag(t: Topic): { text: string; tone: 'ver' | 'unv' | 'lock' } {
  if (isBuilt(t)) return { text: 'VERIFIED · scored', tone: 'ver' };
  if (isLocked(t)) return { text: 'LOCKED · reference only', tone: 'lock' };
  return { text: 'WAITS ON BOOK · not built', tone: 'unv' };
}

function statusNote(t: Topic): string {
  if (isBuilt(t)) {
    const door = getDoor(t.registry_id!);
    return `Built and verified. Opens the ${door?.title ?? 'lesson'} lesson.`;
  }
  if (isLocked(t)) return 'Do not teach or score as fact until the book or blueprint confirms it.';
  return 'Method not checked against the book yet. Not built. Not scored.';
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export interface TopicListProps {
  onHome: () => void;
  onOpen: (id: string) => void;
}

export function TopicList({ onHome, onOpen }: TopicListProps) {
  const [query, setQuery] = useState('');
  const q = norm(query);
  const total = ALL.length;
  const built = ALL.filter(isBuilt).length;
  const waiting = total - built;

  const filtered = useMemo(() => {
    if (!q) return GROUPS;
    const words = q.split(' ');
    return GROUPS.map((g) => ({
      ...g,
      topics: g.topics.filter((t) => {
        const hay = norm(`${t.title} ${g.title} ${t.id} ${t.note.replace(LOCK_PREFIX, '')}`);
        return words.every((w) => hay.includes(w));
      }),
    })).filter((g) => g.topics.length > 0);
  }, [q]);

  const shown = filtered.reduce((n, g) => n + g.topics.length, 0);

  return (
    <div className="sf-home hc-home tl-screen" data-testid="topic-list">
      <div className="tl-top">
        <button type="button" className="tl-back" onClick={onHome}>
          <ArrowLeft size={15} aria-hidden="true" /> Home
        </button>
        <span className="tl-count-pill">
          <ShieldCheck size={12} aria-hidden="true" /> {built} built · {waiting} wait on book
        </span>
      </div>

      <section className="tl-hero" aria-labelledby="tl-title">
        <span className="tl-kicker">
          <BookOpen size={13} aria-hidden="true" /> MATH &amp; BLUEPRINT TOPIC MAP
        </span>
        <h1 id="tl-title">Every math topic in the book &amp; blueprint</h1>
        <p>
          {total} topics in {GROUPS.length} groups. This is a map, not the book. A topic is scored only after its method
          is checked against your textbook or blueprint. UNVERIFIED topics are not taught or scored here.
        </p>
      </section>

      <section className="hc-search tl-search" aria-label="Search topics">
        <label htmlFor="tl-search-input">
          <Search size={14} aria-hidden="true" /> Search all topics
        </label>
        <div className="hc-search-row">
          <input
            id="tl-search-input"
            type="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="Try: heat input, centerline, weld, feet"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {q && (
            <button type="button" onClick={() => setQuery('')}>
              Clear
            </button>
          )}
        </div>
        {q && <p className="tl-shown">{shown === 1 ? '1 topic matches' : `${shown} topics match`}</p>}
      </section>

      {filtered.length === 0 ? (
        <p className="hc-empty">Nothing matched. Try one word, like “decimals”, “centerline”, or “weld”.</p>
      ) : (
        filtered.map((g) => {
          const gBuilt = g.topics.filter(isBuilt).length;
          return (
            <section className="hc-sec tl-group" key={g.id} aria-labelledby={`tl-${g.id}`}>
              <div className="hc-sec-head tl-group-head">
                <h2 id={`tl-${g.id}`}>{g.title}</h2>
                <span className="hc-sec-note tl-group-note">
                  {g.topics.length} {g.topics.length === 1 ? 'topic' : 'topics'}
                  {gBuilt > 0 ? ` · ${gBuilt} built` : ''}
                </span>
              </div>
              <div className="tl-list">
                {g.topics.map((t) => {
                  const tag = statusTag(t);
                  const door = isBuilt(t) ? getDoor(t.registry_id!) : null;
                  return (
                    <div className={`tl-row${tag.tone === 'ver' ? ' is-ver' : ''}`} key={t.id} data-topic-id={t.id}>
                      <span className="tl-row-text">
                        <span className="tl-row-name">
                          {t.title}
                          <span className={`hc-tag is-${tag.tone === 'lock' ? 'unv' : tag.tone}`}>
                            {tag.tone === 'lock' && <Lock size={8} aria-hidden="true" />}
                            {tag.text}
                          </span>
                        </span>
                        <span className="tl-row-note">{statusNote(t)}</span>
                      </span>
                      {door && (
                        <button type="button" className="hc-open tl-open" onClick={() => onOpen(door.id)}>
                          OPEN <i aria-hidden="true">▸</i>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      <p className="hc-foot">Shipfitter Trainer · Math &amp; Blueprint Topic Map</p>
    </div>
  );
}
