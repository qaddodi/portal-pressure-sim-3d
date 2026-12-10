// Three small faults in the Tests card's IR and scope (10 Dec 2026 re-audit):
// 1. "Test TIPS in IR" after a visit to IR landed on Measure: the IR pane put back its own copy of the control's handler when it unmounted, without handing the stent over, so the tap
//    closed the card and the pane found no stent. The control's handlers now stand in a stack and a remover gives back the one that stood before it (shell/features.ts); the pane and the
//    Tests slot run their real registrations here (ir/ir-feature.ts, tests-features.ts).
// 2. The TIPS view re-renders on the stent's "No flow" as well as the PPG's tenths (tipsReadKey).
// 3. The scope's redraw key carries no clock term, and the clock is not held for a bleed, while Reduce Motion has the picture frozen (endo/motion.ts bleedStep, scopeWantsFrames).
import { test, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

// The app's own modules are loaded through Vite (as tests-slot-mounts does): the pane's chunk pulls in stylesheets node cannot read.
const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const ld = (p: string) => server.ssrLoadModule(p);
const { PRESETS, defaultParams } = await ld('/src/engine/hales/portal/scenario.js');
const { setParams } = await ld('/src/engine/store.ts');
const { presetStarted } = await ld('/src/ui/action/params.ts');
const { useSelection, selectStructure } = await ld('/src/ui/action/selection.ts');
const { registerFeature, runFeature, hasFeature } = await ld('/src/ui/shell/features.ts');
const { registerTestsFeatures } = await ld('/src/ui/tests/tests-features.ts');
const { bindIrFeature } = await ld('/src/ui/tests/ir/ir-feature.ts');
const { useIr } = await ld('/src/ui/tests/ir/store.ts');
const { tipsReadKey } = await ld('/src/ui/tests/ir/tips-read.ts');
const { bleedStep, scopeWantsFrames } = await ld('/src/ui/tests/endo/motion.ts');

const load = (id: string) => { const p = (PRESETS as { id: string; apply(p: unknown): unknown }[]).find((x) => x.id === id)!.apply(defaultParams()); setParams(p); presetStarted(id, p); };
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
beforeEach(() => { load('cirr-decomp-tips'); useSelection.setState({ sel: null }); useIr.setState({ view: 'measure', stent: 'TIPS', sub: 'inside' }); });

test('a control\'s handlers stack: a remover puts back the one that stood before, whatever order they go', () => {
  const ran: string[] = [];
  const offA = registerFeature('ir', () => ran.push('A'));
  const offB = registerFeature('ir', () => ran.push('B'));
  runFeature('ir', 'x'); offB(); runFeature('ir', 'x');
  assert.deepEqual(ran, ['B', 'A'], 'B ran while it stood on top; A is back after B went');
  const offC = registerFeature('ir', () => ran.push('C'));
  offA(); runFeature('ir', 'x');
  assert.deepEqual(ran.slice(2), ['C'], 'taking A out from under C leaves C running');
  offC(); assert.equal(hasFeature('ir'), false, 'nothing left, nothing registered');
});

test('"Test TIPS in IR" opens the TIPS view on that stent, first time and after the IR pane has been mounted and left', () => {
  const offSlot = registerTestsFeatures();
  const tap = () => { selectStructure({ type: 'edge', id: 'TIPS' }); assert.ok(useSelection.getState().sel, 'the stent card is up'); runFeature('ir', 'Test TIPS in IR'); };
  const openStent = (id: string) => useIr.getState().openStent(id);
  const pane = { mounts: 0 };
  /** What the IR pane's effect does when the pane mounts: bind, and (after a card's tap closed the card) read the handed-over stent. */
  const mount = () => { pane.mounts++; return bindIrFeature(openStent); };

  // 1. the pane is not mounted: the slot's handler hands the stent over and shows IR; the pane then mounts and opens it
  tap();
  assert.equal(useSelection.getState().sel, null, 'the card closed with the tap');
  let unmount = mount();
  assert.equal(useIr.getState().view, 'tips', 'first time: TIPS view'); assert.equal(useIr.getState().stent, 'TIPS');

  // 2. the person goes back to Measure, leaves IR (the pane unmounts)
  useIr.setState({ view: 'measure' });
  unmount();

  // 3. "Test TIPS in IR" again, with the pane gone: the slot's own handler must still hand the stent over
  tap();
  assert.equal(useSelection.getState().sel, null);
  unmount = mount();
  assert.equal(useIr.getState().view, 'tips', 'after a visit to IR: still the TIPS view, on the stent');
  assert.equal(useIr.getState().stent, 'TIPS');

  // 4. while the pane stays up, a tap opens it at once
  useIr.setState({ view: 'measure' });
  tap();
  assert.equal(useIr.getState().view, 'tips', 'pane up: the tap opens the TIPS view');
  unmount();
  offSlot();
  assert.equal(hasFeature('ir'), false);
});

test('the same rule for the other instruments: leaving a pane never takes a control from the slot', () => {
  const off = registerTestsFeatures();
  for (const id of ['tests', 'doppler', 'endoscopy', 'fibroscan', 'ir'] as const) {
    const e = registerFeature(id, () => {}); e();
    assert.equal(hasFeature(id), true, `${id}: the slot's handler is back after another one comes and goes`);
  }
  off();
  for (const id of ['tests', 'doppler', 'endoscopy', 'fibroscan', 'ir'] as const) assert.equal(hasFeature(id), false, `${id}: gone with the slot`);
  // no pane registers a control for itself and puts a copy back by hand
  for (const f of ['ir/IrPane.tsx', 'endo/EndoPane.tsx']) assert.ok(!/off\(\);\s*registerFeature/.test(src(`src/ui/tests/${f}`)), `${f}: no hand-made put-back`);
});

test('the TIPS view\'s selector changes with the stent\'s No flow even when the PPG barely moves', () => {
  const m = (ppg: number, still: boolean, dips = false) => ({ ppg, tips: { still }, dips: { still: dips } });
  assert.equal(tipsReadKey(m(8.01, false)), tipsReadKey(m(8.02, false)), 'a PPG that moves a hundredth is the same key');
  assert.notEqual(tipsReadKey(m(8.01, false)), tipsReadKey(m(8.02, true)), 'No flow on the TIPS changes the key');
  assert.notEqual(tipsReadKey(m(8.01, false)), tipsReadKey(m(8.02, false, true)), 'No flow on the DIPS changes the key');
  assert.ok(tipsReadKey(undefined).length > 0, 'no frame yet reads as a key');
});

test('the scope\'s redraw key does not change frame to frame under Reduce Motion while bleeding; with motion on it does', () => {
  const keyAt = (now: number, calm: boolean) => ['a', 'b', bleedStep(true, now, calm)].join('|');
  const calm = [0, 33, 66, 1000, 1033, 123456].map((t) => keyAt(t, true));
  assert.ok(calm.every((k) => k === calm[0]), 'frozen picture: one key');
  const live = [0, 33, 66, 99].map((t) => keyAt(t, false));
  assert.equal(new Set(live).size, live.length, 'flowing bleed: a new key each 30 Hz step (as before)');
  assert.equal(bleedStep(false, 5000, false), 0, 'no bleed, no term');
  // the clock is held for a flowing bleed, not for a frozen one
  assert.equal(scopeWantsFrames(false, false, true, false), true);
  assert.equal(scopeWantsFrames(false, false, true, true), false, 'Reduce Motion: a bleed alone does not hold the clock');
  assert.equal(scopeWantsFrames(true, false, true, true), true, 'an ease in progress still does');
  assert.equal(scopeWantsFrames(false, true, false, true), true);
  // both views read the key and the hold through these two
  for (const f of ['EndoPane.tsx', 'GastricView.tsx']) {
    const s = src(`src/ui/tests/endo/${f}`);
    assert.ok(/bleedStep\(bleeding, now, still\(\)\)/.test(s), `${f}: the key's clock term`);
    assert.ok(/scopeWantsFrames\(busy, moving, bleeding, still\(\)\)/.test(s), `${f}: the hold`);
    assert.ok(!/Math\.round\(now \/ 33\)/.test(s), `${f}: no raw clock term left`);
  }
});
