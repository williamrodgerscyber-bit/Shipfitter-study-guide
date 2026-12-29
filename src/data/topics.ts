import topicsData from './topics.json';
import { getDoor } from '../engine/registry';

export type Topic = {
  id: string;
  title: string;
  group: string;
  source_status: string;
  scored: boolean;
  note: string;
  registry_id?: string;
};
export type TopicGroup = { id: string; title: string; topics: Topic[] };
type TopicFile = { meta: { title: string; scoringRule: string }; groups: TopicGroup[] };

const DATA = topicsData as unknown as TopicFile;
export const TOPIC_GROUPS: TopicGroup[] = DATA.groups;
export const ALL_TOPICS: Topic[] = TOPIC_GROUPS.flatMap((g) => g.topics);

const LOCK_PREFIX = 'LOCKED:';
const REFERENCE_GROUP = 'unverified-do-not-score';
const byId = new Map(ALL_TOPICS.map((t) => [t.id, t]));
const groupById = new Map(TOPIC_GROUPS.map((g) => [g.id, g]));

export function getTopic(id: string): Topic | null {
  return byId.get(id) ?? null;
}

export function getTopicGroup(topic: Topic): TopicGroup | null {
  return groupById.get(topic.group) ?? null;
}

export function isTopicLocked(topic: Topic): boolean {
  return topic.note.startsWith(LOCK_PREFIX) || topic.group === REFERENCE_GROUP;
}

export function isTopicBuilt(topic: Topic): boolean {
  return topic.scored && !!topic.registry_id && !!getDoor(topic.registry_id);
}

export function getDoorForTopic(topic: Topic): ReturnType<typeof getDoor> {
  return isTopicBuilt(topic) ? getDoor(topic.registry_id!) : null;
}

export type TopicTone = 'ver' | 'unv' | 'lock';

export function topicTag(topic: Topic): { text: string; tone: TopicTone } {
  if (isTopicBuilt(topic)) return { text: 'VERIFIED · scored', tone: 'ver' };
  if (isTopicLocked(topic)) return { text: 'LOCKED · reference only', tone: 'lock' };
  return { text: 'TITLE ONLY · not scored', tone: 'unv' };
}

export function topicNote(topic: Topic): string {
  if (isTopicBuilt(topic)) {
    const door = getDoor(topic.registry_id!);
    return `Built and verified. Opens the ${door?.title ?? 'lesson'} lesson.`;
  }
  if (isTopicLocked(topic)) return 'Title only. Do not teach or score as fact until the book or blueprint confirms it.';
  return 'Title only for now. The lesson is not built yet. Not scored.';
}

export function normTopic(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
