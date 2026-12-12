// The baseline "AI Changes" compares against: for each set (a size at one screen and look) the hashes, the words and a small preview of every picture of the last run that was kept, in the browser's
// own storage (IndexedDB, its own database so the capture store's version never moves). Nothing is sent anywhere. A set is dropped, oldest first, past MAX_SETS (a changed screen or look is a
// new set, never compared with the old one). This file is the logic over a small `BaselineBackend`; `memoryBaseline` is the tests' and what a browser with no storage falls back to.
import type { BaseRow } from './review-model.ts';

export interface BaseMeta {
  set: string;
  /** the run that wrote it (a run that is already the baseline has no earlier one to compare with: AI Changes says so) */
  run: string;
  build: string;
  at: string;
  rows: number;
}
export interface BaselineBackend {
  listSets(): Promise<BaseMeta[]>;
  getMeta(set: string): Promise<BaseMeta | null>;
  putMeta(m: BaseMeta): Promise<void>;
  readRows(set: string): Promise<BaseRow[]>;
  putRows(set: string, rows: readonly BaseRow[], previews: ReadonlyMap<string, Uint8Array>): Promise<void>;
  readPreview(set: string, key: string): Promise<Uint8Array | null>;
  deleteRows(set: string, keys: readonly string[]): Promise<void>;
  deleteSet(set: string): Promise<void>;
}
/** Sets kept: a size at a screen and look is one; a handful of sizes and both looks fit. */
export const MAX_SETS = 12;

export function memoryBaseline(): BaselineBackend {
  const metas = new Map<string, BaseMeta>(), rows = new Map<string, Map<string, BaseRow>>(), previews = new Map<string, Map<string, Uint8Array>>();
  const rowsOf = (s: string): Map<string, BaseRow> => rows.get(s) ?? rows.set(s, new Map()).get(s)!;
  const prevOf = (s: string): Map<string, Uint8Array> => previews.get(s) ?? previews.set(s, new Map()).get(s)!;
  return {
    async listSets() { return [...metas.values()].map((m) => ({ ...m })); },
    async getMeta(s) { const m = metas.get(s); return m ? { ...m } : null; },
    async putMeta(m) { metas.set(m.set, { ...m }); },
    async readRows(s) { return [...rowsOf(s).values()].map((r) => ({ ...r })); },
    async putRows(s, rs, ps) { for (const r of rs) rowsOf(s).set(r.key, { ...r }); for (const [k, v] of ps) prevOf(s).set(k, v.slice()); },
    async readPreview(s, k) { return prevOf(s).get(k) ?? null; },
    async deleteRows(s, ks) { for (const k of ks) { rowsOf(s).delete(k); prevOf(s).delete(k); } },
    async deleteSet(s) { metas.delete(s); rows.delete(s); previews.delete(s); },
  };
}

/** The set's rows by key, with the meta; null when there is no baseline for the set. */
export async function readBaseline(be: BaselineBackend, set: string): Promise<{ meta: BaseMeta; rows: Map<string, BaseRow> } | null> {
  const meta = await be.getMeta(set);
  if (!meta) return null;
  return { meta, rows: new Map((await be.readRows(set)).map((r) => [r.key, r])) };
}

/** Keep this run's pictures as the set's baseline: its rows and previews replace those with the same key, the keys in `drop` (pictures of a talk this run covered whole that it no longer makes) go,
 *  and the oldest sets past MAX_SETS go. A partial run (a picked slide, a stopped run) only replaces what it took, so what it did not take is still compared next time. */
export async function saveBaseline(
  be: BaselineBackend, meta: Omit<BaseMeta, 'rows'>, rows: readonly BaseRow[], previews: ReadonlyMap<string, Uint8Array>, drop: readonly string[],
): Promise<void> {
  await be.putRows(meta.set, rows, previews);
  if (drop.length) await be.deleteRows(meta.set, drop);
  const count = (await be.readRows(meta.set)).length;
  await be.putMeta({ ...meta, rows: count });
  const sets = (await be.listSets()).sort((a, b) => (a.at < b.at ? 1 : -1));
  for (const old of sets.slice(MAX_SETS)) await be.deleteSet(old.set);
}

/** The browser's IndexedDB as a baseline backend, or null when there is none (a private window, a full disk). Rows and previews are separate stores, so the rows are read without the pictures. */
export async function idbBaseline(): Promise<BaselineBackend | null> {
  if (typeof indexedDB === 'undefined') return null;
  const db = await new Promise<IDBDatabase | null>((ok) => {
    try {
      const q = indexedDB.open('pps-ai-baseline', 1);
      q.onupgradeneeded = () => {
        const d = q.result;
        d.createObjectStore('sets', { keyPath: 'set' });
        d.createObjectStore('rows', { keyPath: ['set', 'key'] }).createIndex('set', 'set');
        d.createObjectStore('previews', { keyPath: ['set', 'key'] });
      };
      q.onsuccess = () => ok(q.result);
      q.onerror = () => ok(null);
      q.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  if (!db) return null;
  const tx = <T>(stores: string[], mode: IDBTransactionMode, work: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> => new Promise((ok, no) => {
    const t = db.transaction(stores, mode), req = work(t);
    t.oncomplete = () => ok(req ? req.result : undefined);
    t.onerror = () => no(t.error ?? new Error('storage error'));
    t.onabort = () => no(t.error ?? new Error('storage aborted (no room?)'));
  });
  const own = (d: Uint8Array): ArrayBuffer => d.slice().buffer as ArrayBuffer;
  return {
    async listSets() { return (await tx<BaseMeta[]>(['sets'], 'readonly', (t) => t.objectStore('sets').getAll())) ?? []; },
    async getMeta(set) { return (await tx<BaseMeta | undefined>(['sets'], 'readonly', (t) => t.objectStore('sets').get(set))) ?? null; },
    async putMeta(m) { await tx(['sets'], 'readwrite', (t) => { t.objectStore('sets').put(m); }); },
    async readRows(set) {
      return ((await tx<{ set: string; row: BaseRow }[]>(['rows'], 'readonly', (t) => t.objectStore('rows').index('set').getAll(IDBKeyRange.only(set)))) ?? []).map((r) => r.row);
    },
    async putRows(set, rows, previews) {
      // (in batches, so one transaction never holds the whole run's pictures)
      const all = [...rows];
      for (let i = 0; i < all.length; i += 200) {
        const part = all.slice(i, i + 200);
        await tx(['rows', 'previews'], 'readwrite', (t) => {
          for (const r of part) {
            t.objectStore('rows').put({ set, key: r.key, row: r });
            const p = previews.get(r.key);
            if (p) t.objectStore('previews').put({ set, key: r.key, data: own(p) });
          }
        });
      }
    },
    async readPreview(set, key) {
      const r = await tx<{ data: ArrayBuffer } | undefined>(['previews'], 'readonly', (t) => t.objectStore('previews').get([set, key]));
      return r ? new Uint8Array(r.data) : null;
    },
    async deleteRows(set, keys) {
      for (let i = 0; i < keys.length; i += 500) {
        const part = keys.slice(i, i + 500);
        await tx(['rows', 'previews'], 'readwrite', (t) => { for (const k of part) { t.objectStore('rows').delete([set, k]); t.objectStore('previews').delete([set, k]); } });
      }
    },
    async deleteSet(set) {
      await tx(['rows', 'previews', 'sets'], 'readwrite', (t) => {
        t.objectStore('rows').delete(IDBKeyRange.bound([set, ''], [set, '￿']));
        t.objectStore('previews').delete(IDBKeyRange.bound([set, ''], [set, '￿']));
        t.objectStore('sets').delete(set);
      });
    },
  };
}
