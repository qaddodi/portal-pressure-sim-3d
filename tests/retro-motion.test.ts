// The retroflexed scope's motion (owner, 2 Dec 2026): tapping Stomach sends the scope on through the cardia and turns its bending section back on itself; tapping Esophagus reverses it, and the scope lands where the plain scope
// always stood. Stepped on a fixed 16 ms clock, no GPU. The round trip is continuous (no pop, no restart), a tap midway reverses from where the scope is, Reduce Motion lands at once, an EUS run takes the scope and clears the turn,
// a slide's placed scope ignores the site, and the figure and the card agree on where the scope is (useScope.placed, the card's round picture waits for it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShared } from '../src/scene/materials/cel.ts';
import { EndoScope, retroScopeWay, scopeWay, workD, SCOPE_SPEED, RETRO_IN_S, RETRO_OUT_S, SCOPE_FRONT_PUSH, SCOPE_BEHIND_PUSH } from '../src/scene/devices/probes/scope.ts';
import { ProbeLayer } from '../src/scene/devices/probes/layer.ts';
import { useProbes } from '../src/scene/devices/probes/state.ts';
import { bindTests } from '../src/scene/devices/probes/bind-tests.ts';
import { useScope } from '../src/ui/tests/endo/scope-state.ts';
import { useTests } from '../src/ui/tests/store.ts';
import { Box3, Vector3 } from 'three';

const DT = 16;
type Site = 'eso' | 'gas';
function rig() {
  const sc = new EndoScope(createShared()), hold = workD('scope', 'pv', scopeWay()), total = retroScopeWay().total;
  let now = 0;
  const step = (site: Site, o: { on?: boolean; place?: boolean; snap?: boolean } = {}): boolean => { now += DT; return sc.update(DT, o.on ?? true, 'scope', 'pv', undefined, undefined, null, now, o.place ?? false, site, o.snap ?? false); };
  const settle = (site: Site, o: { on?: boolean; place?: boolean; snap?: boolean } = {}, maxS = 12): number => { let t = 0; while (step(site, o) && t < maxS * 1000) t += DT; return t; };
  return { sc, hold, total, step, settle, time: () => now };
}

test('the scope opens at the hold in the esophagus, as it always did, and the card hears it is placed there', () => {
  const r = rig(); r.settle('eso');
  assert.ok(Math.abs(r.sc.d - r.hold) < 1e-6);
  assert.equal(r.sc.retro, 0);
  assert.equal(r.sc.placedSite(), 'eso');
});

test('Stomach: it advances on through the cardia, the bend turns only once it is there, and the whole trip is under 3.2 s', () => {
  const r = rig(); r.settle('eso');
  let t = 0, prevD = r.sc.d, prevRetro = 0, sawBendBefore = false, travelling = 0;
  while (r.step('gas') && t < 12000) {
    t += DT;
    assert.ok(r.sc.d >= prevD - 1e-9, 'it never backs while advancing');
    assert.ok(r.sc.retro >= prevRetro - 1e-9, 'the bend only turns in');
    if (r.sc.retro > 0.002 && r.sc.d < r.total - 1e-3) sawBendBefore = true;
    if (r.sc.placedSite() === null) travelling++;
    prevD = r.sc.d; prevRetro = r.sc.retro;
  }
  assert.ok(!sawBendBefore, 'the bending section is still straight until the shaft has arrived');
  assert.ok(Math.abs(r.sc.d - r.total) < 1e-6 && r.sc.retro === 1);
  assert.equal(r.sc.placedSite(), 'gas');
  assert.ok(travelling > 20, 'on the way it is placed nowhere: the card waits');
  assert.ok(t < 3200, `the trip takes under 3.2 s (${t} ms)`);
  assert.ok(t > RETRO_IN_S * 1000, 'and longer than the turn alone');
});

test('Esophagus again: the bend unwinds first, then the scope withdraws and lands exactly on the hold, on the echoendoscope\'s own way', () => {
  const r = rig(); r.settle('eso'); r.settle('gas');
  let t = 0, movedWhileBent = false, prev = r.sc.d;
  while (r.step('eso') && t < 12000) { t += DT; if (r.sc.retro > 0.01 && Math.abs(r.sc.d - prev) > 1e-9) movedWhileBent = true; prev = r.sc.d; }
  assert.ok(!movedWhileBent, 'the shaft stays still while the bend unwinds');
  assert.ok(Math.abs(r.sc.d - r.hold) < 1e-9, `back on the hold exactly (${r.sc.d} against ${r.hold})`);
  assert.equal(r.sc.retro, 0);
  assert.equal(r.sc.placedSite(), 'eso');
  assert.ok(t < 3200, `the way back takes under 3.2 s (${t} ms)`);
  assert.ok(t > RETRO_OUT_S * 1000);
});

test('a tap midway turns the scope round from where it is: d and the turn are continuous, nothing jumps more than a frame\'s travel', () => {
  const r = rig(); r.settle('eso');
  let prevD = r.sc.d, prevR = r.sc.retro, worstD = 0, worstR = 0;
  const frame = (site: Site): void => { r.step(site); worstD = Math.max(worstD, Math.abs(r.sc.d - prevD)); worstR = Math.max(worstR, Math.abs(r.sc.retro - prevR)); prevD = r.sc.d; prevR = r.sc.retro; };
  for (let i = 0; i < 40; i++) frame('gas');          // 640 ms in: on the way down
  const midD = r.sc.d; assert.ok(midD > r.hold + 20 && midD < r.total - 20);
  for (let i = 0; i < 20; i++) frame('eso');          // back up again before it arrives
  for (let i = 0; i < 30; i++) frame('gas');          // and on again
  for (let i = 0; i < 400; i++) frame('gas');
  assert.equal(r.sc.placedSite(), 'gas');
  for (let i = 0; i < 60; i++) frame('gas');
  for (let i = 0; i < 40; i++) frame('eso');          // turned: it unwinds from where it stands
  for (let i = 0; i < 20; i++) frame('gas');          // and the turn goes in again from there
  for (let i = 0; i < 400; i++) frame('gas');
  assert.equal(r.sc.placedSite(), 'gas');
  assert.ok(worstD <= SCOPE_SPEED * (DT / 1000) + 1e-9, `no frame moves the tip more than the pace allows (${worstD.toFixed(2)})`);
  assert.ok(worstR <= DT / 1000 / Math.min(RETRO_IN_S, RETRO_OUT_S) + 1e-9, `no frame turns the bend more than its time allows (${worstR.toFixed(3)})`);
});

test('a round trip lands where it started, any number of times', () => {
  const r = rig(); r.settle('eso'); const d0 = r.sc.d;
  for (let i = 0; i < 3; i++) { r.settle('gas'); r.settle('eso'); assert.equal(r.sc.d, d0); assert.equal(r.sc.retro, 0); }
});

test('Reduce Motion lands the scope at once, both ways', () => {
  const r = rig(); r.settle('eso');
  // (a few frames: the turn lands, the way follows, then the tip; never a glide)
  for (let i = 0; i < 4; i++) r.step('gas', { snap: true });
  assert.equal(r.sc.placedSite(), 'gas');
  for (let i = 0; i < 4; i++) r.step('eso', { snap: true });
  assert.equal(r.sc.placedSite(), 'eso');
});

test('a slide\'s placed scope ignores the site: it stands at its place and never turns', () => {
  const r = rig(); r.settle('gas', { place: true });
  assert.equal(r.sc.retro, 0);
  assert.ok(Math.abs(r.sc.d - r.hold) < 1e-6);
});

test('an EUS run takes the scope and clears the turn; leaving the card straightens the bend before the scope withdraws', () => {
  const r = rig(); r.settle('eso'); r.settle('gas');
  assert.equal(r.sc.retro, 1);
  let now = r.time(); const drive = { u: 0.2, tgt: 0, aim: 0, fan: 0, needle: 0, flash: 0, read: 0 };
  r.sc.update(DT, true, 'eus', 'pv', undefined, undefined, drive, now += DT);
  assert.equal(r.sc.retro, 0, 'the run is on the echoendoscope\'s way with no turn');
  const q = rig(); q.settle('eso'); q.settle('gas');
  let held = true, prev = q.sc.d, t = 0;
  while (q.step('gas', { on: false }) && t < 12000) { t += DT; if (q.sc.retro > 0.01 && Math.abs(q.sc.d - prev) > 1e-9) held = false; prev = q.sc.d; }
  assert.ok(held, 'the shaft waits while the bend straightens');
  assert.ok(q.sc.d < 0.5, 'then the scope is gone');
});

test('the figure\'s scope follows the tab: the Stomach site is the stomach, the Esophagus site the esophagus', () => {
  const off = bindTests();
  try {
    useTests.setState({ open: true, pane: 'endoscopy' });
    useScope.setState({ site: 'gas' });
    assert.equal(useProbes.getState().endoscope.site, 'gas');
    useScope.setState({ site: 'eso' });
    assert.equal(useProbes.getState().endoscope.site, 'eso');
  } finally { off(); useTests.setState({ open: false }); useScope.setState({ site: 'eso' }); }
});

test('the layer tells the card where the scope has got to, and never makes it wait for a scope that is not travelling', () => {
  const layer = new ProbeLayer(createShared(), { organBox: () => new Box3(new Vector3(-1, -0.5, -0.2), new Vector3(1, 0.5, 0.2)), kpa: () => 8 });
  const set = (p: Partial<ReturnType<typeof useProbes.getState>['endoscope']>) => useProbes.getState().setEndoscope(p);
  let now = 0; const run = (n: number) => { for (let i = 0; i < n; i++) layer.update((now += DT)); };
  set({ on: true, mode: 'scope', site: 'eso', place: false }); run(600);
  assert.equal(useScope.getState().placed, 'eso');
  set({ site: 'gas' }); run(8);
  assert.equal(useScope.getState().placed, null, 'on the way the card is told it is nowhere yet');
  run(400);
  assert.equal(useScope.getState().placed, 'gas');
  set({ on: false }); run(2);
  assert.equal(useScope.getState().placed, 'gas', 'a scope that is off the figure never keeps the card waiting: the card\'s own site is what it shows');
  set({ site: 'eso' }); run(2);
  assert.equal(useScope.getState().placed, 'eso');
  layer.dispose();
  set({ on: false, site: 'eso' }); useScope.setState({ placed: 'eso' });
});

test('depth against the vessels: in front of every vessel at the hold and on the EUS ways, sinking behind them as the scope goes on into the stomach, and back as it withdraws', () => {
  const r = rig(); r.settle('eso');
  assert.equal(r.sc.behind(), 0);
  assert.equal(r.sc.depthPush, SCOPE_FRONT_PUSH, 'at the hold nothing hides it: as it always was');
  let prev = r.sc.depthPush, mono = true;
  while (r.step('gas')) { if (r.sc.depthPush > prev + 1e-9) mono = false; prev = r.sc.depthPush; }
  assert.ok(mono, 'it only sinks while it advances');
  assert.equal(r.sc.behind(), 1);
  assert.equal(r.sc.depthPush, SCOPE_BEHIND_PUSH, 'at the stomach it is behind every vessel tube');
  assert.ok(SCOPE_BEHIND_PUSH < -0.2, 'far enough to lie behind the fundal varix (z about -0.10) from the scope at about +0.07');
  prev = r.sc.depthPush;
  while (r.step('eso')) { if (r.sc.depthPush < prev - 1e-9) mono = false; prev = r.sc.depthPush; }
  assert.equal(r.sc.depthPush, SCOPE_FRONT_PUSH, 'back at the hold it is in front again');
});
