// How a view's own captions (the Circuit's lane, zone and resistor words, the Lobule's zone and tract names, the Sinusoid's names) behave while the picture moves. A label rides its picture: a hand
// pan or a zoom carries the words with their dots and nothing blinks (Mohammad, 20 Nov: "why does panning in the circuit or lobule view make the labels hide, but not in anatomy?").
// This is the one rule, pure and in one place, for every caption layer (labels/ride.ts CaptionRide draws it; node tests it, tests/labels-ride.test.ts), and the same one the Anatomy's
// labels keep (controller.ts):
//   - while the picture moves the words stay where they were placed, relative to their dots, and the dots follow the picture: two reference points give the turn, the scale and the shift since the
//     placement (a similarity); with FOUR (c, d given) the map is the plate's own perspective one (a homography), exact for every dot on a flat plate however the camera stands;
//   - a dot that jumps (a cut, a view's far end: more than FOLLOW_JUMP px in one frame) is not carried: the words fade out and come back, placed again, once it is still;
//   - once the picture has been still for FADE.followMs after a pan or a zoom, or what the words say or where they may stand changed, they are placed again AT ONCE on the picture as it stands, the
//     place each one stands at weighing STAY in its favour, and each name that must change place crosses over to its new one by itself (ride.ts CaptionRide, fade.ts): the rest stay put and
//     stay shown.
//     A zoom spreads the dots and the vessels apart while the words keep their size, so the places a zoom carried were never judged again: the Lobule's names kept leaders sized for the old zoom,
//     stood over the sinusoids the zoom had spread under them, and the tracts that came into view had no names (Mohammad 30 Nov: "especially when i zoom in they don't adjust"). The old rule judged
//     only whether the carried boxes still stood in the view and off the cards, and a zoom in keeps them there.
import { clock } from '../../clock/frame.ts';
import { FADE } from './alpha.ts';
import { LabelFader, smootherstep, samePlace, type Want } from './fade.ts';
import type { Placement } from './solver.ts';
import { isCut } from './hand-watch.ts';
import { leaderGeom, type Box } from './geometry.ts';
import { notesNames } from './notes-names.ts';

/** A jump of a dot, in px, between two frames, that is a cut and not a hand's pan (the same as the Anatomy's, controller.ts FOLLOW_JUMP). */
export const FOLLOW_JUMP = 60;
/** Two reference points of the picture are this near and the scale is not read from them (a degenerate map). */
const MIN_SPAN = 1e-6;

export interface Pt { x: number; y: number }

export interface RideIn {
  now: number;
  dt: number;
  /** The view is the one these captions belong to, and standing (not on its way in or out). */
  on: boolean;
  /** The camera (a hand, a glide) is moving the picture now. */
  moving: boolean;
  /** This frame's move of the picture is the hand's alone (hand-watch.ts: a pan, a pinch, the wheel): continuous, so a dot's jump in it is carried and is never a cut. Absent: false. */
  byHand?: boolean;
  /** Two points of the picture, projected now: any two that stay apart. */
  a: Pt; b: Pt;
  /** Two more, so a, b, c, d are the corners of a quad on the plate (no three in line, in that order round it): the dots are then carried by the plate's perspective map, exactly. */
  c?: Pt; d?: Pt;
  /** The words' own signature: everything that changes what they say or where they may stand but the picture's place (cards, level, zoom, data). Read only at rest. */
  layout(): string;
  /** The names are being placed in steps (CaptionRide `resume`): the layer does not fade in until they are, so a first placement never shows its names part way in with nothing placed yet. */
  waiting?: boolean;
  /** Called on a placement that keeps the words shown (`cross`), just before the references are moved to the picture as it stands: the last moment `ride` still maps the old placement's dots. */
  carry?(ride: (x: number, y: number, out?: Pt) => Pt): void;
}
export interface RideOut {
  /** Place the captions now (and write their words) on the picture as it stands. */
  solve: boolean;
  /** The placement keeps the words shown: each one that must move crosses over to its new place by itself (ride.ts CaptionRide). False: they are invisible (a first placement, or after a cut). */
  cross: boolean;
  /** The captions' opacity this frame. */
  alpha: number;
  /** Frames are still needed (fading, or waiting for the picture to be still). */
  busy: boolean;
}

export class Ride {
  alpha = 0;
  private solved = false;
  private sig = '';
  private refA: Pt = { x: 0, y: 0 };
  private refB: Pt = { x: 0, y: 0 };
  private nowA: Pt = { x: 0, y: 0 };
  private nowB: Pt = { x: 0, y: 0 };
  private refC: Pt | null = null;
  private refD: Pt | null = null;
  private nowC: Pt | null = null;
  private nowD: Pt | null = null;
  /** The homography from the solve's picture to now's (3 x 3, row major), or null to use the similarity. */
  private H: number[] | null = null;
  private hKey = '';
  private lastA: Pt | null = null;
  private lastRefs = '';
  private lastMove = -1e9;
  private cut = false;
  /** The carry is held at the picture before a cut while the words fade out; released when they are placed again. */
  private frozen = false;
  private readonly out: RideOut = { solve: false, cross: false, alpha: 0, busy: false };

  /** Why the last re-place was asked for (a diagnostic: 'unsolved', 'cut', 'sig' or 'moved'), and the signature or references it changed from and to. */
  why = ''; whySig = '';
  private readonly settleMs: number;
  constructor(settleMs: number = FADE.settleMs, followMs: number = FADE.followMs) { this.settleMs = settleMs; this.followMs = followMs; }
  private readonly followMs: number;

  /** Ask for the words to be placed again at the next rest (a card, the level or a font changed). */
  invalidate(): void { this.sig = ''; }

  /** The point a dot solved at (x, y) stands at now (the picture's pan, zoom and roll since the solve: a similarity through the two reference points). `out` may be `{x, y}` itself. */
  ride = (x: number, y: number, out: Pt = { x: 0, y: 0 }): Pt => {
    const H = this.homography();
    if (H) {
      const w = H[6]! * x + H[7]! * y + H[8]!;
      if (Math.abs(w) > 1e-12) { const X = (H[0]! * x + H[1]! * y + H[2]!) / w, Y = (H[3]! * x + H[4]! * y + H[5]!) / w; out.x = X; out.y = Y; return out; }
    }
    const rx = this.refB.x - this.refA.x, ry = this.refB.y - this.refA.y, nx = this.nowB.x - this.nowA.x, ny = this.nowB.y - this.nowA.y;
    const d = rx * rx + ry * ry;
    if (d < MIN_SPAN) { out.x = x + (this.nowA.x - this.refA.x); out.y = y + (this.nowA.y - this.refA.y); return out; }
    // z' = A' + (B' - A') / (B - A) * (z - A), as complex numbers
    const cr = (nx * rx + ny * ry) / d, ci = (ny * rx - nx * ry) / d;
    const dx = x - this.refA.x, dy = y - this.refA.y;
    out.x = this.nowA.x + cr * dx - ci * dy;
    out.y = this.nowA.y + ci * dx + cr * dy;
    return out;
  };

  /** The picture's place when the captions were last placed. */
  private rebase(): void {
    this.refA = { ...this.nowA }; this.refB = { ...this.nowB };
    this.refC = this.nowC ? { ...this.nowC } : null; this.refD = this.nowD ? { ...this.nowD } : null;
    this.hKey = '';
  }

  /** The solve's picture to now's through the four references (null with only two, or a degenerate quad). */
  private homography(): number[] | null {
    if (!this.refC || !this.refD || !this.nowC || !this.nowD) return null;
    const key = [this.refA, this.refB, this.refC, this.refD, this.nowA, this.nowB, this.nowC, this.nowD].map((p) => `${p.x},${p.y}`).join(';');
    if (key === this.hKey) return this.H;
    this.hKey = key;
    const from = squareToQuad(this.refA, this.refB, this.refC, this.refD), to = squareToQuad(this.nowA, this.nowB, this.nowC, this.nowD);
    const inv = from && inv3(from);
    this.H = inv && to ? mul3(to, inv) : null;
    return this.H;
  }

  step(i: RideIn): RideOut {
    const { now, dt, on, a, b } = i;
    // A cut (a reference point that leaps more than FOLLOW_JUMP in one frame, in this view or on its way in or out) is not carried, and the words fading out because of it are not moved by it either:
    // the carry is frozen at the picture before the cut until the words are placed again (Mohammad's audit 21 Nov: lobule names moved 700 to 1,300 px in one frame at alpha 0.5; fade and
    // move are tied).
    const jumped = !!this.lastA && isCut(Math.hypot(a.x - this.lastA.x, a.y - this.lastA.y), FOLLOW_JUMP, !!i.byHand);
    if (jumped) this.frozen = true;
    if (!this.frozen) {
      this.nowA.x = a.x; this.nowA.y = a.y; this.nowB.x = b.x; this.nowB.y = b.y;
      this.nowC = i.c ? { x: i.c.x, y: i.c.y } : null; this.nowD = i.d ? { x: i.d.x, y: i.d.y } : null;
    }
    this.lastA = this.lastA ?? { x: 0, y: 0 };
    this.lastA.x = a.x; this.lastA.y = a.y;
    if (!on) {
      // another view (or this one on its way): the words fade out and are placed again when it stands
      this.solved = false; this.sig = ''; this.cut = false;
    } else if (jumped) this.cut = true;   // (a cut is not carried)
    const refs = refsKey(a, b, i.c, i.d);
    if (i.moving || refs !== this.lastRefs) this.lastMove = now;
    this.lastRefs = refs;
    const quiet = now - this.lastMove;
    // (a first placement or one after a cut waits for the fade out to have run, FADE.settleMs; a placement that keeps the words shown waits only for the picture to be still, FADE.followMs,
    // as the Anatomy's)
    const still = on && quiet >= this.settleMs, rested = on && quiet >= Math.min(this.settleMs, this.followMs);

    let need = false, cross = false, sig = '';
    if (still && (!this.solved || this.cut)) { need = true; sig = i.layout(); this.why = !this.solved ? 'unsolved' : 'cut'; this.whySig = `${this.sig} => ${sig}`; }
    else if (rested && this.solved && !this.cut && !this.frozen) {
      sig = i.layout();
      // at rest: the words are placed again whenever the picture stands elsewhere than where they were placed (a pan, a zoom, a turn) or what they say changed. Each keeps its place unless
      // a better one is worth more than STAY, and the ones that move cross over by themselves: nothing fades out first, nothing is kept that the picture as it stands no longer allows.
      if (sig !== this.sig) { need = true; cross = true; this.why = 'sig'; this.whySig = `${this.sig} => ${sig}`; }
      else if (refs !== this.refsAtSolve()) { need = true; cross = true; this.why = 'moved'; this.whySig = `${this.refsAtSolve()} => ${refs}`; }
    }
    let solve = false;
    if (need && (cross || this.alpha <= 0)) {
      // (the picture as it stands now: the words are placed on it)
      if (this.frozen) {
        this.frozen = false; this.nowA.x = a.x; this.nowA.y = a.y; this.nowB.x = b.x; this.nowB.y = b.y;
        this.nowC = i.c ? { x: i.c.x, y: i.c.y } : null; this.nowD = i.d ? { x: i.d.x, y: i.d.y } : null;
      }
      if (cross) i.carry?.(this.ride);
      solve = true; this.solved = true; this.cut = false; this.sig = sig; this.rebase();
    }

    // what the words wear: in while they stand (carried or placed), out while a cut's new place is waited for or the view is not this one
    const to = on && this.solved && !this.cut && !(need && !solve) ? 1 : 0;
    if (this.alpha !== to && !(i.waiting && to > this.alpha)) {
      const ms = to > this.alpha ? FADE.inMs : FADE.outMs, step = dt / ms;
      this.alpha = Math.abs(to - this.alpha) <= step ? to : this.alpha + Math.sign(to - this.alpha) * step;
    }
    this.out.solve = solve; this.out.cross = solve && cross; this.out.alpha = this.alpha;
    this.out.busy = this.alpha !== to || (on && (!rested || need || !this.solved || refs !== this.refsAtSolve()));
    return this.out;
  }

  private refsAtSolve(): string { return refsKey(this.refA, this.refB, this.refC, this.refD); }
}

const refsKey = (a: Pt, b: Pt, c?: Pt | null, d?: Pt | null): string =>
  [a, b, ...(c && d ? [c, d] : [])].map((p) => `${Math.round(p.x * 2)},${Math.round(p.y * 2)}`).join(',');

/** The homography taking the unit square's corners (0,0), (1,0), (1,1), (0,1) to a, b, c, d (Heckbert), row major; null when the quad is degenerate. */
export function squareToQuad(a: Pt, b: Pt, c: Pt, d: Pt): number[] | null {
  const sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y;
  let g = 0, h = 0;
  if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) {
    const dx1 = b.x - c.x, dx2 = d.x - c.x, dy1 = b.y - c.y, dy2 = d.y - c.y, den = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(den) < 1e-12) return null;
    g = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den;
  }
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h, 1];
}
function inv3(m: number[]): number[] | null {
  const [a, b, c, d, e, f, g, h, i] = m as [number, number, number, number, number, number, number, number, number];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-18) return null;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}
function mul3(p: number[], q: number[]): number[] {
  const o: number[] = [];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) o.push(p[3 * r]! * q[k]! + p[3 * r + 1]! * q[3 + k]! + p[3 * r + 2]! * q[6 + k]!);
  return o;
}

/** A name out of its room waits this long at most, after a flight, for the names to be placed (a tilt or a follow that never rests), ms. */
const FLIGHT_WAIT_MS = 1600;

/** A label's room (roomFade): 1 while its box stands clear of every card and inside the view, 0 once it touches one; eased over FADE.roomMs, with the air a label needs to come back (FADE.roomAir).
 *  The one rule for every label that rides the picture (the Anatomy's, the Circuit's, the Lobule's): a caption carried under a card or past the edge fades out whole, and is never seen cut. */
export class RoomFade {
  private readonly m = new Map<string, number>();
  private flewAt = -Infinity;
  private back = true;
  private readonly risen = new Set<string>();
  /** The camera is flying by itself: a name carried out of its room stays out until the names are placed where it lands (`placed`), so it lands once.
   *  It used to come back wherever the flight crossed a clear patch, and go again (25 Dec, motion review fault 7). A hand's own pan brings it back at once, as before. */
  flight(now: number, flying: boolean, placed: boolean): void {
    if (flying) this.flewAt = now; else if (placed) this.flewAt = -Infinity;
    this.back = now - this.flewAt >= FLIGHT_WAIT_MS;
  }
  /** Whether the picture a crossing name leaves is drawn: not for a name that comes back from out of its room, which left nothing there. */
  ghosts(id: string, crossing: boolean): boolean { if (!crossing) this.risen.delete(id); return crossing && !this.risen.has(id); }
  of(id: string, box: Box, view: Box, blockers: readonly Box[], dt: number): number {
    const was = this.m.get(id);
    const air = (was ?? 1) >= 0.5 ? 0 : FADE.roomAir;
    let ok = box.x0 >= view.x0 + air && box.y0 >= view.y0 + air && box.x1 <= view.x1 - air && box.y1 <= view.y1 - air;
    if (ok) for (const b of blockers) if (box.x0 < b.x1 + air && box.x1 > b.x0 - air && box.y0 < b.y1 + air && box.y1 > b.y0 - air) { ok = false; break; }
    const t = ok && (this.back || (was ?? 1) >= 1) ? 1 : 0;
    if (was === 0 && t === 1) this.risen.add(id);
    if (was === undefined) { this.m.set(id, t); return t; }   // (first drawn: as it stands; its own fade in does the rest)
    const a = t > was ? Math.min(1, was + dt / FADE.roomMs) : t < was ? Math.max(0, was - dt / FADE.roomMs) : was;
    this.m.set(id, a);
    return a;
  }
  /** A label's room as another's (the picture a label leaves as it crosses over starts with the room the label had: a name faded out under a card does not come back as its own ghost). */
  copy(from: string, to: string): void { const v = this.m.get(from); if (v === undefined) this.m.delete(to); else this.m.set(to, v); }
  /** Forget the labels not in `keep` (they start again as they stand when they come back). */
  prune(keep: { has(id: string): boolean }): void { for (const id of this.m.keys()) if (!keep.has(id)) this.m.delete(id); }
  clear(): void { this.m.clear(); this.risen.clear(); }
}

// ── CaptionRide ──
// The one way a view's captions stand, ride and move: the Circuit's, the Lobule's and the Sinusoid's layers all draw through this, as the Anatomy's labels do through the controller (controller.ts),
// on the same three parts: the ride (ride.ts: the words ride their dots while the picture moves, and are placed again once it is still), the solver's STAY (each name keeps its place unless a
// better one is worth more), and the fader (fade.ts: a name that must move crosses over to its new place by itself, the old picture fading out where it stood as the new one fades in; never a slide,
// never a pop, never the whole layer blinking out and back). Mohammad 30 Nov: "the labels should be unified across the app and act similar way", "especially when i zoom in they don't adjust".
//
// A layer gives `place` (the solve on the picture as it stands, the words not yet written, and `write` to write them), `snap` (keep a name's picture as it stands: it is about to cross over), and
// the view and the walls; it gets back what to draw this frame: each name's box and dot, and the picture each one is leaving while it crosses over (`ghost`), with its opacity.
/** A name as placed: where its box stands against its dot, and its dot on the picture it was placed on. */
export interface Spot { p: Placement; ax: number; ay: number }
export interface Placed {
  spots: ReadonlyMap<string, Spot>;
  /** Write the new words and sizes into the layer's elements (called after every crossing name has been snapped). */
  write(): void;
}
export interface CaptionDraw {
  id: string;
  /** The picture this name is leaving (drawn from its snapped copy), not the name itself. */
  ghost: boolean;
  /** The dot, on the canvas now. */
  ax: number; ay: number;
  /** The box's top-left corner, on the canvas now. */
  bx: number; by: number;
  p: Placement;
  alpha: number;
}
export interface CaptionRideIn extends Omit<RideIn, 'carry'> {
  /** Place the names on the picture as it stands. `was` is where each name that shows stands now (its placement: the solver's STAY keeps it there unless a better spot is worth more). */
  place(was: ReadonlyMap<string, Placement>): Placed | null;
  /** A placement that came back null goes on with its next share of work (ride.ts SolveJob): the placement when it is done, null while it is not.
   *  The words keep their old places till then. */
  resume?(): Placed | null;
  /** A name that shows is about to cross over to a new place or form: keep its picture as it stands (its words, its size) for the ghost that fades out there. */
  snap?(id: string): void;
  /** The room the names stand in, and the boxes they never stand under (a name carried there fades out whole, RoomFade). Read only while something is drawn. */
  view(): Box;
  walls(): readonly Box[];
}
export interface CaptionRideOut {
  draws: readonly CaptionDraw[];
  /** The layer's opacity (the ride's): 0 when it is out of sight. */
  alpha: number;
  /** A placement was made this frame. */
  solved: boolean;
  busy: boolean;
}

const NONE: ReadonlyMap<string, Placement> = new Map();
/** The id a ghost is known by in the room fade. */
const GHOST = '~was';

export class CaptionRide {
  readonly gate: Ride;
  private readonly fader = new LabelFader();
  private readonly room = new RoomFade();
  /** Each name's dot on the picture the ride carries from (moved to the new picture on every placement that keeps the names shown). */
  private readonly anchors = new Map<string, Pt>();
  private wants = new Map<string, Want>();
  /** Where the picture a name is leaving has its dot (on the picture the ride carries from). */
  private readonly ghostAt = new Map<string, Pt>();
  /** How many times a name's dot has become another point: its picture's key, so a new dot is crossed over to. */
  private readonly epoch = new Map<string, number>();
  private readonly draws: CaptionDraw[] = [];
  private readonly rp: Pt = { x: 0, y: 0 };
  private readonly gp: Pt = { x: 0, y: 0 };
  private readonly out: CaptionRideOut = { draws: this.draws, alpha: 0, solved: false, busy: false };

  constructor(gate: Ride = new Ride()) { this.gate = gate; }

  /** Ask for the names to be placed again at the next rest (a font or the type changed). */
  invalidate(): void { this.gate.invalidate(); }
  /** The dot of a name on the canvas now (`id` placed), or null. */
  dotOf(id: string, out: Pt = { x: 0, y: 0 }): Pt | null { const a = this.anchors.get(id); return a ? this.gate.ride(a.x, a.y, out) : null; }
  /** Where a name stands now (the placement being drawn), or undefined. */
  placementOf(id: string): Placement | undefined { return this.wants.get(id)?.p; }

  /** A placement begun in steps and not yet done: whether it keeps the words shown (it crosses them over), as the gate asked it. */
  private pending: { cross: boolean } | null = null;

  step(i: CaptionRideIn): CaptionRideOut {
    const anchors = this.anchors;
    const ghostAt = this.ghostAt;
    if (this.pending && !i.on) this.pending = null;   // (the view went away: a placement begun for it is not finished)
    const g = this.gate.step({ ...i, waiting: !!this.pending, carry: (ride) => { for (const a of anchors.values()) ride(a.x, a.y, a); for (const a of ghostAt.values()) ride(a.x, a.y, a); } });
    let placed: Placed | null = null, cross = g.cross;
    if (g.solve) {
      const was = new Map<string, Placement>();
      if (g.cross) for (const [id, s] of this.fader.frame) if (s.alpha > 0 && this.wants.has(id)) was.set(id, s.p);
      placed = i.place(g.cross ? was : NONE);
      this.pending = placed ? null : { cross: g.cross };
    } else if (this.pending) {
      placed = i.resume?.() ?? null;
      if (placed) { cross = this.pending.cross; this.pending = null; }
    }
    this.out.solved = !!placed;
    if (placed) {
      const wants = new Map<string, Want>();
      for (const [id, sp] of placed.spots) {
        // (a name whose dot is now another point (the tract it names is another one, nearer the middle) is a new picture: it crosses over from the old dot, never jumps with it)
        const old = anchors.get(id);
        if (cross && old && Math.hypot(old.x - sp.ax, old.y - sp.ay) > FADE.movePx) this.epoch.set(id, (this.epoch.get(id) ?? 0) + 1);
        wants.set(id, { p: sp.p, dim: false, key: String(this.epoch.get(id) ?? 0) });
      }
      if (cross) {
        for (const [id, s] of this.fader.frame) {
          const w = wants.get(id);
          if (!w || s.alpha <= 0.001 || (samePlace(s.p, w.p) && s.key === w.key)) continue;
          // (the picture it leaves stays where it stood: its words, its size, its dot, its room)
          i.snap?.(id); this.room.copy(id, id + GHOST);
          const a = anchors.get(id);
          if (a) this.ghostAt.set(id, { x: a.x, y: a.y });
        }
      } else {
        this.fader.settle(wants);
        this.room.clear(); this.ghostAt.clear();
      }
      for (const [id, sp] of placed.spots) anchors.set(id, { x: sp.ax, y: sp.ay });
      placed.write();
      this.wants = wants;
    }
    let busy = this.fader.step(i.dt, this.wants, false);
    for (const id of anchors.keys()) if (!this.wants.has(id) && !this.fader.frame.has(id)) { anchors.delete(id); this.epoch.delete(id); }
    for (const id of this.ghostAt.keys()) if (!this.fader.frame.get(id)?.from) this.ghostAt.delete(id);

    this.room.flight(i.now, i.moving && !i.byHand, !!placed);
    this.draws.length = 0;
    this.out.alpha = g.alpha;
    if (g.alpha > 0) {
      const view = i.view(), walls = i.walls();
      for (const [id, s] of this.fader.frame) {
        const an = anchors.get(id);
        if (!an || s.alpha <= 0) continue;
        this.gate.ride(an.x, an.y, this.rp);
        const ax = this.rp.x, ay = this.rp.y, base = g.alpha * smootherstep(s.alpha);
        busy = this.add(id, false, ax, ay, s.p, base * s.mix, view, walls, i.dt) || busy;
        if (s.from) {
          const ga = this.ghostAt.get(id);
          const gp = ga ? this.gate.ride(ga.x, ga.y, this.gp) : this.rp;
          busy = this.add(id, true, gp.x, gp.y, s.from.p, base * s.oldMix, view, walls, i.dt) || busy;
        }
      }
    } else this.room.clear();
    this.out.busy = g.busy || busy || !!this.pending;
    return this.out;
  }

  private add(id: string, ghost: boolean, ax: number, ay: number, p: Placement, a: number, view: Box, walls: readonly Box[], dt: number): boolean {
    const bx = ax + p.dx, by = ay + p.dy;
    // (one carried under a card or past the edge fades out whole and back once it stands clear: never seen cut)
    const ra = this.room.of(ghost ? id + GHOST : id, { x0: bx, y0: by, x1: bx + p.w, y1: by + p.h }, view, walls, dt);
    const alpha = a * ra;
    if (alpha > 0) this.draws.push({ id, ghost, ax, ay, bx, by, p, alpha });
    return ra > 0 && ra < 1;
  }
}

/** A name's elements in a layer: its words, its leader and the ring on what it names (the last two absent for a name with none). */
export interface CaptionParts {
  root: HTMLElement; lead: HTMLElement | null; ring: HTMLElement | null; tx: string; ringTx: string;
  /** what the printed notes last read off this name (notesAnchor) */
  notes?: string;
}

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** Draw a name (or the picture it is leaving) where the ride says, transform and opacity only. `turned`: a caption read bottom to top (the Circuit's lanes), its box the turned one. */
export function paintCaption(e: CaptionParts, d: CaptionDraw, turned = false): void {
  const { p, bx, by, ax, ay } = d;
  const tx = turned
    ? `translate3d(${r2(bx + p.w / 2 - p.h / 2)}px,${r2(by + p.h / 2 - p.w / 2)}px,0) rotate(-90deg)`
    : `translate3d(${r2(bx)}px,${r2(by)}px,0)`;
  if (tx !== e.tx) { e.root.style.transform = tx; e.tx = tx; }
  if (!d.ghost) notesAnchor(e, d);
  const op = String(Math.round(d.alpha * 1000) / 1000);
  e.root.style.opacity = op;
  on(e.root);
  if (e.ring) {
    const rt = `translate(${r2(ax)}px,${r2(ay)}px)`;
    if (rt !== e.ringTx) { e.ring.style.transform = rt; e.ringTx = rt; }
    e.ring.style.opacity = op; on(e.ring);
  }
  if (e.lead) {
    if (p.leader) {
      const gm = leaderGeom(ax, ay, { x0: bx, y0: by, x1: bx + p.w, y1: by + p.h });
      e.lead.style.transform = `translate(${r2(gm.x)}px,${r2(gm.y)}px) rotate(${gm.angle.toFixed(4)}rad) scaleX(${r2(gm.len)})`;
      e.lead.style.opacity = op; on(e.lead);
    } else off(e.lead);
  }
}

/**
 * While the printed notes take their pictures (notesNames.on), a name carries `data-anchor`: the point it names (its dot) from its box's corner, so every leader on paper ends at what the
 * name names and a name the paper moves is joined to it (figures/names-dom.ts; LabelLayer notesTags does the same for the Anatomy's stations). Every view whose captions ride here (the
 * Circuit, the Lobule, the Sinusoid) writes it the one way. Written only when it changes, and taken off when the walk ends; the app's own names are as they were.
 */
function notesAnchor(e: CaptionParts, d: CaptionDraw): void {
  const want = notesNames.on ? `${r2(d.ax - d.bx)} ${r2(d.ay - d.by)}` : '';
  if ((e.notes ?? '') === want) return;
  e.notes = want;
  if (want) e.root.setAttribute('data-anchor', want); else e.root.removeAttribute('data-anchor');
}

/** (the shown mark is written only when it changes: a frame writes transform and opacity alone) */
const on = (el: HTMLElement): void => { if (!el.hasAttribute('data-on')) el.setAttribute('data-on', ''); };
const off = (el: HTMLElement | null): void => { if (el?.hasAttribute('data-on')) el.removeAttribute('data-on'); };
/** Take a name off the screen (it is not drawn this frame). */
export function hideCaption(e: CaptionParts): void { off(e.root); off(e.lead); off(e.ring); }

/** The pictures names are leaving: a still copy of each name's elements as it stood when it began to cross over (its words, its size, its colour),
 *  drawn where the old place stands until it has faded. */
export class CaptionGhosts {
  private readonly m = new Map<string, CaptionParts>();
  private readonly host: HTMLElement;
  constructor(host: HTMLElement) { this.host = host; }
  snap(id: string, e: CaptionParts): void {
    this.drop(id);
    const copy = (el: HTMLElement | null): HTMLElement | null => {
      if (!el) return null;
      const c = el.cloneNode(true) as HTMLElement;
      c.removeAttribute('data-target'); c.removeAttribute('role'); c.removeAttribute('aria-label'); c.removeAttribute('tabindex');
      c.classList.add('lb-ghost');
      c.removeAttribute('data-on');
      this.host.appendChild(c);
      return c;
    };
    const root = copy(e.root)!, at = this.host.style;
    // (it keeps the size it was written at: the layer's may change with the placement that sends it off, room-size.ts)
    for (const k of at) if (k.startsWith('--lb-')) root.style.setProperty(k, at.getPropertyValue(k));
    this.m.set(id, { root, lead: copy(e.lead), ring: copy(e.ring), tx: '', ringTx: '' });
  }
  get(id: string): CaptionParts | undefined { return this.m.get(id); }
  /** Remove the copies not drawn this frame (their crossing is over). */
  sweep(drawn: { has(id: string): boolean }): void { for (const id of [...this.m.keys()]) if (!drawn.has(id)) this.drop(id); }
  drop(id: string): void { const g = this.m.get(id); if (!g) return; g.root.remove(); g.lead?.remove(); g.ring?.remove(); this.m.delete(id); }
  clear(): void { for (const id of [...this.m.keys()]) this.drop(id); }
}

/** Draw a frame's names: each drawn one painted, every other hidden, and the ghosts no longer drawn removed. `turned(id)`: a caption read bottom to top. */
export function paintFrame(draws: readonly CaptionDraw[], els: ReadonlyMap<string, CaptionParts>, ghosts: CaptionGhosts, turned?: (id: string) => boolean): void {
  const on = new Set<string>(), ghostOn = new Set<string>();
  for (const d of draws) {
    const e = d.ghost ? ghosts.get(d.id) : els.get(d.id);
    if (!e) continue;
    paintCaption(e, d, turned?.(d.id) ?? false);
    (d.ghost ? ghostOn : on).add(d.id);
  }
  for (const [id, e] of els) if (!on.has(id)) hideCaption(e);
  ghosts.sweep(ghostOn);
}

// ── SolveJob ──
// A label solve spread over frames. The solver (solver.ts solveSteps) ends a step after each label's try;
// this takes steps until a frame's share of time is spent and gives the answer when the last is done.
// The answer is the one `solve` gives (the same steps, run in pieces): only when it arrives changes. A frame always takes at least one step.

/** What one frame spends on a label solve before it leaves the rest to the next (the shape tracks' too, vessels/shape-track.ts: the render needs most of a frame on a phone). */
export const SOLVE_BUDGET_MS = 3;
/** What the figure's names' placements take of one frame, the page's figure and the split orbit's twin TOGETHER (LabelLayer gives each what the other left): the labels' share of a
 *  phone frame is 2 ms at most (the spike plan's budget, 10 Dec), and the layer's own drawing needs the rest. Each controller with its own 3 ms ran 6 ms and more in one frame, and the
 *  twin's was never in the "solve" lap at all. */
export const LABELS_SHARE_MS = 1.5;
let shareOverride = 0;
/** The labels' share of a frame now: LABELS_SHARE_MS, unless a debug run that no person watches (the snapshot) has asked for more (0 puts it back). */
export const labelsShareMs = (): number => shareOverride || LABELS_SHARE_MS;
/** A snapshot request lets the names' placement take what it needs in one frame (no person sees that frame: the figure is not drawn while a state is reached); 0 puts the share back. */
export const setLabelsShare = (ms: number): void => { shareOverride = Number.isFinite(ms) && ms > 0 ? ms : 0; };
/** A caption layer's share of a frame for its own solve (the lobule's and the circuit's names, which LabelLayer does not meter): SOLVE_BUDGET_MS, unless a snapshot asked for more.
 *  Their jobs ran at 3 ms a frame whatever the snapshot said, so a lobule slide's names took 380 ms of software-GPU frames to place (12 Dec 100-slide run, Lobule 2). */
export const captionsShareMs = (): number => shareOverride || SOLVE_BUDGET_MS;

export class SolveJob<T> {
  private readonly steps: Generator<void, T, void>;
  /** How many steps it took in all (the tests count them). */
  count = 0;
  /** How many frames' shares it took. */
  frames = 0;
  /** The longest one step took, ms (a step is what a frame's share cannot end inside: ?perf names it, "tags: LabelLayer solve step"). */
  worstStep = 0;
  /** A test that judges how long each step is sets this to an array: every step's length is pushed to it (null in the page, which keeps no list). */
  static trace: number[] | null = null;
  constructor(steps: Generator<void, T, void>) { this.steps = steps; }

  /** This frame's share: the answer when the job is done, null while it is not. `now` is the clock's REAL time, the share being a cost (a test gives its own). */
  run(budgetMs: number = SOLVE_BUDGET_MS, now: () => number = () => clock.nowReal()): T | null {
    const end = now() + budgetMs;
    this.frames++;
    let t0 = now();
    do {
      const r = this.steps.next();
      this.count++;
      const t1 = now();
      if (t1 - t0 > this.worstStep) this.worstStep = t1 - t0;
      SolveJob.trace?.push(t1 - t0);
      t0 = t1;
      if (r.done) return r.value;
    } while (t0 < end);
    return null;
  }
}

// Snapshot slides must solve from the final scene, independently of where the last slide left its labels.
export let placementPass = 0;
let nextPass = 0;
export function freshPlacement(): () => void {
  const pass = ++nextPass;
  placementPass = pass;
  return () => { if (placementPass === pass) placementPass = 0; };
}
