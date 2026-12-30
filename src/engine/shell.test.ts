import { describe, expect, it } from 'vitest';
import { emptySave, type SaveData } from './storage';
import {
  TRACKS,
  TRACK_GROUPS,
  TRACK_META,
  doorLanguage,
  getTrack,
  isFreshSave,
  listMistakes,
  listPractice,
  shellCounts,
  stageLabel,
  trackPracticeDoors,
  trackRange,
  trackSections,
  trackSourceLine,
  trackStatus,
  tracksInGroup,
} from './shell';
import { DOORS, isScored } from './registry';

const sampleSave = (): SaveData => {
  const save = emptySave();
  save.last = 'dec-add';
  save.ledger = { 'dec-add.lineup': 2, 'dec-to-frac.dissect': 1, 'unknown.key': 4 };
  save.mastery = {
    'dec-add': { reps: 3, cleanReps: 2, streak: 1 },
    'dec-to-frac': { reps: 1, cleanReps: 0, streak: 0 },
  };
  save.doors = {
    'dec-add': { stage: 'guided', twinStep: 0, guided: null, solo: null, recent: [], seed: 1 },
  };
  return save;
};

describe('tracks pack: all open and fresh (P05)', () => {
  it('has 17 open tracks: 13 book chapters, 3 blueprint groups and 1 classroom routine', () => {
    expect(TRACKS).toHaveLength(17);
    expect(TRACK_META.counts.tracks).toBe(17);
    expect(tracksInGroup('book')).toHaveLength(13);
    expect(tracksInGroup('blueprint')).toHaveLength(3);
    expect(tracksInGroup('classroom')).toHaveLength(1);
    expect(TRACK_GROUPS.map((g) => g.group)).toEqual(['book', 'blueprint', 'classroom']);
    expect(new Set(TRACKS.map((t) => t.id)).size).toBe(17);
  });

  it('every track opens from a fresh save and carries a source trace', () => {
    const fresh = emptySave();
    expect(isFreshSave(fresh)).toBe(true);
    expect(shellCounts(fresh).openTracks).toBe(17);
    for (const track of TRACKS) {
      expect(getTrack(track.id)).toBe(track);
      expect(track.status).toBe('placeholder');
      expect(track.trace.trace_id).toBe(`tr.track.${track.id}`);
      expect(['book', 'blueprint', 'classroom']).toContain(track.trace.kind);
      expect(track.trace.ref.length).toBeGreaterThan(5);
      expect(track.trace.status).toBe('unverified');
      expect(trackSourceLine(track)).toContain('UNVERIFIED');
      expect(track.title.length).toBeGreaterThan(2);
      expect(track.summary.length).toBeGreaterThan(10);
      expect(trackRange(track).length).toBeGreaterThan(5);
      expect(trackStatus().text).toBe('Open · title only');
    }
    expect(getTrack('missing-track')).toBeNull();
    expect(getTrack(null)).toBeNull();
  });

  it('no track carries XP, level, lock, score, streak, pass or fail fields', () => {
    const raw = JSON.stringify(tracksData());
    const forbidden = ['"xp"', '"level"', '"lock"', '"locked"', '"unlock"', '"score"', '"streak"', '"grade"', '"pass"', '"fail"', '"prerequisite"', '"requires"'];
    for (const key of forbidden) expect(raw.toLowerCase(), key).not.toContain(key);
    for (const track of TRACKS) {
      for (const word of ['xp', 'level', 'locked', 'score', 'streak', 'pass', 'fail']) {
        expect(track.summary.toLowerCase(), track.id).not.toMatch(new RegExp(`\\b${word}\\b`));
      }
    }
  });

  it('book tracks cover pp.1-39 and pp.44-416 with the gap pages kept separate', () => {
    const book = tracksInGroup('book');
    expect(book[0].pages).toEqual({ start: 1, end: 39, count: 39 });
    expect(book[1].pages).toEqual({ start: 44, end: 61, count: 18 });
    expect(book[book.length - 1].pages).toEqual({ start: 352, end: 416, count: 65 });
    expect(TRACK_META.gapPages).toEqual([40, 41, 42, 43]);
    const total = book.reduce((n, t) => n + (t.pages?.count ?? 0), 0);
    expect(total).toBe(412);
    for (const track of book) {
      expect(track.trace.kind).toBe('book');
      expect(track.pages!.start).toBeLessThanOrEqual(track.pages!.end);
      expect(track.pages!.count).toBe(track.pages!.end - track.pages!.start + 1);
      expect(trackRange(track)).toContain('Book pp.');
      expect(trackSections(track)).toMatch(/^Sections /);
    }
  });

  it('blueprint tracks cover all 21 sheets and 31 faces exactly once', () => {
    const blueprint = tracksInGroup('blueprint');
    expect(blueprint.map((t) => t.sheets)).toEqual([
      { start: 1, end: 9, count: 9 },
      { start: 18, end: 21, count: 4 },
      { start: 10, end: 17, count: 8 },
    ]);
    expect(blueprint.reduce((n, t) => n + (t.faces ?? 0), 0)).toBe(31);
    for (const track of blueprint) {
      expect(track.trace.kind).toBe('blueprint');
      expect(trackRange(track)).toContain('Blueprint sheets');
    }
    const classroom = tracksInGroup('classroom')[0];
    expect(classroom.trace.kind).toBe('classroom');
    expect(classroom.pages).toBeNull();
    expect(classroom.sheets).toBeNull();
    expect(trackRange(classroom)).toBe('Classroom routine');
  });

  it('a fresh save is clean; a save with practice is not fresh', () => {
    const fresh = emptySave();
    expect(isFreshSave(fresh)).toBe(true);
    expect(shellCounts(fresh)).toMatchObject({
      tracks: 17,
      openTracks: 17,
      practiceRows: 0,
      mistakes: 0,
      unverifiedRows: 447,
      bookPages: 412,
      gapPages: 4,
      blueprintFaces: 31,
    });
    expect(listPractice(fresh)).toEqual([]);
    expect(listMistakes(fresh)).toEqual([]);
    expect(isFreshSave(sampleSave())).toBe(false);
  });
});

describe('shell mistakes and progress use plain words', () => {
  it('maps mistake ledger keys to doors and steps, ignores unknown keys', () => {
    const mistakes = listMistakes(sampleSave());
    expect(mistakes.map((m) => m.key)).toEqual(['dec-add.lineup', 'dec-to-frac.dissect']);
    expect(mistakes[0]).toMatchObject({ count: 2, doorId: 'dec-add', doorTitle: 'Adding Decimals' });
    expect(mistakes[0].stepTitle).toBeTruthy();
    expect(mistakes[1].count).toBe(1);
    expect(shellCounts(sampleSave()).mistakes).toBe(3);
  });

  it('lists practice rows with tries and stage, without score or streak labels', () => {
    const rows = listPractice(sampleSave());
    expect(rows).toEqual([
      { doorId: 'dec-to-frac', title: 'Decimals to Fractions (Dissect the Decimal)', attempts: 1, cleanTries: 0, stage: 'Opened' },
      { doorId: 'dec-add', title: 'Adding Decimals', attempts: 3, cleanTries: 2, stage: 'Guided checklist' },
    ]);
    for (const row of rows) {
      for (const word of ['xp', 'level', 'score', 'streak', 'pass', 'fail', 'lock']) {
        expect(`${row.title} ${row.stage}`.toLowerCase()).not.toMatch(new RegExp(`\\b${word}\\b`));
      }
    }
    expect(stageLabel('twin')).toBe('Twin example');
    expect(stageLabel('guided')).toBe('Guided checklist');
    expect(stageLabel('solo')).toBe('Solo blank');
  });

  it('keeps the built lessons open from their tracks and labels them plainly', () => {
    const math = trackPracticeDoors(getTrack('ch1-math')!);
    expect(math.filter(isScored).map((d) => d.id).sort()).toEqual(['add-ft-in', 'dec-add', 'dec-to-frac', 'fab-location', 'frac-to-dec', 'sub-ft-in']);
    expect(trackPracticeDoors(getTrack('front-safety-ppe')!)).toEqual([]);
    expect(trackPracticeDoors(getTrack('blueprint-packet')!).map((d) => d.id)).toEqual(['blueprint']);
    expect(trackPracticeDoors(getTrack('blueprint-manufacturing')!).map((d) => d.id)).toEqual(['manufacturing']);
    expect(trackPracticeDoors(getTrack('blueprint-installation')!).map((d) => d.id)).toEqual(['installation']);
    expect(trackPracticeDoors(getTrack('ch12-fabrication-assembly')!).map((d) => d.id)).toEqual(['fab-location', 'spots-dots']);
    expect(trackPracticeDoors(getTrack('classroom-build')!).map((d) => d.id)).toEqual(['classroom']);
    for (const door of DOORS) {
      const label = doorLanguage(door);
      expect(label.length).toBeGreaterThan(3);
      expect(label.toLowerCase()).not.toContain('score');
      expect(label.toLowerCase()).not.toContain('locked');
    }
  });
});

function tracksData() {
  return { schemaVersion: 1, pack: 'tracks', meta: TRACK_META, tracks: TRACKS };
}
