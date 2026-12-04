// Mohammad, 4 Dec: "Once the HVPG measurement is done before the catheter starts withdrawing just remove the labels and leaders and stuff FHVP WHVP HVPG etc cuz now they're moving sliding with
// the catheter". Root cause: the HVPG run's reading cards (scene/labels/proc-cards.ts runCards) were wanted until T.end - 400 by the 2D spec, so they rode the tip out (the Tests, Measure), and a talk's
// `keep` held them for the whole way out while the camera followed the catheter. Now the HVPG's cards are no longer wanted from clearAt and have faded to nothing before the catheter moves (T.back),
// in every caller of runCards: the Tests and Measure runs (ui/tests/ir/run.ts, no keep) and a talk slide's run (ui/deck/procs-link.ts, keep), with Reduce Motion on or off (the cards' fade is one length).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READS, specOf, procFrame } from '../src/scene/procedures/copied/proc-anim.js';
import { CLEAR_BEFORE_OUT, clearAt, resultAt, runCards } from '../src/scene/labels/proc-cards.ts';
import { useLabels } from '../src/scene/labels/store.ts';
import { talkCardOptions } from '../src/ui/deck/procs-link.ts';
import { CathShow, type CathIn } from '../src/scene/labels/cath-show.ts';
import { LS } from '../src/scene/labels/type.ts';
import { fadeMs } from '../src/ui/a11y/motion.ts';

type Spec = { T: { back: number; end: number; sum0: number } };
const frame = { P: new Float64Array(64).map((_, i) => 4 + i * 0.37), Q: new Float64Array(64), metrics: { fhvp: 6, whvp: 17, hvpg: 11 } };
const FRAME_MS = 16;
const T = (specOf('hvpgcath') as Spec).T;
/** When the catheter first moves out: its advance along the route drops below the wedge's. */
function outAt(): number {
  const at = procFrame('hvpgcath', T.sum0) as { u: number };
  for (let t = T.sum0; t <= T.end; t += 1) if ((procFrame('hvpgcath', t) as { u: number }).u < at.u - 1e-9) return t;
  return Infinity;
}

test('the HVPG is a kind whose readings leave before the catheter goes out', () => assert.ok(CLEAR_BEFORE_OUT.has('hvpgcath')));

test('the cards stop being wanted after the result has stood, and their fade ends before the catheter moves', () => {
  const out = outAt();
  assert.ok(Number.isFinite(out), 'the catheter comes out');
  assert.ok(clearAt('hvpgcath') > resultAt('hvpgcath') + 1000, 'the HVPG result stands a while first');
  // the cards' fade out is LS.CATH.MS.small at every frame rate and under Reduce Motion; one more frame for the solve that takes them off
  assert.ok(clearAt('hvpgcath') + LS.CATH.MS.small + 2 * FRAME_MS <= out, `fade ends by ${clearAt('hvpgcath') + LS.CATH.MS.small + 2 * FRAME_MS}, catheter moves at ${out}`);
  assert.ok(clearAt('hvpgcath') + Math.max(LS.CATH.MS.small, fadeMs(LS.CATH.MS.small, true)) + 2 * FRAME_MS <= out, 'and under Reduce Motion');
});

// every caller: the Tests and Measure runs, and the talk's
for (const [who, opts] of [['Tests / Measure', { capture: true }], ['talk slide', talkCardOptions('hvpgcath')]] as const) {
  test(`${who}: no reading card is wanted while the catheter withdraws, and the result stood before`, () => {
    useLabels.getState().set({ proc: null, quiet: false });
    const rd = (READS as Record<string, Record<string, number>>).hvpgcath!;
    for (const k in rd) rd[k] = NaN;
    let at = 0;
    const run = runCards('hvpgcath', { ...opts, points: (tip, ahead) => { tip.set(at, 1, 0); ahead.set(at, 2, 0); return true; } });
    let stood = false;
    const out = outAt();
    for (let t = 0; t <= T.end; t += FRAME_MS) {
      at = t / 100;
      run.frame(t, frame);
      const k = useLabels.getState().proc?.kinds ?? [];
      if (t >= T.sum0 && t < clearAt('hvpgcath') && k.includes('s')) stood = true;
      if (t >= clearAt('hvpgcath')) assert.deepEqual(k, [], `${who}: a card is wanted at ${t} ms (catheter out at ${out})`);
    }
    assert.ok(stood, 'the HVPG stack stood once read');
    run.rest(); assert.deepEqual(useLabels.getState().proc?.kinds ?? [], [], 'a talk\'s rest does not bring them back');
    run.end();
  });
}

test('going Back from the way out brings the result back where it was read', () => {
  useLabels.getState().set({ proc: null, quiet: false });
  const rd = (READS as Record<string, Record<string, number>>).hvpgcath!;
  for (const k in rd) rd[k] = NaN;
  const run = runCards('hvpgcath', { ...talkCardOptions('hvpgcath'), points: () => true });
  for (let t = 0; t <= T.end; t += FRAME_MS) run.frame(t, frame);
  run.frame(clearAt('hvpgcath') - 100, frame);
  assert.ok(useLabels.getState().proc?.kinds.includes('s'));
  run.end();
});

test('the cards leave by fading to nothing, never at once, and are gone within their fade', () => {
  const measure = (s: string, size: number) => s.length * size * 0.56;
  const base: CathIn = { vp: { w: 402, h: 874 }, cath: null, measure, band: { x0: 0, y0: 56, x1: 402, y1: 874 }, blockers: [], tip: [200, 400], ahead: [240, 330], got: 2,
    text: { f: '6.0', w: '17.0', h: '11.0', hv: 11 }, kinds: ['s'], kickers: { f: 'FHVP', w: 'WHVP', h: 'HVPG' }, tones: { f: 'free', w: 'wedge' } } as CathIn;
  const show = new CathShow();
  show.solve(base);
  for (let t = 0; t < 2000; t += FRAME_MS) show.step(FRAME_MS, false);
  assert.ok(show.frame.sum && show.frame.sum.alpha > 0.99, 'the stack stands');
  show.solve({ ...base, kinds: [] });
  show.step(FRAME_MS, false);
  const a1 = show.frame.sum?.alpha ?? 0;
  assert.ok(a1 > 0 && a1 < 1, 'it eases out, no pop');
  for (let t = FRAME_MS; t < LS.CATH.MS.small + FRAME_MS; t += FRAME_MS) show.step(FRAME_MS, false);
  assert.equal(show.frame.sum, null, 'gone within the fade');
});
