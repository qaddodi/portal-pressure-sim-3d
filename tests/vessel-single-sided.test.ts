// Every copy of a vessel draws its front faces only (review 16 Dec MESH-04). VESSEL_FS drops each back face (DROP(8)) before any program writes, so a DoubleSide copy (the crossing shadow, the glow's mask, the veil
// copy) made the chip run the whole tube program on the far wall of every tube and then throw it away. The rule is one constant (vessel-object.ts VESSEL_SIDE); this builds the real scene and reads the materials.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FrontSide, type Mesh, type ShaderMaterial } from 'three';
import { setOrganData } from '../src/scene/organs/meshes.ts';
import { setArtData } from '../src/scene/organs/organ-art.ts';
import { CelScene } from '../src/scene/scene.ts';
import { VESSEL_SIDE } from '../src/scene/vessels/vessel-object.ts';
import { VESSEL_FS } from '../src/scene/vessels/shaders.ts';
import { shaderText } from './shader-text.ts';

{
  const f = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
  setArtData(JSON.parse(readFileSync(new URL('../public/anatomy/organ-art.json', import.meta.url), 'utf8')));
}

test('the tube program drops back faces itself, so no copy of it needs to rasterise them', () => {
  assert.match(shaderText(VESSEL_FS), /if \(!gl_FrontFacing\) discard;/, 'VESSEL_FS drops every back face in the body all copies share');
  assert.equal(VESSEL_SIDE, FrontSide, 'outside the inspector (?inspect) the vessel side is the front face');
});

test('every material built from the tube program is front-face only: fill, glow mask, crossing shadow, veil copy', () => {
  const s = new CelScene({ joins: 'old' as never });
  return s.organsBuilt.then(() => {
    s.scene.updateMatrixWorld(true);
    const seen = new Map<string, number>(), bad: string[] = [];
    s.scene.traverse((o) => {
      const m = (o as Mesh).material as ShaderMaterial | undefined;
      if (!m || !(o as Mesh).isMesh || m.fragmentShader !== VESSEL_FS) return;
      seen.set(m.name, (seen.get(m.name) ?? 0) + 1);
      if (m.side !== FrontSide) bad.push(`${m.name} (${o.name || '?'}) side ${m.side}`);
    });
    for (const k of ['vessel toon', 'vessel crossing shadow', 'vessel glow', 'vessel veil']) assert.ok((seen.get(k) ?? 0) > 0, `${k} copies exist in the scene (saw ${[...seen.keys()].join(', ')})`);
    assert.deepEqual(bad, [], 'a copy of the tube program rasterises both faces');
    s.dispose();
  });
});
