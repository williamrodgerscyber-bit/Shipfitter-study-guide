import { ALL_TOPICS, TOPIC_GROUPS, getTopicGroup, isTopicBuilt, topicNote, topicTag, type Topic } from '../data/topics';
import { DOORS, isScored } from '../engine/registry';

type Props = {
  onHome: () => void;
  onOpen: (id: string) => void;
  onOpenTopic: (topicId: string) => void;
};

function doorFor(topic: Topic) {
  if (!topic.registry_id) return undefined;
  return DOORS.find((d) => d.id === topic.registry_id && isScored(d));
}

export function TopicList({ onHome, onOpen, onOpenTopic }: Props) {
  const total = ALL_TOPICS.length;
  const built = ALL_TOPICS.filter(isTopicBuilt).length;

  return (
    <div className="screen tl-screen" data-testid="topic-list">
      <div className="tl-top">
        <button type="button" className="tl-back" onClick={onHome}>← Home</button>
        <span className="tl-count" data-testid="topic-count">
          {total} topics · {built} built · {total - built} title only
        </span>
      </div>

      <section className="tl-hero">
        <p className="tl-kicker">Math & blueprint</p>
        <h1>All topics</h1>
        <p>Every topic has a page. If the lesson is built, OPEN starts it. If not, TITLE opens a title-only page with the topic name. No guessing, no score for title-only topics.</p>
      </section>

      <div className="tl-pills">
        <span className="tl-pill">OPEN = lesson ready</span>
        <span className="tl-pill">TITLE = title only · not scored</span>
      </div>

      {TOPIC_GROUPS.map((group) => {
        const groupBuilt = group.topics.filter(isTopicBuilt).length;
        return (
          <section key={group.number} className="tl-group" data-testid={`topic-group-${group.number}`}>
            <div className="tl-group-head">
              <h2>{group.title}</h2>
              <span>{groupBuilt > 0 ? `${groupBuilt} built` : 'title only'}</span>
            </div>

            {group.topics.map((topic) => {
              const tag = topicTag(topic);
              const builtTopic = isTopicBuilt(topic);
              const door = builtTopic ? doorFor(topic) : undefined;
              return (
                <article key={topic.id} className="tl-row" data-testid={`topic-row-${topic.id}`}>
                  <div className="tl-main">
                    <h3>{topic.title}</h3>
                    <p>{topicNote(topic)}</p>
                    {topic.book_ref && <span className="tl-ref">{topic.book_ref}</span>}
                  </div>
                  <div className="tl-side">
                    <span className={`tl-tag tl-tag-${tag.tone}`}>{tag.text}</span>
                    {builtTopic && door ? (
                      <button
                        type="button"
                        className="tl-open"
                        data-testid={`open-topic-${topic.id}`}
                        onClick={() => onOpen(door.id)}
                      >
                        OPEN
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="tl-open"
                        data-testid={`open-topic-${topic.id}`}
                        onClick={() => onOpenTopic(topic.id)}
                      >
                        TITLE
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        );
      })}

      <div className="tl-foot">
        <button type="button" className="sf-btn" onClick={onHome}>Home</button>
      </div>
    </div>
  );
}
