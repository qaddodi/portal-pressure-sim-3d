// 16 Dec 2026: the same Soft patient, shot nine times on one page by the snapshot tool, had a smooth liver in the first four pictures and a nodular one in the rest, with the same model, the same baked
// organs and the same code. Cause: the scarred liver's shape and surface are laid a few ms a frame in the idle slots, the liver is drawn smooth until they are, and the snapshot's readiness took that hold for decorative
// motion ("moving: ...") and drew it as it stood. The organ layer now says when it is holding its liver (shared/figure-pending.ts liverLaying), and the capture's still check answers it with a reason of kind
// data (settle-why.ts WHY.liver), ahead of the clock's own list of motion, so a picture waits for the patient's own liver.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry } from 'three';
import type { CelShared } from '../src/scene/materials/cel.ts';
import { paletteFor } from '../src/scene/palette.ts';
import { OrganLayer } from '../src/scene/organs/layer.ts';
import { CelScene } from '../src/scene/scene.ts';
import { bodyTargets } from '../src/scene/disease/targets.ts';
import { parkBackground } from '../src/clock/idle.ts';
import { liverLaying } from '../src/shared/figure-pending.ts';
import { WHY, whyKind } from '../src/ui/debug/audit/settle-why.ts';
import { blocksCapture } from '../src/debug/snapshot/readiness.ts';
import { presetState } from './b4-presets.ts';

test('an organ layer says it is laying the scarred liver until the shape and the surface are whole, then says it is done', async () => {
  const s = new CelScene();
  const box = () => new BoxGeometry(0.2, 0.2, 0.1, 4, 4, 2);
  const o = new OrganLayer((s as unknown as { shared: CelShared }).shared, { liver: box, spleen: box, stomach: box });
  o.applyLook(paletteFor('light'));
  // (the background slot parked, as the snapshot tool parks it: no idle slice lays any of it ahead, so the frames themselves are what lays it)
  const release = parkBackground();
  assert.equal(liverLaying(), false, 'nothing is being laid before a scarred patient is asked for');
  const p = await presetState('cirr-decomp');
  o.setBody(bodyTargets(p.frame, p.params, p.healthyP), true);
  o.update(1000);
  assert.equal(liverLaying(), true, 'the first frame of a scarred liver holds it smooth: a picture now is of a liver the patient does not have');
  let frames = 1;
  while (liverLaying() && frames < 3000) o.update(1000 + ++frames * 33);
  assert.equal(liverLaying(), false, 'it is done once the texture is whole');
  assert.ok(frames > 2, `it was held for ${frames} frames, not none`);
  // (a layer that goes while it holds must not leave a capture waiting for ever)
  const o2 = new OrganLayer((s as unknown as { shared: CelShared }).shared, { liver: box, spleen: box, stomach: box });
  o2.applyLook(paletteFor('light'));
  o2.setBody(bodyTargets(p.frame, p.params, p.healthyP), true);
  o2.update(1000);
  assert.equal(liverLaying(), true);
  o2.dispose();
  assert.equal(liverLaying(), false, 'a disposed layer is no longer laying anything');
  release();
  s.dispose?.();
});

test('the still check answers a liver being laid with a reason that is data, never decorative motion', () => {
  assert.equal(whyKind(WHY.liver), 'data');
  assert.equal(blocksCapture(WHY.liver), true, 'the snapshot must not draw it as it stands');
  assert.equal(blocksCapture('moving: scene'), false, 'and the clock\'s own list of motion still may be drawn as it stands');
});
