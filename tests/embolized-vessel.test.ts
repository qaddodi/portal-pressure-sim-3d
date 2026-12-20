// Embolized vessels (docs/approved/embolized-vessel.md, his pick H1c, 29 Nov 2026): a collateral closed by a procedure stays on the figure, as thin as the width rule goes, faded, with a plain red ring and a small X.
// The rule is checked over EVERY collateral of the network, not the one case (BRTO's gastrorenal shunt), and over every way it can come and go: which vessels, their presence, the width's ease, the fade, the ring.
process.env.PPS_ANATOMY = 'placed';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NETWORK, presenceOf, type NetVessel } from '../src/scene/vessels/network.ts';
import { EDGES } from '../src/engine/hales/portal/topology.js';
import { EmbolTracks, EMBOL_FADE, EMBOL_MS, embolFadeAt, embolizedIds, isEmbolized, setEmbolized, RING_K, RING_X } from '../src/scene/vessels/embolized.ts';
import { embolDrawnD, hasEmbolWidth, setEmbolWidth, embolWidthIds } from '../src/engine/vessel-data.ts';
import { fillVesselData, VesselFillState, EDGE_COUNT, indexOf } from '../src/engine/vessel-data.ts';
import { VesselData } from '../src/engine/vessel-texture.ts';
import { widthSwell } from '../src/scene/vessels/live-width.ts';
import { shaderText } from './shader-text.ts';
import { EmbolMarks, EMBOL_FS, midOf } from '../src/scene/disease/embol-marks.ts';

const cols = (EDGES as { id: string; kind: string }[]).filter((e) => e.kind === 'collateral').map((e) => e.id);
const netCols = NETWORK.filter((v) => v.kind === 'collateral' && !v.feeder);
/** every vessel closed (a segment opens as one, so a closed one has all its members closed) */
const closedFrame = (_id: string) => { const Q = new Float64Array(EDGE_COUNT), D = new Float64Array(EDGE_COUNT); return { Q, Qf: Q, D }; };

test('which vessels: occluded and in the patient, the varices with the shunt', () => {
  assert.deepEqual(embolizedIds(null), []);
  assert.deepEqual(embolizedIds({ occluded: {} }), []);
  assert.deepEqual(embolizedIds({ occluded: { C5: false } }), []);
  assert.deepEqual([...embolizedIds({ occluded: { C5: true } })].sort(), ['C2', 'C5']);   // BRTO closes the shunt and the varices it drains
  assert.deepEqual(embolizedIds({ occluded: { C6: true }, spontaneous: { C6: true } }), ['C6']);
  assert.deepEqual(embolizedIds({ occluded: { C6: true }, spontaneous: { C6: false } }), []);   // a shunt the patient has not got is not drawn closed
  for (const id of cols) {
    const got = embolizedIds({ occluded: { [id]: true }, spontaneous: Object.fromEntries(cols.map((c) => [c, true])) });
    assert.ok(got.includes(id), `${id}: occluded and present, so embolized`);
  }
});

test('every embolized collateral is on the figure, solid, even with the potential collaterals off; a closed one that is not embolized is not', () => {
  for (const v of netCols) {
    const f = closedFrame(v.id), o = { collaterals: false };
    setEmbolized([]);
    assert.notEqual(presenceOf(v as NetVessel, f, o), 'shown', `${v.id}: closed and not embolized is not drawn solid`);
    setEmbolized([v.id]);
    assert.equal(presenceOf(v as NetVessel, f, o), 'shown', `${v.id}: embolized is drawn, never a dotted thread or gone`);
    assert.equal(presenceOf(v as NetVessel, f, { collaterals: true }), 'shown', `${v.id}: and with them on`);
  }
  setEmbolized([]);
});

test('the width eases from what it was to the thinnest the width rule allows, and back, monotone, over every collateral', () => {
  for (const v of netCols) {
    const open = 5, seen: number[] = [];
    for (let k = 0; k <= 1.0001; k += 0.05) seen.push(widthSwell(v.widthKind, v.baseD, embolDrawnD(0, open, { k: Math.min(1, k), goal: true })));
    for (let i = 1; i < seen.length; i++) assert.ok(seen[i]! <= seen[i - 1]! + 1e-9, `${v.id}: never widens while it thins`);
    assert.ok(Math.abs(seen[0]! - widthSwell(v.widthKind, v.baseD, open)) < 1e-9, `${v.id}: starts at its open width`);
    assert.equal(seen[seen.length - 1], widthSwell(v.widthKind, v.baseD, 0), `${v.id}: ends at the width rule's thinnest (diameter 0)`);
    assert.ok(seen.every((_, i) => i === 0 || seen[i - 1]! - seen[i]! < 0.2), `${v.id}: no step of more than a fifth of the width a tick`);
    // coming back: from thin to the open width the model has again
    const back: number[] = [];
    for (let k = 1; k >= -0.0001; k -= 0.05) back.push(embolDrawnD(open, 0, { k: Math.max(0, k), goal: false }));
    for (let i = 1; i < back.length; i++) assert.ok(back[i]! >= back[i - 1]! - 1e-9, `${v.id}: never narrows while it opens`);
    assert.equal(back[0], 0); assert.equal(back[back.length - 1], open);
  }
});

test('the vessel texture holds the open width through the frame the model closes it in, then eases (no step)', () => {
  const out = new Float32Array(EDGE_COUNT * 4), st = new VesselFillState();
  for (const id of cols) {
    const k = indexOf(id), D = new Float64Array(EDGE_COUNT).fill(3); D[k] = 6;
    const base = { Pf: new Float64Array(EDGE_COUNT * 2), Qf: new Float64Array(EDGE_COUNT), D };
    fillVesselData(base as never, out, st);   // open: remembered
    assert.equal(out[k * 4 + 2], 6);
    const shut = { ...base, D: Float64Array.from(D, (x, i) => (i === k ? 0 : x)) };
    fillVesselData(shut as never, out, st);   // the model closed it; the scene has not said so yet: the raw 0 shows for this one frame only if nothing holds it
    setEmbolWidth(id, 0, true);
    fillVesselData(shut as never, out, st);
    assert.equal(out[k * 4 + 2], 6, `${id}: at k 0 it is still as wide as it was`);
    setEmbolWidth(id, 0.5, true); fillVesselData(shut as never, out, st);
    assert.ok(out[k * 4 + 2]! > 0 && out[k * 4 + 2]! < 6, `${id}: half way is between`);
    setEmbolWidth(id, 1, true); fillVesselData(shut as never, out, st);
    assert.equal(out[k * 4 + 2], 0, `${id}: thin at the end`);
    setEmbolWidth(id, 0, false); fillVesselData(base as never, out, st);
    assert.equal(out[k * 4 + 2], 6, `${id}: let go, the model's own width`);
  }
  assert.ok(!hasEmbolWidth() || [...embolWidthIds()].length === 0, 'nothing is left held');
});

test('a renderer that sees patients alternate draws what a fresh renderer draws for the same frame (the width history ends at the patient boundary, and is never shared)', () => {
  const id = cols[0]!, k = indexOf(id), mk = (open: number) => { const D = new Float32Array(EDGE_COUNT).fill(3); D[k] = open; return { Pf: new Float32Array(200), Qf: new Float32Array(EDGE_COUNT), D, morphing: false, jump: true } as never; };
  const a = mk(6), b = mk(0);
  let ver = 1, now = 0;
  const drawn = (v: VesselData, f: unknown): number => { v.update(f as never, ver++, now); now += 1000; v.update(f as never, ver - 1, now); now += 1000; return v.data[k * 4 + 2]!; };
  const alternating = new VesselData();
  // two fill states never touch each other: filling one leaves the other's history empty
  const s1 = new VesselFillState(), s2 = new VesselFillState(), out = new Float32Array(EDGE_COUNT * 4);
  fillVesselData(a, out, s1);
  assert.equal(s1.lastOpenD[k], 6); assert.equal(s2.lastOpenD[k], 0);
  s1.reset(); assert.equal(s1.lastOpenD[k], 0);
  try {
    for (let round = 0; round < 3; round++) {
      setEmbolWidth(id, 0, false);
      drawn(alternating, a);
      setEmbolWidth(id, 0.5, true);
      const got = drawn(alternating, b), fresh = drawn(new VesselData(), b);
      assert.equal(got, fresh, `${id}: after a patient with it open, the next patient's closed vessel draws as on a fresh renderer`);
      assert.equal(fresh, 0, `${id}: nothing of the other patient's open width is thinning`);
    }
  } finally { setEmbolWidth(id, 0, false); }
});

test('the ease: 1150 ms on the smooth curve, no frame steps more than a few percent, instant when asked, back the same way', () => {
  const t = new EmbolTracks();
  t.set(['C5', 'C2'], false);
  assert.equal(t.k('C5'), 0);
  let prev = 0, maxStep = 0, ms = 0;
  while (t.step(16)) { ms += 16; const k = t.k('C5'); assert.ok(k >= prev, 'monotone'); maxStep = Math.max(maxStep, k - prev); prev = k; assert.ok(ms < 3000); }
  assert.equal(t.k('C5'), 1); assert.equal(t.k('C2'), 1);
  assert.ok(ms >= EMBOL_MS - 16 && ms <= EMBOL_MS + 32, `takes about ${EMBOL_MS} ms (${ms})`);
  assert.ok(maxStep < 0.04, `no snap: the biggest 16 ms step is ${maxStep.toFixed(3)}`);
  t.set(['C5'], false);   // the varices open again, the shunt stays
  while (t.step(16));
  assert.equal(t.k('C5'), 1); assert.equal(t.k('C2'), 0);
  t.set([], true); assert.equal(t.k('C5'), 0, 'a new patient lands at once');
  t.set(['C6'], true); assert.equal(t.k('C6'), 1);
  t.set([], true);
  assert.ok(!hasEmbolWidth(), 'the width is let go');
});

test('the fade: whole to EMBOL_FADE with the thinning, never to nothing', () => {
  assert.equal(embolFadeAt(0), 1); assert.equal(embolFadeAt(1), EMBOL_FADE);
  assert.ok(EMBOL_FADE > 0.3 && EMBOL_FADE < 0.8);
  let prev = 1; for (let k = 0; k <= 1; k += 0.1) { const f = embolFadeAt(k); assert.ok(f <= prev + 1e-12 && f > 0); prev = f; }
  setEmbolized(['C5']); assert.ok(isEmbolized('C5') && !isEmbolized('C6')); setEmbolized([]);
});

test('the ring: one mark for each embolizable collateral, in with the thinning, at the middle of the vessel, the size and the X of his pick', () => {
  const m = new EmbolMarks();
  assert.equal(m.state().length, netCols.length, 'a mark for every collateral');
  assert.ok(m.state().every((s) => !s.visible && s.alpha === 0), 'none shows until a vessel is embolized');
  const t = new EmbolTracks(); t.set(['C5'], false);
  let seen = 0; while (t.step(16)) { m.setReach(t); const a = m.state().find((s) => s.id === 'C5')!.alpha; assert.ok(a >= seen); seen = a; }
  m.setReach(t);
  const on = m.state().filter((s) => s.visible); assert.deepEqual(on.map((s) => s.id), ['C5']); assert.equal(on[0]!.alpha, 1);
  m.setFade(0.5); assert.equal(m.state().find((s) => s.id === 'C5')!.alpha, 0.5, 'the body\'s dissolve takes it');
  m.applyLook('dark'); m.dispose();
  const mid = midOf([[0, 0, 0], [2, 0, 0], [2, 2, 0]]); assert.deepEqual(mid.map((x) => Math.round(x * 1000) / 1000), [2, 0, 0]);   // half of 4 along: the corner
  t.set([], true);
  assert.equal(RING_K, 1.9); assert.equal(RING_X, 0.38);
  // the shader: a plain red ring and X, the ground inside; no halo, no casing, no glow
  assert.match(shaderText(EMBOL_FS), /uRed/); assert.match(shaderText(EMBOL_FS), /uGround/);
  assert.ok(!/halo|glow|uInk/i.test(EMBOL_FS), 'no halo, glow or ink casing');
});

import { CelScene } from '../src/scene/scene.ts';
test('mounted: an embolized vessel of the scene is faded to EMBOL_FADE by the scene\'s one fade, every other vessel is unchanged, and its ring shows', () => {
  const s = new CelScene();
  s.pushFades();   // (the fades as composed: a conditional tributary group that is not asked for is at nothing from the start)
  const was = new Map(s.vessels.map((v) => [v.edge!.id, v.fade]));
  const ids = netCols.map((v) => v.id);
  for (const id of ids) {
    s.embol.set([id], true); setEmbolized([id]); s.pushFades(); s.disease.embolMarks.setReach(s.embol);
    for (const v of s.vessels) {
      const want = v.edge!.id === id ? EMBOL_FADE * (was.get(id) ?? 1) : was.get(v.edge!.id);
      assert.ok(Math.abs(v.fade - want!) < 1e-9, `${id}: vessel ${v.edge!.id} fade ${v.fade} want ${want}`);
    }
    assert.deepEqual(s.disease.embolMarks.state().filter((m) => m.visible).map((m) => m.id), [id], `${id}: its ring and no other`);
  }
  s.embol.set([], true); setEmbolized([]); s.pushFades(); s.disease.embolMarks.setReach(s.embol);
  for (const v of s.vessels) assert.equal(v.fade, was.get(v.edge!.id), 'back to whole');
  s.dispose();
});

test('mounted: the hepatic vein communication is not drawn until asked, eases in and out through the one fade writer, and no raw visibility write is needed', async () => {
  const { BRIDGE_VEIN_ID } = await import('../src/scene/vessels/bridge-vein.ts');
  const s = new CelScene();
  const g = s.vesselObject(BRIDGE_VEIN_ID)!.group;
  assert.equal(g.visible, false, 'built absent');
  const run = (ms: number): void => { for (let t = 0; t < ms; t += 50) s.feeders.step(50, () => s.pushFades()); };
  s.setBridgeVein(true); run(3000);
  assert.equal(g.visible, true, 'asked for: drawn');
  s.setBridgeVein(false); run(3000);
  assert.equal(g.visible, false, 'let go: gone once it has faded');
  s.dispose();
});
