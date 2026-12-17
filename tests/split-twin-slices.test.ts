// The split orbit's twin is made in small steps (9 Dec, iPhone ?perf at 3c89c597: two 'split-twin' background steps of 807 and 395 ms, 'camera: split' frames of 125 and 189 ms with 13 new textures, a late 'organ gut depth' program).
// Root causes pinned here: the twin's CelScene built all of itself in one step; its first reading of the patient rebuilt every coiled vessel's tubes in one call; its buffers and pictures went up in the first frame
// that drew it; and the gut depth pass's vertex-shader variants were not stand-ins compiled under the splash.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Mesh } from 'three';
import { Twin, healthyFrame, liveTwins } from '../src/scene/twin/twin.ts';
import { NETWORK } from '../src/scene/vessels/network.ts';
import { CelScene } from '../src/scene/scene.ts';
import { fixedSource } from '../src/scene/model-source.ts';
import { VesselData } from '../src/engine/vessel-texture.ts';
import { programPrototypes } from '../src/scene/materials/prototypes.ts';
import { programsOf } from '../src/scene/materials/program-key.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { ORGAN_PRE_VARIANTS, organPreFs, organPreVs } from '../src/scene/organs/organ-shader.ts';

const z = new Array(400).fill(0);
const frame = () => healthyFrame({ P: z, Q: z, D: z.map(() => 1) });

test('a twin made in slices is not drawn or stepped until every step has run, and one vessel is one step', () => {
  const before = liveTwins();
  const t = new Twin(frame(), null, { look: 'light', phone: true, sliced: true, joins: 'old' });
  assert.equal(t.built, false);
  assert.equal(t.step(0), false, 'a twin not made takes no step');
  let steps = 0;
  while (t.buildStep()) steps++;
  assert.ok(steps >= NETWORK.length, `a step for each of the ${NETWORK.length} vessels at least, got ${steps}`);
  assert.equal(t.built, true);
  assert.equal(t.buildStep(), false, 'nothing is left');
  t.resize(300, 600);
  t.step(0); t.step(16);
  t.dispose();
  assert.equal(liveTwins(), before);
});

test('a twin let go part made takes everything back and does not throw (leaving the slide while it is made)', () => {
  const before = liveTwins();
  for (const n of [0, 1, 5, 40]) {
    const t = new Twin(frame(), null, { look: 'light', phone: false, sliced: true, joins: 'old' });
    for (let i = 0; i < n; i++) t.buildStep();
    assert.doesNotThrow(() => t.dispose(), `after ${n} steps`);
    assert.equal(t.step(0), false);
  }
  assert.equal(liveTwins(), before);
});

test('the first reading laid in steps makes the very tubes the whole reading made', () => {
  const read = (steps: boolean): Map<string, Float32Array> => {
    const src = fixedSource(frame(), null, null);
    const sc = new CelScene({ look: 'light', phone: true, source: src, joins: 'old' });
    const data = new VesselData(); sc.bindData(data.texture); sc.resize(300, 600); data.update(src.frame(), 1, 0);
    if (steps) { const g = sc.primeSteps(); let n = 0; while (!g.next().done) n++; assert.ok(n > 3, `read in ${n} steps`); } else sc.dataChanged();
    const out = new Map<string, Float32Array>();
    sc.scene.traverse((o) => { const m = o as Mesh; const p = m.geometry?.getAttribute?.('position'); if (p && o.name) out.set(`${o.name}#${out.size}`, Float32Array.from(p.array as ArrayLike<number>)); });
    sc.dispose();
    return out;
  };
  const whole = read(false), sliced = read(true);
  assert.equal(sliced.size, whole.size);
  for (const [k, a] of whole) {
    const b = sliced.get(k)!;
    assert.equal(b.length, a.length, k);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) assert.fail(`${k} differs at ${i}`);
  }
});

test('every gut depth pass variant a part can ask for is a stand-in the splash compiles', () => {
  const have = new Set([...programsOf(programPrototypes(createShared())).values()].filter((v) => v.includes('organ gut depth')));
  assert.ok(have.size >= 1);
  const vs = new Set<string>(), fs = new Set<string>();
  for (const [e, c] of ORGAN_PRE_VARIANTS) { vs.add(organPreVs(e, c)); fs.add(organPreFs(c)); }
  assert.equal(vs.size, 4, 'four vertex shaders');
  const protos = programPrototypes(createShared());
  const mats = new Set<string>();
  protos.traverse((o) => { const m = (o as Mesh).material as { name?: string; vertexShader?: string } | undefined; if (m?.name === 'organ gut depth') mats.add(m.vertexShader!); });
  assert.deepEqual([...mats].sort(), [...vs].sort(), 'each vertex variant has its stand-in');
});
