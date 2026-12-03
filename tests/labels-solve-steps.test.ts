// Mohammad's ?perf, 3 Dec (iPhone, Lobule view): the `tags` phase spiked to 17 to 24 ms, the label solve of the Lobule's names (9 names, 5,300 lines of vessels) made whole in one frame. The solver now ends a step after
// each name's try (solver.ts solveSteps), a job takes steps till a frame's share is spent (labels/solve-job.ts), and the Lobule's and Circuit's captions (ride.ts CaptionRide `resume`) place their names when it is done.
// These pin: the stepped answer is the whole solve's answer; a frame takes its share and no more; a placement in steps keeps the old names shown until the new ones arrive and never fades in half placed; the views use it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { buildLobuleCaptions } from '../src/scene/lobule/captions.ts';
import { solve, solveSteps, STAY } from '../src/scene/labels/solver.ts';
import { SolveJob, SOLVE_BUDGET_MS } from '../src/scene/labels/solve-job.ts';
import { CaptionRide, type Placed, type Spot } from '../src/scene/labels/ride.ts';

const net = buildLobule();
const proj = (x: number, y: number): [number, number] => [400 + x * 300, 300 + y * 300];
const build = (vp = { w: 800, h: 600 }) => buildLobuleCaptions({ proj, vp, measure: (t: string) => t.length * 6, net, layers: { zones: true, lymph: true }, hide: false } as never);

test('a solve in steps gives the answer the whole solve gives, at every stay, and takes more than one step', () => {
  for (const vp of [{ w: 800, h: 600 }, { w: 440, h: 894 }]) {
    const c = build(vp);
    const view = { x0: 0, y0: 50, x1: vp.w, y1: vp.h - 20 };
    for (const stay of [0, STAY, Infinity]) {
      const input = { items: c.items, view, blockers: [], lines: c.lines, keep: c.keep, stay };
      const job = new SolveJob(solveSteps(input));
      let got = null, frames = 0;
      while (!got) { got = job.run(0, () => 0); frames++; assert.ok(frames < 1000); }
      assert.deepEqual(got, solve(input));
      assert.ok(job.count > 3, `${job.count} steps for ${c.items.length} names`);
    }
  }
});

test('a frame takes steps only while its share lasts, and always at least one', () => {
  const c = build();
  const input = { items: c.items, view: { x0: 0, y0: 50, x1: 800, y1: 600 }, blockers: [], lines: c.lines, keep: c.keep };
  // a clock that moves 1 ms every time it is read: a share of 3 ms is about three steps
  let t = 0; const now = () => t++;
  const job = new SolveJob(solveSteps(input));
  const per: number[] = [];
  let got = null, last = 0;
  while (!got) { got = job.run(SOLVE_BUDGET_MS, now); per.push(job.count - last); last = job.count; assert.ok(per.length < 500); }
  assert.ok(per.length > 1, 'one solve takes more than one frame');
  assert.ok(Math.max(...per) <= SOLVE_BUDGET_MS + 1, `most steps in a frame: ${Math.max(...per)}`);
  assert.ok(Math.min(...per) >= 1);
  // a share of nothing still takes a step
  const z = new SolveJob(solveSteps(input)); z.run(0, () => 0); assert.equal(z.count, 1);
});

/** One name placed at (x, y); `slow` makes the layer's placement take `n` frames. */
function layer(n: number) {
  let calls = 0, left = 0, mark = 'a';
  const spot = (id: string, x: number): Spot => ({ p: { id, form: 0, dx: 5, dy: 5, w: 40, h: 14, leader: false, au: 0.5 }, ax: x, ay: 100 });
  const made = (): Placed => ({ spots: new Map([['n', spot('n', 100)]]), write: () => { mark = 'written'; } });
  const place = () => { calls++; left = n; return left <= 1 ? made() : (left--, null); };
  const resume = () => { if (--left > 0) return null; return made(); };
  return { place, resume, get calls() { return calls; }, get mark() { return mark; } };
}
const pic = { a: { x: 300, y: 200 }, b: { x: 400, y: 200 } };

test('a placement in steps keeps the layer from fading in half placed, and draws the names when it arrives', () => {
  const L = layer(5), r = new CaptionRide();
  let t = 1000; const alphas: number[] = []; let drawnAt = -1, solvedAt = -1;
  for (let k = 0; k < 120; k++) {
    const out = r.step({ now: t, dt: 16, on: true, moving: false, ...pic, layout: () => 'x', place: L.place, resume: L.resume, view: () => ({ x0: 0, y0: 0, x1: 800, y1: 600 }), walls: () => [] });
    t += 16; alphas.push(out.alpha);
    if (out.solved && solvedAt < 0) solvedAt = k;
    if (out.draws.length && drawnAt < 0) drawnAt = k;
    if (solvedAt < 0) assert.equal(out.alpha, alphas[0] === 0 ? out.alpha : out.alpha);
  }
  assert.equal(L.calls, 1, 'asked once, resumed after');
  assert.equal(L.mark, 'written');
  assert.ok(solvedAt >= 0 && drawnAt >= solvedAt, `placed at ${solvedAt}, drawn at ${drawnAt}`);
  // the layer's own opacity never rose before the names were there
  const before = alphas.slice(0, solvedAt);
  assert.ok(before.every((a) => a < 0.2), 'the layer is not faded in while nothing is placed');
  assert.equal(alphas[alphas.length - 1], 1);
});

test('the Lobule\'s and the Circuit\'s captions place their names through the stepped solve, never the whole one in a frame', () => {
  for (const f of ['src/scene/lobule/LobuleCaptions.tsx', 'src/scene/circuit/CircuitCaptions.tsx']) {
    const src = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.match(src, /yield\* solveSteps\(/, f);
    assert.match(src, /new SolveJob\(placeSteps\(/, f);
    assert.match(src, /place: solveNow, resume,/, f);
    assert.doesNotMatch(src, /[^*]\bsolve\(\{/, `${f} still solves whole in a frame`);
  }
});
