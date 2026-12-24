// The deck's HVPG catheter on the ONE clock (hvpg-clock.js, copied at scene/procedures/copied/): the catheter, its balloon, its still column and the tracing card all read one time, the HVPG
// script's `t` (ms), so the balloon fills and the trace steps in the same frame (V-CARD-4, V-CHART-5).
//   advance  cruise(k01(t, T.travel0, T.travel1))      the route takes legMs(274) = 3.4 s at the travel speed, on the cruise curve
//   balloon  balloonAt(t) = easeMove(k01(t, T.inflate, T.wedge))   BALLOON_IN_MS, one curve (easeMove)
//   column   ease(k01(t, T.settle, T.callout))     the still column fills after the balloon is up (cathTo: balloon, THEN column, THEN the WHVP pill)
// A step of the talk is a place on that script (route, free, wedge, result, blocked); Next runs `t` on to the next place at the script's own pace, Back runs it back (the balloon lets down over
// BALLOON_OUT_MS), and a press while it moves turns it round without a jump (scene/procedures/step-clock.ts). Pure: no scene, no clock; scene-link.ts steps it once a frame.
import { T, cruise, k01, balloonAt, ease, BALLOON_IN_MS, BALLOON_OUT_MS } from '../tests/kit/hvpg-clock.js';
import { OSTIUM_U } from '../../scene/procedures/ostium.ts';
import { BACK_SPEED, type StepClock, makeStepClock, stepClock } from '../../scene/procedures/step-clock.ts';
import type { CathState, Comm } from '../../decks/schema.ts';

/** The script time each reading is taken at: the same as the tracing card's STEP_T (talk/hvpg-plan.ts; tests/deck-cath-clock.test.ts holds them equal). */
export const FREE_T = T.inflate - 60, WEDGE_T = T.result, RESULT_T = T.back;
/** Where the tip stands in the blocked vein's ostium: the script time at which the route's progress is OSTIUM_U. */
export const timeOfAdvance = (u: number): number => {
  if (u <= 0) return T.travel0;
  if (u >= 1) return T.travel1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (cruise(mid) < u) lo = mid; else hi = mid; }
  return T.travel0 + ((lo + hi) / 2) * (T.travel1 - T.travel0);
};

/** The script time a catheter state of the talk stands at (null: no catheter on the figure). */
export function targetT(c: CathState | null): number {
  switch (c) {
    case 'route': return T.travel1;
    case 'blocked': return timeOfAdvance(OSTIUM_U);
    case 'free': return FREE_T;
    case 'wedge': return WEDGE_T;
    case 'result': return RESULT_T;
    default: return 0;
  }
}

/** The free reading is taken (the tracing card's own time for it, STEP_T.free): the FHVP callout comes only now, with the tracing settled on the monitor, and the WHVP's with the wedge plateau held (the column, T.callout). */
export const readTaken = (t: number): boolean => t >= FREE_T;

export interface CathPose { advance: number; balloon: number; column: number }
/** What the figure draws at script time t. The blocked state's tip stops at the ostium; its goal time is where the route's progress is OSTIUM_U, so the pose is the same function. */
export function poseAt(t: number, out: CathPose = { advance: 0, balloon: 0, column: 0 }): CathPose {
  out.advance = cruise(k01(t, T.travel0, T.travel1));
  out.balloon = balloonAt(t);
  out.column = ease(k01(t, T.settle, T.callout));
  return out;
}

/** How fast the script runs toward its goal now (signed, script ms per ms). Forward it is the script's own pace (1), so the balloon takes BALLOON_IN_MS and the trace reads the same t; the quiet stretch
 *  before the balloon (the free sweep, nothing moves on the figure) goes 3 times as fast once Next has asked for the wedge, and a jump of more than one step runs every stretch the figure does not change fast.
 *  Back, the balloon lets down over BALLOON_OUT_MS and the rest goes back at BACK_SPEED (the plateau at four times that: nothing on the figure changes there). */
export function rateAt(c: StepClock, jump = false, jumpRate = 0): number {
  if (c.t === c.goal) return 0;
  if (jump && jumpRate > 0) return c.goal > c.t ? jumpRate : -jumpRate;   // (a landing, not a step: the whole way at the rate that arrives in JUMP_MS)
  if (c.goal > c.t) {
    if (c.t >= T.wedge && c.t < c.goal && jump) return 8;
    if (c.t >= T.travel1 && c.t < FREE_T && (c.goal > FREE_T || jump)) return jump ? 8 : 3;
    return 1;
  }
  if (c.t > T.inflate && c.t <= T.wedge) return -(T.wedge - T.inflate) / BALLOON_OUT_MS;
  return c.t > T.wedge ? -2.5 : -BACK_SPEED;   // (the plateau, where nothing on the figure changes, a little faster; kept near the balloon's own rate so the velocity slew into the balloon's stretch does not eat it)
}

/** The deck catheter's clock: the script time and where it is going. */
export interface CathClock { clk: StepClock; jump: boolean; jumpRate: number }
export const makeCathClock = (): CathClock => ({ clk: makeStepClock(0), jump: false, jumpRate: 0 });

/** How long the catheter takes to reach a slide's state when the talk lands there (a jump, the slide list, Back over several steps): it is derived from the slide, not replayed from the path, and eases there from wherever it stood. */
export const JUMP_MS = 800;

/** Send the clock to a catheter state. `jump`: the move is more than one step of the talk (a jump or a skip), so the quiet stretches run fast. */
export function aimCath(c: CathClock, state: CathState | null, jump = false): void {
  c.clk.goal = targetT(state); c.clk.rush = false; c.jump = jump;
  c.jumpRate = jump ? Math.abs(c.clk.goal - c.clk.t) / JUMP_MS : 0;
}

/** Advance by dt ms; returns whether it is still moving. */
export function stepCath(c: CathClock, dt: number, cap = 64): boolean {   // (`cap`: a stalled frame counts at most this, the clock's hitchCap(64) at the audit's speed)
  stepClock(c.clk, Math.min(dt, cap), rateAt(c.clk, c.jump, c.jumpRate));
  return c.clk.t !== c.clk.goal;
}

/** The script time the tracing card follows (talk/HvpgTool.tsx reads it, so its trace steps in the frame the balloon does): written each frame by scene-link while the deck holds the catheter. */
export const cathScript = { on: false, t: 0 };

export { BALLOON_IN_MS, BALLOON_OUT_MS };

/** How far along the talk's catheter a state is (none, the way in, the free reading, the wedge, the result): a move of more than one is a jump. The blocked vein's way in is the route's. */
export const rankOf = (c: CathState | null): number => (c === null ? 0 : c === 'route' || c === 'blocked' ? 1 : c === 'free' ? 2 : c === 'wedge' ? 3 : 4);

/** How long the catheter takes to come from the neck to a blocked vein's mouth (script ms from the start: the 300 ms of stillness and the travel at cruise speed up to OSTIUM_U). */
export const ARRIVE_MS = targetT('blocked');

// THE COMMUNICATION (hvpg-wedge.ts): `comm` is 'unseen' (tip where it leaks, nothing drawn), 'leak' (bridge and escape drawn, tip withdrawn) or 'beyond' (tip at the usual wedge, past the bridge).
// Its own small clock, as the script time does not move between slides: `ahead` hops (balloon down, tip moves, balloon up); `leak` and `bridge` ease.
export interface CommGoal { ahead: number; leak: number; bridge: number }
const COMM_GOALS: Readonly<Record<Comm, CommGoal>> = { unseen: { ahead: 0, leak: 0, bridge: 0 }, leak: { ahead: 0, leak: 1, bridge: 1 }, beyond: { ahead: 1, leak: 0, bridge: 1 } };
export const commGoal = (c: Comm | null): CommGoal => (c ? COMM_GOALS[c] : { ahead: 1, leak: 0, bridge: 0 });
export interface CommClock { ahead: number; leak: number; bridge: number; goal: CommGoal; hop: { from: number; to: number; p: number } | null; dip: number }
export const makeCommClock = (): CommClock => ({ ahead: 1, leak: 0, bridge: 0, goal: commGoal(null), hop: null, dip: 1 });
/** The hop's length, its shares (balloon down, tip on, balloon up), and how fast the bridge and the escape come and go (script ms). */
export const HOP_MS = 1800, HOP_DOWN = 0.3, HOP_UP = 0.7, BRIDGE_MS = 600, LEAK_MS = 700;
const sm = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Send the clock to a slide's communication. `snap`: no hop (the catheter state changed too): the tip stands where the slide puts it; the bridge and the escape still ease in. */
export function aimComm(c: CommClock, comm: Comm | null, snap: boolean): void {
  c.goal = commGoal(comm);
  if (snap) { c.ahead = c.goal.ahead; c.hop = null; c.dip = 1; }
}
/** Advance by dt ms; returns whether it is still moving. */
export function stepComm(c: CommClock, dt: number): boolean {
  const g = c.goal;
  if (!c.hop && c.ahead !== g.ahead) c.hop = { from: c.ahead, to: g.ahead, p: 0 };
  // (turned round mid-hop: the same hop run backward, so the tip and the balloon stand where they are: the curve is symmetric)
  if (c.hop && c.hop.to !== g.ahead) c.hop = { from: c.hop.to, to: c.hop.from, p: 1 - c.hop.p };
  if (c.hop) {
    const h = c.hop; h.p = Math.min(1, h.p + dt / HOP_MS);
    c.ahead = h.from + (h.to - h.from) * sm((h.p - HOP_DOWN) / (HOP_UP - HOP_DOWN));
    c.dip = h.p < 0.5 ? 1 - sm(h.p / HOP_DOWN) : sm((h.p - HOP_UP) / (1 - HOP_UP));
    if (h.p >= 1) { c.ahead = h.to; c.dip = 1; c.hop = null; }
  }
  const to = (v: number, goal: number, ms: number): number => (v < goal ? Math.min(goal, v + dt / ms) : Math.max(goal, v - dt / ms));
  c.bridge = to(c.bridge, g.bridge, BRIDGE_MS);
  c.leak = to(c.leak, g.leak, LEAK_MS);
  return !!c.hop || c.leak !== g.leak || c.bridge !== g.bridge;
}
