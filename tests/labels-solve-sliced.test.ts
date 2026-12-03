// The figure's names are placed a few ms a frame (LabelDeps.solveBudgetMs, the page's SOLVE_BUDGET_MS), as the Lobule's and the Circuit's captions are. 3 Dec, iPhone ?perf in the Lobule dive:
// frames of 115, 98 and 51 ms "most in tags": the whole placement (the solver, up to three times for the unit rule) ran inside one frame. In node one placement of the phone's names takes 40 to 85 ms.
// The rule: a placement carried over frames lands on exactly the places the whole one does, the names standing keep theirs meanwhile, and no frame does the whole of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHOTS } from '../src/scene/camera/shots.ts';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { planLayout, BAR } from '../src/ui/layout/plan.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { rectToBox } from '../src/scene/labels/geometry.ts';
import { SOLVE_BUDGET_MS } from '../src/scene/labels/ride.ts';

const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => [...t].reduce((w, c) => w + size * (c === '.' || c === '1' ? 0.3 : c === ' ' ? 0.25 : 0.56), 0) + track * t.length;

function run(budget: number | undefined) {
  const vp = { w: 440, h: 894, safe: { top: 59, right: 0, bottom: 34, left: 0 } };
  const plan = planLayout(vp, [], 'words');
  const rig = new CameraRig(SHOTS.free, plan.free); rig.resize(vp.w, vp.h); rig.freeGate = () => true; rig.update(0);
  let t = 1000, n = 0;
  const deps: LabelDeps = {
    now: () => t, project: (p, o) => rig.project(p, o), cameraMoving: () => false, free: () => rectToBox(plan.free),
    view: () => ({ x0: 0, y0: 59 + BAR, x1: vp.w, y1: vp.h - 34 }), vp: () => vp, reversed: () => false, words: () => null, blockers: () => [], measure,
    pressure: (id) => 12 + n + id.length, reading: () => null, cathere: () => 0, drawn: () => true, level: () => 'all', zoom: () => 1, hand: () => rig.handView,
    ...(budget != null ? { solveBudgetMs: budget } : {}),
  };
  const ctl = new LabelController(deps);
  ctl.setState({ ...NO_STATE });
  let worst = 0, solvingTicks = 0;
  for (let i = 0; i < 900; i++) {
    t += 16.7;
    if (i === 450) { n++; ctl.markDirty(); }
    const a = performance.now(); ctl.tick(); const ms = performance.now() - a;
    if (i > 30) worst = Math.max(worst, ms);
    if (ctl.solving) solvingTicks++;
  }
  const at = ctl.out.filter((o) => o.alpha > 0.99).map((o) => `${o.id}:${o.form}@${Math.round(o.x)},${Math.round(o.y)}`).sort();
  return { at, worst, solvingTicks };
}

test('a placement carried over frames lands where the whole one does, and is spread over frames', () => {
  const whole = run(undefined), sliced = run(SOLVE_BUDGET_MS);
  assert.ok(whole.at.length >= 6, `the names stand (${whole.at.length})`);
  assert.deepEqual(sliced.at, whole.at, 'the same names at the same places');
  assert.equal(whole.solvingTicks, 0, 'without a budget it is placed in the frame that asked');
  assert.ok(sliced.solvingTicks >= 4, `the placement ran on over frames (${sliced.solvingTicks})`);
  assert.ok(sliced.worst < whole.worst * 0.6, `no frame does the whole placement: worst sliced frame ${sliced.worst.toFixed(1)} ms against ${whole.worst.toFixed(1)} ms whole`);
});
