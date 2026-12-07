// Root cause (7 Dec, "the gut on the left twin has no depth"): Settings > Figure depth > Organ depth was bound to the page's scene alone (Stage.tsx), so every other CelScene, the split orbit's
// twin, kept the organ layer's own default (off) and drew its bowel and stomach flat beside the page's. The binding now lives where every scene is built (parts/build.ts), so this pins the general
// rule: any scene, the page's or a twin, draws organs with the depth the setting says, follows it live, and lets go of it when it is disposed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { CelScene } from '../src/scene/scene.ts';
import { Twin, healthyFrame } from '../src/scene/twin/twin.ts';
import { organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { useSettings } from '../src/state/settings.ts';

const file = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

const amounts = (s: CelScene): number[] => s.disease.organs.objects.map((o) => o.toon.uniforms.depthAmt!.value as number);

async function twinScene(): Promise<{ twin: Twin; scene: CelScene }> {
  await organsReady;
  const z = new Array(400).fill(0);
  const twin = new Twin(healthyFrame({ P: z, Q: z, D: z.map(() => 1) }), null, { look: 'light', phone: false });
  twin.scene.disease.organs.build();
  return { twin, scene: twin.scene };
}

test('a split twin draws its organs with Organ depth on, as the page does, and follows the setting live', async () => {
  useSettings.getState().set('organDepth', true);
  const { twin, scene: tw } = await twinScene();
  const organs = tw.disease.organs;
  assert.ok(organs.objects.length >= 9, 'the twin has its organs');
  organs.update(1000);
  assert.ok(amounts(tw).every((v) => v === 1), 'twin: Organ depth is on by default, as the page\'s is');
  useSettings.getState().set('organDepth', false);
  for (let t = 1100; t < 6000; t += 100) organs.update(t);
  assert.ok(amounts(tw).every((v) => v === 0), 'off in the twin');
  useSettings.getState().set('organDepth', true);
  for (let t = 6100; t < 11000; t += 100) organs.update(t);
  assert.ok(amounts(tw).every((v) => v === 1), 'on again in the twin');
  twin.dispose();
  assert.doesNotThrow(() => useSettings.getState().set('organDepth', false), 'a disposed twin no longer listens');
  useSettings.getState().set('organDepth', true);
});
