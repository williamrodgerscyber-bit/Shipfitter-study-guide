import { getDoorForTopic, getTopic, getTopicGroup, isTopicBuilt, isTopicLocked, topicTag } from '../data/topics';

type Props = {
  topicId: string;
  onTopics: () => void;
  onHome: () => void;
  onOpenDoor: (id: string) => void;
};

export function TopicPlaceholder({ topicId, onTopics, onHome, onOpenDoor }: Props) {
  const topic = getTopic(topicId);
  const group = topic ? getTopicGroup(topic) : undefined;
  const tag = topic ? topicTag(topic) : null;
  const door = topic instanceof Object ? getDoorForTopic(topic) : undefined;
  const built = topic ? isTopicBuilt(topic) : false;

  if (!topic) {
    return (
      <div className="screen" data-testid="topic-placeholder" data-topic-id={topicId}>
        <div className="tl-top">
          <button type="button" className="tl-back" onClick={onTopics}>← All topics</button>
          <span className="tl-count">Topic not found</span>
        </div>
        <section className="tl-hero tph-hero">
          <p className="tl-kicker">Shipfitter</p>
          <h1>Topic not found</h1>
          <p>That topic ID is not in the topic list. Go back and pick a topic.</p>
        </section>
        <div className="tph-actions">
          <button type="button" className="sf-btn sf-btn-primary" onClick={onTopics}>All topics</button>
          <button type="button" className="sf-btn" onClick={onHome}>Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen" data-testid="topic-placeholder" data-topic-id={topic.id}>
      <div className="tl-top">
        <button type="button" className="tl-back" onClick={onTopics}>← All topics</button>
        <span className="tl-count">{group ? `Group ${group.number}` : 'Topic'}</span>
      </div>
      <section className="tl-hero tph-hero">
        <p className="tl-kicker">{group?.title ?? 'Shipfitter'}</p>
        <h1>{topic.title}</h1>
        {tag && <p className="tl-tag">{tag.text}</p>}
      </section>

      <div className="tph-card">
        <h2>{topic.title}</h2>
        {built ? (
          <p>The lesson is built. Use OPEN to start it.</p>
        ) : isTopicLocked(topic) ? (
          <p>This page has the title only. Do not teach or score this topic until Hark and Will mark it ready.</p>
        ) : (
          <p>This page has the title only. The lesson is not built yet. No method, questions, values or answers are shown here yet.</p>
        )}
        <p>Nothing on this page is scored. Study progress and readiness do not change.</p>
        <p className="tph-small">Topic ID: {topic.id}</p>
      </div>

      <div className="tph-actions">
        {built && topic.registry_id && door ? (
          <button type="button" className="sf-btn sf-btn-primary" onClick={() => onOpenDoor(topic.registry_id!)}>
            OPEN LESSON
          </button>
        ) : (
          <button type="button" className="sf-btn sf-btn-primary" onClick={onTopics}>
            BACK TO ALL TOPICS
          </button>
        )}
        <button type="button" className="sf-btn" onClick={onHome}>Home</button>
      </div>
    </div>
  );
}
