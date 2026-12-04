// Mohammad, 4 Dec: "Once the HVPG measurement is done before the catheter starts withdrawing just remove the labels and leaders and stuff FHVP WHVP HVPG etc cuz now they're moving sliding with
// the catheter". Root cause: a catheter run's reading cards (scene/labels/proc-cards.ts runCards) were wanted while the catheter moved: the 2D spec kept the HVPG's to T.end - 400 and the IR pressures'
// and the TIPS gradient's to T.back (so they faded while the catheter was already going, and the gradient's portal card rode the pull back to the IVC), and a talk's `keep` held every one through the
// way out while the camera followed. Now, on one path for every catheter that reads (CATHETER_READS), a card is wanted only while its catheter stands and will still stand CLEAR_LEAD_MS ahead, so it
// has faded to nothing before the catheter moves: in the Tests and Measure runs (no keep) and a talk slide's (keep), with Reduce Motion on or off (the cards' fade is one length).
import test from 'node:test';
import assert from 'node:assert/strict';
import { READS, specOf, procFrame } from '../src/scene/procedures/copied/proc-anim.js';
import { CATHETER_READS, CLEAR_LEAD_MS, catheterMoving, runCards } from '../src/scene/labels/proc-cards.ts';
import { useLabels } from '../src/scene/labels/store.ts';
import { talkCardOptions } from '../src/ui/deck/procs-link.ts';
import { CathShow, type CathIn } from '../src/scene/labels/cath-show.ts';
import { LS } from '../src/scene/labels/type.ts';
import { fadeMs } from '../src/ui/a11y/motion.ts';

type Spec = { T: { end: number }; measure?: boolean };
const frame = { P: new Float64Array(64).map((_, i) => 4 + i * 0.37), Q: new Float64Array(64), metrics: { fhvp: 6, whvp: 17, hvpg: 11, pv: 21.4, ivc: 5.2, ppg: 16.2 } };
const FRAME_MS = 16;
const uAt = (kind: string, t: number): number => (procFrame(kind, t) as { u: number }).u;
const moves = (kind: string, t: number): boolean => Math.abs(uAt(kind, t + FRAME_MS) - uAt(kind, t)) > 1e-9;

test('every catheter that reads is on the one path, and every one is a measurement', () => {
  assert.deepEqual([...CATHETER_READS].sort(), ['hvpgcath', 'irivc', 'irpv', 'tipsgrad']);
  for (const k of CATHETER_READS) assert.ok((specOf(k) as Spec).measure, k);
  // the lead covers the cards' fade with or without Reduce Motion, and the frame the solve takes them off on
  assert.ok(CLEAR_LEAD_MS >= Math.max(LS.CATH.MS.small, fadeMs(LS.CATH.MS.small, true)) + 2 * FRAME_MS);
});

for (const kind of CATHETER_READS) {
  for (const [who, opts] of [['Tests / Measure', { capture: true }], ['talk slide', talkCardOptions(kind)]] as const) {
    test(`${kind}, ${who}: no reading card is wanted while the catheter moves, nor in the fade before it moves; each reading stood`, () => {
      useLabels.getState().set({ proc: null, quiet: false });
      const rd = (READS as Record<string, Record<string, number>>)[kind]!;
      for (const k in rd) rd[k] = NaN;
      let at = 0;
      const run = runCards(kind, { ...opts, quiet: true, points: (tip, ahead) => { tip.set(at, 1, 0); ahead.set(at, 2, 0); return true; } });
      const end = (specOf(kind) as Spec).T.end, wanted: boolean[] = [];
      let stood = 0;
      for (let t = 0; t <= end; t += FRAME_MS) {
        at = uAt(kind, t);
        run.frame(t, frame);
        const k = useLabels.getState().proc?.kinds ?? [];
        wanted.push(k.length > 0);
        if (k.length) stood++;
      }
      assert.ok(stood > 0, `${kind}: its reading stood`);
      for (let i = 0; i * FRAME_MS <= end; i++) {
        if (!moves(kind, i * FRAME_MS)) continue;
        // from LS.CATH.MS.small + a frame before the catheter moves until it has moved, nothing is wanted: the fade is over before it moves
        for (let j = Math.max(0, i - Math.ceil((LS.CATH.MS.small + FRAME_MS) / FRAME_MS)); j <= i; j++) assert.equal(wanted[j], false, `${kind} ${who}: a card wanted at ${j * FRAME_MS} ms, catheter moves at ${i * FRAME_MS}`);
      }
      run.rest(); assert.deepEqual(useLabels.getState().proc?.kinds ?? [], [], 'a talk\'s rest does not bring them back');
      run.end();
    });
  }
}

test('the EUS-PPG scope is not a catheter run: its result stays on a talk slide (his 25 Nov word)', () => assert.equal(catheterMoving('eus', 1e5), false));

test('going Back onto the standing catheter brings its reading back', () => {
  useLabels.getState().set({ proc: null, quiet: false });
  const rd = (READS as Record<string, Record<string, number>>).hvpgcath!;
  for (const k in rd) rd[k] = NaN;
  const run = runCards('hvpgcath', { ...talkCardOptions('hvpgcath'), points: () => true });
  const end = (specOf('hvpgcath') as Spec).T.end;
  let lastStill = 0;
  for (let t = 0; t <= end; t += FRAME_MS) { run.frame(t, frame); if (useLabels.getState().proc?.kinds.length) lastStill = t; }
  assert.deepEqual(useLabels.getState().proc?.kinds ?? [], []);
  run.frame(lastStill, frame);
  assert.ok(useLabels.getState().proc?.kinds.includes('s'));
  run.end();
});

test('the cards leave by fading to nothing, never at once, and are gone within their fade', () => {
  const measure = (s: string, size: number) => s.length * size * 0.56;
  const base: CathIn = { vp: { w: 402, h: 874 }, cath: null, measure, band: { x0: 0, y0: 56, x1: 402, y1: 874 }, blockers: [], tip: [200, 400], ahead: [240, 330], got: 2,
    text: { f: '6.0', w: '17.0', h: '11.0', hv: 11 }, kinds: ['s'], kickers: { f: 'FHVP', w: 'WHVP', h: 'HVPG' }, tones: { f: 'free', w: 'wedge' } } as CathIn;
  for (const kinds of [['s'], ['f']] as const) {
    const show = new CathShow();
    show.solve({ ...base, kinds: [...kinds] });
    for (let t = 0; t < 2000; t += FRAME_MS) show.step(FRAME_MS, false);
    const a = () => (kinds[0] === 's' ? show.frame.sum?.alpha ?? 0 : show.frame.pills[0]?.alpha ?? 0);
    assert.ok(a() > 0.99, `${kinds}: it stands`);
    show.solve({ ...base, kinds: [] });
    show.step(FRAME_MS, false);
    assert.ok(a() > 0 && a() < 1, `${kinds}: it eases out, no pop`);
    for (let t = FRAME_MS; t < LS.CATH.MS.small + FRAME_MS; t += FRAME_MS) show.step(FRAME_MS, false);
    assert.equal(a(), 0, `${kinds}: gone within the fade`);
  }
});
