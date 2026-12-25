// "Clear my data on this device" (Privacy): everything this simulator has saved, and nothing of another site on the same origin. The app's offline copy stays.
import { SESSION_KEY } from '../patients/session-store.ts';
import { FAULT_KEY } from '../../boot/crash-net.ts';
import { GONE_KEY } from '../../boot/chunk-reload.ts';
import { pdfCacheName } from '../deck/pdf-keep.ts';

/** The names outside STORAGE_PREFIX (a new store under such a name goes here too). */
export const LOCAL_NAMES = ['pps-remote-phone', 'pps-remote-timer'] as const;
export const SESSION_NAMES = [SESSION_KEY, FAULT_KEY, GONE_KEY, 'pps-remote', 'pps-remote-wanted', 'pps-remote-seat', 'pps.walk', 'pps-run-report', 'pps-replay', 'pps-bug-packet'] as const;
export const DATABASES = ['pps-notes-figures', 'pps-patient-fresh', 'pps-patient-bank', 'pps-capture', 'pps-ai-baseline'] as const;

type Store = Pick<Storage, 'length' | 'key' | 'removeItem'>;
export interface ClearEnv {
  prefix: string; scope: string;
  local: Store | null; session: Store | null;
  databases: Pick<IDBFactory, 'deleteDatabase'> | null;
  caches: Pick<CacheStorage, 'delete'> | null;
}

function sweep(store: Store | null, prefix: string, names: readonly string[]): void {
  if (!store) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && (k.startsWith(prefix) || names.includes(k))) keys.push(k); }
    for (const k of keys) store.removeItem(k);
  } catch { /* storage unavailable: nothing was stored */ }
}
/** A database still held open answers `blocked` and goes once the page has; it is not waited on. */
const drop = (f: Pick<IDBFactory, 'deleteDatabase'>, name: string): Promise<void> => new Promise((done) => {
  try { const r = f.deleteDatabase(name); r.onsuccess = r.onerror = r.onblocked = () => done(); } catch { done(); }
});

export async function clearData(env: ClearEnv): Promise<void> {
  sweep(env.local, env.prefix, LOCAL_NAMES);
  sweep(env.session, env.prefix, SESSION_NAMES);
  const { databases, caches } = env;
  await Promise.all([
    ...(databases ? DATABASES.map((n) => drop(databases, n)) : []),
    // (the printed notes kept as PDFs, which carry the words of a talk of your own)
    ...(caches ? [caches.delete(pdfCacheName(env.scope)).catch(() => false)] : []),
  ]);
}

const tried = <T>(f: () => T): T | null => { try { return f() ?? null; } catch { return null; } };
export const pageClearEnv = (prefix: string): ClearEnv => ({
  prefix, scope: new URL('./', location.href).href,
  local: tried(() => globalThis.localStorage), session: tried(() => globalThis.sessionStorage),
  databases: tried(() => globalThis.indexedDB), caches: tried(() => globalThis.caches),
});
