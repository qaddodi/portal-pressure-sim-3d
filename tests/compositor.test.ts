// The compositor (src/scene/compositor.ts) owns the figure's passes, stencil bits and draw-order bands (GFX-01, GFX-11). ROOT CAUSE it pins: stencil bit 4 had two owners (the caudate lobe in the organs' pass
// and the vessels' crossing shadow in the vessels'), safe only because the stencil is cleared between the passes, and it is not while the depth of field is on; and the draw order was 51 numbers written where
// they were used. Here: every bit has one owner, in every pass; every stencil assignment in the figure reads the registry; the order bands say what the comments always claimed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAMERA_LAYERS, EVERY_ORGAN, GUT_RENDER, OCCLUSION, ORDER, PASSES, SINK_BEHIND, SKIN_COPY_LAYER, SKIN_COPY_ORDER, STENCIL, STENCIL_USERS, occludersOf, occlusionWords, opensOf, organOrder, organsBehind, organsInFront, shownBy, sinks, sinksBehind, vesselsBehind } from '../src/scene/compositor.ts';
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
  const lobule = [ORDER.lobuleGround, ORDER.lobuleCells, ORDER.lobuleField, ORDER.lobuleCellPlate, ORDER.lobuleMarks, ORDER.lobuleLines, ORDER.bile, ORDER.lymph, ORDER.lobuleVessels];
  assert.ok(ORDER.lobuleMarks < ORDER.lobuleLines && ORDER.lobuleLines < ORDER.bile, 'the strands\' thin lines are over the marks plate and under every vessel');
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

// ---- the occlusion table ---------------------------------------------------------------------------------------------------------------------------------------------------
import { BACK_EDGES, IVC_EDGES } from '../src/scene/anatomy/source.ts';
import { ORGAN_VEIL } from '../src/scene/organ-veil/config.ts';
import { FOCI } from '../src/scene/focus-reveal/config.ts';
import { JUNCTION_PIECES } from '../src/engine/hales/portal/topology.js';

test('every row names real organs and a view where it is true; no vessel appears in two rows', () => {
  for (const r of OCCLUSION) {
    assert.ok(r.ids.length > 0 && r.behind.length > 0 && r.views.length > 0, r.id);
    for (const o of r.behind) assert.ok(EVERY_ORGAN.includes(o), `${r.id}: ${o} is an organ the figure draws`);
    if (r.kind === 'organ') for (const o of r.ids) assert.ok(EVERY_ORGAN.includes(o), `${r.id}: ${o} is an organ the figure draws`);
    assert.ok(r.views.every((v) => v === 'body'), `${r.id}: only the Anatomy figure has organs to be behind (nothing switches on the view's name at run time)`);
  }
  const vessels = OCCLUSION.filter((r) => r.kind === 'vessel').flatMap((r) => r.ids);
  assert.equal(new Set(vessels).size, vessels.length, 'a vessel is in one row');
});

test('the vessels drawn behind the organs are the same ten as before the table (the 2D figure\'s list, pieces included), and every cava piece sinks', () => {
  // the list the 2D figure's paths.copied.ts held until 2 Dec: the hosts and the pieces the junction table had cut them into
  const before = ['IVC_IS', 'IVCS_RA', 'SVC_RA', 'V_UP', 'ILI_IVC', 'C7', 'C9', 'IVC_IS_1', 'ILI_IVC_1', 'SVC_RA_1'];
  const pieces = JUNCTION_PIECES as Record<string, readonly string[]>;
  const whole = new Set(before.flatMap((id) => (pieces[id] ? [...pieces[id]!] : [id])));
  assert.deepEqual([...BACK_EDGES].sort(), [...whole].sort());
  assert.deepEqual(vesselsBehind().sort(), ['C7', 'C9', 'ILI_IVC', 'IVCS_RA', 'IVC_IS', 'SVC_RA', 'V_UP']);
  for (const id of IVC_EDGES) assert.ok(sinks(id), `${id}: the cava sinks behind an organ that covers it`);
  for (const id of BACK_EDGES) if (!IVC_EDGES.has(id)) assert.equal(sinks(id), false, `${id}: only the cava sinks`);
  assert.equal(sinks('SV'), false); assert.equal(sinks('IVC_ISX'), false);
});

test('the organ veil and the focus reveal read the table: their lists are the table\'s rows', () => {
  assert.deepEqual([...ORGAN_VEIL.behind], ['kidney-l', 'spleen', 'caudate']);
  assert.deepEqual([...ORGAN_VEIL.inFront], ['liver', 'stomach', 'duodenum', 'bowel', 'colon']);
  assert.deepEqual(organsBehind(), [...ORGAN_VEIL.behind]); assert.deepEqual(organsInFront(), [...ORGAN_VEIL.inFront]);
  const gej = FOCI.find((f) => f.id === 'gej')!;
  assert.deepEqual([...gej.occluders], ['liver']); assert.deepEqual([...gej.shows], ['stomach']);
  assert.deepEqual(occludersOf('gej'), ['liver']); assert.deepEqual(shownBy('gej'), ['stomach']);
  assert.deepEqual(occludersOf('none'), []);
  assert.equal(new Set(organsBehind().filter((o) => organsInFront().includes(o))).size, 0, 'an organ is behind or in front, never both');
});

test('a device row says what its device opens: the scope in the stomach opens the GE junction, a focus that exists, and no vessel or organ row is read as a device', () => {
  assert.deepEqual(opensOf('endoscope'), ['gej']); assert.deepEqual(opensOf('doppler'), []);
  for (const r of OCCLUSION.filter((x) => x.kind === 'device')) {
    assert.ok(r.opens && FOCI.some((f) => f.id === r.opens), `${r.id}: opens a real focus`);
    assert.ok(!r.focus, `${r.id}: a device row hides nothing, so it never joins occludersOf/shownBy`);
  }
  assert.deepEqual(occludersOf('gej'), ['liver']); assert.deepEqual(shownBy('gej'), ['stomach']);
  assert.equal(vesselsBehind().includes('endoscope'), false); assert.equal(organsBehind().includes('stomach'), false);
});

test('the table reads as sentences a physician can check, and the switch turns the cava rule off', () => {
  const words = occlusionWords();
  assert.equal(words.length, OCCLUSION.length);
  assert.ok(words.some((w) => /^cava \(IVC_IS, ILI_IVC, IVCS_RA\): behind every organ in the Anatomy view\. The veil treats it as behind wherever an organ covers it/.test(w)), words.join('\n'));
  assert.ok(words.some((w) => /^stomach: behind liver in the Anatomy view\. While the camera frames the gej, liver fades round it\./.test(w)));
  assert.ok(words.some((w) => /^kidney-l, spleen, caudate: behind liver, stomach, duodenum, bowel, colon in the Anatomy view\./.test(w)));
  assert.ok(words.some((w) => /^endoscope: inside stomach in the Anatomy view\. While it is on that organ the camera frames the gej, and the organs hiding it fade round it\./.test(w)), words.join('\n'));
  assert.equal(SINK_BEHIND, true);
  assert.deepEqual(sinksBehind().sort(), ['ILI_IVC', 'IVCS_RA', 'IVC_IS']);
});

import type { Mesh, ShaderMaterial } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import type { VesselObject } from '../src/scene/vessels/vessel-object.ts';
import { setSmoothJoins, smoothJoinsOn } from '../src/scene/vessels/join-mode.ts';

test('in the built scene every cava tube sinks behind the organs and no other vessel does; a junction skin sinks when one of its arms does', () => {
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const s = new CelScene({ joins: 'mesh2' });
  try {
    const sunk = s.vessels.filter((o) => o.toon.uniforms.ovlSink!.value === 1).map((o) => o.edge!.id).sort();
    const cava = [...IVC_EDGES].filter((id) => s.vessels.some((o) => o.edge!.id === id)).sort();
    assert.ok(cava.length >= 3, 'the cava is built');
    assert.deepEqual(sunk, cava, 'exactly the cava sinks');
    for (const o of s.vessels as VesselObject[]) assert.equal(o.behindOrgans, BACK_EDGES.has(o.edge!.id), `${o.edge!.id}: a veil copy exactly where the table says`);
    type Built = { draw?: { copies: readonly Mesh[] }; arms: Array<{ id: string }> };
    const built = ((s as unknown as { skins: { built: Built[] } }).skins.built).filter((b) => b.draw);
    let withCava = 0;
    for (const b of built) {
      const u = (b.draw!.copies[0]!.material as ShaderMaterial).uniforms.ovlSink;
      assert.ok(u, 'every skin program has the uniform');
      const any = b.arms.some((a) => sinks(a.id));
      assert.equal(u!.value, any ? 1 : 0);
      if (any) withCava++;
    }
    assert.ok(withCava > 0, 'a skin with a cava arm exists and sinks');
  } finally { s.dispose(); setSmoothJoins(was); }
});

// ---- GFX-05: one line rule for the lines drawn in a fill -----------------------------------------------------------------------------------------------------------------
import { MICRO_FS } from '../src/scene/micro3d/cel3d.ts';
import { shaderText, driverText, block } from './shader-text.ts';

test('every in-fill line of the micro parts is measured by the one lineCover rule: no second smoothstep of a line width', () => {
  const fs = shaderText(MICRO_FS);
  assert.match(shaderText(block(fs, 'float lineCover')), /w = cssPx \* uMicroDpr/);
  assert.match(driverText(MICRO_FS), /lineCover\(dpx, uRim \* uRimK\)/, 'the shape rim');
  assert.match(driverText(MICRO_FS), /lineCover\(abs\(dl\), uRetW\) \* uRetLine/, 'the Reticulin fibre line');
  assert.match(driverText(MICRO_FS), /uRetLumen, lineCover\(-dl, 0\.0\)\)/, 'the Reticulin lumen edge');
  // (a width rule written again would be a smoothstep(w - 0.6, w + 0.6, ...) outside the function)
  const outside = driverText(MICRO_FS).replace(/float lineCover[^\n]*\n/, '');
  assert.doesNotMatch(driverText(outside), /smoothstep\(\s*(w|rp) - 0\.6/);
});

test('the rule is the old arithmetic: the line is 1 inside, 1/2 on the centre line, 0 at w + 0.6, and the lumen edge is the mirror of the line at zero width', () => {
  const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const cover = (dpx: number, css: number, dpr: number): number => { const w = css * dpr; return 1 - smooth(w - 0.6, w + 0.6, dpx); };
  assert.equal(cover(0, 1.6, 2), 1); assert.ok(Math.abs(cover(3.2, 1.6, 2) - 0.5) < 1e-12); assert.equal(cover(3.9, 1.6, 2), 0);
  for (const dl of [-1.2, -0.3, 0, 0.4, 2]) assert.ok(Math.abs(cover(-dl, 0, 2) - smooth(-0.6, 0.6, dl)) < 1e-12, `lumen edge at ${dl}`);
});
