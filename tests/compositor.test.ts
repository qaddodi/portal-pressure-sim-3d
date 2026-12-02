// The compositor (src/scene/compositor.ts) owns the figure's passes, stencil bits and draw-order bands (GFX-01, GFX-11). ROOT CAUSE it pins: stencil bit 4 had two owners (the caudate lobe in the organs' pass
// and the vessels' crossing shadow in the vessels'), safe only because the stencil is cleared between the passes, and it is not while the depth of field is on; and the draw order was 51 numbers written where
// they were used. Here: every bit has one owner, in every pass; every stencil assignment in the figure reads the registry; the order bands say what the comments always claimed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ORDER, PASSES, STENCIL, STENCIL_USERS, GUT_RENDER, SKIN_COPY_LAYER, SKIN_COPY_ORDER, organOrder, CAMERA_LAYERS } from '../src/scene/compositor.ts';
import { ORGAN_ORDER, REVEAL_STENCIL } from '../src/scene/organs/layer.ts';
import { VESSEL_STENCIL } from '../src/scene/vessels/cel-ink.ts';
import { POOL_ORDER } from '../src/scene/disease/ascites-pool.ts';
import { SHELL_BACK_ORDER } from '../src/scene/disease/ascites.ts';
import { FLANK_ORDER } from '../src/scene/disease/landmarks.ts';
import { VEIL_ORDER } from '../src/scene/vessels/vessel-object.ts';
import { COPY_LAYER, COPY_ORDER } from '../src/scene/vessels/skin/skin-object.ts';
import { DEVICE_RENDER_ORDER } from '../src/scene/devices/device-object.ts';
import { BILE_ORDER, LYMPH_ORDER } from '../src/scene/micro3d/lobule3d.ts';

test('every stencil bit is its own single bit of the 8, and has exactly one owner', () => {
  const bits = Object.values(STENCIL);
  for (const b of bits) assert.ok(Number.isInteger(Math.log2(b)) && b >= 1 && b <= 128, `bit ${b} is a single bit of the 8-bit stencil`);
  assert.equal(new Set(bits).size, bits.length, `two owners share a bit: ${JSON.stringify(STENCIL)}`);
  assert.deepEqual(STENCIL_USERS.map((u) => u.owner).sort(), Object.keys(STENCIL).sort(), 'every bit is listed once in STENCIL_USERS, and every row names a bit');
});

test('no two owners share a bit in a pass, and none is shared across passes either (the stencil is kept between them under depth of field)', () => {
  for (const name of Object.keys(PASSES)) {
    const inPass = STENCIL_USERS.filter((u) => u.passes.includes(name as keyof typeof PASSES)).map((u) => STENCIL[u.owner]);
    assert.equal(new Set(inPass).size, inPass.length, `pass ${name}: a bit has two owners`);
  }
  // the one used to fail: the caudate lobe (organs) and the crossing shadow (vessels) on bit 4
  assert.notEqual(STENCIL.CAUDATE, STENCIL.VESSEL);
  const used = new Set<number>(); let mask = 0;
  for (const b of Object.values(STENCIL)) { assert.equal(mask & b, 0); mask |= b; used.add(b); }
});

test('the names other files export are the registry\'s own', () => {
  assert.equal(VESSEL_STENCIL, STENCIL.VESSEL);
  assert.equal(REVEAL_STENCIL, STENCIL.REVEAL);
  assert.deepEqual(COPY_LAYER, SKIN_COPY_LAYER); assert.deepEqual(COPY_ORDER, SKIN_COPY_ORDER);
  assert.equal(VEIL_ORDER, ORDER.vesselVeil); assert.equal(POOL_ORDER, ORDER.pool); assert.equal(SHELL_BACK_ORDER, ORDER.shellBack); assert.equal(FLANK_ORDER, ORDER.flank);
  assert.equal(DEVICE_RENDER_ORDER, ORDER.device); assert.equal(BILE_ORDER, ORDER.bile); assert.equal(LYMPH_ORDER, ORDER.lymph);
});

test('the passes draw different camera layers, in the order the figure is drawn, and the layers are all different', () => {
  assert.equal(PASSES.organs.layer, 0);
  assert.equal(PASSES.vessels.layer, CAMERA_LAYERS.VESSEL_LAYER);
  assert.notEqual(PASSES.organs.layer, PASSES.vessels.layer);
  assert.deepEqual(Object.keys(PASSES), ['organs', 'vessels']);
});

test('the organs pass: lobule, flank, shell back, then organs in two slots each, the gut, the pool over every organ and its line', () => {
  const lobule = [ORDER.lobuleGround, ORDER.lobuleCells, ORDER.lobuleField, ORDER.lobuleCellPlate, ORDER.lobuleMarks, ORDER.bile, ORDER.lymph, ORDER.lobuleVessels];
  assert.ok(Math.max(...lobule) <= organOrder(0), 'the lobule\'s space is drawn before the first organ\'s fill');
  assert.ok(ORDER.flank < ORDER.shellBack && ORDER.shellBack < organOrder(0), 'the flank, then the water\'s back, before the first organ\'s fill (the organs sit in the water)');
  assert.ok(ORDER.bile < ORDER.lymph && ORDER.lymph < ORDER.lobuleVessels, 'bile under lymph under every blood vessel (lobule-bile-under)');
  assert.equal(organOrder(3) + 1, organOrder(4) - 1, 'an organ\'s line is the slot right after its fill and before the next organ\'s fill');
  const last = organOrder(ORGAN_ORDER.length - 1) + 1;
  assert.ok(ORDER.pool >= last, `the pool (${ORDER.pool}) is drawn after every organ and its line (the last is ${last})`);
  // the gut: a depth pass of every part, then fills, then the seat, then all the lines
  const g = Object.values(GUT_RENDER);
  const pre = g.map((r) => r.pre!), fill = g.map((r) => r.fill), ink = g.map((r) => r.ink);
  assert.ok(Math.max(...pre) < Math.min(...fill) && Math.max(...fill) < Math.min(...ink), 'depth pass, then fills, then lines');
  assert.ok(GUT_RENDER.stomach!.seat! > Math.max(...fill) && GUT_RENDER.stomach!.seat! < Math.min(...ink), 'the stomach\'s seat after the fills, before the lines');
  // the gut is drawn where its rank puts it: after the liver's slot, and the gut's depth pass starts before any gut fill
  assert.ok(Math.min(...pre) > organOrder(ORGAN_ORDER.indexOf('liver')) + 1, 'the gut after the liver');
});

test('the vessels pass: tubes, the veil copy, the crossing shadow, the thread, the glow, then the devices and what is over them', () => {
  const o = [ORDER.vesselTube, ORDER.vesselVeil, ORDER.crossingShadow, ORDER.thread, ORDER.glow, ORDER.marks, ORDER.device, ORDER.deviceGlow, ORDER.shuntGuide];
  for (let i = 1; i < o.length; i++) assert.ok(o[i]! > o[i - 1]!, `band ${i} is after band ${i - 1}`);
  assert.ok(ORDER.inspector > ORDER.glow && ORDER.inspector < ORDER.device, 'the inspector\'s markers over the glow, just before the devices');
  assert.deepEqual([...SKIN_COPY_ORDER], [ORDER.vesselTube, ORDER.vesselTube, ORDER.vesselVeil]);
  assert.deepEqual([...SKIN_COPY_LAYER], [PASSES.vessels.layer, PASSES.organs.layer, PASSES.vessels.layer]);
});
