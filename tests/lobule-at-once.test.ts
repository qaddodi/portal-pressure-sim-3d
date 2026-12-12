// The snapshot's direct landing (src/debug/snapshot/host.ts setLobuleAtOnce): nobody sees the Lobule ease, so what it makes over frames lands in the next one. Paced a frame at a time,
// the tissue plate's crossfade and the hepatocytes' morph maps held each lobule slide's settle 2 x 400 ms (12 Dec NCPH run 52: "plate fade,hepatocytes"), and the picture was then
// drawn before they were in. Off, the page keeps its own pace: the plate crosses over its 700 ms.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const model = (o: object = {}) => ({
  zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85, 0.85, 0.75], P1: 11, P2: 8, P3: 5, P4: 4, flow: 1, portal: 1, art: 1,
  rev: { pre: false, sin: false, post: false }, lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0,
  septU: 0, act: 0, ...o,
}) as never;

async function lobule() {
  const { createShared } = await import('../src/scene/materials/cel.ts');
  const { LobuleView } = await import('../src/scene/lobule/view.ts');
  const { Lobule3D } = await import('../src/scene/micro3d/lobule3d.ts');
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.snapModel(model()); flat.setVisible(true);
  l3.buildForTest('light');
  while (!l3.primeCells());
  flat.update(1000); l3.update(true, 0, 1000, 1, true);
  // (a plate worker that answers at once with a small picture: the wait for the worker is the settle's, host.ts; this test reads what follows the answer)
  const asked: string[] = [];
  const bmp = () => ({ width: 8, height: 8, close() {} });
  (l3 as unknown as { plates: unknown }).plates = {
    available: true, aheadBusy: false, dispose() {},
    ask: (o: { look: string }, done: (b: unknown, extra?: unknown) => void) => { asked.push(o.look); done(bmp(), {}); },
  };
  return { flat, l3, asked };
}

test('landed at once, a new patient\'s tissue plate crosses over in one frame; at the page\'s pace it eases', async () => {
  const { setLobuleAtOnce } = await import('../src/scene/micro3d/lobule3d.ts');
  const realNow = performance.now.bind(performance); let fake = realNow();
  performance.now = () => fake;
  try {
    for (const once of [true, false]) {
      const { flat, l3, asked } = await lobule();
      let t = 1000;
      const frame = () => { t += 16; fake += 16; flat.update(t); return l3.update(true, 0, t, 1, false); };
      setLobuleAtOnce(once);
      for (let i = 0; i < 240; i++) frame();
      try {
        const n0 = asked.length;
        flat.setModel(model({ cong: 1, congU: 1 }));
        let frames = 0;
        // (the frame the new goal is read asks the plate, the next lays it, the one after crosses it over)
        while (frames < 200 && (asked.length === n0 || /plate/.test(l3.busyWhy))) { frame(); frames++; }
        assert.ok(asked.length > n0, 'a new plate was asked for the new patient');
        if (once) assert.ok(frames <= 4, `landed at once: the plate is in within a few frames (took ${frames}, busy: ${l3.busyWhy})`);
        else assert.ok(frames > 20, `at the page's pace the plate crosses over its own time (took ${frames})`);
        if (once) assert.ok(!/hepatocytes/.test(l3.busyWhy), `the hepatocytes' morph is made whole (busy: ${l3.busyWhy})`);
        // (at rest the page paints the other stains ahead, for a click; landed at once nothing clicks, and a stain painted ahead would hold the one worker from the next slide's plate,
        //  his 12 Dec 70e26d70 run: Ascites 6 and Stiffness 4 waited 750 ms behind one)
        for (let i = 0; i < 5; i++) frame();
        const timer = (l3 as unknown as { aheadTimer: unknown }).aheadTimer;
        if (once) assert.equal(timer, null, 'landed at once: no stain is painted ahead');
        else assert.notEqual(timer, null, 'at the page\'s pace, the stains are painted ahead after a rest');
      } finally { setLobuleAtOnce(false); }
    }
  } finally { performance.now = realNow; }
});
