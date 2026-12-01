// Controls inside the widget cards and the card in use (docs/approved/card-controls.md, owner's picks A1 and 2.1, 1 Dec 2026). Pins, for every instrument card with a device
// (Doppler, FibroScan, Endoscopy): its device stands on the figure only while it is the card in use, never while it is only pinned, and FibroScan's probe reads the organ the card's
// back chose; the actions sit on the card's face (Measure on HVPG tracing, Band on Endoscopy, no EUS-PPG), the choices on its back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindTests } from '../src/scene/devices/probes/bind-tests.ts';
import { useProbes } from '../src/scene/devices/probes/state.ts';
import { useWidgets } from '../src/ui/widgets/store.ts';
import { HAS_BACK } from '../src/ui/widgets/catalogue-list.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const DEVICES = { doppler: 'doppler', fibroscan: 'fibro', endoscopy: 'endoscope' } as const;
const on = (k: keyof typeof DEVICES): boolean => useProbes.getState()[DEVICES[k]].on;

test('every instrument card puts its device on the figure only while it is the card in use, never while pinned', () => {
  const off = bindTests();
  try {
    for (const id of Object.keys(DEVICES) as (keyof typeof DEVICES)[]) {
      useWidgets.setState({ pinned: [id], inUse: null });
      assert.equal(on(id), false, `${id}: pinned, not in use, no device`);
      useWidgets.getState().setInUse(id);
      assert.equal(on(id), true, `${id}: in use, its device is on`);
      for (const other of Object.keys(DEVICES) as (keyof typeof DEVICES)[]) if (other !== id) assert.equal(on(other), false, `${id} in use: ${other}'s device is off`);
      useWidgets.getState().setInUse(null);
      assert.equal(on(id), false, `${id}: the sheet or gallery shut, its device lifts off`);
    }
  } finally { off(); useWidgets.setState({ pinned: [], inUse: null }); }
});

test('the FibroScan probe reads the organ the card\'s back chose while it is the card in use', () => {
  const off = bindTests();
  try {
    useWidgets.getState().setTune('fibroscan', { organ: 'spleen' });
    useWidgets.getState().setInUse('fibroscan');
    assert.equal(useProbes.getState().fibro.organ, 'spleen');
    useWidgets.getState().setTune('fibroscan', { organ: 'liver' });
    assert.equal(useProbes.getState().fibro.organ, 'liver');
  } finally { off(); useWidgets.setState({ inUse: null }); }
});

test('a pinned card is never the card in use on a Mac: pinning a worked card clears it; shutting the gallery clears it', () => {
  useWidgets.setState({ open: true, worked: null, pinned: [] });
  useWidgets.getState().setWorked('fibroscan');
  useWidgets.getState().pin('fibroscan');
  assert.equal(useWidgets.getState().worked, null);
  useWidgets.getState().setWorked('doppler');
  useWidgets.getState().close();
  assert.equal(useWidgets.getState().worked, null);
  useWidgets.setState({ pinned: [] });
});

test('A1: actions on the face (Measure, Band; no EUS-PPG), choices on the back (Organ, View)', () => {
  const ins = read('src/ui/widgets/instruments.tsx'), flip = read('src/ui/widgets/Flip.tsx'), endo = read('src/ui/tests/endo/EndoPane.tsx');
  assert.match(ins, /onClick=\{startHvpg\}/, 'HVPG tracing: Measure runs the catheter');
  assert.match(ins, /<EndoPane narrow plot=\{scope\} square=\{scope\} card view=\{view\}/, 'Endoscopy: the slide card\'s round picture with Band');
  assert.match(endo, /band \? \(\s*<button[^>]*endo-band/, 'Band at the end of the foot line');
  assert.doesNotMatch(ins, /EusPpg|EUS-PPG/, 'no EUS-PPG on the card (1 Dec 2:23 PM)');
  assert.match(flip, /row\('Organ'/); assert.match(flip, /row\('View'/);
  for (const id of ['doppler', 'fibroscan', 'endoscopy', 'abdomen']) assert.ok((HAS_BACK as readonly string[]).includes(id));
});
