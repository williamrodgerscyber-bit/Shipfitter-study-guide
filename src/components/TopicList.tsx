import {notebookTopics} from '../engine/topicDrills';
import {frameTopics} from '../engine/frameDistance';
import {heatTopics} from '../engine/preheat';
import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Lock, Search, ShieldCheck } from 'lucide-react';
import {
  ALL_TOPICS,
  TOPIC_GROUPS,
  getDoorForTopic,
  isTopicBuilt,
  isTopicLocked,
  normTopic,
  topicNote,
  topicTag,
} from '../data/topics';

export interface TopicListProps {
  onHome: () => void;
  onOpen: (id: string) => void;
  onOpenTopic: (id: string) => void;
}

export function TopicList({ onHome, onOpen, onOpenTopic }: TopicListProps) {
  const [query, setQuery] = useState('');
  const q = normTopic(query);
  const total = ALL_TOPICS.length;
  const built = ALL_TOPICS.filter(isTopicBuilt).length;
  const practice=ALL_TOPICS.filter(t=>!isTopicBuilt(t)&&(t.id==="heat-input-formula"||frameTopics[t.id]!==undefined||heatTopics[t.id]!==undefined||notebookTopics[t.id]!==undefined)).length;
  const waiting = total - built - practice;

  const filtered = useMemo(() => {
    if (!q) return TOPIC_GROUPS;
    const words = q.split(' ');
    return TOPIC_GROUPS.map((g) => ({
      ...g,
      topics: g.topics.filter((t) => {
        const hay = normTopic(`${t.title} ${heatTopics[t.id]!==undefined?'preheating':''} ${g.title} ${t.id} ${t.note.replace('LOCKED:', '')}`);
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
          <ShieldCheck size={12} aria-hidden="true" /> {built} built · {practice} practice · {waiting} title only
        </span>
      </div>

      <section className="tl-hero" aria-labelledby="tl-title">
        <span className="tl-kicker">
          <BookOpen size={13} aria-hidden="true" /> MATH &amp; BLUEPRINT TOPIC MAP
        </span>
        <h1 id="tl-title">Every math topic in the book &amp; blueprint</h1>
        <p>
          {total} topics in {TOPIC_GROUPS.length} groups. Every topic opens a page. Applied math uses fictional practice data. Title-only topics have no drills yet.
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
          const gBuilt = g.topics.filter(isTopicBuilt).length;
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
                  const input=t.id==='heat-input-formula';
                  const frame=frameTopics[t.id]!==undefined;
                  const notebook=notebookTopics[t.id]!==undefined;
                  const available=frame||input||heatTopics[t.id]!==undefined||notebook;
                  const tag = available && !isTopicBuilt(t) ? {text:'PRACTICE',tone:'practice'} : topicTag(t);
                  const door = getDoorForTopic(t);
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
                        <span className="tl-row-note">{frame?'Frames and axes · Worked examples and paper drills':input?'Chapter 7 · Joules per inch, long division and calculator checks':notebook?'Synthetic arithmetic practice · book-specific method not yet verified':available?'Chapter 5 · Worked steps and notebook drills':topicNote(t)}</span>
                      </span>
                      {door ? (
                        <button
                          type="button"
                          className="hc-open tl-open"
                          data-testid={`open-topic-${t.id}`}
                          onClick={() => onOpen(door.id)}
                        >
                          OPEN <i aria-hidden="true">▸</i>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="hc-open tl-open"
                          data-testid={`open-topic-${t.id}`}
                          onClick={() => onOpenTopic(t.id)}
                        >
                          {available?'OPEN':'TITLE'} <i aria-hidden="true">▸</i>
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
