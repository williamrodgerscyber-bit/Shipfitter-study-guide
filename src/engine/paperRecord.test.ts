import { afterEach, expect, it, vi } from 'vitest';
import {
  emptySave,
  STORE_KEY,
  exportSave,
  sha256Hex,
  stableStringify,
} from './storage';
import {
  paperKey,
  portableExport,
  portableImport,
  restorePaperImport,
  fresh,
  validBook,
} from './paperRecord';
import { webcrypto } from 'node:crypto';
afterEach(() => vi.unstubAllGlobals());
function setup() {
  const state = new Map<string, string>();
  const storage = {
    getItem: (k: string) => state.get(k) ?? null,
    setItem: (k: string, v: string) => state.set(k, v),
    removeItem: (k: string) => state.delete(k),
  };
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('window', { confirm: () => true, crypto: webcrypto });
  vi.stubGlobal('crypto', webcrypto);
  const book = {
    id: 0,
    mode: 'Teach Me',
    pages: { 0: { ...fresh(), scratch: 'sample', step: 2, done: true } },
  };
  storage.setItem(paperKey, JSON.stringify(book));
  return { storage, state, book };
}
it('round trips paper data and retains absent records', async () => {
  const { storage, state, book } = setup();
  const file = await portableExport();
  const classic = JSON.stringify({ ...emptySave(), last: 'dec-add' });
  storage.setItem(STORE_KEY, classic);
  storage.removeItem(paperKey);
  await portableImport(file);
  expect(state.get(STORE_KEY)).toBe(classic);
  expect(JSON.parse(state.get(paperKey)!)).toEqual(book);
  restorePaperImport();
  expect(state.has(paperKey)).toBe(false);
  restorePaperImport();
  await portableImport(await exportSave(emptySave()));
  expect(JSON.parse(state.get(paperKey)!)).toEqual(book);
});
it('rejects invalid pages even with a matching checksum', async () => {
  const { book, state } = setup();
  const before = new Map(state);
  const bad = { ...book, pages: { 0: { ...book.pages[0], done: 'yes' } } };
  expect(validBook(bad)).toBe(false);
  const data = { paper: bad };
  await expect(
    portableImport(
      JSON.stringify({
        schemaVersion: 3,
        data,
        sha256: await sha256Hex(stableStringify(data)),
        exported_at: new Date().toISOString(),
      }),
    ),
  ).rejects.toThrow();
  expect(state).toEqual(before);
});
it('rolls back a partial write on storage failure', async () => {
  const { storage, state } = setup();
  storage.setItem(STORE_KEY, JSON.stringify(emptySave()));
  const file = await portableExport();
  storage.removeItem(paperKey);
  const before = new Map(state);
  const put = storage.setItem;
  storage.setItem = (k, v) => {
    if (k === STORE_KEY) throw Error('quota');
    return put(k, v);
  };
  await expect(portableImport(file)).rejects.toThrow();
  expect(state).toEqual(before);
});
