// The simulation worker reads the baked patients from the address it works out for itself. The build's base is relative, which a worker resolves against ITS OWN script, so the file is one
// folder up from assets/ (7 Dec 2026: it asked for assets/patients/baked.json, got a 404, and every Decompensated pick took 8 to 10 s although the bake had run). Pinned for every place a
// site can live: the Pages root, a preview folder, a local server. (The built worker chunk is checked in the build: scripts/check-patients-dist.mjs.)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bakedPatientsUrl } from '../src/engine/baked-url.ts';

const SIG = '3696efeb74a33a796b04f323d0776653449d604ce6abcd595861524ed2068dd2';
test('the file is one folder above the worker, wherever the site lives', () => {
  for (const site of ['https://qaddodi.github.io/portal-pressure-sim-3d/', 'https://qaddodi.github.io/portal-pressure-sim-3d/preview/', 'http://localhost:4173/', 'http://192.168.1.5:8080/a/b/']) {
    assert.equal(bakedPatientsUrl(`${site}assets/worker-DiyU-Fg9.js`, SIG), `${site}patients/baked.json?v=${SIG.slice(0, 16)}`);
  }
});
test('no signature or a worker outside assets/ (the dev server) asks for nothing', () => {
  assert.equal(bakedPatientsUrl('https://x.test/assets/worker-a.js', undefined), '');
  assert.equal(bakedPatientsUrl('https://x.test/assets/worker-a.js', ''), '');
  assert.equal(bakedPatientsUrl('http://localhost:5173/src/engine/worker.ts', SIG), '');
});
