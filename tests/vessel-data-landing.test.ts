// A slide's change of patient lands as the engine's morph ends. Vessels the blend could not carry on the way (a collateral's shown width: engine frames held 1.37 mm all through the blend
// and 1.97 mm in the landing frame, measured on Variceal bleed, Bridge to Rescue) took their landed width in one frame: a snap. Rule: the landing is glided like the change itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EDGE_COUNT } from '../src/engine/vessel-data.ts';
import { VesselData } from '../src/engine/vessel-texture.ts';

const frame = (D: number, morphing: boolean, jump = false) => ({ Pf: new Float32Array(200).fill(10), Qf: new Float32Array(EDGE_COUNT).fill(2), D: new Float32Array(EDGE_COUNT).fill(D), morphing, jump }) as never;

test('a width that changes only in the landing frame is eased across frames, never taken in one (every vessel)', () => {
  const v = new VesselData();
  let ver = 1, now = 0;
  const step = (f: unknown) => { v.update(f as never, ver++, now); now += 16; return v.data[2]!; };
  step(frame(1.4, false, true)); for (let i = 0; i < 5; i++) step(frame(1.4, false));
  for (let i = 0; i < 30; i++) step(frame(1.4, true));   // (the blend: widths held)
  let prev = v.data[2]!, worst = 0;
  const lands = frame(2.0, false);
  for (let i = 0; i < 60; i++) { const d = step(lands); worst = Math.max(worst, Math.abs(d - prev)); prev = d; }
  assert.ok(worst < 0.1, `a width moved ${worst.toFixed(2)} mm in one frame at landing (0.6 mm change)`);
  for (let k = 0; k < EDGE_COUNT; k++) assert.ok(Math.abs(v.data[k * 4 + 2]! - 2.0) < 1e-3, `vessel ${k} ends at its landed width`);
});
