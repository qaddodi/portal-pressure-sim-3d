// The page's side of the skin worker (skin-aside-worker.ts). Root cause it answers (12-prong review P10-01, 3 Dec): a junction skin whose arm changed shape was planned and meshed again
// whole inside the scene's render phase, 30 ms to 6.5 s of one frame in node (the cava's merged skin the longest). The SkinSet now hands each rebuild here and swaps the answer in when it comes
// (skin-set.ts step); the old skin stays drawn until then. One worker, made on the first rebuild and kept; asks go one at a time (the set never has two out). A worker that cannot be made or fails
// answers null, and the set goes back to rebuilding in the step. No worker (node, an old browser): `skinAside` is undefined and nothing changes.
import type { SkinAnswer, SkinAsk } from './skin-set.ts';

type Done = (a: SkinAnswer | null) => void;

/** The `aside` a SkinSet is given on a page that has workers, or undefined. `make`: a test hands in its own. */
export function skinAside(make: () => Worker = () => new Worker(new URL('./skin-aside-worker.ts', import.meta.url), { type: 'module' })): ((ask: SkinAsk, done: Done) => void) | undefined {
  if (typeof Worker === 'undefined') return undefined;
  let w: Worker | null = null, dead = false;
  const waiting = new Map<number, Done>();
  const fail = (): void => { dead = true; w?.terminate(); w = null; for (const d of waiting.values()) d(null); waiting.clear(); };
  return (ask, done) => {
    if (dead) { done(null); return; }
    if (!w) {
      try { w = make(); } catch { fail(); done(null); return; }
      w.onmessage = (e: MessageEvent<SkinAnswer>) => { const d = waiting.get(e.data.id); waiting.delete(e.data.id); d?.(e.data); };
      w.onerror = () => { fail(); };
    }
    waiting.set(ask.id, done);
    try { w.postMessage(ask); } catch { waiting.delete(ask.id); fail(); done(null); }
  };
}
