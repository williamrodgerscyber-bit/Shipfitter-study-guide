import { describe, expect, it } from 'vitest';
import topics from './topics.json';
import { DOORS, isScored } from '../engine/registry';
import { ALL_TOPICS, getTopic, getTopicGroup, isTopicBuilt, isTopicLocked, topicNote, topicTag } from './topics';

type Topic = {
  id: string;
  title: string;
  group: string;
  source_status: string;
  scored: boolean;
  note: string;
  registry_id?: string;
};
type Group = { id: string; title: string; topics: Topic[] };

const groups = topics.groups as Group[];
const all: Topic[] = groups.flatMap((g) => g.topics);
const LOCK = 'LOCKED: do not teach as fact until verified against book/blueprint';

describe('topic master list (data only)', () => {
  it('has 8 groups and no group-level scored flag', () => {
    expect(groups).toHaveLength(8);
    for (const g of groups) expect(Object.prototype.hasOwnProperty.call(g, 'scored')).toBe(false);
  });

  it('keeps the book as the source of truth and carries no drill defaults', () => {
    expect(topics.meta.scoringRule).toBe(
      "Will's Shipfitting Fundamentals textbook and his blueprints are the source of truth. A topic is scored only after its method is verified against them.",
    );
    expect(Object.prototype.hasOwnProperty.call(topics.meta, 'defaultFourSteps')).toBe(false);
  });

  it('has unique topic ids', () => {
    const ids = all.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every topic has the required fields and sits in its own group', () => {
    for (const g of groups) {
      for (const t of g.topics) {
        expect(typeof t.id).toBe('string');
        expect(t.id.length).toBeGreaterThan(0);
        expect(typeof t.title).toBe('string');
        expect(t.title.length).toBeGreaterThan(0);
        expect(t.group).toBe(g.id);
        expect(['VERIFIED', 'UNVERIFIED']).toContain(t.source_status);
        expect(typeof t.scored).toBe('boolean');
        expect(typeof t.note).toBe('string');
        expect(t.note.length).toBeGreaterThan(0);
      }
    }
  });

  it('UNVERIFIED topics are never scored, and scored means VERIFIED', () => {
    for (const t of all) {
      if (t.source_status === 'UNVERIFIED') expect(t.scored, t.id).toBe(false);
      if (t.scored) expect(t.source_status, t.id).toBe('VERIFIED');
    }
  });

  it('the VERIFIED set equals the registry scored set exactly', () => {
    const verified = all.filter((t) => t.source_status === 'VERIFIED');
    for (const t of verified) expect(t.registry_id, t.id).toBeTruthy();
    const fromTopics = verified.map((t) => t.registry_id as string).sort();
    const fromRegistry = DOORS.filter(isScored).map((d) => d.id).sort();
    expect(fromTopics).toEqual(fromRegistry);
  });

  it('no locked topic is scored', () => {
    const locked = all.filter((t) => t.note === LOCK);
    expect(locked.length).toBeGreaterThan(0);
    for (const t of locked) {
      expect(t.scored, t.id).toBe(false);
      expect(t.source_status, t.id).toBe('UNVERIFIED');
    }
  });

  it('the truth-lock topics are locked', () => {
    const mustLock = [
      'heat-input-formula', 'technique-sheet-range', 'backing-strap', 'frame-spacing-virginia',
      'frame-spacing-columbia', 'tolerance-no-round', 'landing-bevel-root', 'uv-frame-web-exception', 'uv-j0039',
      'uv-frame-spacing-vals', 'uv-conversion-chart-vals',
      ...groups.find((g) => g.id === 'preheat-steel-heat')!.topics.map((t) => t.id),
    ];
    const byId = new Map(all.map((t) => [t.id, t]));
    for (const id of mustLock) expect(byId.get(id)?.note, id).toBe(LOCK);
  });
});


describe('topic title screens', () => {
  it('every topic resolves to a title screen or a verified door', () => {
    expect(ALL_TOPICS).toHaveLength(93);
    for (const t of ALL_TOPICS) {
      expect(getTopic(t.id)).toBe(t);
      expect(getTopicGroup(t)?.title.length).toBeGreaterThan(0);
      if (isTopicBuilt(t)) {
        expect(DOORS.some((d) => d.id === t.registry_id && isScored(d))).toBe(true);
      } else {
        expect(t.scored).toBe(false);
        expect(topicTag(t).text).not.toContain('VERIFIED');
        expect(topicNote(t).toLowerCase()).toContain('title');
      }
    }
  });

  it('only verified topics open a full lesson', () => {
    expect(ALL_TOPICS.filter(isTopicBuilt).map((t) => t.registry_id).sort()).toEqual(['add-ft-in', 'dec-add', 'dec-to-frac', 'fab-location', 'frac-to-dec', 'sub-ft-in']);
  });

  it('locked topics stay locked and title-only', () => {
    const locked = ALL_TOPICS.filter(isTopicLocked);
    expect(locked.length).toBeGreaterThan(0);
    for (const t of locked) {
      expect(isTopicBuilt(t)).toBe(false);
      expect(topicTag(t).tone).toBe('lock');
      expect(topicNote(t)).toContain('not teach');
    }
  });
});
