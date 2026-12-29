import topicsData from './topics.json';
import { getDoor } from '../engine/registry';

export type Topic = {
  id: string;
  title: string;
  group?: string;
  status?: string;
  book_ref?: string;
  registry_id?: string | null;
  scored?: boolean;
  wave?: number;
  lesson_id?: string | null;
  notes?: string | null;
};

export type TopicGroup = {
  number: number;
  title: string;
  shell?: boolean;
  scored?: boolean;
  topics: Topic[];
};

const DATA = topicsData as {
  title?: string;
  total?: number;
  groups: TopicGroup[];
  topics?: Topic[];
};

export const TOPIC_GROUPS: TopicGroup[] = DATA.groups ?? [];

export const ALL_TOPICS: Topic[] = TOPIC_GROUPS.flatMap((g) => g.topics.map((t) => ({ ...t, group: g.title })));

export function normTopic(id: string): string {
  return id.trim().toLowerCase();
}

export function getTopic(id: string): Topic | undefined {
  const key = normTopic(id);
  if (!key) return undefined;
  return ALL_TOPICS.find((t) => normTopic(t.id) === key);
}

export function getTopicGroup(topic: Topic): TopicGroup | undefined {
  return TOPIC_GROUPS.find((g) => g.topics.some((t) => t.id === topic.id));
}

export function isTopicLocked(topic: Topic): boolean {
  return (topic.status ?? '').toUpperCase() === 'LOCKED';
}

export function isTopicBuilt(topic: Topic): boolean {
  if (!topic.registry_id || topic.scored !== true) return false;
  const door = getDoor(topic.registry_id);
  return !!door && door.scored === true;
}

export function getDoorForTopic(topic: Topic) {
  return topic.registry_id ? getDoor(topic.registry_id) : undefined;
}

export function topicTag(topic: Topic): { text: string; tone: 'ok' | 'wait' | 'lock' } {
  if (isTopicBuilt(topic)) return { text: 'VERIFIED · scored', tone: 'ok' };
  if (isTopicLocked(topic)) return { text: 'LOCKED · reference only', tone: 'lock' };
  return { text: 'TITLE ONLY · not scored', tone: 'wait' };
}

export function topicNote(topic: Topic): string {
  if (isTopicBuilt(topic)) return 'Open the lesson. Progress counts.';
  if (isTopicLocked(topic)) return 'Locked: do not teach or score. This topic opens a title-only page.';
  return 'Title only. The lesson is not built yet and is not scored.';
}
