// The engine's result at each slide of any slide list, run once per chain and, when the talk has a baked chart file, READ from it (the same run, every digit kept, store.ts encodeResults; found by chain signature).
// Words changed since the bake run live; proved digit for digit equal to a live run.
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf, sequencer } from '../src/decks/hp/numbers.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';
import { chainSig, decodeResults, type BakedDeck } from '../src/ui/charts/baked/store.ts';
import { BAKE_VERSION, engineKey } from '../src/ui/charts/baked/key.ts';
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { encode, memoAsync } from './disk-memo.ts';

export type Result = { fp?: Record<string, number | null>; params?: unknown } | undefined;
const baked = new URL('../public/baked/', import.meta.url);
let files: Map<string, string> | null = null;
/** The baked file of this engine whose chain has this signature (found by reading the one word, not parsing the file). */
function bakedFileOf(sig: string): string | null {
  if (!files) {
    files = new Map();
    if (!process.env.PPS_NO_BAKED) {
      try {
        for (const f of readdirSync(baked)) {
          if (!f.startsWith(`charts-${engineKey()}-`)) continue;
          const m = /"results":\{"chain":"([^"]+)"/.exec(readFileSync(new URL(f, baked), 'utf8'));
          if (m) files.set(m[1]!, f);
        }
      } catch { /* none baked: every chain runs */ }
    }
  }
  return files.get(sig) ?? null;
}
/** The chain's whole results from the baked file, or null (no file for these steps; decodeResults checks the steps and that every slide has its result). */
function bakedChain(steps: readonly unknown[], slides: number): Result[] | null {
  const f = bakedFileOf(chainSig(steps));
  if (!f) return null;
  const b = JSON.parse(readFileSync(new URL(f, baked), 'utf8')) as BakedDeck;
  return b.v === BAKE_VERSION && b.key === engineKey() ? (decodeResults(b.results, steps, slides) as Result[] | null) : null;
}
const runs = new Map<string, { n: number; run: Promise<Result[]> }>();
/** The engine's result at each slide up to slide `upto` (index i is slide i), for any list of slides: one chain for the same steps, kept for the next ask and run again only for a later slide. */
export function chainResults(slides: readonly CopiedSlide[], upto = slides.length - 1): Promise<Result[]> {
  const steps = chainOf(slides as never), key = chainSig(steps), had = runs.get(key);
  if (had && had.n >= upto) return had.run.then((r) => r.slice(0, upto + 1));
  const whole = bakedChain(steps, slides.length);
  if (whole) { const run = Promise.resolve(whole); runs.set(key, { n: slides.length - 1, run }); return run.then((r) => r.slice(0, upto + 1)); }
  const run = (async () => {
    // (the engine's messages for these steps are a pure run of the engine host: kept on disk by it, and the sequencer below reads them each time, so a UI edit never makes this cold)
    const steps = chainOf(slides.slice(0, upto + 1) as never), salt = createHash('sha256').update(encode(steps)).digest('hex');
    const msgs = await memoAsync(`chain-${salt.slice(0, 24)}`, ['src/engine/hales/host/worker-core.js'], async () => {
      const got: unknown[] = [];
      const core = createCore((m: never) => { got.push(m); });
      core.handle({ type: 'run', running: false });
      await core.handle({ type: 'sequence', steps, reqId: 1 });
      core.dispose();
      return got;
    }, salt);
    const seq = sequencer(1);
    for (const m of msgs) seq.message(m as never);
    return slides.slice(0, upto + 1).map((_, i) => seq.results[i + 1] as Result);
  })();
  runs.set(key, { n: upto, run });
  return run;
}
/** What `runStepsNode(chainOf(slides))` returns (src/decks/rw/numbers-node.ts), from the same chain: index i + 1 is slide i's fingerprint, index 0 is empty. */
export async function fingerprintsOf(slides: readonly CopiedSlide[], upto = slides.length - 1): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  (await chainResults(slides, upto)).forEach((r, i) => { out[i + 1] = r?.fp as Record<string, unknown>; });
  return out;
}
