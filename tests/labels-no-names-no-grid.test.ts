// Mohammad's ?perf at 2cbdb6c9 (iPhone, the Sinusoid view): "LabelLayer solve step" of 23, 26 and 30 ms (frames 1752, 2008, 2396). The Lobule and the Sinusoid hide the figure's names
// (LabelDeps.hidden), so there is nothing to place, yet each solve still projected every vessel course and built the line grid over them: with the camera far inside the liver the
// segments cover thousands of cells (node, a view 300 times the body's: 64 ms in one step). Root cause: the solve gathered "the lines a name keeps off" before asking whether any name wants
// to keep off them. Now with no name to place neither the courses nor the grid are made; the answer is the same (nothing placed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHOTS } from '../src/scene/camera/shots.ts';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { planLayout } from '../src/ui/layout/plan.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { rectToBox } from '../src/scene/labels/geometry.ts';
import { solve, solveSteps, type SolveInput } from '../src/scene/labels/solver.ts';

const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => t.length * size * 0.56 + track * t.length;

function run(hidden: boolean) {
  const vp = { w: 440, h: 894, safe: { top: 59, right: 0, bottom: 34, left: 0 } };
  const plan = planLayout(vp, [], 'words');
  const rig = new CameraRig(SHOTS.free, plan.free); rig.resize(vp.w, vp.h); rig.freeGate = () => true; rig.update(0);
  let t = 1000, n = 0, projected = 0;
  // (the camera far inside the liver: every vessel's course is thousands of px long)
  const project: LabelDeps['project'] = (p, o) => { projected++; const q = rig.project(p, o); return { x: (q.x - 220) * 300 + 220, y: (q.y - 450) * 300 + 450 }; };
  const deps: LabelDeps = {
    now: () => t, project, cameraMoving: () => false, free: () => rectToBox(plan.free),
    view: () => ({ x0: 0, y0: 115, x1: vp.w, y1: vp.h - 34 }), vp: () => vp, reversed: () => false, words: () => null, blockers: () => [], measure,
    pressure: (id) => 12 + n + id.length, reading: () => null, cathere: () => 0, drawn: () => true, level: () => 'all', zoom: () => 1, hand: () => rig.handView,
    hidden: () => hidden, solveBudgetMs: 3,
  };
  const ctl = new LabelController(deps);
  ctl.setState({ ...NO_STATE });
  let worstStep = 0, solves = 0;
  for (let i = 0; i < 300; i++) {
    t += 16.7;
    if (i > 40 && i % 40 === 0) { n++; ctl.markDirty(); }
    const wasSolving = ctl.solving;
    ctl.tick();
    if (i > 40) { worstStep = Math.max(worstStep, ctl.solveStepMs); if (ctl.solving || wasSolving) solves++; }
  }
  return { projected, worstStep, solves, out: ctl.out.length };
}

test('with the figure\'s names hidden a solve projects no vessel course (only the names\' own dots are projected, and there are none)', () => {
  const shown = run(false), hidden = run(true);
  assert.ok(shown.projected > 1000, `a shown figure projects its courses (${shown.projected})`);
  assert.equal(hidden.out, 0, 'no name stands');
  // the dots of no names, the catheter's two points at most: never the 1,100 course segments
  assert.ok(hidden.projected < 50, `${hidden.projected} projections with the names hidden`);
});

test('the solver builds no line grid when it has no name to place', () => {
  // (a lines array that cannot be walked: the grid's constructor reads every line, so any use of it throws)
  const lines = Object.assign([[0, 0, 5000, 5000], [0, 0, 1, 1]], { forEach: () => { throw new Error('the grid was built over the lines'); } }) as unknown as SolveInput['lines'];
  const input: SolveInput = { items: [], view: { x0: 0, y0: 0, x1: 400, y1: 800 }, blockers: [], lines, stay: 0 };
  const job = solveSteps(input);
  let r = job.next();
  while (!r.done) r = job.next();
  assert.deepEqual(r.value.placed, []);
  assert.deepEqual(solve({ ...input, lines: [] }).placed, []);
});
