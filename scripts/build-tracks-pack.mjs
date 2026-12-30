#!/usr/bin/env node
/**
 * Build the deterministic study tracks pack (P05) from the P04 coverage ledgers.
 * The pack lists every book chapter, blueprint group and the classroom routine
 * as an open placeholder track. No value, method or answer is stored here.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOOK_RANGES } from './validate-coverage.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BOOK_PATH = path.join(ROOT, 'data/coverage/book-ledger.json');
const BLUEPRINT_PATH = path.join(ROOT, 'data/coverage/blueprint-ledger.json');
const OUT_PATH = path.join(ROOT, 'data/packs/tracks.json');

// Plain short summaries from docs/agent/COVERAGE.md (public, sanitized). Title level only.
const BOOK_TRACKS = {
  Front: {
    id: 'front-safety-ppe',
    title: 'Front: Safety and PPE',
    sections: 'a-g',
    summary: 'Safety and PPE: handbook and code, PPE, JHA, CLEAR & SAFE, lab clean up, sign-offs.',
  },
  Ch1: {
    id: 'ch1-math',
    title: 'Chapter 1: Math',
    sections: '1a-1g',
    summary: 'Math: decimals, inches, feet and inches, tenths, fractions to decimals and decimals to fractions.',
  },
  Ch2: {
    id: 'ch2-drawings',
    title: 'Chapter 2: Blueprint drawings',
    sections: '2a-2n',
    summary: 'Drawings: lines, references, alphabet, orthographic views, weld symbols, joint setup and sizing, decoding, advanced joints, exercises, blueprint format and words.',
  },
  Ch3: {
    id: 'ch3-materials-shapes',
    title: 'Chapter 3: Materials and shapes',
    sections: '3a-3g',
    summary: 'Materials and shapes: materials, control, segregation and shapes.',
  },
  Ch4: {
    id: 'ch4-oxy-fuel-cutting',
    title: 'Chapter 4: Torch oxy-fuel cutting',
    sections: '4a-4i',
    summary: 'Oxy-fuel cutting lessons and assessment. Recognition and simulation only, never work authorization.',
  },
  Ch5: {
    id: 'ch5-torch-preheating',
    title: 'Chapter 5: Torch preheating',
    sections: '5a-5k',
    summary: 'Preheating lessons and assessment. Real values come from the technique sheet or job ticket only.',
  },
  Ch6: {
    id: 'ch6-metal-grinding',
    title: 'Chapter 6: Metal grinding',
    sections: '6a-6e',
    summary: 'Grinding lessons and assessment.',
  },
  Ch7: {
    id: 'ch7-pulse-arc-welding',
    title: 'Chapter 7: Pulse arc welding',
    sections: '7a-7m',
    summary: 'Pulse arc welding: process, technique sheets and heat input.',
  },
  Ch8: {
    id: 'ch8-job-ticket',
    title: "Chapter 8: Welder's job ticket",
    sections: '8a-8k',
    summary: "Job ticket: fields, steps, references, sign-offs and hold points.",
  },
  Ch9: {
    id: 'ch9-work-package',
    title: 'Chapter 9: Production control work package',
    sections: '9a-9h',
    summary: 'Work package: index, completeness, notes, sequence and checks.',
  },
  Ch10: {
    id: 'ch10-frame-lines',
    title: 'Chapter 10: Frame lines',
    sections: '10a-10e',
    summary: 'Frame lines: frame spacing charts, sign rules and web thickness.',
  },
  Ch11: {
    id: 'ch11-layout',
    title: 'Chapter 11: Layout',
    sections: '11a-11c',
    summary: 'Layout: squaring, tools and hull squaring.',
  },
  Ch12: {
    id: 'ch12-fabrication-assembly',
    title: 'Chapter 12: Fabrication and assembly',
    sections: '12a-12g',
    summary: 'Fabrication and assembly: spots and dots, packet, exercises, jacking, conversions and ruler.',
  },
};

const BLUEPRINT_TRACKS = [
  {
    id: 'blueprint-packet',
    title: 'Blueprint packet: read the drawing',
    sheets: { start: 1, end: 9 },
    prompt: 'P39',
    summary: 'Drawing packet: title, contents, reservations, revisions, references, notes, EPL, JSI, weld symbols and isometric.',
  },
  {
    id: 'blueprint-manufacturing',
    title: 'Blueprint: manufacturing sheets',
    sheets: { start: 18, end: 21 },
    prompt: 'P41',
    summary: 'Blueprint manufacturing sheets 18 to 21 for assemblies A1 to A9.',
  },
  {
    id: 'blueprint-installation',
    title: 'Blueprint: installation sheets',
    sheets: { start: 10, end: 17 },
    prompt: 'P42',
    summary: 'Blueprint installation sheets 10 to 17 for assemblies A1 to A9.',
  },
];

const CLASSROOM_TRACK = {
  id: 'classroom-build',
  title: 'Classroom build',
  prompt: null,
  summary: 'Hands-on build with a teacher: packet, EPL and blueprint together, marking checks and install checks.',
};

function buildPack() {
  const book = JSON.parse(readFileSync(BOOK_PATH, 'utf8'));
  const blueprint = JSON.parse(readFileSync(BLUEPRINT_PATH, 'utf8'));
  const tracks = [];

  for (const range of BOOK_RANGES) {
    if (range.chapter === 'gap') continue;
    const meta = BOOK_TRACKS[range.chapter];
    const rows = book.rows.filter((row) => row.chapter === range.chapter);
    const count = range.end - range.start + 1;
    if (!meta) throw new Error(`No track definition for ${range.chapter}`);
    if (rows.length !== count) throw new Error(`${range.chapter}: ledger rows ${rows.length} != ${count}`);
    tracks.push({
      id: meta.id,
      title: meta.title,
      group: 'book',
      chapter: range.chapter,
      sections: meta.sections,
      pages: { start: range.start, end: range.end, count },
      sheets: null,
      faces: null,
      prompt: range.prompt,
      summary: meta.summary,
      status: 'placeholder',
      trace: {
        trace_id: `tr.track.${meta.id}`,
        kind: 'book',
        ref: `book pp.${range.start}-${range.end} (COVERAGE.md ${range.chapter}; coverage ledger rows ${count})`,
        status: 'unverified',
      },
    });
  }

  for (const spec of BLUEPRINT_TRACKS) {
    const rows = blueprint.rows.filter((row) => row.sheet >= spec.sheets.start && row.sheet <= spec.sheets.end);
    const sheets = new Set(rows.map((row) => row.sheet)).size;
    const count = spec.sheets.end - spec.sheets.start + 1;
    if (sheets !== count) throw new Error(`${spec.id}: blueprint sheets ${sheets} != ${count}`);
    tracks.push({
      id: spec.id,
      title: spec.title,
      group: 'blueprint',
      chapter: null,
      sections: `sheets ${spec.sheets.start}-${spec.sheets.end}`,
      pages: null,
      sheets: { start: spec.sheets.start, end: spec.sheets.end, count },
      faces: rows.length,
      prompt: spec.prompt,
      summary: spec.summary,
      status: 'placeholder',
      trace: {
        trace_id: `tr.track.${spec.id}`,
        kind: 'blueprint',
        ref: `blueprint:packet RevA sheets ${spec.sheets.start}-${spec.sheets.end} (COVERAGE.md; coverage ledger faces ${rows.length})`,
        status: 'unverified',
      },
    });
  }

  tracks.push({
    id: CLASSROOM_TRACK.id,
    title: CLASSROOM_TRACK.title,
    group: 'classroom',
    chapter: null,
    sections: null,
    pages: null,
    sheets: null,
    faces: null,
    prompt: CLASSROOM_TRACK.prompt,
    summary: CLASSROOM_TRACK.summary,
    status: 'placeholder',
    trace: {
      trace_id: `tr.track.${CLASSROOM_TRACK.id}`,
      kind: 'classroom',
      ref: 'classroom:COVERAGE.md classroom routine (sanitized summary)',
      status: 'unverified',
    },
  });

  const bookRows = book.rows.filter((row) => row.chapter !== 'gap');
  const gapPages = book.rows.filter((row) => row.chapter === 'gap').map((row) => row.page).sort((a, b) => a - b);

  return {
    schemaVersion: 1,
    pack: 'tracks',
    meta: {
      title: 'Study tracks from the book, the blueprint and the classroom',
      rule: 'All tracks are open from the start. Every track is a placeholder until its pages are checked against the book or blueprint.',
      gapPages,
      counts: {
        tracks: tracks.length,
        bookTracks: tracks.filter((t) => t.group === 'book').length,
        blueprintTracks: tracks.filter((t) => t.group === 'blueprint').length,
        classroomTracks: tracks.filter((t) => t.group === 'classroom').length,
        bookPagesExisting: bookRows.length,
        bookPagesGap: gapPages.length,
        blueprintFaces: blueprint.rows.length,
        blueprintSheets: new Set(blueprint.rows.map((row) => row.sheet)).size,
      },
    },
    tracks,
  };
}

const pack = buildPack();
mkdirSync(path.dirname(OUT_PATH), { recursive: true });
writeFileSync(OUT_PATH, `${JSON.stringify(pack, null, 2)}\n`);
console.log(`Wrote ${path.relative(ROOT, OUT_PATH)} tracks=${pack.tracks.length}`);
