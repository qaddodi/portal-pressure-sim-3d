// Sites slide 11 (3 Dec, throttled profile): the scarred liver's surface texture, 0.7 s of work, was finished inside the first frame that showed the nodules when the idle slots had not laid it yet
// (organs/layer.ts paint: `bk.step()` to the end), 3.3 s of an 11 s burst at 4x. It is now laid a few ms a frame, the nodules easing in once the texture is whole. These pin: no frame spends more than
// a few ms on it, the nodules come in gradually (never in one frame), and the end is the texture and amount a scarred liver has always had.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry } from 'three';
import type { CelShared } from '../src/scene/materials/cel.ts';
import { paletteFor } from '../src/scene/palette.ts';
import { OrganLayer } from '../src/scene/organs/layer.ts';
import { CelScene } from '../src/scene/scene.ts';
import { bodyTargets } from '../src/scene/disease/targets.ts';
import { liverSurface } from '../src/scene/disease/copied/liver-morph.js';
import { presetState } from './b4-presets.ts';

test('a scarred liver asked for before its texture is laid is laid a few ms a frame, and its nodules ease in', async () => {
  const s = new CelScene();
  const box = () => new BoxGeometry(0.2, 0.2, 0.1, 4, 4, 2);
  const o = new OrganLayer((s as unknown as { shared: CelShared }).shared, { liver: box, spleen: box, stomach: box });
  o.applyLook(paletteFor('light'));
  const liver = o.byId.get('liver')!;
  const p = await presetState('cirr-decomp');
  const t = bodyTargets(p.frame, p.params, p.healthyP);
  o.setBody(t, true);
  const amt = () => liver.toon.uniforms.nodAmt!.value as number;
  const ms: number[] = [], seen: number[] = [];
  let frames = 0;
  while (frames < 3000) {
    const t0 = performance.now(); o.update(1000 + frames * 33); ms.push(performance.now() - t0); seen.push(amt()); frames++;
    if (frames > 20 && amt() > 0 && seen[seen.length - 2] === amt() && amt() > 0.9 * Math.max(...seen)) break;
  }
  const tex = liver.toon.uniforms.nodTex!.value as { image?: { width: number } };
  assert.ok((tex.image?.width ?? 0) > 1, 'the texture is laid in the end');
  assert.ok(frames > 10, `it took ${frames} frames, not one`);
  assert.ok(Math.max(...ms) < 40, `the worst frame took ${Math.max(...ms).toFixed(0)} ms (the whole bake is ~700 ms)`);
  // (the nodules came in over frames: no step is the whole amount)
  let biggest = 0; for (let i = 1; i < seen.length; i++) biggest = Math.max(biggest, Math.abs(seen[i]! - seen[i - 1]!));
  assert.ok(biggest < 0.5 * Math.max(...seen), `the biggest step was ${biggest.toFixed(3)} of ${Math.max(...seen).toFixed(3)}`);
  const want = liverSurface((o as unknown as { liverFollow: { shown: { cirrhosis: number } } }).liverFollow.shown.cirrhosis).nod;
  assert.ok(want > 0.5 && Math.abs(Math.max(...seen) - want) < 0.02, `ends at the scarred liver's own amount (${Math.max(...seen).toFixed(3)} of ${want.toFixed(3)})`);
  s.dispose?.();
});
