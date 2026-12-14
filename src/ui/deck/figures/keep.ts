// A talk's printed-notes figures kept on this device for the build that drew them (14 Dec 2026, Mohammad: "I should click on print notes, then I see loading bar and it's super quick and
// loads everything fast in a new tab"). The first Print notes of a talk draws its figures (snap-walk.ts) and keeps them here when every one was drawn; the next Print notes of that talk on the
// same build finds them, draws nothing and starts no app, so it opens in a tab of its own (talk/library.ts notes) and lays the notes out at once.
// Kept by the build (VITE_BUILD: a new build draws its figures again, so a figure is never older than the code that prints it), the talk and, for a talk of your own, its words. A local run
// (no VITE_BUILD) keeps nothing. Only the newest build's figures are kept: writing a talk's figures drops every other build's. The browser's own storage (IndexedDB); a page with none keeps nothing.

const DB = 'pps-notes-figures', STORE = 's';

/** The build the figures are kept for, or '' (a local run keeps nothing). */
let given: string | null = null;
const buildNow = (): string => given ?? String((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_BUILD ?? '');
/** The build to key by in a node test (the page reads VITE_BUILD); null gives the page's own back. */
export const setKeepBuild = (b: string | null): void => { given = b; };

/** A short signature of a talk of your own as this device keeps it (its script, script-library.ts; djb2 over its JSON): its words changed, its figures are drawn again. Kept apart from the
 *  baked charts' key (charts/baked/key.ts), which reads the pinned engine's file list: the menu imports this file. Pure. */
export function wordsSig(script: unknown): string {
  const t = JSON.stringify(script) ?? '';
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0;
  return `${t.length.toString(36)}${h.toString(36)}`;
}
/** The key a talk's figures are kept under: the build, the talk and (a talk of your own) its words' signature. Pure. */
export const keepKey = (build: string, id: string, mine: object | null): string => `${build}|${id}|${mine ? wordsSig(mine) : ''}`;

/** The talks known to be kept for this build (read ahead by `primeKept`): the menu decides in its tap whether Print notes may open a tab. */
const known = new Set<string>();

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((ok) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { r.result.createObjectStore(STORE); };
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { ok(null); };
    } catch { ok(null); }
  });
}
function ask<T>(db: IDBDatabase, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return new Promise((ok) => {
    try {
      const q = f(db.transaction(STORE, mode).objectStore(STORE));
      q.onsuccess = () => { ok(q.result); };
      q.onerror = () => { ok(undefined); };
    } catch { ok(undefined); }
  });
}

/** Whether talk `id`'s figures are kept for this build, read now: the menu calls it when it shows a talk, so its Print notes knows in the tap. */
export async function primeKept(id: string, mine: object | null = null): Promise<boolean> {
  const build = buildNow(), db = build ? await open() : null;
  if (!db) return false;
  const k = keepKey(build, id, mine), has = (await ask(db, 'readonly', (s) => s.getKey(k))) !== undefined;
  db.close();
  if (has) known.add(k); else known.delete(k);
  return has;
}
/** In the tap: whether talk `id`'s figures were found kept by `primeKept`. */
export const keptNow = (id: string, mine: object | null = null): boolean => !!buildNow() && known.has(keepKey(buildNow(), id, mine));

/** Talk `id`'s kept figures (block id to SVG), or null. */
export async function readKept(id: string, mine: object | null = null): Promise<Map<string, string> | null> {
  const build = buildNow(), db = build ? await open() : null;
  if (!db) return null;
  const got = await ask<unknown>(db, 'readonly', (s) => s.get(keepKey(build, id, mine)));
  db.close();
  if (!Array.isArray(got) || !got.every((p) => Array.isArray(p) && typeof p[0] === 'string' && typeof p[1] === 'string' && p[1].startsWith('<svg'))) return null;
  return new Map(got as [string, string][]);
}

/** Keeps talk `id`'s figures for this build, and lets every other build's go. Never throws: a device that will not keep them draws them again next time. */
export async function keepFigures(id: string, figures: ReadonlyMap<string, string>, mine: object | null = null): Promise<void> {
  const build = buildNow(), db = build ? await open() : null;
  if (!db) return;
  const keys = (await ask(db, 'readonly', (s) => s.getAllKeys())) ?? [];
  for (const k of keys) if (typeof k === 'string' && !k.startsWith(`${build}|`)) await ask(db, 'readwrite', (s) => s.delete(k));
  const k = keepKey(build, id, mine);
  if ((await ask(db, 'readwrite', (s) => s.put([...figures], k))) !== undefined) known.add(k);
  db.close();
}
