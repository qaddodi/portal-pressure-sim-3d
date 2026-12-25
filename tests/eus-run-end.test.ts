// After the EUS-PPG slide's run ends the scope withdraws and never puts the needle in again (Mohammad, 25 Nov: "the EUS scope goes down and pokes the hepatic vein again").
// Root cause: the run's frames set the endoscope on (station hv); once the run ended nothing drove the scope any more, and an endoscope left on in 'eus' mode works on its own: down to the station, elevator up, sector out, needle in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Vector3 } from 'three';
import { createShared } from '../src/scene/materials/cel.ts';
import { PALETTES } from '../src/scene/palette.ts';
import { ProbeLayer } from '../src/scene/devices/probes/layer.ts';
import { useProbes } from '../src/scene/devices/probes/state.ts';
import { MEASURES } from '../src/scene/procedures/kit/proc-anim.js';
import { runKeyOf, runStop, refusalOf, STOP_WORDS } from '../src/ui/tests/endo/eus-guard.ts';
import { eusCase } from './charts-helpers.ts';

function layer() {
  const l = new ProbeLayer(createShared(), { organBox: () => new Box3(new Vector3(-1, -0.5, -0.2), new Vector3(1, 0.5, 0.2)), kpa: () => 8 });
  l.applyPalette(Object.values(PALETTES)[0]!);
  let now = 0;
  return { l, run: (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; l.update(now); } } };
}

test('an endoscope left on at the hepatic vein station puts the needle in on its own; switched off it withdraws with no needle', () => {
  const on = layer();
  useProbes.getState().setEndoscope({ on: true, mode: 'eus', place: false, station: 'hv' });
  on.run(12000);
  assert.ok(on.l.scope.needle > 0.5, `left on, the scope pokes again (needle ${on.l.scope.needle})`);
  useProbes.getState().setEndoscope({ on: false });
  let peak = 0; for (let i = 0; i < 400; i++) { on.run(16); peak = Math.max(peak, on.l.scope.needle); if (i === 0) assert.ok(on.l.scope.needle <= 1); }
  assert.ok(on.l.scope.needle < 0.01, 'switched off, the needle is out');
});

test('every procedure run that sets the endoscope on from its frames switches it off when it ends (the EUS-PPG with the plain scope; a kind that holds keeps it until the slide is left)', () => {
  const link = readFileSync(new URL('../src/ui/deck/procs-link.ts', import.meta.url), 'utf8');
  assert.match(link, /if \(\(scope \|\| eus\) && !c\.hold\) useProbes\.getState\(\)\.setEndoscope\(\{ on: false \}\)/);
});

test('an EUS-PPG run keeps nothing the engine cannot take, and ends when the patient or the left vein changes under it (audit H3)', async () => {
  const eus = MEASURES.eus as unknown as { capture(i: number, rd: Record<string, number>, f: unknown): void; can(p: unknown, m: unknown): string };
  const take = (c: { P: ArrayLike<number>; m: unknown }) => { const rd: Record<string, number> = { pv: NaN, hv: NaN, ppg: NaN }; for (const i of [1, 2]) eus.capture(i, rd, { P: c.P, metrics: c.m }); return rd; };
  const normal = await eusCase('normal'), left = await eusCase('left'), right = await eusCase('right'), all = await eusCase('all'), again = await eusCase('reopened');
  // the needle reads LPV less LHV as printed, for a normal patient and one whose right vein is shut; a shut left vein takes no hepatic reading and so no gradient (never 1.9 from the node beside it)
  assert.equal(take(normal).ppg, normal.fp.eus);
  assert.equal(take(right).ppg, right.fp.eus);
  assert.equal(take(again).ppg, normal.fp.eus, 'a reopened vein reads again');
  for (const c of [left, all]) { const rd = take(c); assert.ok(Number.isFinite(rd.pv) && Number.isNaN(rd.hv) && Number.isNaN(rd.ppg), 'the portal vein reads, the hepatic vein and the gradient do not'); }
  // the card says why instead of starting, in plain words, and not for a patient who can be read
  assert.equal(refusalOf(left.m), 'EUS-PPG not measurable: the left hepatic vein is blocked.');
  assert.equal(eus.can({}, left.m), refusalOf(left.m));
  assert.equal(refusalOf(normal.m), '');
  assert.equal(refusalOf(right.m), '');
  assert.equal(eus.can({}, normal.m), '');
  // a run that began on one patient and one verdict ends on a change of either, and the words say which
  const began = runKeyOf('csph', normal.m);
  assert.equal(runStop(began, runKeyOf('csph', normal.m)), null);
  assert.equal(runStop(began, runKeyOf('csph', right.m)), null, 'the right vein shutting is no change to the needle');
  assert.equal(runStop(began, runKeyOf('budd-chiari', normal.m)), 'patient');
  assert.equal(runStop(began, runKeyOf('csph', left.m)), 'access');
  assert.equal(runStop(runKeyOf('csph', left.m), runKeyOf('csph', normal.m)), 'access', 'a vein that opens mid-run is a different run too');
  assert.equal(runStop(began, runKeyOf('other', left.m)), 'patient', 'the patient first');
  assert.notEqual(STOP_WORDS.patient, STOP_WORDS.access, 'each reason has its own words');
});
