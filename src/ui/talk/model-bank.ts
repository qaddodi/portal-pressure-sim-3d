// The patient bank (Static capture, 12 Dec): a slide's patient is a state, so it is made once and put back with one `restore`, never made again. A slide's `model` (a preset and its changes) is
// worked out on the second engine (decks/hp/calc.ts snapsOf, seconds on a phone for a cirrhotic patient, a whole load under the start's cover for a talk's first) every time a talk opens at it.
// The bank keeps each result by the engine's key, the preset and the slide's changes: in memory for the run and in the browser's own storage for the next, so a second audit of the same slides makes
// no patient at all. Pure of the page but for the storage: the maker and the store are handed in, a Node test drives it (tests/model-bank.test.ts).

/** What a patient costs to make: the state the preset starts in and the state the slide's changes end in, each with its parameters. */
export interface BankState { snap: unknown; params: unknown }
export interface BankEntry { own: BankState; end: BankState }
export interface BankStore<E = BankEntry> { get(key: string): Promise<E | undefined>; put(key: string, e: E): Promise<void> }
export type BankFrom = 'memory' | 'disk' | 'made';

/** The same key for the same patient whatever order the changes were typed in. */
export function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v ?? null);
}
export const bankKey = (engine: string, preset: string, params: unknown): string => `${engine}|${preset}|${stable(params ?? null)}`;

export function createBank<E = BankEntry>(engine: () => string, make: (preset: string, params: unknown) => Promise<E>, store?: BankStore<E>) {
  const mem = new Map<string, E>(), running = new Map<string, Promise<{ e: E; from: BankFrom }>>();
  const stat = { memory: 0, disk: 0, made: 0 };
  return {
    stat,
    /** The patient's two states: from memory, from storage, or made (and kept). One make at a time for one key. */
    async get(preset: string, params: unknown): Promise<{ e: E; from: BankFrom }> {
      const key = bankKey(engine(), preset, params);
      const m = mem.get(key);
      if (m) { stat.memory++; return { e: m, from: 'memory' }; }
      let p = running.get(key);
      if (!p) {
        p = (async () => {
          const d = await store?.get(key).catch(() => undefined);
          if (d) { stat.disk++; mem.set(key, d); return { e: d, from: 'disk' as const }; }
          const e = await make(preset, params);
          stat.made++; mem.set(key, e);
          void store?.put(key, e).catch(() => undefined);
          return { e, from: 'made' as const };
        })().finally(() => { running.delete(key); });
        running.set(key, p);
      }
      return p;
    },
  };
}

/** The browser's own storage as a bank store (one object store, keyed by the bank key); a page with none has no store and the bank is the run's alone. */
export function idbBankStore<E = BankEntry>(name = 'pps-patient-bank'): BankStore<E> | undefined {
  if (typeof indexedDB === 'undefined') return undefined;
  const open = (): Promise<IDBDatabase> => new Promise((ok, no) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('s'); };
    r.onsuccess = () => { const db = r.result; db.onversionchange = () => db.close(); ok(db); };   // (Clear my data may delete it)
    r.onerror = () => { no(r.error ?? new Error('storage')); };
  });
  const run = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const db = await open();
    return new Promise<T>((ok, no) => { const q = f(db.transaction('s', mode).objectStore('s')); q.onsuccess = () => { ok(q.result); }; q.onerror = () => { no(q.error ?? new Error('storage')); }; });
  };
  return { get: (k) => run<E | undefined>('readonly', (s) => s.get(k) as IDBRequest<E | undefined>), put: async (k, e) => { await run('readwrite', (s) => s.put(e, k)); } };
}

/** The bank is on only for the static capture's run. `instant`: slides whose patient the deck's chain sets (decks/hp/link.ts) landed with a zero-length morph,
 *  the worker's instant restore of the slide's final state, in place of the seconds-long ease a person watches; `requests`, `bypassed` (asked while off)
 *  and `failed` (with the reasons) count what the bank was asked for, so a bank that does nothing says why. */
export const modelBank = { on: false, instant: 0, requests: 0, bypassed: 0, failed: [] as string[] };
export const resetBankCounts = (): void => { modelBank.instant = 0; modelBank.requests = 0; modelBank.bypassed = 0; modelBank.failed = []; };
export const setModelBank = (on: boolean): void => { modelBank.on = on; };
