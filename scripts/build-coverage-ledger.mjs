#!/usr/bin/env node
/**
 * Build the deterministic P04 coverage ledger placeholder files.
 * Canonical counts and labels come from docs/agent/COVERAGE.md.
 * Writes data/coverage/book-ledger.json and data/coverage/blueprint-ledger.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLUEPRINT_FACES, BOOK_RANGES } from './validate-coverage.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'data/coverage');

const bookRows = [];
for (const range of BOOK_RANGES) {
  for (let page = range.start; page <= range.end; page++) {
    const padded = String(page).padStart(4, '0');
    const id = `book.p${padded}`;
    if (range.chapter === 'gap') {
      bookRows.push({
        id,
        page,
        chapter: 'gap',
        prompt: null,
        status: 'gap',
        trace: {
          trace_id: `tr.book.p${padded}`,
          kind: 'book',
          ref: 'book:pp.40-43 (nonexistent pages)',
          status: 'gap',
        },
      });
    } else {
      bookRows.push({
        id,
        page,
        chapter: range.chapter,
        prompt: range.prompt,
        status: 'placeholder',
        trace: {
          trace_id: `tr.book.p${padded}`,
          kind: 'book',
          ref: `book:p.${page}`,
          status: 'unverified',
        },
      });
    }
  }
}

const blueprintRows = BLUEPRINT_FACES.map((f) => {
  const absent = f.sheet === 3 || f.sheet === 4;
  const ref = `blueprint:packet RevA sheet ${f.face} (${f.label}${absent ? '; sheet absent in RevA, heading UNVERIFIED' : ''})`;
  return {
    id: `bp.s${f.face}`,
    sheet: f.sheet,
    face: f.face,
    label: f.label,
    status: 'placeholder',
    trace: {
      trace_id: `tr.bp.s${f.face}`,
      kind: 'blueprint',
      ref,
      status: 'unverified',
    },
  };
});

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(
  path.join(OUT_DIR, 'book-ledger.json'),
  `${JSON.stringify({ schemaVersion: 1, ledger: 'book', rows: bookRows }, null, 2)}\n`,
);
writeFileSync(
  path.join(OUT_DIR, 'blueprint-ledger.json'),
  `${JSON.stringify({ schemaVersion: 1, ledger: 'blueprint', rows: blueprintRows }, null, 2)}\n`,
);
console.log(`wrote book-ledger.json rows=${bookRows.length} blueprint-ledger.json rows=${blueprintRows.length}`);
