// Look closer opens the card in the state its label names (case/look-pane.ts, types.ts LookPane). Root of the bug (capture 0bc14020): `CaseLook` was { tool, label } and openLook only showed the pane,
// so "Pressures across the stent" opened the IR card on Measure, a stent's "Doppler" sampled whatever vessel the probe stood on last (the portal vein), "Pressure over time" opened the 10 s
// window on a pregnancy's days, and an HVPG look opened an empty tracing. The rule pinned here, for every course and every stop: a look that names a site or a mode opens in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HISTORIES } from '../src/ui/histories/index.generated.ts';
import { COURSES } from '../src/ui/histories/courses.ts';
import { PROBES } from '../src/ui/tests/doppler/copied/doppler-tables.copied.js';
import { PRESETS } from '../src/ui/bigtime/presets.ts';
import { useBig } from '../src/ui/bigtime/store.ts';
import { useShell } from '../src/ui/shell/store.ts';
import { applyLookPane, openLook, paneOf, RUNS_ON_OPEN, LIVE_ON_OPEN } from '../src/ui/case/look-pane.ts';
import { useTests } from '../src/ui/tests/store.ts';
import { useIr } from '../src/ui/tests/ir/store.ts';
import { BUILT_PANES } from '../src/ui/tests/panes.ts';
import type { CaseLook } from '../src/ui/case/types.ts';

const probes = PROBES as { id: string; kind: string }[];
const kindOf = (id: string | undefined) => probes.find((p) => p.id === id)?.kind;
/** every look a course names (the baked ones: what the case really opens), with where it is */
const looks = (): { at: string; l: CaseLook }[] =>
  HISTORIES.flatMap((h) => (h.play?.stops ?? []).flatMap((o) => (o.look ?? []).map((l) => ({ at: `${h.id} Day ${o.day}`, l: l as CaseLook }))));

test('a look that names a site or a mode opens in it: the stent, the vessel, the range, the measurement', () => {
  const all = looks();
  assert.ok(all.length > 30, 'the courses have their looks');
  for (const { at, l } of all) {
    const w = `${at} "${l.label}"`;
    if (l.tool === 'doppler') {
      // (never the vessel the probe stood on last: every Doppler look names its own, and the label says which)
      assert.ok(l.pane?.probe && kindOf(l.pane.probe), `${w}: names a vessel the Doppler has`);
      if (/stent/i.test(l.label)) assert.equal(kindOf(l.pane.probe), 'tips', `${w}: a stent's Doppler samples the stent`);
      if (/hepatic vein/i.test(l.label)) assert.equal(kindOf(l.pane.probe), 'hepatic', `${w}: a hepatic vein's Doppler samples a hepatic vein`);
      if (/portal vein/i.test(l.label)) assert.equal(kindOf(l.pane.probe), 'portal', `${w}: a portal vein's Doppler samples a portal vein`);
    }
    if (l.tool === 'hvpg') {
      if (/stent/i.test(l.label)) assert.ok(l.pane?.stent, `${w}: the stent's pressures open on the TIPS tab`);
      else assert.ok(l.pane?.measure === true || !!l.pane?.watch, `${w}: the HVPG opens measuring, not an empty tracing (or a treatment to watch)`);
    }
    if (l.tool === 'chart') assert.ok(PRESETS.some((p) => p.id === l.pane?.chart?.preset), `${w}: the Chart opens at a preset`);
    assert.notEqual(l.tool, 'scope', `${w}: nothing opens Over time (WS6); the Chart is the home`);
    if (l.pane?.stent) assert.equal(l.tool, 'hvpg', `${w}: a stent tab is the IR card's`);
  }
  assert.ok(all.some(({ l }) => l.pane?.chart?.preset === 'days'), 'pregnancy\'s pressure over time opens the Chart at its days');
  assert.ok(all.some(({ l }) => l.pane?.probe === 'TIPS') && all.some(({ l }) => l.pane?.probe === 'RHV_IVC'), 'the stent\'s and Budd-Chiari\'s Doppler each sample their own vessel');
});

test('the course table and the baked stops agree on every look\'s state', () => {
  const baked = new Map(looks().map(({ at, l }) => [`${at}|${l.label}`, JSON.stringify(l.pane ?? null)]));
  assert.ok(baked.size > 0);
  // (every stop a course names is baked: a stop on a typed day the engine moved is let go by the generator with only a word, so anchor an event's stop to the event, { event })
  for (const c of COURSES) {
    const n = HISTORIES.find((h) => h.id === c.id)?.play?.stops?.length ?? 0;
    assert.equal(n, c.play?.stops?.length ?? 0, `${c.id}: every case stop the course names is baked (the generator's warning names the one let go)`);
  }
  for (const c of COURSES) for (const o of c.play?.stops ?? []) for (const l of o.look ?? []) {
    const hit = [...baked].find(([k]) => k.startsWith(`${c.id} `) && k.endsWith(`|${l.label}`));
    assert.ok(hit, `${c.id}: "${l.label}" is baked`);
    assert.equal(hit[1], JSON.stringify(l.pane ?? null), `${c.id}: "${l.label}" is baked with its state (node scripts/gen-histories.mjs)`);
  }
});

test('opening a look sets the state it names through each pane\'s own store', async () => {
  const none = { tool: 'doppler', label: 'Doppler' } as CaseLook;
  await applyLookPane(none.pane);   // (a look with no state touches nothing)
  const chart = { tool: 'chart', label: 'Pressure over time', pane: { chart: { preset: 'days' } } } as CaseLook;
  useBig.getState().set({ preset: '10s', win: null });
  openLook(chart);
  await new Promise((r) => setImmediate(r));
  assert.equal(useShell.getState().sheet, 'timeline', 'the Chart is up');
  assert.equal(useBig.getState().preset, 'days', 'at the days');
  // an HVPG look asks the IR pane for the measurement (the pane starts it once it is up); the TIPS look is on the TIPS tab, not Measure
  useIr.setState({ view: 'tips', measureAsk: 0, measureServed: 0 });
  await applyLookPane({ measure: true });
  assert.equal(useIr.getState().view, 'measure', 'the measurement is on the Measure tab');
  assert.equal(useIr.getState().takeMeasure(), true, 'one ask is waiting for the pane');
  assert.equal(useIr.getState().takeMeasure(), false, 'and is taken once: a pane mounted again does not measure again');
});

test('any look that opens a test that needs a run runs it, whatever its data says; a stent\'s tab does not; every built card has decided', () => {
  // (the rule is the card's, not each look's: a look with no `pane` at all still opens measuring)
  assert.equal(paneOf({ tool: 'hvpg', label: 'HVPG' })?.measure, true);
  assert.equal(paneOf({ tool: 'hvpg', label: 'HVPG, later', pane: {} })?.measure, true);
  assert.equal(paneOf({ tool: 'hvpg', label: 'Pressures across the stent', pane: { stent: 'TIPS' } })?.measure, undefined, 'the stent\'s tab is the stent\'s test, not a catheter run');
  assert.equal(paneOf({ tool: 'doppler', label: 'Doppler', pane: { probe: 'TIPS' } })?.measure, undefined, 'a live card is not asked to run');
  assert.equal(paneOf({ tool: 'abdomen', label: 'Ascites' }), undefined, 'a treatment card changes nothing on opening');
  for (const id of BUILT_PANES) {
    const runs = RUNS_ON_OPEN.includes(id), live = LIVE_ON_OPEN.includes(id);
    assert.ok(runs !== live, `${id}: runs itself on opening, or shows live (exactly one): case/look-pane.ts RUNS_ON_OPEN / LIVE_ON_OPEN`);
  }
});
