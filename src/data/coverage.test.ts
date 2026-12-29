import { describe, expect, it } from 'vitest';
import bookLedger from '../../data/coverage/book-ledger.json';
import blueprintLedger from '../../data/coverage/blueprint-ledger.json';
import { BLUEPRINT_FACES, BOOK_RANGES, EXPECTED, validateCoverage, validateLedger } from '../../scripts/validate-coverage.mjs';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const book = bookLedger as { schemaVersion: number; ledger: string; rows: any[] };
const blueprint = blueprintLedger as { schemaVersion: number; ledger: string; rows: any[] };

describe('coverage ledger counts and schema (P04)', () => {
  it('book ledger has 416 rows: 412 existing pages plus 4 nonexistent pages', () => {
    const result = validateLedger(book);
    expect(result.errors).toEqual([]);
    expect(result.counts?.rows).toBe(EXPECTED.bookRows);
    expect(result.counts?.existing).toBe(412);
    expect(result.counts?.gaps).toBe(4);

    const existing = book.rows.filter((r) => r.status === 'placeholder').map((r) => r.page).sort((a, b) => a - b);
    const gaps = book.rows.filter((r) => r.status === 'gap').map((r) => r.page);
    expect(existing).toHaveLength(412);
    expect(gaps).toEqual([40, 41, 42, 43]);
    expect(existing).toEqual([
      ...Array.from({ length: 39 }, (_, i) => i + 1),
      ...Array.from({ length: 373 }, (_, i) => i + 44),
    ]);
  });

  it('book chapter page counts match COVERAGE.md', () => {
    const expectedChapters: Record<string, number> = {
      Front: 39, Ch1: 18, Ch2: 100, Ch3: 10, Ch4: 22, Ch5: 22, Ch6: 10,
      Ch7: 50, Ch8: 24, Ch9: 26, Ch10: 16, Ch11: 10, Ch12: 65,
    };
    const counts: Record<string, number> = {};
    for (const row of book.rows) counts[row.chapter] = (counts[row.chapter] ?? 0) + 1;
    for (const [chapter, count] of Object.entries(expectedChapters)) expect(counts[chapter], chapter).toBe(count);
    expect(counts.gap).toBe(4);
    expect(book.rows.filter((r) => r.chapter !== 'gap')).toHaveLength(412);
    expect(BOOK_RANGES.reduce((n, r) => n + (r.chapter === 'gap' ? 0 : r.end - r.start + 1), 0)).toBe(412);
  });

  it('blueprint ledger has 31 sheet-face rows under 21 numbered sheets', () => {
    const result = validateLedger(blueprint);
    expect(result.errors).toEqual([]);
    expect(result.counts?.faces).toBe(31);
    expect(result.counts?.sheets).toBe(21);
    expect(blueprint.rows).toHaveLength(31);
    expect(new Set(blueprint.rows.map((r) => r.face)).size).toBe(31);
    expect(new Set(blueprint.rows.map((r) => r.sheet)).size).toBe(21);
    expect([...new Set(blueprint.rows.map((r) => r.sheet))].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 21 }, (_, i) => i + 1),
    );
    expect(BLUEPRINT_FACES).toHaveLength(31);
    expect(new Set(BLUEPRINT_FACES.map((f) => f.sheet)).size).toBe(21);
  });

  it('both ledgers pass full validation with schemaVersion 1', () => {
    const result = validateCoverage({ book, blueprint });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(book.schemaVersion).toBe(1);
    expect(blueprint.schemaVersion).toBe(1);
    expect(book.ledger).toBe('book');
    expect(blueprint.ledger).toBe('blueprint');
  });

  it('every row carries a source trace and all rows are placeholders or gaps', () => {
    for (const row of [...book.rows, ...blueprint.rows]) {
      expect(row.trace, row.id).toBeTruthy();
      expect(typeof row.trace.trace_id, row.id).toBe('string');
      expect(['book', 'blueprint', 'classroom']).toContain(row.trace.kind);
      expect(typeof row.trace.ref, row.id).toBe('string');
      expect(row.trace.ref.length, row.id).toBeGreaterThan(0);
      expect(['verified', 'unverified', 'gap']).toContain(row.trace.status);
      expect(row.status, row.id).not.toBe('verified');
    }
    expect(book.rows.filter((r) => r.trace.status === 'verified')).toHaveLength(0);
    expect(blueprint.rows.filter((r) => r.trace.status === 'verified')).toHaveLength(0);
  });
});

describe('coverage ledger validator: no source = fail', () => {
  it('fails a book row with no trace', () => {
    const bad = clone(book);
    delete bad.rows[0].trace;
    const result = validateLedger(bad);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.join('\n')).toContain('trace');
  });

  it('fails a blueprint row with no trace', () => {
    const bad = clone(blueprint);
    delete bad.rows[0].trace;
    const result = validateLedger(bad);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.join('\n')).toContain('trace');
  });

  it('fails a row whose trace is empty or has no ref', () => {
    const bad = clone(book);
    bad.rows[10].trace = {};
    let result = validateLedger(bad);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.join('\n')).toContain('source trace');

    const badRef = clone(blueprint);
    badRef.rows[4].trace.ref = '   ';
    result = validateLedger(badRef);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.join('\n')).toContain('trace');
  });

  it('fails wrong counts even when traces are present', () => {
    const missingPage = clone(book);
    missingPage.rows = missingPage.rows.filter((r) => r.page !== 416);
    expect(validateLedger(missingPage).errors.length).toBeGreaterThan(0);

    const missingFace = clone(blueprint);
    missingFace.rows = missingFace.rows.filter((r) => r.face !== '8-5');
    expect(validateLedger(missingFace).errors.length).toBeGreaterThan(0);

    const extraBlueprint = clone(blueprint);
    extraBlueprint.rows.push(clone(blueprint.rows[0]));
    expect(validateLedger(extraBlueprint).errors.length).toBeGreaterThan(0);
  });

  it('fails wrong ledger label or schema version', () => {
    const wrongLabel = clone(book) as { schemaVersion: number; ledger: string; rows: any[] };
    wrongLabel.ledger = 'blueprint';
    expect(validateLedger(wrongLabel).errors.length).toBeGreaterThan(0);

    const wrongVersion = clone(blueprint) as { schemaVersion: number; ledger: string; rows: any[] };
    wrongVersion.schemaVersion = 2;
    expect(validateLedger(wrongVersion).errors.length).toBeGreaterThan(0);
  });
});
