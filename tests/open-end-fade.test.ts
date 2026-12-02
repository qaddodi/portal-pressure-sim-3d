// An open end fades out and the glow shows through it (owner, 2 Dec 2026: "the rectum and similarly the
// esophagus never fade ... it still shows on top of the glow"). Root cause: the fill and the line fade a
// part's open end by its per-vertex `esoA` (the rectum's end, the esophagus's top on the stomach's pillow)
// and drop the stomach's cut by `cutA`, but the organ glow's mask ignored both, stayed at full weight to
// the end, and the lay keeps the halo off everything inside the mask: a dark stub standing on the glow.
// The mask is now built from the part's own attributes. The general rule pinned here: every pass that
// draws a part reads the part's fade and cut the same way, for every part that carries them, so a new
// open end needs only the attribute.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { ShaderMaterial } from 'three';
import { setOrganData } from '../src/scene/organs/meshes.ts';
import { ORGAN_MASK_VARIANTS, organMask, organMaskFs, organMaskVs } from '../src/scene/organs/glow-mask.ts';
import { CUT_DISCARD, ORGAN_FS, ORGAN_INK_VS, ORGAN_VS, organPreVs } from '../src/scene/organs/organ-shader.ts';
import { INK_FS } from '../src/scene/materials/shaders.ts';
import { patchedShaders } from '../src/scene/organs/organ-art.ts';
import { THREE_FRAGMENT_NAMES, THREE_VERTEX_NAMES } from '../src/debug/gl-programs.ts';
import { undeclared } from './gl-undeclared.ts';

test('the mask fades by the part\'s own alpha exactly as the fill does, and drops by the fill\'s own cut line', () => {
  const fill = patchedShaders(ORGAN_VS, ORGAN_FS, ORGAN_INK_VS, INK_FS, { art: false, eso: null, fade: true, cut: true });
  assert.ok(fill.fs.includes('gl_FragColor.a *= vEsoA;') && fill.inkFs.includes('gl_FragColor.a *= vEsoA;'), 'the fill and the line fade by vEsoA');
  const fs = organMaskFs(true, true), vs = organMaskVs(true, true);
  assert.ok(/vEsoA\s*=\s*esoA\s*;/.test(vs) && /vCut\s*=\s*cutA\s*;/.test(vs), 'the varyings carry the attributes as they are');
  assert.ok(/float w = amt \* clamp\(fade, 0\.0, 1\.0\) \* win \* tail \* vEsoA;/.test(fs), 'the weight carries the alpha, smooth, never stepped');
  assert.equal(fs.split(CUT_DISCARD).length - 1, 1, 'the cut is dropped by the one line');
  assert.ok(!/step\s*\(\s*0\.5\s*,\s*(esoA|cutA|vEsoA)/.test(vs + fs), 'nothing is decided per vertex');
});

test('a part without the attribute reads none, and every variant declares what it reads', () => {
  assert.ok(!organMaskVs(false, false).includes('esoA') && !organMaskFs(false, false).includes('vEsoA') && !organMaskFs(false, false).includes('vCut'));
  assert.equal(ORGAN_MASK_VARIANTS.length, 4);
  for (const [e, c] of ORGAN_MASK_VARIANTS) {
    assert.deepEqual(undeclared(organMaskVs(e, c), THREE_VERTEX_NAMES), [], `vs esoA ${e} cutA ${c}`);
    assert.deepEqual(undeclared(organMaskFs(e, c), THREE_FRAGMENT_NAMES), [], `fs esoA ${e} cutA ${c}`);
    // (the depth pass reads the same two attributes)
    assert.equal(organPreVs(e, c).includes('attribute float esoA;'), e); assert.equal(organPreVs(e, c).includes('attribute float cutA;'), c);
  }
});

test('on the real figure, every organ whose geometry fades or is cut has a glow mask that fades or is cut with it (rectum, esophagus, the funnel, any other)', async () => {
  const b = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  const { setArtData } = await import('../src/scene/organs/organ-art.ts');
  setArtData(JSON.parse(readFileSync(new URL('../public/anatomy/organ-art.json', import.meta.url), 'utf8')));   // (the esophagus's fade is laid when the art is in)
  const { CelScene } = await import('../src/scene/scene.ts');
  const s = new CelScene(); await s.organsBuilt;
  const byId = s.disease.organs.byId;
  const faders: string[] = [], cuts: string[] = [];
  for (const [id, o] of byId) {
    const g = o.toonMesh.geometry, e = !!g.getAttribute('esoA'), c = !!g.getAttribute('cutA');
    if (id === 'heart' || id === 'heart-ra') continue;   // (no glow: NO_GLOW_ORGANS)
    const m = organMask(id, o), mat = m.material as ShaderMaterial;
    assert.equal(mat.vertexShader, organMaskVs(e, c), `${id}: the mask reads the part's attributes`);
    assert.equal(mat.fragmentShader, organMaskFs(e, c), `${id}`);
    if (e) { faders.push(id); assert.ok(mat.fragmentShader.includes('* vEsoA;'), `${id} fades its glow with its end`); }
    if (c) { cuts.push(id); assert.ok(mat.fragmentShader.includes(CUT_DISCARD), `${id} is cut as its fill is`); }
  }
  assert.ok(faders.includes('colon'), `the colon's rectum end fades (${faders.join(', ')})`);
  assert.ok(faders.includes('stomach'), `the esophagus's top, on the stomach's pillow, fades (${faders.join(', ')})`);
  s.dispose?.();
});
