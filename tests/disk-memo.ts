// A deterministic run a test needs and that no change to its inputs can alter, kept on disk and read back by the next process: the engine plays the same courses and presses the same buttons whoever asks
// (tests/histories.test.ts, tests/same-change-same-state.test.ts). The key is the sha256 of the files the run imports (scripts/bake-sig.mjs, the bake's own walk) with the lock file and the node version,
// so any change to the engine, the app code or the data it reads is a miss and the run happens live as before. A value is kept only when it reads back deep-strict-equal to what was made (typed arrays by
// their bytes, NaN and -0 kept), so a memo can never hand a test something other than the run. `PPS_NO_MEMO=1` runs everything live.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { cacheDir } from '../scripts/bake-cache.mjs';
import { bakeSig } from '../scripts/bake-sig.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const KEEP = 3;   // (a branch's code makes another key: the newest few stay)
const KINDS: Record<string, new (b: ArrayBuffer) => unknown> = { Float32Array, Float64Array, Int8Array, Int16Array, Int32Array, Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, BigInt64Array, BigUint64Array } as never;

/** The value as text: typed arrays as their bytes, a number JSON cannot hold (NaN, the infinities, -0) by name. */
export function encode(value: unknown): string {
  return JSON.stringify(value, (_k, v) => {
    if (ArrayBuffer.isView(v) && !(v instanceof DataView)) return { $t: v.constructor.name, b: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') };
    if (typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0))) return { $n: Object.is(v, -0) ? '-0' : String(v) };
    return v;
  });
}
export function decode<T>(text: string): T {
  return JSON.parse(text, (_k, v) => {
    if (v && typeof v === 'object') {
      if (typeof v.$t === 'string' && typeof v.b === 'string' && KINDS[v.$t]) { const b = Buffer.from(v.b, 'base64'); return new KINDS[v.$t]!(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); }
      if (typeof v.$n === 'string' && Object.keys(v).length === 1) return v.$n === '-0' ? -0 : Number(v.$n);
    }
    return v;
  }) as T;
}

const dir = (): string => {
  const shared = cacheDir();
  const d = shared && existsSync(shared) ? `${shared}test-memo/` : `${root}node_modules/.cache/pps-test-memo/`;
  mkdirSync(d, { recursive: true });
  return d;
};
const sigs = new Map<string, string>();
const sigOf = (entries: readonly string[], salt: string): string => {
  const k = entries.join('|');
  let s = sigs.get(k);
  if (!s) { const h = createHash('sha256'); h.update(process.version); for (const e of entries) h.update(bakeSig(`${root}${e}`)); s = h.digest('hex'); sigs.set(k, s); }
  return createHash('sha256').update(s).update(salt).digest('hex').slice(0, 20);
};
const file = (name: string, entries: readonly string[], salt: string): string => `${dir()}${name}-${sigOf(entries, salt)}.json`;

function save(path: string, name: string, value: unknown): void {
  try {
    const text = encode(value);
    if (!isDeepStrictEqual(decode(text), value)) { if (process.env.PPS_MEMO_LOG) console.warn(`[memo] ${name}: not kept (it does not read back equal)`); return; }
    const tmp = `${path}.${process.pid}.part`;
    writeFileSync(tmp, text); renameSync(tmp, path);
    const old = readdirSync(dir()).filter((f) => f.startsWith(`${name}-`) && f.endsWith('.json')).map((f) => ({ f, t: statSync(dir() + f).mtimeMs })).sort((a, b) => b.t - a.t).slice(KEEP);
    for (const { f } of old) rmSync(dir() + f, { force: true });
  } catch (e) { if (process.env.PPS_MEMO_LOG) console.warn(`[memo] ${name}: not kept (${e instanceof Error ? e.message : e})`); }
}
function load<T>(path: string): { v: T } | null {
  try { return { v: decode<T>(readFileSync(path, 'utf8')) }; } catch { return null; }
}

/** `make()`'s value, from disk when the files `entries` import (repo-relative) and the `salt` (what the run reads that no import names: a deck's words) are the ones it was made from, else made now and kept. The value must be plain data (objects, arrays, numbers, strings, typed arrays). */
export async function memoAsync<T>(name: string, entries: readonly string[], make: () => Promise<T>, salt = ''): Promise<T> {
  if (process.env.PPS_NO_MEMO) return make();
  const path = file(name, entries, salt), had = load<T>(path);
  if (had) return had.v;
  const v = await make();
  save(path, name, v);
  return v;
}
export function memo<T>(name: string, entries: readonly string[], make: () => T, salt = ''): T {
  if (process.env.PPS_NO_MEMO) return make();
  const path = file(name, entries, salt), had = load<T>(path);
  if (had) return had.v;
  const v = make();
  save(path, name, v);
  return v;
}
