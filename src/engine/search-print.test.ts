import { describe, expect, it } from 'vitest';
import { searchReference, SEARCH_INDEX_ENTRIES } from './search';
import { createPrintSheet } from './print';
import { DOORS, isScored } from './registry';
import { MATH_IMPLS } from './mathDoors';

describe('public search index', () => {
  it('prefix-searches titles and ranks title hits above clue hits', () => {
    const hits = searchReference('deci');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].entry.kind).toBe('door');
    expect(hits[0].entry.title.toLowerCase()).toContain('decimal');
    expect(hits[0].score).toBeGreaterThan(0);
  });

  it('searches synonym, clue, and step fields without exposing answer fields', () => {
    const entries = SEARCH_INDEX_ENTRIES;
    expect(entries.some((entry) => entry.synonyms.length > 0)).toBe(true);
    expect(entries.some((entry) => entry.clues.length > 0)).toBe(true);
    expect(entries.some((entry) => entry.steps.length > 0)).toBe(true);
    for (const entry of entries) {
      expect(entry).not.toHaveProperty('answer');
      expect(entry).not.toHaveProperty('solution');
      expect(entry).not.toHaveProperty('correctAnswer');
    }
    expect(searchReference('reverse-check').length).toBeGreaterThan(0);
  });

  it('filters by track, chapter, and source status', () => {
    const track = SEARCH_INDEX_ENTRIES.find((entry) => entry.kind === 'track' && entry.chapter);
    expect(track).toBeTruthy();
    const chapterHits = searchReference('chapter', { chapter: track!.chapter! });
    expect(chapterHits.length).toBeGreaterThan(0);
    expect(chapterHits.every((hit) => hit.entry.chapter === track!.chapter)).toBe(true);

    const trackHits = searchReference('decimal', { trackId: 'ch1-math' });
    expect(trackHits.length).toBeGreaterThan(0);
    expect(trackHits.every((hit) => hit.entry.trackId === 'ch1-math')).toBe(true);

    const unverified = searchReference('blueprint', { status: 'unverified' });
    expect(unverified.length).toBeGreaterThan(0);
    expect(unverified.every((hit) => hit.entry.status === 'unverified')).toBe(true);
    expect(searchReference('blueprint', { status: 'verified' }).every((hit) => hit.entry.status === 'verified')).toBe(true);
  });

  it('returns no results for an empty query and keeps track and door entries distinct', () => {
    expect(searchReference('   ')).toEqual([]);
    expect(SEARCH_INDEX_ENTRIES.some((entry) => entry.kind === 'track')).toBe(true);
    expect(SEARCH_INDEX_ENTRIES.some((entry) => entry.kind === 'door')).toBe(true);
  });
});

describe('print practice generator', () => {
  it('is reproducible from seed and app version', () => {
    const first = createPrintSheet(123456, 6);
    const second = createPrintSheet(123456, 6);
    expect(first).toEqual(second);
    expect(first.seed).toBe(123456);
    expect(first.version).toBeTruthy();
    expect(first.questions).toHaveLength(6);
  });

  it('uses only verified generators and keeps answers in the separate key data', () => {
    const sheet = createPrintSheet(98765, 8);
    const verified = new Set(DOORS.filter((door) => isScored(door) && MATH_IMPLS[door.id]).map((door) => door.id));
    expect(sheet.questions.every((question) => verified.has(question.doorId))).toBe(true);
    expect(sheet.questions.every((question) => question.prompt && question.answer && question.source)).toBe(true);
    expect(sheet.questions.every((question) => question.doorId !== 'frac-add')).toBe(true);
  });

  it('changes generated practice when the seed changes and caps the sheet size', () => {
    const first = createPrintSheet(111, 6);
    const second = createPrintSheet(222, 6);
    expect(first.questions.map((question) => question.prompt)).not.toEqual(second.questions.map((question) => question.prompt));
    expect(createPrintSheet(111, 99).questions).toHaveLength(12);
  });
});
