// An organ's one colour is a uniform; per-vertex colour is only for an organ whose colour varies between its vertices (6 Dec, Mohammad's Mac, "Lowering pressure" 2: the scarred
// liver carried its one colour in an `ink` attribute as well, the GPU read the attribute as zero while the shader took it at full weight, and the liver drew black with grey nodule
// light). The rule, for every organ: an organ with no varying colour has no `ink` attribute and no VERTEX_INK program, and an organ that has one carries more than one colour on
// its vertices whenever the shader takes it (inkAmount > 0). The route an organ's colour takes is fixed when it is built, so one build in the scarred and the embolized states covers
// every look, deck and screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { BufferAttribute } from 'three';
import { organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { OrganLayer } from '../src/scene/organs/layer.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import type { BodyTargets } from '../src/scene/disease/targets.ts';
import { paletteFor } from '../src/scene/palette.ts';
import { PAINTED } from '../src/scene/organs/vertex-paint.ts';

const body = (cirrhosis: number, splenicRx: 0 | 1): BodyTargets => ({
  cirrhosis, congestion: 0, tint: 0.5, liverScale: 0.98, spleenScale: 1.5, splenicRx, ascites: 0, varix: { VAR: 0, GV: 0 }, thrombus: {},
  bleed: { active: false, site: 'VAR', rate: 0, total: 0 }, bands: 0,
});

test('no organ routes one colour through per-vertex data: the vertex paint is on only where the colour varies', async () => {
  const b = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  await organsReady;
  const o = new OrganLayer(createShared());
  o.applyLook(paletteFor('black'));
  o.setBody(body(0.85, 1), true);
  o.build();
  let t = 1000;
  // (the scarred liver waits for its texture, laid a few ms a frame, before it takes the patient's state)
  for (let i = 0; i < 1500 && (o.byId.get('liver')!.toon.uniforms.nodAmt!.value as number) < 0.5; i++) o.update((t += 33));
  for (let i = 0; i < 60; i++) o.update((t += 33));
  assert.ok((o.byId.get('liver')!.toon.uniforms.nodAmt!.value as number) > 0.5, 'the liver is scarred');
  assert.equal(PAINTED.size, 0, 'no organ carries per-vertex colour');
  for (const [id, obj] of o.byId) {
    const ink = obj.toonMesh.geometry.getAttribute('ink') as BufferAttribute | undefined, on = obj.toon.uniforms.inkAmount!.value as number;
    if (!PAINTED.has(id)) {
      assert.equal(ink, undefined, `${id} has no per-vertex colour`);
      assert.ok(!('VERTEX_INK' in (obj.toon.defines ?? {})), `${id}'s program reads no per-vertex colour`);
      assert.equal(on, 0, `${id} takes no per-vertex colour`);
      continue;
    }
    assert.ok(on > 0 && ink, `${id}: its varying colour is on in this state`);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < ink.count; i++) { const v = ink.getX(i) + ink.getY(i) + ink.getZ(i); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    assert.ok(hi - lo > 1e-3, `${id}: the shader takes its vertex colour, so its vertices carry more than one colour`);
  }
  o.dispose();
});
