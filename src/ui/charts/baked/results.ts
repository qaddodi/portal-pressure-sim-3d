// A deck's whole chain results (the engine's seqStep of every slide: the fingerprint, the snapshots the figure eases to, the parameters, the trail), worked out at build time and shipped in the deck's
// baked file, so a talk opens with every slide's state in hand and no slide waits on the second engine's chain. (1 Dec: "going from slide 6 to 7 in ascites takes sooooo long": the SAAG slide's
// state was the fourth step of a chain that ran one step after the other, 3.3 s in node and ten times that on a phone, and the viewer was ahead of it.) The text keeps every digit the engine had
// (the file's other numbers are cut to 8): the figure eases to the very state the live chain would have made, and a Float32Array comes back as one.
import { fnv } from './key.ts';
import type { StepResult } from '../../../decks/hp/numbers.ts';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const KINDS: Record<string, new (a: number[]) => unknown> = { Float32Array, Float64Array, Int32Array, Uint8Array, Uint16Array, Int16Array, Uint32Array } as Any;

/** What a deck's chain asks of the engine, as a short word: a file made from other steps (the chain's code moved) is not used. */
export const chainSig = (steps: readonly unknown[]): string => fnv(JSON.stringify(steps));

/** The baked part: each slide's result as text (the same text shared), and which text each slide reads. */
export interface BakedResults { chain: string; blobs: string[]; at: number[] }

const enc = (_k: string, v: unknown) => (ArrayBuffer.isView(v) && !(v instanceof DataView) ? { $t: v.constructor.name, a: Array.from(v as unknown as ArrayLike<number>) } : v);
const dec = (_k: string, v: Any) => (v && typeof v === 'object' && typeof v.$t === 'string' && Array.isArray(v.a) && KINDS[v.$t] ? new KINDS[v.$t]!(v.a) : v);

/** `results[i]` is slide i's result (null: none). */
export function encodeResults(steps: readonly unknown[], results: readonly (StepResult | undefined | null)[]): BakedResults {
  const blobs: string[] = [], seen = new Map<string, number>(), at: number[] = [];
  for (const r of results) {
    if (!r) { at.push(-1); continue; }
    const s = JSON.stringify(r, enc);
    let k = seen.get(s);
    if (k === undefined) { k = blobs.length; blobs.push(s); seen.set(s, k); }
    at.push(k);
  }
  return { chain: chainSig(steps), blobs, at };
}

/** The deck's results from its baked part, or null when it is not whole (a slide without its result) or was made from other steps. */
export function decodeResults(b: BakedResults | undefined, steps: readonly unknown[], slides: number): StepResult[] | null {
  if (!b || b.chain !== chainSig(steps) || b.at.length !== slides || b.at.some((k) => k < 0 || !b.blobs[k])) return null;
  // (a text shared by slides is parsed for each: the slides must not share one object)
  return b.at.map((k) => JSON.parse(b.blobs[k]!, dec) as StepResult);
}
