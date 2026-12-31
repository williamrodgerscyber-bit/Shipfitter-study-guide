import {Notebook} from './Notebook';
import {notebookTopics} from '../engine/topicDrills';
import { ArrowLeft, BookOpen, FileText, Home } from 'lucide-react';
import { getTopic, getTopicGroup, isTopicBuilt, isTopicLocked, topicTag } from '../data/topics';
import { getDoor } from '../engine/registry';

export interface TopicPlaceholderProps {
  topicId: string;
  onTopics: () => void;
  onHome: () => void;
  onOpenDoor: (id: string) => void;
}

export function TopicPlaceholder({ topicId, onTopics, onHome, onOpenDoor }: TopicPlaceholderProps) {
  const topic = getTopic(topicId);

  if (!topic) {
    return (
      <div className="sf-home hc-home tl-screen tph-screen" data-testid="topic-placeholder">
        <div className="tl-top">
          <button type="button" className="tl-back" onClick={onTopics} data-testid="topic-placeholder-back">
            <ArrowLeft size={15} aria-hidden="true" /> All topics
          </button>
        </div>
        <p className="hc-empty">Topic not found. Go back to the topic list.</p>
      </div>
    );
  }

  // A verified topic must open its lesson, never a placeholder page.
  if (isTopicBuilt(topic)) {
    const door = getDoor(topic.registry_id!);
    if (door) {
      return (
        <div className="sf-home hc-home tl-screen tph-screen" data-testid="topic-placeholder" data-topic-id={topic.id}>
          <div className="tl-top">
            <button type="button" className="tl-back" onClick={onTopics}>
              <ArrowLeft size={15} aria-hidden="true" /> All topics
            </button>
          </div>
          <p className="hc-empty">This topic has a full lesson.</p>
          <div className="tph-actions">
            <button type="button" className="sf-btn sf-btn-go" onClick={() => onOpenDoor(door.id)}>
              Open {door.title}
            </button>
            <button type="button" className="sf-btn sf-btn-ghost" onClick={onHome}>
              <Home size={15} aria-hidden="true" /> Home
            </button>
          </div>
        </div>
      );
    }
  }

  const group = getTopicGroup(topic);
  const skill=notebookTopics[topic.id];
  if(skill!==undefined&&!isTopicLocked(topic))return <div className="p05-screen" data-testid="math-topic-practice">
    <div className="p05-btn-row"><button type="button" className="p05-btn" onClick={onTopics}>Back to all topics</button>
      <button type="button" className="p05-btn" onClick={onHome}>Home</button></div>
    <section className="p05-card"><h1>{topic.title}</h1>
      <p>Generic arithmetic practice. The exact book-specific procedure is still unverified; consult the authorized textbook for that method.</p></section>
    <Notebook key={topic.id} initialSkill={skill}/>
  </div>;

  const tag = topicTag(topic);
  const locked = isTopicLocked(topic);

  return (
    <div
      className="sf-home hc-home tl-screen tph-screen"
      data-testid="topic-placeholder"
      data-topic-id={topic.id}
    >
      <div className="tl-top">
        <button type="button" className="tl-back" onClick={onTopics} data-testid="topic-placeholder-back">
          <ArrowLeft size={15} aria-hidden="true" /> All topics
        </button>
        <span className="tl-count-pill">
          <FileText size={12} aria-hidden="true" /> TITLE ONLY
        </span>
      </div>

      <section className="tl-hero tph-hero" aria-labelledby="tph-title">
        <span className="tl-kicker">
          <BookOpen size={13} aria-hidden="true" /> {group?.title ?? 'Math & blueprint topics'}
        </span>
        <h1 id="tph-title">{topic.title}</h1>
        <p>
          <span className={`hc-tag is-${tag.tone === 'lock' ? 'unv' : tag.tone}`}>{tag.text}</span>
        </p>
      </section>

      <section className="tph-card" aria-labelledby="tph-card-title">
        <h2 id="tph-card-title">This page has the title only.</h2>
        {locked ? (
          <p>
            Do not teach or score this as fact until the book or blueprint confirms it. No method, values, or answers
            are shown here yet.
          </p>
        ) : (
          <p>
            The lesson is not built yet. Nothing here is taught as fact, and nothing here is scored. The title stays in
            the list so this topic is easy to find.
          </p>
        )}
        <p className="tph-small">A full lesson is added after the method is checked against the book or blueprint.</p>
      </section>

      <div className="tph-actions">
        <button type="button" className="sf-btn sf-btn-go" onClick={onTopics}>
          <ArrowLeft size={15} aria-hidden="true" /> Back to all topics
        </button>
        <button type="button" className="sf-btn sf-btn-ghost" onClick={onHome}>
          <Home size={15} aria-hidden="true" /> Home
        </button>
      </div>

      <p className="hc-foot">Shipfitter Trainer · Math &amp; Blueprint Topic Map</p>
    </div>
  );
}
