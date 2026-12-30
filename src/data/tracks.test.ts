import { describe, expect, it } from 'vitest';
import pack from '../../data/packs/tracks.json';
import bookLedger from '../../data/coverage/book-ledger.json';
import blueprintLedger from '../../data/coverage/blueprint-ledger.json';
import { validateTracksPack } from '../../scripts/validate-packs.mjs';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const ledgers = { book: bookLedger as any, blueprint: blueprintLedger as any };
const packData = pack as any;

describe('study tracks pack and schema (P05)', () => {
  it('passes schema and ledger cross-checks: 17 open placeholder tracks covering 412 pages and 31 faces', () => {
    const result = validateTracksPack(packData, ledgers);
    expect(result.errors).toEqual([]);
    expect(result.counts).toEqual({
      tracks: 17,
      bookTracks: 13,
      blueprintTracks: 3,
      classroomTracks: 1,
      bookPages: 412,
      gapPages: 4,
      blueprintFaces: 31,
      blueprintSheets: 21,
    });
    const bookFaces = packData.tracks.filter((t: any) => t.group !== 'book');
    for (const track of bookFaces) {
      expect(track.status).toBe('placeholder');
      expect(track.trace.status).toBe('unverified');
    }
  });

  it('fails a track with no source trace', () => {
    const bad = clone(packData);
    delete bad.tracks[0].trace;
    const result = validateTracksPack(bad, ledgers);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.join('\n')).toContain('trace');
  });

  it('fails a track marked verified, scored, locked or gated', () => {
    const verified = clone(packData);
    verified.tracks[0].status = 'verified';
    expect(validateTracksPack(verified, ledgers).errors.join('\n')).toContain('placeholder');

    const verifiedTrace = clone(packData);
    verifiedTrace.tracks[0].trace.status = 'verified';
    expect(validateTracksPack(verifiedTrace, ledgers).errors.join('\n')).toContain('verified');

    const locked = clone(packData);
    locked.tracks[0].locked = true;
    expect(validateTracksPack(locked, ledgers).errors.join('\n')).toContain('forbidden key locked');

    const scored = clone(packData);
    scored.tracks[0].score = 1;
    scored.tracks[0].xp = 10;
    const errors = validateTracksPack(scored, ledgers).errors.join('\n');
    expect(errors).toContain('forbidden key score');
    expect(errors).toContain('forbidden key xp');
  });

  it('fails when a book track loses its pages, changes its prompt or includes gap pages', () => {
    const wrongPages = clone(packData);
    wrongPages.tracks[1].pages.end = 60;
    expect(validateTracksPack(wrongPages, ledgers).errors.length).toBeGreaterThan(0);

    const wrongPrompt = clone(packData);
    wrongPrompt.tracks[0].prompt = 'P99';
    expect(validateTracksPack(wrongPrompt, ledgers).errors.length).toBeGreaterThan(0);

    const gapInside = clone(packData);
    gapInside.tracks[0].pages = { start: 1, end: 43, count: 43 };
    expect(validateTracksPack(gapInside, ledgers).errors.join('\n')).toContain('gap page');
  });

  it('fails when a blueprint face is missing from the tracks', () => {
    const bad = clone(packData);
    bad.tracks = bad.tracks.filter((t: any) => t.id !== 'blueprint-installation');
    const result = validateTracksPack(bad, ledgers);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.join('\n')).toContain('blueprint');
  });

  it('fails when the track or page counts are wrong', () => {
    const wrongMeta = clone(packData);
    wrongMeta.meta.counts.tracks = 16;
    expect(validateTracksPack(wrongMeta, ledgers).errors.join('\n')).toContain('meta.counts.tracks');

    const missingTrack = clone(packData);
    missingTrack.tracks = missingTrack.tracks.filter((t: any) => t.id !== 'ch3-materials-shapes');
    missingTrack.meta.counts.tracks = 16;
    expect(validateTracksPack(missingTrack, ledgers).errors.length).toBeGreaterThan(0);
  });
});
