#!/usr/bin/env node
/**
 * Validate the P05 study tracks pack against its JSON Schema and the P04 coverage ledgers.
 * Every track is open and a placeholder with a sanitized source trace. No source = fail.
 * Also fail if any track is marked verified or carries a lock/xp/score/streak/pass gate.
 */
import Ajv2020 from 'ajv/dist/2020.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLUEPRINT_FACES, BOOK_RANGES, EXPECTED, loadLedgers } from './validate-coverage.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_PATH = path.join(ROOT, 'data/schema/tracks.schema.json');
const TRACKS_PATH = path.join(ROOT, 'data/packs/tracks.json');

const schema = JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: true });
const validateSchema = ajv.compile(schema);

const FORBIDDEN_KEYS = ['xp', 'level', 'lock', 'locked', 'unlock', 'score', 'streak', 'grade', 'pass', 'fail', 'prerequisite', 'requires'];

function schemaErrors(pack) {
  if (validateSchema(pack)) return [];
  return (validateSchema.errors ?? []).map((e) => {
    const where = e.instancePath || '/';
    return `schema ${where} ${e.message ?? 'is invalid'}${e.params?.missingProperty ? ` (${e.params.missingProperty})` : ''}`;
  });
}

function findForbiddenKeys(value, at, errors) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, i) => findForbiddenKeys(item, `${at}[${i}]`, errors));
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.includes(key.toLowerCase())) errors.push(`${at}: forbidden key ${key}`);
    findForbiddenKeys(child, `${at}.${key}`, errors);
  }
}

export function loadTracksPack() {
  return JSON.parse(readFileSync(TRACKS_PATH, 'utf8'));
}

export function validateTracksPack(pack, ledgers = loadLedgers()) {
  const errors = schemaErrors(pack);
  if (!pack || typeof pack !== 'object' || !Array.isArray(pack.tracks)) {
    return { ok: false, errors: errors.length ? errors : ['tracks: array missing'], counts: null };
  }
  const { book, blueprint } = ledgers;
  const tracks = pack.tracks;
  findForbiddenKeys(pack, 'pack', errors);

  const ids = new Set();
  for (const track of tracks) {
    const at = `track ${track?.id ?? '?'}`;
    if (ids.has(track?.id)) errors.push(`${at}: duplicate id`);
    ids.add(track?.id);
    if (track?.status !== 'placeholder') errors.push(`${at}: status must be placeholder`);
    const trace = track?.trace;
    if (!trace || typeof trace !== 'object') {
      errors.push(`${at}: no source trace`);
    } else {
      for (const key of ['trace_id', 'kind', 'ref', 'status']) {
        if (typeof trace[key] !== 'string' || !trace[key].trim()) errors.push(`${at}: source trace missing ${key}`);
      }
      if (trace.status === 'verified') errors.push(`${at}: track trace must not be verified`);
      if (trace.status !== 'unverified') errors.push(`${at}: track trace status must be unverified`);
    }
  }

  // Book tracks: 13 chapters cover the 412 existing pages exactly once and keep the gap pages separate.
  const bookTracks = tracks.filter((t) => t?.group === 'book');
  const ranges = BOOK_RANGES.filter((r) => r.chapter !== 'gap');
  if (bookTracks.length !== ranges.length) errors.push(`book tracks: expected ${ranges.length}, found ${bookTracks.length}`);
  const expectedBookPages = new Set();
  for (const range of ranges) {
    expectedBookPages.add(range.chapter);
    const track = bookTracks.find((t) => t?.chapter === range.chapter);
    if (!track) {
      errors.push(`book track missing for ${range.chapter}`);
      continue;
    }
    const at = `track ${track.id}`;
    const count = range.end - range.start + 1;
    if (track.pages?.start !== range.start || track.pages?.end !== range.end || track.pages?.count !== count) {
      errors.push(`${at}: pages must be pp.${range.start}-${range.end} (${count} pages)`);
    }
    if (track.prompt !== range.prompt) errors.push(`${at}: prompt ${String(track.prompt)} expected ${String(range.prompt)}`);
    if (track.sheets !== null || track.faces !== null) errors.push(`${at}: book track must not have sheets or faces`);
    if (track.trace?.kind !== 'book') errors.push(`${at}: trace kind must be book`);
    const rows = book.rows.filter((row) => row.chapter === range.chapter);
    if (rows.length !== count) errors.push(`${at}: ledger rows ${rows.length} expected ${count}`);
    if (rows.some((row) => row.status !== 'placeholder')) errors.push(`${at}: every ledger page must stay a placeholder`);
    if (rows.some((row) => row.trace?.status !== 'unverified')) errors.push(`${at}: every ledger trace must stay unverified`);
  }
  for (const track of bookTracks) {
    if (!expectedBookPages.has(track?.chapter)) errors.push(`track ${track?.id}: unknown book chapter ${String(track?.chapter)}`);
  }
  const coveredPages = new Set();
  for (const track of bookTracks) {
    if (!track?.pages) continue;
    for (let page = track.pages.start; page <= track.pages.end; page++) {
      if (coveredPages.has(page)) errors.push(`track ${track.id}: page ${page} covered twice`);
      coveredPages.add(page);
    }
  }
  if (coveredPages.size !== EXPECTED.bookExisting) errors.push(`book tracks: expected ${EXPECTED.bookExisting} pages, found ${coveredPages.size}`);
  const gapPages = pack.meta?.gapPages ?? [];
  for (const page of gapPages) {
    if (coveredPages.has(page)) errors.push(`gap page ${page} must not sit in a track`);
    const row = book.rows.find((r) => r.page === page);
    if (!row || row.status !== 'gap') errors.push(`gap page ${page} missing from the book ledger`);
  }
  if (gapPages.length !== EXPECTED.bookGaps) errors.push(`gap pages: expected ${EXPECTED.bookGaps}, found ${gapPages.length}`);

  // Blueprint tracks: 3 groups cover all 31 faces under all 21 numbered sheets exactly once.
  const blueprintTracks = tracks.filter((t) => t?.group === 'blueprint');
  const blueprintRows = blueprint.rows;
  const seenFaces = new Set();
  const seenSheets = new Set();
  let faceTotal = 0;
  for (const track of blueprintTracks) {
    const at = `track ${track.id}`;
    if (!track.sheets || !Number.isInteger(track.sheets.start) || !Number.isInteger(track.sheets.end)) {
      errors.push(`${at}: blueprint track needs a sheet range`);
      continue;
    }
    const sheetCount = track.sheets.end - track.sheets.start + 1;
    if (track.sheets.count !== sheetCount) errors.push(`${at}: sheets.count must be ${sheetCount}`);
    const rows = blueprintRows.filter((row) => row.sheet >= track.sheets.start && row.sheet <= track.sheets.end);
    const sheets = new Set(rows.map((row) => row.sheet));
    if (sheets.size !== sheetCount) errors.push(`${at}: sheets ${sheets.size} expected ${sheetCount}`);
    if (track.faces !== rows.length) errors.push(`${at}: faces ${String(track.faces)} expected ${rows.length}`);
    if (track.pages !== null || track.chapter !== null) errors.push(`${at}: blueprint track must not have pages or chapter`);
    if (track.trace?.kind !== 'blueprint') errors.push(`${at}: trace kind must be blueprint`);
    for (const row of rows) {
      if (seenFaces.has(row.face)) errors.push(`${at}: face ${row.face} covered twice`);
      seenFaces.add(row.face);
      seenSheets.add(row.sheet);
      if (row.status !== 'placeholder') errors.push(`${at}: face ${row.face} must stay a placeholder`);
      if (row.trace?.status !== 'unverified') errors.push(`${at}: face ${row.face} trace must stay unverified`);
    }
    faceTotal += rows.length;
  }
  if (blueprintTracks.length !== 3) errors.push(`blueprint tracks: expected 3, found ${blueprintTracks.length}`);
  if (faceTotal !== EXPECTED.blueprintRows) errors.push(`blueprint tracks: expected ${EXPECTED.blueprintRows} faces, found ${faceTotal}`);
  for (const expected of BLUEPRINT_FACES) {
    if (!seenFaces.has(expected.face)) errors.push(`blueprint tracks: missing face ${expected.face}`);
  }
  for (let sheet = 1; sheet <= EXPECTED.blueprintSheets; sheet++) {
    if (!seenSheets.has(sheet)) errors.push(`blueprint tracks: missing numbered sheet ${sheet}`);
  }
  if (seenSheets.size !== EXPECTED.blueprintSheets) errors.push(`blueprint tracks: expected ${EXPECTED.blueprintSheets} sheets, found ${seenSheets.size}`);

  // Classroom track: one open title-only routine, no invented pages or sheets.
  const classroomTracks = tracks.filter((t) => t?.group === 'classroom');
  if (classroomTracks.length !== 1) errors.push(`classroom tracks: expected 1, found ${classroomTracks.length}`);
  for (const track of classroomTracks) {
    const at = `track ${track.id}`;
    if (track.pages !== null || track.sheets !== null || track.faces !== null) errors.push(`${at}: classroom track must not have pages, sheets or faces`);
    if (track.chapter !== null) errors.push(`${at}: classroom track must not have a book chapter`);
    if (track.trace?.kind !== 'classroom') errors.push(`${at}: trace kind must be classroom`);
  }

  // All tracks open and fresh: counts match the actual pack.
  const counts = {
    tracks: tracks.length,
    bookTracks: bookTracks.length,
    blueprintTracks: blueprintTracks.length,
    classroomTracks: classroomTracks.length,
    bookPages: coveredPages.size,
    gapPages: gapPages.length,
    blueprintFaces: seenFaces.size,
    blueprintSheets: seenSheets.size,
  };
  const metaCounts = pack.meta?.counts;
  if (!metaCounts) {
    errors.push('meta.counts missing');
  } else {
    if (metaCounts.tracks !== counts.tracks) errors.push(`meta.counts.tracks ${metaCounts.tracks} expected ${counts.tracks}`);
    if (metaCounts.bookTracks !== counts.bookTracks) errors.push(`meta.counts.bookTracks ${metaCounts.bookTracks} expected ${counts.bookTracks}`);
    if (metaCounts.blueprintTracks !== counts.blueprintTracks) errors.push(`meta.counts.blueprintTracks ${metaCounts.blueprintTracks} expected ${counts.blueprintTracks}`);
    if (metaCounts.classroomTracks !== counts.classroomTracks) errors.push(`meta.counts.classroomTracks ${metaCounts.classroomTracks} expected ${counts.classroomTracks}`);
    if (metaCounts.bookPagesExisting !== counts.bookPages) errors.push(`meta.counts.bookPagesExisting ${metaCounts.bookPagesExisting} expected ${counts.bookPages}`);
    if (metaCounts.bookPagesGap !== counts.gapPages) errors.push(`meta.counts.bookPagesGap ${metaCounts.bookPagesGap} expected ${counts.gapPages}`);
    if (metaCounts.blueprintFaces !== counts.blueprintFaces) errors.push(`meta.counts.blueprintFaces ${metaCounts.blueprintFaces} expected ${counts.blueprintFaces}`);
    if (metaCounts.blueprintSheets !== counts.blueprintSheets) errors.push(`meta.counts.blueprintSheets ${metaCounts.blueprintSheets} expected ${counts.blueprintSheets}`);
  }

  return { ok: errors.length === 0, errors, counts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let result;
  try {
    result = validateTracksPack(loadTracksPack());
  } catch (error) {
    console.error(`FAIL tracks pack validation: ${error.message}`);
    process.exit(1);
  }
  if (!result.ok) {
    console.error(`FAIL tracks pack validation (${result.errors.length} errors)`);
    for (const error of result.errors) console.error(`- ${error}`);
    process.exit(1);
  }
  const c = result.counts;
  console.log(`OK tracks=${c.tracks} book=${c.bookTracks} blueprint=${c.blueprintTracks} classroom=${c.classroomTracks} book_pages=${c.bookPages} gap=${c.gapPages} faces=${c.blueprintFaces} sheets=${c.blueprintSheets} all_open=yes source_missing=fail`);
}
