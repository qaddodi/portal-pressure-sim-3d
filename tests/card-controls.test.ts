// Controls inside the widget cards and the card in use (docs/approved/card-controls.md, owner's picks A1 and 2.1, 1 Dec 2026). Pins, for every instrument card with a device
// (Doppler, FibroScan, Endoscopy): its device stands on the figure only while it is the card in use, never while it is only pinned, and FibroScan's probe reads the organ the card's
// back chose; the actions sit on the card's face (Measure on HVPG tracing, Band on Endoscopy, no EUS-PPG), the choices on its back.
import './cards-on.ts';   // (Cards is shelved, off by default: this tests the cards themselves, so it turns them on first)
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

test('every instrument card puts its device on the figure only while it is the card in use, and a pinned card not in use shows none', () => {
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

test('rec 12: the card in use is the card last pressed, pinned or in the gallery; shutting the gallery keeps a pinned one and lets a gallery one go', () => {
  useWidgets.setState({ open: true, worked: null, pinned: [] });
  useWidgets.getState().setWorked('fibroscan');
  useWidgets.getState().pin('fibroscan');
  assert.equal(useWidgets.getState().worked, 'fibroscan', 'pinning the card in use keeps it in use');
  useWidgets.getState().close();
  assert.equal(useWidgets.getState().worked, 'fibroscan', 'a pinned card in use stays in use with the gallery shut');
  useWidgets.setState({ open: true });
  useWidgets.getState().setWorked('doppler');
  useWidgets.getState().close();
  assert.equal(useWidgets.getState().worked, null, 'a gallery card in use is let go when the gallery shuts');
  useWidgets.setState({ worked: 'fibroscan' });
  useWidgets.getState().unpin('fibroscan');
  assert.equal(useWidgets.getState().worked, null, 'unpinned with the gallery shut: off screen, not in use');
  const ui = read('src/ui/widgets/WidgetsUi.tsx'), css = read('src/ui/widgets/controls.css');
  assert.match(ui, /const inUse = worked && \(open \|\| pinned\.includes\(worked\)\) && !away \? worked : null;/);
  assert.match(ui, /className="wg-col"[\s\S]{0,200}onPointerDownCapture/, 'a press on a pinned card makes it the card in use');
  // (his pick on rec 41: the card in use keeps 600 and the full text colour; the others' names are the second text colour; 700 is never used)
  assert.match(css, /\.wg-card \.wg-name \{ color: var\(--text-2\);/, 'the other cards\' names are the second text colour');
  assert.match(css, /\.wg-card\[data-in-use\] \.wg-name \{ color: var\(--text\); \}/, 'told by its name\'s colour');
  assert.doesNotMatch(css, /\.wg-name \{[^}]*font-weight/, 'never by weight');
  useWidgets.setState({ pinned: [], worked: null, open: false });
});

test('rec 13: no choice twice. The Doppler card\'s face names its vessel only; the stent card\'s Pressure or Velocity is on its face only', () => {
  const dop = read('src/ui/tests/doppler/DopplerPane.tsx'), st = read('src/ui/widgets/stent.tsx');
  assert.match(dop, /\{p\.tune \? \(\s*\/\/[^\n]*\n\s*<div className="dop-head wg-dop-head"><span className="dop-vname">/);
  assert.doesNotMatch(st.slice(st.indexOf('export function StentBack')), /Shows|MEASURE_TABS/);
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
