// The lobule's fluids go round for ever (every fluid is seen to move, Mohammad 20 Nov 2026): that motion is its traffic, no change a still picture waits for. The snapshot's still check
// (src/debug/snapshot/host-lib.ts asleep) lets the loop run on for traffic only, read from scene/parts/frame.ts microWhy 'lobule3d-traffic'. Before, a lobule slide waited out two 400 ms
// sleep checks on it (12 Dec run 45: NCPH 5 to 10 settled in 855 to 905 ms on this alone). A real change (the collagen growing) must still read as motion that is not traffic.
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('a resting lobule moves only its traffic; a model change is motion that is not traffic', async () => {
  const { createShared } = await import('../src/scene/materials/cel.ts');
  const { LobuleView } = await import('../src/scene/lobule/view.ts');
  const { Lobule3D } = await import('../src/scene/micro3d/lobule3d.ts');
  const model = (o: object = {}) => ({
    zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85, 0.85, 0.75], P1: 11, P2: 8, P3: 5, P4: 4, flow: 1, portal: 1, art: 1,
    rev: { pre: false, sin: false, post: false }, lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0,
    septU: 0, act: 0, ...o,
  }) as never;
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.snapModel(model()); flat.setVisible(true);
  l3.buildForTest('light');
  while (!l3.primeCells());
  flat.update(1000); l3.update(true, 0, 1000, 1, true);
  const a = l3 as unknown as { plates: unknown; hep: { finishMorph(): void } | null };
  a.plates = { available: false, ask: () => undefined, dispose() {} };   // (no plate worker in node: the plate's wait is not what this test reads)
  // (the hepatocytes' morph maps come a little a frame against the page clock, which node does not move: laid at once here, as a page has them long before a slide rests)
  a.hep?.finishMorph();
  let t = 1000, moved = false;
  // (the page clock moves a frame's 16 ms each frame: the lobule's eases read it, parts/frame.ts; as tests/fibrosis-growth.test.ts)
  const realNow = performance.now.bind(performance); let fake = realNow();
  performance.now = () => fake;
  const run = (n: number) => { for (let i = 0; i < n; i++) { t += 16; fake += 16; flat.update(t); moved = l3.update(true, 0, t, 1, false); } };
  try {
    run(240);
    assert.ok(moved, 'the fluids still go round at rest');
    assert.ok(l3.trafficOnly, `and that is all that moves: traffic (busy: ${l3.busyWhy})`);
    flat.setModel(model({ s: 1, septU: 1, fibPre: 1, fibPost: 1 }));
    run(3);
    assert.ok(moved && !l3.trafficOnly, `the collagen growing is a change the picture waits for (busy: ${l3.busyWhy})`);
  } finally { performance.now = realNow; }
  l3.update(false, 0, t + 16, 1, false);
  assert.equal(l3.trafficOnly, false, 'hidden: no traffic');
});
