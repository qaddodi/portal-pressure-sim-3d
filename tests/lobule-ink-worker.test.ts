// The Lobule's lens colours are worked out off the drawn frame (10 Dec, iPhone ?perf at 6425ffe6, frame #2995: "camera: scene micro lobule 3d update ink 10 ms").
// Root cause: each time the model moved a lens colour (inkSignature), every coloured vertex of the welded Lobule (about 138 000) was coloured again inside the frame: node, warm, 3.5 ms under
// Pressure, 100 to 160 ms under Blood origin and 65 ms under First pass (a melted stream pick for every vertex, four for every junction skin vertex). Now the page works out the lens's small
// table and the ink worker (lobule/ink-worker.ts) colours the vertices with the same kernel; the answer is laid in the frame after it lands.
// These hold, with a stand-in worker that answers when told: a drawn frame colours no vertex on the page under any lens, the colours that land are the page's own bit for bit (the kernel the
// page runs where there is no worker), a lens change still fades in from what showed, and the priming stands down while the worker works.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { BufferAttribute } from 'three';
import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D, weldRequest } from '../src/scene/micro3d/lobule3d.ts';
import { decodePlan, weldDigest } from '../src/scene/lobule/weld-codec.ts';
import { fillAll, inkWork, inkWorkers, type InkAsk, type InkPart, type InkWorkerLike } from '../src/scene/lobule/ink-fill.ts';
import type { LensId } from '../src/scene/lenses/model.ts';
import type { LobuleModel } from '../src/scene/lobule/model.ts';

const lane = (a: number[], b = a): [number[], number[]] => [a, b];
/** A model a share `x` of the way from a healthy lobule toward a congested one: every lens colour moves with x. */
const model = (x: number) => ({
  zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85 - x * 0.1, 0.8, 0.7], P1: 11 + x * 9, P2: 8 + x * 6, P3: 5 + x, P4: 4,
  flow: 1, portal: 1, art: 1, rev: { pre: false, sin: false, post: false }, lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0,
  fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0, septU: 0, act: 0,
  lanes: {
    origin: { pre: lane([0.6 - x * 0.2, 0.15, 0.25, 0]), sin: lane([0.45, 0.1 + x * 0.05, 0.2, 0.25]), post: lane([0.45, 0.1, 0.2, 0.25]) },
    pass: { pre: lane([1 - x * 0.3, 0, 0, 0]), sin: lane([0.75, 0, 0, 0.25], [0, 0.75, 0, 0.25]), post: lane([0, 0.75 - x * 0.2, 0, 0.25]) },
  },
} as unknown as LobuleModel);

/** A stand-in worker: the real kernel on a structured copy of what the page sends, answered only when the test says (`flush`), never inside a frame. */
const queue: (() => void)[] = [];
const flush = (): number => { const n = queue.length; while (queue.length) queue.shift()!(); return n; };
const standIn = (): InkWorkerLike => {
  let parts: InkPart[] = [], id = -1;
  const w: InkWorkerLike = {
    onmessage: null, onerror: null, terminate() {},
    postMessage(m: unknown) {
      const a = structuredClone(m) as InkAsk;
      if (a.type === 'parts') { parts = a.parts; id = a.id; return; }
      queue.push(() => w.onmessage!({ data: { id: a.id, seq: a.seq, cols: a.id === id ? fillAll(parts, a.lut) : null } } as MessageEvent));
    },
  };
  return w;
};

const shared = createShared();
const req = weldRequest(new LobuleView(shared).net);
const plan = decodePlan(gunzipSync(readFileSync(new URL('../public/lobule/welds.bin', import.meta.url))).buffer as ArrayBuffer, weldDigest(req));

/** A welded Lobule on screen under `lens`, primed (its colours laid before its first frame), with or without the ink worker. */
function lobule(lens: LensId, worker: boolean) {
  inkWorkers.make = worker ? standIn : null;
  const flat = new LobuleView(shared), l3 = new Lobule3D(flat, shared);
  inkWorkers.make = null;
  flat.snapModel(model(0)); flat.setVisible(true); flat.setLens(lens);
  l3.buildForTest('light');
  if (plan) l3.layWeldsForTest(plan);
  let t = 1000;
  flat.update(t);
  for (let i = 0; !l3.primeInk(); i++) { if (l3.inkWaiting) assert.ok(flush() > 0, 'the priming waits only on an answer that is on its way'); assert.ok(i < 5000); }
  const frame = () => { t += 16; flat.update(t); return l3.update(true, 0, t, 1, false); };
  frame();
  const colours = () => (l3 as unknown as { coloured: { part: { geometry: { getAttribute(k: string): BufferAttribute } } }[] }).coloured
    .map((e) => Float32Array.from(e.part.geometry.getAttribute('color').array as Float32Array));
  return { flat, l3, frame, colours, now: () => t };
}
const same = (a: Float32Array[], b: Float32Array[]) => a.length === b.length && a.every((x, i) => Buffer.compare(Buffer.from(x.buffer), Buffer.from(b[i]!.buffer)) === 0);

test('the weld plan is baked and laid (the skins are what the lane lenses cost most on)', () => {
  assert.ok(plan, 'public/lobule/welds.bin is current (node scripts/bake-welds.mjs)');
});

for (const lens of ['pressure', 'origin', 'firstpass', 'oxygen'] as LensId[]) {
  test(`${lens}: a model step colours no vertex inside a drawn frame; the worker's colours land in the next frame, bit for bit the page's own`, () => {
    const a = lobule(lens, true), ref = lobule(lens, false);
    assert.ok(same(a.colours(), ref.colours()), 'primed: the same colours as the page lays them');
    for (const x of [0.37, 0.71, 1]) {
      const before = a.colours();
      a.flat.snapModel(model(x)); ref.flat.snapModel(model(x));
      const w0 = inkWork.n;
      a.frame();
      assert.equal(inkWork.n - w0, 0, 'the frame coloured no vertex on the page');
      assert.ok(same(a.colours(), before), 'and laid nothing yet: the colours on screen stay whole until the new ones are in');
      assert.equal(flush(), 1, 'one ask for the new lens state');
      a.frame(); ref.frame();
      assert.ok(same(a.colours(), ref.colours()), `x ${x}: the colours that landed are the page's own, every float`);
      assert.ok(!same(a.colours(), before), 'and they did change');
    }
    a.l3.dispose(); ref.l3.dispose();
  });
}

test('a lens change waits for its colours, then fades in from what showed, to the page\'s own', () => {
  const a = lobule('pressure', true), ref = lobule('pressure', false);
  const shown = a.colours();
  a.flat.setLens('origin'); ref.flat.setLens('origin');
  const w0 = inkWork.n;
  a.frame();
  assert.equal(inkWork.n - w0, 0);
  assert.ok(same(a.colours(), shown), 'nothing moves until the colours are in');
  flush();
  a.frame();
  const first = a.colours();
  for (let i = 0; i < 120; i++) { a.frame(); ref.frame(); }
  assert.ok(same(a.colours(), ref.colours()), 'the fade ends on the page\'s own colours');
  // (the fade starts from what showed: its first frame is far nearer the old colours than the new)
  const d = (x: Float32Array[], y: Float32Array[]) => x.reduce((s, c, i) => { let t = 0; for (let k = 0; k < c.length; k++) t += Math.abs(c[k]! - y[i]![k]!); return s + t; }, 0);
  assert.ok(d(first, shown) < d(first, a.colours()), 'it fades in from what showed, never a snap');
  a.l3.dispose(); ref.l3.dispose();
});

test('with no worker (node, an old browser) the page colours them as before, in steps for the priming', () => {
  const ref = lobule('origin', false);
  ref.flat.snapModel(model(0.5));
  const w0 = inkWork.n;
  ref.frame();
  assert.ok(inkWork.n - w0 > 100_000, 'the page coloured every vertex itself');
  ref.l3.dispose();
});
