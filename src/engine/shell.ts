/**
 * App shell logic for P05: tracks, today, mistakes, progress and settings.
 * All tracks are open from the start. There is no XP, level, lock, score,
 * streak, pass or fail anywhere in this shell.
 */
import tracksData from '../../data/packs/tracks.json';
import { DOORS, isScored } from './registry';
import type { DoorEntry } from './types';
import type { SaveData, Stage } from './storage';

export type TrackGroup = 'book' | 'blueprint' | 'classroom';
export type TrackStatus = 'placeholder';

export interface TrackTrace {
  trace_id: string;
  kind: 'book' | 'blueprint' | 'classroom';
  ref: string;
  status: 'verified' | 'unverified' | 'gap';
}

export interface TrackRange {
  start: number;
  end: number;
  count: number;
}

export interface Track {
  id: string;
  title: string;
  group: TrackGroup;
  chapter: string | null;
  sections: string | null;
  pages: TrackRange | null;
  sheets: TrackRange | null;
  faces: number | null;
  prompt: string | null;
  summary: string;
  status: TrackStatus;
  trace: TrackTrace;
}

interface TracksFile {
  schemaVersion: number;
  pack: 'tracks';
  meta: {
    title: string;
    rule: string;
    gapPages: number[];
    counts: {
      tracks: number;
      bookTracks: number;
      blueprintTracks: number;
      classroomTracks: number;
      bookPagesExisting: number;
      bookPagesGap: number;
      blueprintFaces: number;
      blueprintSheets: number;
    };
  };
  tracks: Track[];
}

const DATA = tracksData as unknown as TracksFile;

export const TRACK_META = DATA.meta;
export const TRACKS: Track[] = DATA.tracks;
const byId = new Map(TRACKS.map((track) => [track.id, track]));

export const TRACK_GROUPS: { group: TrackGroup; title: string; note: string }[] = [
  { group: 'book', title: 'Book chapters', note: 'Book pages from the coverage ledger.' },
  { group: 'blueprint', title: 'Blueprint packet', note: 'Sheet faces from the blueprint coverage ledger.' },
  { group: 'classroom', title: 'Classroom', note: 'Hands-on build with a teacher.' },
];

export function getTrack(id: string | null): Track | null {
  return id ? (byId.get(id) ?? null) : null;
}

export function trackRange(track: Track): string {
  if (track.pages) return `Book pp.${track.pages.start}-${track.pages.end} · ${track.pages.count} pages`;
  if (track.sheets) return `Blueprint sheets ${track.sheets.start}-${track.sheets.end} · ${track.faces ?? 0} faces`;
  return 'Classroom routine';
}

export function trackSections(track: Track): string | null {
  if (!track.sections) return null;
  if (track.group === 'blueprint') return `Covers ${track.sections}`;
  return `Sections ${track.sections}`;
}

export function trackStatus(): { text: string; tone: 'open-unverified' } {
  return { text: 'Open · title only', tone: 'open-unverified' };
}

export function trackSourceLine(track: Track): string {
  return `Source trace: ${track.trace.kind} · ${track.trace.ref} · ${track.trace.status.toUpperCase()}`;
}

export function tracksInGroup(group: TrackGroup): Track[] {
  return TRACKS.filter((track) => track.group === group);
}

/** Built or sample lessons from the existing registry that sit under this track. */
const DOOR_TYPE_BY_TRACK: Record<string, DoorEntry['door_type']> = {
  'ch1-math': 'math',
  'blueprint-packet': 'blueprint',
  'blueprint-manufacturing': 'manufacturing',
  'blueprint-installation': 'installation',
  'ch12-fabrication-assembly': 'spots-dots',
  'classroom-build': 'classroom',
};

export function trackPracticeDoors(track: Track): DoorEntry[] {
  const type = DOOR_TYPE_BY_TRACK[track.id];
  if (!type) return [];
  return DOORS.filter((door) => door.door_type === type);
}

export function doorLanguage(door: DoorEntry): string {
  if (isScored(door)) return 'Built lesson · open';
  if (door.engine === 'placeholder') return 'Title only · not built';
  return 'Practice · not checked against the book';
}

export interface MistakeItem {
  key: string;
  count: number;
  doorId: string;
  doorTitle: string;
  stepTitle: string | null;
}

/** Mistake ledger entries mapped back to a door (and step when there is one). */
export function listMistakes(save: SaveData): MistakeItem[] {
  const items: MistakeItem[] = [];
  for (const [key, count] of Object.entries(save.ledger)) {
    if (!count || count < 1) continue;
    for (const door of DOORS) {
      const step = door.steps.find((s) => s.mistake_ledger_key === key);
      if (step) {
        items.push({ key, count, doorId: door.id, doorTitle: door.title, stepTitle: step.title });
        break;
      }
      if (door.mistake_ledger_key === key) {
        items.push({ key, count, doorId: door.id, doorTitle: door.title, stepTitle: null });
        break;
      }
    }
  }
  return items.sort(
    (a, b) =>
      b.count - a.count ||
      a.doorTitle.localeCompare(b.doorTitle) ||
      (a.stepTitle ?? '').localeCompare(b.stepTitle ?? ''),
  );
}

export function stageLabel(stage: Stage | undefined): string {
  if (stage === 'twin') return 'Twin example';
  if (stage === 'guided') return 'Guided checklist';
  if (stage === 'solo') return 'Solo blank';
  return 'Opened';
}

export interface PracticeRow {
  doorId: string;
  title: string;
  attempts: number;
  cleanTries: number;
  stage: string;
}

/** Plain practice activity: tries and the stage the learner last opened. No grades. */
export function listPractice(save: SaveData): PracticeRow[] {
  const rows: PracticeRow[] = [];
  for (const door of DOORS) {
    const mastery = save.mastery[door.id];
    const doorSave = save.doors[door.id];
    const jobSave = save.jobs[door.id];
    const attempts = mastery?.reps ?? 0;
    const cleanTries = mastery?.cleanReps ?? 0;
    if (attempts === 0 && !doorSave && !jobSave) continue;
    let stage = 'Opened';
    if (doorSave) stage = stageLabel(doorSave.stage);
    else if (jobSave) stage = stageLabel(jobSave.stage);
    rows.push({ doorId: door.id, title: door.title, attempts, cleanTries, stage });
  }
  return rows;
}

export interface ShellCounts {
  tracks: number;
  openTracks: number;
  builtLessons: number;
  practiceRows: number;
  mistakes: number;
  unverifiedRows: number;
  bookPages: number;
  gapPages: number;
  blueprintFaces: number;
}

export function shellCounts(save: SaveData): ShellCounts {
  const c = TRACK_META.counts;
  return {
    tracks: TRACKS.length,
    openTracks: TRACKS.length,
    builtLessons: DOORS.filter(isScored).length,
    practiceRows: listPractice(save).length,
    mistakes: listMistakes(save).reduce((n, item) => n + item.count, 0),
    unverifiedRows: c.bookPagesExisting + c.bookPagesGap + c.blueprintFaces,
    bookPages: c.bookPagesExisting,
    gapPages: c.bookPagesGap,
    blueprintFaces: c.blueprintFaces,
  };
}

/** True when this device has no saved practice yet: every track is open and fresh. */
export function isFreshSave(save: SaveData): boolean {
  return (
    save.last === null &&
    Object.keys(save.doors).length === 0 &&
    Object.keys(save.jobs).length === 0 &&
    Object.keys(save.ledger).length === 0 &&
    Object.keys(save.mastery).length === 0
  );
}
