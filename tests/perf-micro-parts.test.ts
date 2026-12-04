// iPhone ?perf at 7c785a55, frame #3918: "camera: scene micro 60 ms" and no part named. The micro system now reports each part of itself to the frame (clock.noteParts), so a slow frame names it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';
import { clock } from '../src/clock/frame.ts';

test('a frame with the micro views live names the parts of "scene micro"', () => {
  const scene = new CelScene();
  let guard = 0; while (!scene.microPrimedNow && guard++ < 5000) scene.microStep();
  const seen: string[] = [];
  const orig = clock.noteParts.bind(clock);
  clock.noteParts = (phase, owner, parts) => { if (owner === 'scene micro') for (const [k] of parts) seen.push(k); orig(phase, owner, parts); };
  try { scene.update(1000); scene.update(1016); } finally { clock.noteParts = orig; }
  for (const k of ['dive, cutaway, portrait', 'flat lobule and sinusoid', 'lobule 3d update', 'strand detail', 'strand lines', 'sinusoid 3d update']) assert.ok(seen.includes(k), `names "${k}"`);
  scene.dispose();
});
