// Keeps a deterministic run on disk for the next process, keyed on the sha256 of the files it imports (scripts/bake-sig.mjs), the lock file, the node version and a salt for what no import names: any change is a miss and it runs live.
// A value is kept only when it reads back deep-strict-equal to what was made (typed arrays by bytes, NaN and -0 kept); `PPS_NO_MEMO=1` runs everything live.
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
    if (v === undefined) return { $u: 1 };
    if (ArrayBuffer.isView(v) && !(v instanceof DataView)) return { $t: v.constructor.name, b: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') };
    if (typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0))) return { $n: Object.is(v, -0) ? '-0' : String(v) };
    if (Array.isArray(v) && Object.keys(v).length !== v.length) return { $s: v.length, e: Object.entries(v) };   // (a sparse array: the holes stay holes)
    return v;
  });
}
export function decode<T>(text: string): T {
  const walk = (v: any): any => {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(walk);
    if (typeof v.$t === 'string' && typeof v.b === 'string' && KINDS[v.$t]) { const b = Buffer.from(v.b, 'base64'); return new KINDS[v.$t]!(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); }
    const keys = Object.keys(v);
    if (keys.length === 1 && v.$u === 1) return undefined;
    if (keys.length === 1 && typeof v.$n === 'string') return v.$n === '-0' ? -0 : Number(v.$n);
    if (typeof v.$s === 'number' && Array.isArray(v.e)) { const a: unknown[] = new Array(v.$s); for (const [k, x] of v.e) a[Number(k)] = walk(x); return a; }
    const o: Record<string, unknown> = {};
    for (const k of keys) o[k] = walk(v[k]);
    return o;
  };
  return walk(JSON.parse(text)) as T;
}

const dir = (): string => {
  const shared = cacheDir();
  const d = shared && existsSync(shared) ? `${shared}test-memo/` : `${root}node_modules/.cache/pps-test-memo/`;
  mkdirSync(d, { recursive: true });
  return d;
};
/** The named boundaries a memo may stop at: files whose code draws or lays out and never decides what a deterministic run returns. A memo that stops at one lists it in `skip`; tests/bake-sig.test.ts loads the run and fails when a file it reads sits past a boundary unnamed. */
export const BOUNDARIES: Record<string, RegExp> = {
  scene: /^\/?src\/(scene\/(?!procedures\/)|debug\/)/,   // (the 3D figure, its materials and shaders; the procedure tables are read by the decks' numbers, so they stay keyed)
  components: /^\/?src\/.*\.tsx$/,   // (React components: they draw what the model's numbers already decided)
};
const sigs = new Map<string, string>();
const sigOf = (entries: readonly string[], salt: string, skip: readonly string[] = []): string => {
  const k = `${entries.join('|')}#${skip.join(',')}`;
  let s = sigs.get(k);
  if (!s) {
    const h = createHash('sha256'); h.update(process.version);
    for (const e of entries) h.update(bakeSig(`${root}${e}`, [], (r: string) => skip.some((b) => BOUNDARIES[b]!.test(r))));
    s = h.digest('hex'); sigs.set(k, s);
  }
  return createHash('sha256').update(s).update(salt).digest('hex').slice(0, 20);
};
const file = (name: string, entries: readonly string[], salt: string, skip: readonly string[] = []): string => `${dir()}${name}-${sigOf(entries, salt, skip)}.json`;

function save(path: string, name: string, value: unknown): void {
  try {
    const text = encode(value);
    if (!isDeepStrictEqual(decode(text), value)) { if (process.env.PPS_MEMO_LOG) console.warn(`[memo] ${name}: not kept (it does not read back equal)`); return; }
    const tmp = `${path}.${process.pid}.part`;
    writeFileSync(tmp, text); renameSync(tmp, path);
    const old = readdirSync(dir()).filter((f) => f.startsWith(`${name}-`) && f.endsWith('.json')).map((f) => ({ f, t: statSync(dir() + f).mtimeMs })).sort((a, b) => b.t - a.t).slice(KEEP);
    for (const { f } of old) rmSync(dir() + f, { force: true });
    const week = Date.now() - 7 * 864e5;   // (a name that carries its inputs, `seq-<hash>`, is never superseded by name: what nothing has read for a week goes)
    for (const f of readdirSync(dir())) if (f.endsWith('.json') && statSync(dir() + f).mtimeMs < week) rmSync(dir() + f, { force: true });
  } catch (e) { if (process.env.PPS_MEMO_LOG) console.warn(`[memo] ${name}: not kept (${e instanceof Error ? e.message : e})`); }
}
function load<T>(path: string): { v: T } | null {
  try { return { v: decode<T>(readFileSync(path, 'utf8')) }; } catch { return null; }
}

/** `make()`'s value, from disk when the files `entries` import (repo-relative) and the `salt` (what the run reads that no import names: a deck's words) are the ones it was made from, else made now and kept. The value must be plain data (objects, arrays, numbers, strings, typed arrays). */
export async function memoAsync<T>(name: string, entries: readonly string[], make: () => Promise<T>, salt = '', skip: readonly string[] = []): Promise<T> {
  if (process.env.PPS_NO_MEMO) return make();
  const path = file(name, entries, salt, skip), had = load<T>(path);
  if (had) return had.v;
  const v = await make();
  save(path, name, v);
  return v;
}
export function memo<T>(name: string, entries: readonly string[], make: () => T, salt = '', skip: readonly string[] = []): T {
  if (process.env.PPS_NO_MEMO) return make();
  const path = file(name, entries, salt, skip), had = load<T>(path);
  if (had) return had.v;
  const v = make();
  save(path, name, v);
  return v;
}
