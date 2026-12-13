// The figure's names take a small, fixed share of a frame, however much there is to place (10 Dec iPhone ?perf: "tags: LabelLayer place" 48 ms in one frame, and 83 ms at the reveal in a
// headless run, "solve step" 82 ms of it). Root cause, in the label code: the placement is a job run a few ms a frame (SolveJob), but a frame can only end between two of its steps, and
// some steps were whole jobs of their own: the first build of every vessel's course (figureCourses), all eight organs' outlines at once (silhouettes), an organ name's whole spot search
// (placedNameSpots), and one name's whole series of tries (solver tryItem). And the split orbit's twin ran a placement of its own with its own 3 ms, inside "place" and never in "solve".
// The rule, walked on the real model's frames (the boot's reveal, a change of patient both ways, a turn of the camera), with every name on (the All level and the organs) and the twin:
//   1. no single step of a placement is long (a frame can end after any of them),
//   2. the page's and the twin's placements together take one share of a frame (ride.ts LABELS_SHARE_MS) and at most one step past it,
//   3. the names land exactly where a placement made whole in one frame puts them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { SHOTS } from '../src/scene/camera/shots.ts';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { planLayout } from '../src/ui/layout/plan.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { StationExtras, NO_EXTRAS } from '../src/scene/labels/readings.ts';
import { LABELS_SHARE_MS, SolveJob } from '../src/scene/labels/ride.ts';
import { rectToBox } from '../src/scene/labels/geometry.ts';
import { presenceOf } from '../src/scene/vessels/network.ts';
import { flowReversed } from '../src/scene/lenses/vel-normal.copied.js';
import { indexOf } from '../src/engine/vessel-data.ts';
import { stationP } from '../src/ui/action/read.ts';
import { presetState, type PresetState } from './b4-presets.ts';
import { steady } from './timing.ts';
import { budgets } from './budgets.ts';

const { STEP_MAX_MS } = budgets(import.meta.url);
/** What one step costs on the counted clock a share walk is judged by (ms): the frame's 1.5 ms share is then 75 steps, whatever the machine is doing. A placement is judged where it ends only while
 *  it finishes before the camera's next settle replaces it (FOLLOW_MS, controller.ts): at 0.05 and over (30 steps a frame) the settle's second solve replaces the first
 *  and keeps the spots the names stood at (STAY), so CONF, IVCS and RHV end at other spots than a whole placement gives them. That is the design (a name keeps a legal spot), not what this walk judges. */
/** The most frames a placement may be carried over before the walk calls it stuck. */
const MAX_FRAMES = 20000;
const TICK_MS = 0.02;
const vp = { w: 440, h: 894, safe: { top: 59, right: 0, bottom: 34, left: 0 } };
const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => [...t].reduce((w, c) => w + size * (c === '.' || c === '1' ? 0.3 : c === ' ' ? 0.25 : 0.56), 0) + track * t.length;
const states: PresetState[] = [await presetState('healthy'), await presetState('cirr-decomp')];

interface Run { worstStep: number; worstShare: number; at: string[]; twinAt: string[] }

/** One walk in a fresh pair of controllers. `share`: the frame's share for both placements (undefined: each placement whole, in the frame that asks). */
function walk(share: number | undefined): Run {
  const plan = planLayout(vp, [], 'words');
  const rig = new CameraRig(SHOTS.free, plan.free); rig.resize(vp.w, vp.h); rig.freeGate = () => true; rig.update(0);
  const twin = new CameraRig(SHOTS.free, plan.free); twin.resize(vp.w, vp.h); twin.freeGate = () => true; twin.setOrbit(-0.3); twin.update(0);
  let t = 1000, f = states[0]!, end = 0;
  // (page time is the walk's own frames and nothing else: the machine's speed must not move a fade or a settle)
  const now = () => t;
  // (a placement's share is counted, not timed: each read of the solve clock is one tick, so a step costs a tick whatever the machine is doing, and the slicing of a placement is the same every walk.
  //  The step lengths in ms are judged apart, from whole placements on the wall clock: stepTimes)
  let v = 0;
  const vnow = () => (v += TICK_MS);
  const ref = { Q: states[0]!.frame.Q };
  const readings = new StationExtras();
  const left = share === undefined ? undefined : () => Math.max(0, end - v);
  const base = {
    now, project: (p: Vector3, o: { x: number; y: number }) => rig.project(p, o), cameraMoving: () => rig.isMoving, free: () => rectToBox(plan.free),
    view: () => ({ x0: 0, y0: 115, x1: vp.w, y1: vp.h - 34 }), vp: () => vp, words: () => null, blockers: () => [], measure, figureH: () => 500,
    drawn: (v: { id: string; kind: string }) => presenceOf(v as never, f.frame as never, { collaterals: false }) === 'shown',
    reversed: (edge: string) => { const k = indexOf(edge); return flowReversed(f.frame.Qf?.[k] ?? f.frame.Q[k] ?? 0, ref.Q[k] ?? 0); },
    pressure: (node: string) => stationP(f.frame as never, node, (f.frame as unknown as { Pf?: ArrayLike<number>; P: ArrayLike<number> }).Pf ?? (f.frame as unknown as { P: ArrayLike<number> }).P) ?? null,
    extras: (node: string, P: number | null, flags: { selected: boolean; lit: boolean; presenting: boolean }) => readings.read(node, P, {
      f: f.frame as never, healthy: ref, refP: null, refStation: null, lens: 'pressure', key: null, cmp: false, ...flags, veinShown: () => true, params: f.params,
    } as never),
    reading: () => null, cathere: () => 0 as const, level: () => 'all' as const, zoom: () => 1, hand: () => rig.handView, anatomy: () => true,
    present: (id: 'VAR' | 'GV') => { const m = (f.frame as unknown as { metrics?: { varix?: { present?: boolean }; gastricVarix?: { present?: boolean; d?: number } } }).metrics; return id === 'VAR' ? !!m?.varix?.present : (m?.gastricVarix?.d ?? 0) > 0 && !!m?.gastricVarix?.present; },
  };
  const withShare = <T extends object>(d: T): T => (left ? Object.defineProperty(Object.defineProperty(d, 'solveBudgetMs', { get: left, enumerable: true }), 'solveNow', { value: vnow, enumerable: true }) : d);
  const ctl = new LabelController(withShare({ ...base } as unknown as LabelDeps));
  // (the twin: the organs only, through its own camera, as LabelLayer's twinDeps)
  const twinCtl = new LabelController(withShare({ ...base, project: (p: Vector3, o: { x: number; y: number }) => twin.project(p, o), cameraMoving: () => twin.isMoving, hand: () => twin.handView,
    reversed: () => false, pressure: () => null, extras: () => NO_EXTRAS, present: () => false } as unknown as LabelDeps));
  ctl.setState({ ...NO_STATE, organNames: true });
  twinCtl.setState({ ...NO_STATE, organNames: true });
  let worstStep = 0, worstShare = 0;
  const frame = () => {
    t += 16.7; end = v + (share ?? 0); const v0 = v;
    twinCtl.tick(); ctl.tick();
    worstStep = Math.max(worstStep, ctl.solveStepMs, twinCtl.solveStepMs);
    if (share !== undefined) worstShare = Math.max(worstShare, v - v0);
  };
  for (let i = 0; i < 240; i++) frame();   // the reveal: every name placed for the first time
  for (const s of [states[1]!, states[0]!, states[1]!]) { f = s; ctl.markDirty(); for (let i = 0; i < 120; i++) frame(); }   // a change of patient, both ways
  // a turn of the camera, and the names placed again where it rests
  for (let i = 0; i < 160; i++) { rig.setOrbit(0.3 * Math.min(1, i / 40)); rig.update(t); frame(); }
  for (let i = 0; i < 160; i++) frame();
  // (a placement carried over the frames is judged where it ends: a thin share, a slow phone or a busy machine takes more frames to finish, and a walk that stops with one still running
  //  has not reached where the names land. It runs on until both are done, then the names fade in)
  for (let i = 0; i < MAX_FRAMES && (ctl.solving || twinCtl.solving); i++) frame();
  for (let i = 0; i < 160; i++) frame();
  const at = (c: LabelController) => c.out.filter((o) => o.alpha > 0.99 && !o.ghost).map((o) => `${o.id}:${o.form}@${Math.round(o.x)},${Math.round(o.y)}`).sort();
  return { worstStep, worstShare, at: at(ctl), twinAt: at(twinCtl) };
}

/** Every step's length in one walk of whole placements (SolveJob.trace), in order. */
function stepTimes(): { run: Run; steps: number[] } {
  const steps: number[] = [];
  SolveJob.trace = steps;
  try { return { run: walk(undefined), steps }; } finally { SolveJob.trace = null; }
}
/** Each step's length as the code's own cost: the walk takes the same steps in the same order every time, so a step that is slow in ONE walk was slow for the machine (a CPU taken away for
 *  a few ms, a pause for memory, another test file running), and the same step slow in every walk is slow for the code. Each step's value is the lowest of the walks'. Walks that did not
 *  take the same number of steps (they should) take the highest of each, so a walk that changed is never hidden by this. */
function codeSteps(walks: { steps: number[] }[]): number[] {
  const n = Math.min(...walks.map((w) => w.steps.length)), same = walks.every((w) => w.steps.length === n);
  return Array.from({ length: n }, (_, i) => { const v = walks.map((w) => w.steps[i]!); return same ? Math.min(...v) : Math.max(...v); });
}
const WALKS = 5;

test('the names take one small share of a frame and land where a whole placement puts them', () => {
  // (the share walk is counted, not timed: one run says the same on every machine)
  const r = walk(LABELS_SHARE_MS);
  // (a step a frame could not end inside: judged on whole placements, the same steps; the lowest each took in WALKS walks is the code's, see codeSteps. Alone, one walk's worst placement read 0.7 to 4.3 ms
  //  for the same code (13 Dec), beside other tests 5 to 10 ms, so no single walk can say; the ceiling is the one it always was)
  const walks = steady(() => Array.from({ length: WALKS }, stepTimes), (w) => Math.max(...codeSteps(w)) <= STEP_MAX_MS, (w) => Math.max(...codeSteps(w)));
  const whole = walks[0]!.run;
  const worstStep = Math.max(...codeSteps(walks));
  assert.ok(r.at.length >= 8, `the names stand (${r.at.length})`);
  assert.ok(r.twinAt.length >= 3, `the twin's organs are named (${r.twinAt.length})`);
  assert.ok(worstStep <= STEP_MAX_MS, `no step of a placement is long: worst ${worstStep.toFixed(2)} ms (the lowest of ${WALKS} walks), ceiling ${STEP_MAX_MS} ms (node)`);
  assert.ok(r.worstShare <= LABELS_SHARE_MS + r.worstStep + 0.5, `both figures' placements keep to one share of a frame: ${r.worstShare.toFixed(2)} ms, share ${LABELS_SHARE_MS} ms`);
  assert.deepEqual(r.at, whole.at, 'the page\'s names land where a whole placement puts them');
  assert.deepEqual(r.twinAt, whole.twinAt, 'the twin\'s names land where a whole placement puts them');
  for (const w of walks) { assert.deepEqual(w.run.at, whole.at); assert.deepEqual(w.run.twinAt, whole.twinAt); assert.equal(w.steps.length, walks[0]!.steps.length, 'every walk takes the same steps'); }
});
