import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DOORS } from '../src/engine/registry.ts';
import { TRACKS, trackRange, trackPracticeDoors, trackSections } from '../src/engine/shell.ts';
import { APP_VERSION } from '../src/version.ts';

const trackByDoor = new Map();
for (const track of TRACKS) {
  for (const door of trackPracticeDoors(track)) trackByDoor.set(door.id, track);
}

const trackEntries = TRACKS.map((track) => ({
  id: `track:${track.id}`,
  kind: 'track',
  targetId: track.id,
  title: track.title,
  synonyms: [track.chapter, track.sections, track.group].filter(Boolean),
  clues: [track.summary, trackRange(track), trackSections(track)].filter(Boolean),
  steps: [],
  trackId: track.id,
  chapter: track.chapter,
  group: track.group,
  status: track.trace.status,
  sourceText: track.trace.ref,
  trace: { kind: track.trace.kind, ref: track.trace.ref, status: track.trace.status },
}));

const doorEntries = DOORS.map((door) => {
  const track = trackByDoor.get(door.id);
  const status = door.source_status.toLowerCase();
  const trace = track ? { kind: track.group, ref: door.source, status } : null;
  return {
    id: `door:${door.id}`,
    kind: 'door',
    targetId: door.id,
    title: door.title,
    synonyms: door.aliases,
    clues: [door.desc, door.status_note, door.source, ...door.steps.flatMap((step) => [step.why, step.common_trap])].filter(Boolean),
    steps: door.steps.flatMap((step) => [step.title, step.instruction, ...step.procedure_order]).filter(Boolean),
    trackId: track?.id ?? null,
    chapter: track?.chapter ?? null,
    group: track?.group ?? null,
    status,
    sourceText: door.source,
    trace,
  };
});

const index = {
  schemaVersion: 1,
  pack: 'search-index',
  appVersion: APP_VERSION,
  entries: [...trackEntries, ...doorEntries].sort((a, b) => a.id.localeCompare(b.id)),
};
const output = resolve('data/packs/search-index.json');
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, `${JSON.stringify(index, null, 2)}\n`);
process.stdout.write(`OK search-index entries=${index.entries.length} version=${APP_VERSION}\n`);
