// The engine's own state at each slide, in node, by the host's `sequence` (no browser). One chain for the same steps, kept for the next ask and run again only for a later slide. The chain of a talk that has a baked chart file is READ from it
// (the same run, made once at bake time with every digit kept, store.ts encodeResults, found by the chain's own signature, so words that changed since the bake are run live): a test process that walked 40 talks used to run them all again
// (8 minutes of CPU each, in 34 files; tests/helpers-deck-chain.ts and the tests that ask for one deck's state at a slide use this).
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf, sequencer } from '../src/decks/hp/numbers.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';
import { chainSig, decodeResults, type BakedDeck } from '../src/ui/charts/baked/store.ts';
import { BAKE_VERSION, engineKey } from '../src/ui/charts/baked/key.ts';
import { readdirSync, readFileSync } from 'node:fs';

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
    const seq = sequencer(1);
    const core = createCore((m: never) => seq.message(m));
    core.handle({ type: 'run', running: false });
    await core.handle({ type: 'sequence', steps: chainOf(slides.slice(0, upto + 1) as never), reqId: 1 });
    core.dispose();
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
