// Owner, 1 Dec: the "Along the circuit" chart flickered as a Tests card opened full size (iPhone, Healthy). Root cause: Chart.tsx's glide key leaves the frame's height out, so every
// size the box passed through blended the shapes laid out for the old size (and, across the plot / band / strip forms, a different number of shapes) into the new one, on top of the
// card's own ease of the box (figure-glide.ts). A frame for another size is now set at once (painter.glides), for every chart that draws through the painter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NODES } from '../src/engine/hales/portal/topology.js';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { glides } from '../src/ui/charts/painter.ts';
import { profileFrame, newLock } from '../src/ui/tests/profile/model.ts';

const IDX = Object.fromEntries((NODES as { id: string }[]).map((n, i) => [n.id, i]));
const P = new Float32Array(NODES.length);
for (const [k, v] of Object.entries({ INT: 11.9, CONF: 7.9, RPV: 7.4, SIN_R: 7.1, CV_R: 5.1, RHV: 4.5, IVCS: 3.9, RA: 3.4 })) P[IDX[k]!] = v;
const input = { P, metrics: { whvp: 6.7, fhvp: 4.5, hvpg: 2.2, pv: 7.9, ivc: 3.9, ppg: 4.0 }, healthy: P };
const pal = paletteOf('dark');

test('a frame for another box size is never blended in, at every height the card passes through, on every phone and tablet width', () => {
  let forms = new Set<string>(), checked = 0;
  for (const w of [320, 360, 375, 390, 430, 640, 820]) {
    let prev = profileFrame(input, { w, h: 150, pal }, newLock());
    for (let h = 152; h <= 420; h += 2) {
      const o = profileFrame(input, { w, h, pal }, newLock());
      forms.add(o.form);
      assert.equal(glides(prev.frame, o.frame, true, false), false, `${w}x${h}: set at once`);
      assert.equal(glides(o.frame, o.frame, true, false), true, `${w}x${h}: same box still eases new numbers`);
      prev = o; checked++;
    }
  }
  assert.ok(checked > 900 && forms.size > 1, `the sweep crosses forms: ${[...forms]}`);
});
