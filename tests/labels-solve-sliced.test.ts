// The figure's names are placed a few ms a frame (LabelDeps.solveBudgetMs, the page's SOLVE_BUDGET_MS), as the Lobule's and the Circuit's captions are. 3 Dec, iPhone ?perf in the Lobule dive:
// frames of 115, 98 and 51 ms "most in tags": the whole placement (the solver, up to three times for the unit rule) ran inside one frame. In node one placement of the phone's names takes 40 to 85 ms.
// The rule: a placement carried over frames lands on exactly the places the whole one does, the names standing keep theirs meanwhile, and no frame does the whole of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHOTS } from '../src/scene/camera/shots.ts';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { planLayout } from '../src/ui/layout/plan.ts';
import { LabelController, NO_STATE, GHOST, type LabelDeps } from '../src/scene/labels/controller.ts';
import { rectToBox } from '../src/scene/labels/geometry.ts';
import { SOLVE_BUDGET_MS } from '../src/scene/labels/ride.ts';
import { FADE } from '../src/scene/labels/alpha.ts';
import { steady, timeOf } from './timing.ts';

const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => [...t].reduce((w, c) => w + size * (c === '.' || c === '1' ? 0.3 : c === ' ' ? 0.25 : 0.56), 0) + track * t.length;

function run(budget: number | undefined) {
  const vp = { w: 440, h: 894, safe: { top: 59, right: 0, bottom: 34, left: 0 } };
  const plan = planLayout(vp, [], 'words');
  const rig = new CameraRig(SHOTS.free, plan.free); rig.resize(vp.w, vp.h); rig.freeGate = () => true; rig.update(0);
  let t = 1000, n = 0;
  const deps: LabelDeps = {
    now: () => t, project: (p, o) => rig.project(p, o), cameraMoving: () => false, free: () => rectToBox(plan.free),
    view: () => ({ x0: 0, y0: 59 + 56, x1: vp.w, y1: vp.h - 34 }), vp: () => vp, reversed: () => false, words: () => null, blockers: () => [], measure,
    pressure: (id) => 12 + n + id.length, reading: () => null, cathere: () => 0, drawn: () => true, level: () => 'all', zoom: () => 1, hand: () => rig.handView,
    ...(budget != null ? { solveBudgetMs: budget } : {}),
  };
  const ctl = new LabelController(deps);
  ctl.setState({ ...NO_STATE });
  let worst = 0, solvingTicks = 0;
  for (let i = 0; i < 900; i++) {
    t += 16.7;
    if (i === 450) { n++; ctl.markDirty(); }
    const ms = timeOf(() => ctl.tick());
    if (i > 30) worst = Math.max(worst, ms);
    if (ctl.solving) solvingTicks++;
  }
  const at = ctl.out.filter((o) => o.alpha > 0.99).map((o) => `${o.id}:${o.form}@${Math.round(o.x)},${Math.round(o.y)}`).sort();
  return { at, worst, solvingTicks };
}

test('a placement carried over frames lands where the whole one does, and is spread over frames', () => {
  // (a pair whose sliced worst frame is not under the whole one is run again, fresh, before the test fails: tests/timing.ts)
  const { whole, sliced } = steady(() => ({ whole: run(undefined), sliced: run(SOLVE_BUDGET_MS) }), (r) => r.sliced.worst < r.whole.worst * 0.6, (r) => r.sliced.worst / r.whole.worst);
  assert.ok(whole.at.length >= 6, `the names stand (${whole.at.length})`);
  assert.deepEqual(sliced.at, whole.at, 'the same names at the same places');
  assert.equal(whole.solvingTicks, 0, 'without a budget it is placed in the frame that asked');
  assert.ok(sliced.solvingTicks >= 4, `the placement ran on over frames (${sliced.solvingTicks})`);
  assert.ok(sliced.worst < whole.worst * 0.6, `no frame does the whole placement: worst sliced frame ${sliced.worst.toFixed(1)} ms against ${whole.worst.toFixed(1)} ms whole`);
});

// Rule 12 (nothing pops, nothing snaps): while a placement runs over frames, and when it lands, no name is seen jumping. Each picture of a name (the standing one and,
// while it crosses to a new spot, the old one fading where it stood) keeps its box's offset from its point frame to frame, and its opacity never leaps. The one step allowed is the
// fader's own (fade.ts, the original's rule): a move within FADE.smallPx with the same words is taken at once, so a number's width changing by a pixel is never drawn twice.
// Walked with the camera turning, so placements land while names are standing (coordinator, 3 Dec).
function walk(budget: number | undefined) {
  const vp = { w: 440, h: 894, safe: { top: 59, right: 0, bottom: 34, left: 0 } };
  const plan = planLayout(vp, [], 'words');
  const rig = new CameraRig(SHOTS.free, plan.free); rig.resize(vp.w, vp.h); rig.freeGate = () => true; rig.update(0);
  let t = 1000, n = 0;
  const deps: LabelDeps = {
    now: () => t, project: (p, o) => rig.project(p, o), cameraMoving: () => rig.isMoving, free: () => rectToBox(plan.free),
    view: () => ({ x0: 0, y0: 59 + 56, x1: vp.w, y1: vp.h - 34 }), vp: () => vp, reversed: () => false, words: () => null, blockers: () => [], measure,
    pressure: (id) => 12 + Math.sin(n / 3 + id.length) * 2, reading: () => null, cathere: () => 0, drawn: () => true, level: () => 'all', zoom: () => 1, hand: () => rig.handView,
    ...(budget != null ? { solveBudgetMs: budget } : {}),
  };
  const ctl = new LabelController(deps);
  ctl.setState({ ...NO_STATE, picked: 'PV_TRUNK_1' });
  const prev = new Map<string, { dx: number; dy: number; a: number }>();
  let jumps = 0, leaps = 0, seen = 0;
  const why: string[] = [];
  for (let i = 0; i < 600; i++) {
    t += 16.7;
    const k = Math.max(0, Math.min(1, (i - 60) / 40)), back = Math.max(0, Math.min(1, (i - 300) / 40));
    rig.setOrbit(0.35 * k - 0.35 * back); rig.setOrbitPitch(0.08 * Math.sin(k * Math.PI));
    rig.update(t);
    if (i % 6 === 0) { n++; ctl.markDirty(); }
    ctl.tick();
    const now = new Map<string, { dx: number; dy: number; a: number }>();
    for (const o of ctl.out) {
      if (!o.anchor) continue;
      const a = o.alpha * o.mix, key = `${o.id}|${o.form}`;
      now.set(key, { dx: o.x - o.anchor.x, dy: o.y - o.anchor.y, a });
      // (an old picture is the standing one of the frame before: it fades out where that stood)
      const p = prev.get(key) ?? (o.id.endsWith(GHOST) ? prev.get(`${o.id.slice(0, -GHOST.length)}|${o.form}`) : undefined);
      if (a > 0.05) seen++;
      if (p && a > 0.05 && p.a > 0.05 && Math.max(Math.abs(o.x - o.anchor.x - p.dx), Math.abs(o.y - o.anchor.y - p.dy)) > FADE.smallPx) { jumps++; why.push(`${key} jumped at ${i} from ${p.dx.toFixed(1)},${p.dy.toFixed(1)} to ${(o.x - o.anchor.x).toFixed(1)},${(o.y - o.anchor.y).toFixed(1)} a ${a.toFixed(2)} pa ${p.a.toFixed(2)} dot ${o.dot ? 1 : 0} kind ${o.kind}`); }
      if (a - (p?.a ?? 0) > 0.34) { leaps++; why.push(`${key} leapt ${(p?.a ?? 0).toFixed(2)}→${a.toFixed(2)} at ${i}`); }
    }
    prev.clear(); for (const [k2, v] of now) prev.set(k2, v);
  }
  return { jumps, leaps, seen, why };
}

test('no name is seen jumping or popping while a placement runs over frames, or when it lands', () => {
  const whole = walk(undefined), sliced = walk(SOLVE_BUDGET_MS);
  assert.ok(sliced.seen > 1000, `names were on screen (${sliced.seen} picture-frames)`);
  assert.equal(sliced.jumps, 0, `sliced: ${sliced.why.slice(0, 5).join('; ')}`);
  assert.equal(sliced.leaps, 0, `sliced: ${sliced.why.slice(0, 5).join('; ')}`);
  assert.equal(whole.jumps + whole.leaps, 0, `whole (the rule holds without the budget too): ${whole.why.slice(0, 5).join('; ')}`);
});
