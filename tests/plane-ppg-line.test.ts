// Ruling Q11 (Mohammad, 3 Dec 2026, over C3 of 27 Nov): a PPG of 12 mmHg is the post-TIPS target only, "never called a cut-off elsewhere". No plane draws or names a PPG line at 12;
// the flow-and-PPG plane still says what CSPH is (an HVPG of 10 or more), once. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANES, CSPH_NOTE, planeLayout, planeOf } from '../src/ui/charts/plane/model.ts';
import { PSG_TARGET } from '../src/engine/hales/portal/pressure-cuts.js';

test('no plane draws or names a PPG line at the post-TIPS target', () => {
  for (const [id, pl] of Object.entries(PLANES)) {
    const yCuts = ((pl as { cuts?: { y?: number[] } }).cuts?.y ?? []);
    if ((pl as { y?: { key?: string } }).y?.key === 'ppg') assert.ok(!yCuts.includes(PSG_TARGET), `${id}: a PPG line at ${PSG_TARGET}`);
    for (const name of Object.values(pl.lineNames?.y ?? {})) assert.doesNotMatch(name, /PPG/, `${id}: a named PPG line "${name}"`);
  }
});

test('the flow-and-PPG plane says what CSPH is, once', () => {
  const src = PLANES['flow-ppg']!.source ?? '';
  assert.equal(src.split(CSPH_NOTE).length - 1, 1);
});

test('the HVPG-PPG plane names only the CSPH line, on a phone and a wide plot alike', () => {
  const pts = [{ f: { hvpg: 3, ppg: 4 }, name: 'Healthy' }, { f: { hvpg: 12.5, ppg: 15 }, name: 'Cirrhosis' }];
  const names = (W: number) => planeLayout({ plane: planeOf('hvpg-ppg')!, W, H: W > 400 ? 300 : 275, fs: 13, points: pts as never }).lines.map((l) => l.text);
  assert.deepEqual(names(330), ['CSPH ≥10']);
  assert.deepEqual(names(640), ['CSPH ≥10']);
});
