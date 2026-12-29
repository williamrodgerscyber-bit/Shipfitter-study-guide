#!/usr/bin/env node
/**
 * Validate the P04 coverage ledgers against the JSON Schema and canonical counts.
 * Counts: book 412 existing pages + pp.40-43 nonexistent = 416 rows;
 * blueprint 31 sheet-faces under 21 numbered sheets.
 * Every row must carry a source trace. No source = fail.
 */
import Ajv2020 from 'ajv/dist/2020.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_PATH = path.join(ROOT, 'data/schema/coverage.schema.json');
const BOOK_PATH = path.join(ROOT, 'data/coverage/book-ledger.json');
const BLUEPRINT_PATH = path.join(ROOT, 'data/coverage/blueprint-ledger.json');

export const EXPECTED = Object.freeze({
  bookRows: 416,
  bookExisting: 412,
  bookGaps: 4,
  blueprintRows: 31,
  blueprintSheets: 21,
});

// Canonical page ranges and prompt column from docs/agent/COVERAGE.md.
export const BOOK_RANGES = Object.freeze([
  { chapter: 'Front', start: 1, end: 39, prompt: 'P20' },
  { chapter: 'gap', start: 40, end: 43, prompt: null },
  { chapter: 'Ch1', start: 44, end: 61, prompt: 'P21' },
  { chapter: 'Ch2', start: 62, end: 161, prompt: 'P22-27' },
  { chapter: 'Ch3', start: 162, end: 171, prompt: 'P28' },
  { chapter: 'Ch4', start: 172, end: 193, prompt: 'P29' },
  { chapter: 'Ch5', start: 194, end: 215, prompt: 'P30' },
  { chapter: 'Ch6', start: 216, end: 225, prompt: 'P31' },
  { chapter: 'Ch7', start: 226, end: 275, prompt: 'P32-33' },
  { chapter: 'Ch8', start: 276, end: 299, prompt: 'P34' },
  { chapter: 'Ch9', start: 300, end: 325, prompt: 'P35' },
  { chapter: 'Ch10', start: 326, end: 341, prompt: 'P36' },
  { chapter: 'Ch11', start: 342, end: 351, prompt: 'P37' },
  { chapter: 'Ch12', start: 352, end: 416, prompt: 'P38-43' },
]);

// Canonical blueprint packet faces from docs/agent/COVERAGE.md:
// 21 numbered sheets (1-21), with sub-sheets 6-1..6-3, 7-1..7-5 and 8-1..8-5.
export const BLUEPRINT_FACES = Object.freeze([
  { sheet: 1, face: '1', label: 'Title' },
  { sheet: 2, face: '2', label: 'Contents' },
  { sheet: 3, face: '3', label: 'Reservations' },
  { sheet: 4, face: '4', label: 'Revisions' },
  { sheet: 5, face: '5', label: 'References' },
  { sheet: 6, face: '6-1', label: 'Notes 1' },
  { sheet: 6, face: '6-2', label: 'Notes 2' },
  { sheet: 6, face: '6-3', label: 'Notes 3' },
  { sheet: 7, face: '7-1', label: 'EPL 1' },
  { sheet: 7, face: '7-2', label: 'EPL 2' },
  { sheet: 7, face: '7-3', label: 'EPL 3' },
  { sheet: 7, face: '7-4', label: 'EPL 4' },
  { sheet: 7, face: '7-5', label: 'EPL 5' },
  { sheet: 8, face: '8-1', label: 'JSI 1' },
  { sheet: 8, face: '8-2', label: 'JSI 2' },
  { sheet: 8, face: '8-3', label: 'JSI 3' },
  { sheet: 8, face: '8-4', label: 'JSI 4' },
  { sheet: 8, face: '8-5', label: 'Weld symbols' },
  { sheet: 9, face: '9', label: 'Isometric' },
  { sheet: 10, face: '10', label: 'Installation 10' },
  { sheet: 11, face: '11', label: 'Installation 11' },
  { sheet: 12, face: '12', label: 'Installation 12' },
  { sheet: 13, face: '13', label: 'Installation 13' },
  { sheet: 14, face: '14', label: 'Installation 14' },
  { sheet: 15, face: '15', label: 'Installation 15' },
  { sheet: 16, face: '16', label: 'Installation 16' },
  { sheet: 17, face: '17', label: 'Installation 17' },
  { sheet: 18, face: '18', label: 'Manufacturing 18' },
  { sheet: 19, face: '19', label: 'Manufacturing 19' },
  { sheet: 20, face: '20', label: 'Manufacturing 20' },
  { sheet: 21, face: '21', label: 'Manufacturing 21' },
]);

const schema = JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: true });
const validateSchema = ajv.compile(schema);

function schemaErrors(ledger) {
  if (validateSchema(ledger)) return [];
  return (validateSchema.errors ?? []).map((e) => {
    const where = e.instancePath || '/';
    return `schema ${where} ${e.message ?? 'is invalid'}${e.params?.missingProperty ? ` (${e.params.missingProperty})` : ''}`;
  });
}

function checkTrace(row, at, errors) {
  const trace = row?.trace;
  if (!trace || typeof trace !== 'object' || Array.isArray(trace)) {
    errors.push(`${at}: no source trace`);
    return;
  }
  for (const key of ['trace_id', 'kind', 'ref', 'status']) {
    if (typeof trace[key] !== 'string' || !trace[key].trim()) errors.push(`${at}: source trace missing ${key}`);
  }
}

export function validateLedger(ledger) {
  const errors = schemaErrors(ledger);
  if (!ledger || typeof ledger !== 'object' || !Array.isArray(ledger.rows)) {
    return { errors: errors.length ? errors : ['ledger: rows missing'], counts: null };
  }
  const rows = ledger.rows;

  rows.forEach((row, i) => {
    const at = `row ${row?.id ?? i}`;
    checkTrace(row, at, errors);
  });

  if (ledger.ledger === 'book') {
    if (rows.length !== EXPECTED.bookRows) errors.push(`book: expected ${EXPECTED.bookRows} rows, found ${rows.length}`);
    const byPage = new Map();
    for (const row of rows) {
      if (!Number.isInteger(row?.page)) continue;
      if (byPage.has(row.page)) errors.push(`book: duplicate page ${row.page}`);
      byPage.set(row.page, row);
    }
    let existing = 0;
    let gaps = 0;
    for (const range of BOOK_RANGES) {
      for (let page = range.start; page <= range.end; page++) {
        const row = byPage.get(page);
        if (!row) {
          errors.push(`book: missing page ${page} (${range.chapter})`);
          continue;
        }
        if (row.chapter !== range.chapter) errors.push(`book p.${page}: chapter ${row.chapter} expected ${range.chapter}`);
        if (row.prompt !== range.prompt) errors.push(`book p.${page}: prompt ${String(row.prompt)} expected ${String(range.prompt)}`);
        if (range.chapter === 'gap') {
          gaps++;
          if (row.status !== 'gap') errors.push(`book p.${page}: gap page must have status gap`);
          if (row.trace?.status !== 'gap') errors.push(`book p.${page}: gap page trace status must be gap`);
        } else {
          existing++;
          if (row.status !== 'placeholder') errors.push(`book p.${page}: existing page must be a placeholder`);
          if (row.trace?.status !== 'unverified') errors.push(`book p.${page}: placeholder trace status must be unverified`);
        }
        if (row.trace?.kind !== 'book') errors.push(`book p.${page}: trace kind must be book`);
      }
    }
    for (const page of byPage.keys()) {
      if (page < 1 || page > 416) errors.push(`book: page ${page} outside 1-416`);
    }
    if (existing !== EXPECTED.bookExisting) errors.push(`book: expected ${EXPECTED.bookExisting} existing pages, found ${existing}`);
    if (gaps !== EXPECTED.bookGaps) errors.push(`book: expected ${EXPECTED.bookGaps} gap pages, found ${gaps}`);
    return {
      errors,
      counts: { rows: rows.length, existing, gaps, chapters: BOOK_RANGES.map((r) => ({ chapter: r.chapter, pages: r.end - r.start + 1 })) },
    };
  }

  if (ledger.ledger === 'blueprint') {
    if (rows.length !== EXPECTED.blueprintRows) errors.push(`blueprint: expected ${EXPECTED.blueprintRows} rows, found ${rows.length}`);
    const expectedByFace = new Map(BLUEPRINT_FACES.map((f) => [f.face, f]));
    const seenFaces = new Set();
    const seenSheets = new Set();
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      if (seenFaces.has(row.face)) errors.push(`blueprint: duplicate face ${row.face}`);
      seenFaces.add(row.face);
      if (Number.isInteger(row.sheet)) seenSheets.add(row.sheet);
      const expected = expectedByFace.get(row.face);
      if (!expected) {
        errors.push(`blueprint: unknown face ${String(row.face)}`);
      } else if (row.sheet !== expected.sheet) {
        errors.push(`blueprint face ${row.face}: sheet ${row.sheet} expected ${expected.sheet}`);
      }
      if (row.status !== 'placeholder') errors.push(`blueprint face ${String(row.face)}: must be a placeholder`);
      if (row.trace?.kind !== 'blueprint') errors.push(`blueprint face ${String(row.face)}: trace kind must be blueprint`);
      if (row.trace?.status !== 'unverified') errors.push(`blueprint face ${String(row.face)}: placeholder trace status must be unverified`);
    }
    for (const expected of BLUEPRINT_FACES) {
      if (!seenFaces.has(expected.face)) errors.push(`blueprint: missing face ${expected.face}`);
    }
    if (seenFaces.size !== EXPECTED.blueprintRows) errors.push(`blueprint: expected ${EXPECTED.blueprintRows} faces, found ${seenFaces.size}`);
    if (seenSheets.size !== EXPECTED.blueprintSheets) errors.push(`blueprint: expected ${EXPECTED.blueprintSheets} numbered sheets, found ${seenSheets.size}`);
    for (let sheet = 1; sheet <= 21; sheet++) {
      if (!seenSheets.has(sheet)) errors.push(`blueprint: missing numbered sheet ${sheet}`);
    }
    return {
      errors,
      counts: { rows: rows.length, faces: seenFaces.size, sheets: seenSheets.size },
    };
  }

  errors.push(`ledger: unknown ledger ${String(ledger.ledger)}`);
  return { errors, counts: null };
}

export function loadLedgers() {
  return {
    book: JSON.parse(readFileSync(BOOK_PATH, 'utf8')),
    blueprint: JSON.parse(readFileSync(BLUEPRINT_PATH, 'utf8')),
  };
}

export function validateCoverage(ledgers = loadLedgers()) {
  const book = validateLedger(ledgers.book);
  const blueprint = validateLedger(ledgers.blueprint);
  return {
    ok: book.errors.length === 0 && blueprint.errors.length === 0,
    errors: [...book.errors.map((e) => `book: ${e}`), ...blueprint.errors.map((e) => `blueprint: ${e}`)],
    counts: { book: book.counts, blueprint: blueprint.counts },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let result;
  try {
    result = validateCoverage();
  } catch (error) {
    console.error(`FAIL coverage ledger validation: ${error.message}`);
    process.exit(1);
  }
  if (!result.ok) {
    console.error(`FAIL coverage ledger validation (${result.errors.length} errors)`);
    for (const error of result.errors) console.error(`- ${error}`);
    process.exit(1);
  }
  const b = result.counts.book;
  const p = result.counts.blueprint;
  console.log(`OK book=${b.rows} existing=${b.existing} gap=${b.gaps} blueprint_faces=${p.faces} blueprint_sheets=${p.sheets} source_missing=fail`);
}
