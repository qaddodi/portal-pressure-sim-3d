// Rule 11 with no input (7 Dec 2026): a slide's cards print its own settled numbers from the moment it lands until it leaves, so with nothing pressed the live model must stay "at rest" on the slide's
// state (scene/labels/settled.ts atRest), or slide-live.ts flips every card to the live model by itself. The sweep (509 slides, 39 decks) found ten slides (hvpg/heart, lobule/cong, outflow/tr,
// outflow/pulse, ascites/hf, doppler/a4, sites/cardiac, stiffness/heart, varices/nograd, variceal-bleed/rebleed) where the arterial mean beat 0.3 to 0.5 mmHg off the slide's while every venous
// node stood within 0.1. This runs the live engine on every slide's state in node and judges it by the app's own atRest, at four moments.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { acceptSnapshot } from '../src/engine/hales/portal/scenario.js';
import { NODES } from '../src/engine/hales/portal/topology.js';
import { atRest, REST_P_ARTERY } from '../src/scene/labels/settled.ts';
import { copiedDecks, resultsOf } from './helpers-deck-chain.ts';
import { createHash } from 'node:crypto';
import { memo } from './disk-memo.ts';

type Moment = { P: ArrayLike<number>; Pf: ArrayLike<number>; Q: ArrayLike<number>; Qf: ArrayLike<number> };
const copy = (a: ArrayLike<number>): ArrayLike<number> => (a as Float64Array).slice();
// (One run a state: 566 slides show 202 states, and a run each took the file past the server gate's 240 s after every engine pin.)
const ran = new Map<string, Moment[]>();
function movesOf(deck: string, slide: string, r: { snap?: unknown; params?: unknown }): Moment[] {
  const salt = createHash('sha256').update(JSON.stringify([r.snap, r.params])).digest('hex'), had = ran.get(salt);
  if (had) return had;
  const out = movesRun(deck, slide, r, salt);
  ran.set(salt, out);
  return out;
}
/** The live engine's four readings (every 1.6 s of the 1x clock) from a slide's state, kept on disk by the engine's code and the state; atRest below still judges them live. */
function movesRun(deck: string, slide: string, r: { snap?: unknown; params?: unknown }, salt: string): Moment[] {
  return memo(`rest-${deck}-${slide}`, ['src/engine/hales/portal/engine.js', 'src/engine/hales/portal/scenario.js'], () => {
    const e = new Engine({ params: r.params as never });
    e.restore(acceptSnapshot(r.snap));
    const out: Moment[] = [];
    for (let m = 0; m < 4; m++) {
      for (let k = 0; k < 400; k++) e.step(0.004);   // 1.6 s of the 1x clock each, 6.4 s in all
      out.push({ P: copy(e.P), Pf: copy(e.Pf || e.P), Q: copy(e.Q), Qf: copy(e.Qf || e.Q) });
    }
    return out;
  }, salt);
}

// ONLY=deck/slide,deck/slide narrows the run (the full sweep takes about 25 minutes)
const ONLY = process.env.ONLY?.split(',');
test('every slide of every deck stays at rest on its own state with no input', { timeout: 3_600_000 }, async () => {
  let n = 0;
  const bad: string[] = [];
  for (const d of await copiedDecks()) {
    const res = await resultsOf(d) as { fp?: { at?: { P: ArrayLike<number>; Q: ArrayLike<number> } }; snap?: unknown; params?: unknown }[];
    for (let i = 0; i < res.length; i++) {
      const r = res[i];
      if (!r?.snap || !r.fp?.at?.P || (ONLY && !ONLY.includes(`${d.id}/${d.slides[i]!.id}`))) continue;
      const seen = movesOf(d.id, d.slides[i]!.id, r);
      for (let m = 0; m < 4; m++) {
        if (!atRest(seen[m]! as never, r.fp as never)) { bad.push(`${d.id}/${d.slides[i]!.id} @${((m + 1) * 1.6).toFixed(1)}s`); break; }
      }
      n++;
    }
  }
  assert.ok(ONLY || n > 400, `${n} slides judged`);
  assert.deepEqual(bad, [], 'slides whose live model leaves their own state with nothing pressed');
  assert.ok(REST_P_ARTERY > 0.5 && (NODES as { kind?: string }[]).some((x) => x.kind === 'artery'));
});
