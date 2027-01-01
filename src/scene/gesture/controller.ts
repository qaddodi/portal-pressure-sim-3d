import { REDUCED_MOVE_MS, reducedMs } from '../../shared/a11y/motion.ts';
/** About how long Fit's turn home takes to settle at its own pace (camera/rig.ts orbitHome: under a thousandth of a radian in about 1.3 s). */
const ORBIT_HOME_SETTLE_MS = 1300;
import { ORBIT_PER_PX, dragToOrbit, wrapTurn, dragToPitch, orbitHome } from '../camera/rig.ts';
import { ORBIT_LIMIT } from '../camera/shots.ts';
import { CAM_MS_MAX, type View, carried, camMs, createGlideTracker, easeCamera, lerpView, springSlope } from './ease.ts';
import { FLICK, runFlick } from './flick.ts';
import {
  FIT_K, IDENTITY, K_MAX, K_MIN, type Pt, type Rect, anchorAt, clamp, hardPan, homePan, limitK, panFor, restingView, sameView, softK, softPan, unsoftPan, zoomAbout, reachPan } from './view.ts';
import { createWheelGlide, isPadWheel } from './wheel-glide.ts';
import { TAP_SLOP_TOUCH, TAP_SLOP_MOUSE, DOUBLE_TAP_MS, DOUBLE_TAP_PX, HOLD_MS, claimPointer, releasePointer, capturePointer, isFinger, TURN_HOME_MS as HOME_AFTER_MS } from '../../shared/gesture.ts';
import { clock } from '../../clock/frame.ts';
/** The figure's name in the gesture table's claims: a finger it zooms with (the double tap's hold-and-slide, a pinch) is no other recogniser's (07 interactions I-09). */
export const FIGURE_CLAIM = 'figure';

// The figure's gestures, on every device. Pan and zoom: zoom about the pointer,
// the soft limits and their spring-back, the rubber band past the figure, the flick, the wheel glide, the trackpad's pinch and two-finger scroll, a double click.
// What the 3D figure adds is the turn: the mouse turns it (within ±25°), and two fingers dragged together turn it; the figure follows the hand. The turn springs home by itself
// 2 s after the last finger lifts (owner, 20 Nov: HOME_AFTER_MS, critically damped), and at once on Fit, a second tap on the view pill or the 0 key (refit) and with a new shot (a slide,
// a catheter step, another view), which eases it home with the move (camera/rig.ts). Help › Touch says the same (ui/shell/HelpSheets.tsx, tests/help-touch.test.ts).
//
//   one finger drag                pan (owner, 1 Jan 2027); the figure stays where it is put, at the fit too
//   mouse drag                     turn the figure (±25°, or all the way round in free exploration; with momentum); Shift, middle button: pan
//   an Apple Pencil                is a finger everywhere (owner's ruling, I-16: ui/surface/gesture.ts isFinger)
//   two fingers                    drag together to turn and tilt (the Circuit and the sinusoid do not turn: they move); pinch to zoom
//   one finger after two           carries on as a pan (never a tap, never thrown)
//   trackpad two-finger scroll     pan        trackpad pinch (and Ctrl or ⌘ + wheel)   zoom about the pointer
//   mouse wheel                    zoom about the pointer, glided      double click   zoom in ×2 (Shift: out) about the point
//   double tap                     zoom in ×2 about the point; a finger's tap on empty space waits 0.32 s (a double tap there never highlights); on a named structure it picks at once
//   double tap or click on a name  frames that vessel or organ as a slide would (free play: the host's `frame`); on empty space the ×2 zoom
//   double tap, hold, slide        one-finger zoom about the point (down: in, up: out)
//   one finger held still ~0.4 s   lifted, asks for the menu; dragged, pans and is never thrown
//   tap                            pick a vessel, an organ or the belly's fluid
// Touches that start at the screen's edge are the system's (back swipe, home bar). Cards and the wallet are page elements above the canvas, so a gesture that
// starts on one never reaches this controller: the figure and the cards never fight over a finger.
// In a talk (`guided`) the screen is the slide's (owner, 4 Dec: "No control of screen in slides", after "when I double tap I'm able to zoom in slides"; it replaces
// camera audit F3 of 3 Dec, which let pinch, the wheel, the trackpad and a double tap look closer): the figure is held exactly as a held camera is (`still`), so a
// tap still lands (at once, as no double tap waits), a held finger asks for the figure's menu, and nothing turns, pans or zooms it. Free play keeps every gesture.

export interface GestureEnv {
  /** Page time, for the hand's own samples (speeds, double taps, the wheel's run). */
  now(): number;
  /** The glides' time line, the one stall rule's (clock.motionAt): `ask` callbacks get this time, so a stalled frame pauses a glide where it stood (19 Dec review A-1). Absent: `now`. */
  motionNow?(): number;
  /** Runs `cb(now)` on the clock's next frame; returns an id for cancel. Everything that glides asks through this, never requestAnimationFrame. */
  ask(cb: (now: number) => void): number;
  cancel(id: number): void;
  timer(fn: () => void, ms: number): number;
  clearTimer(id: number): void;
  reduceMotion(): boolean;
  viewport(): { w: number; h: number };
  /** The camera is held (a dive waiting for its parts; in a talk, the chase or the split orbit): a tap still lands, but nothing turns, pans or zooms the figure. Absent: never locked. */
  locked?(): boolean;
  /** A talk: the screen is the slide's. The figure is held as `locked` holds it: a tap lands, a held finger asks for the menu, and no drag, pinch, wheel,
   *  trackpad, double tap or zoom key moves it (owner, 4 Dec). Absent: false. */
  guided?(): boolean;
  /** The split orbit's pair of figures in a talk (owner, 7 Dec, mock D): while it answers, a one-finger or mouse drag on the figure turns the pair by hand although
   *  the talk holds the figure (a tap, a held finger's menu, pinch, wheel and double tap stay as they were: held). `begin(x)` when the drag has moved past a tap,
   *  `move(dx)` with its travel since the press, `end()` on lift. Absent or null: held as before. */
  turnPair?(): PairTurn | null;
}

/** The hand's turn of the split orbit's pair (GestureEnv.turnPair). */
export interface PairTurn { begin(x: number): void; move(dx: number): void; end(): void }

export interface GestureHost {
  hand(): Readonly<View>;
  /** Puts the hand's view on the figure (zoom k, pan x y) and asks for a frame. */
  setHand(v: View): void;
  /** The hand takes the camera: a shot's own return of the hand to the fit stops where it is. */
  holdHand(): void;
  /** The middle of the free room (canvas px). */
  centre(): Pt;
  /** The figure's rectangle on screen in the shot's own framing (hand at the fit). */
  fitRect(): Rect;
  orbit(): number;
  /** The least zoom the hand may rest at for the view now (absent: K_MIN). The sinusoid keeps its own vessel framed: never under its fit (Mohammad, 20 Nov 2026: "i shouldn't be able to zoom this much in sinusoid; spring me back"). */
  kMin?(): number;
  /** The most zoom the hand may rest at (absent: K_MAX): in the body and Circuit it is 6 x the figure's fit (measured on the whole plate, not the shot now up: scene/gesture/view.ts zoomLimits). */
  kMax?(): number;
  /** The hand view that frames the WHOLE figure (the body, the whole Circuit map) in this room, or null when the shot already is that or the view has no whole to return to. A zoomed-out view rests there. */
  home?(): Readonly<View> | null;
  /** Whether Fit toggles between the shot's framing and the whole figure (the Circuit: Fit's second press) rather than always going to the shot's framing. */
  fitToggles?(): boolean;
  /** A pan let go outside the allowed area glides back to the middle of the view (the sinusoid), not just to its edge. */
  recentre?(): boolean;
  /** Returns whether the orbit changed. */
  setOrbit(rad: number): boolean;
  /** Whether the viewer may tilt up and down here (body and lobule, not in a talk), within the limits in shots.ts. Absent: only the turn. */
  free?(): boolean;
  /** The body's wider turn (all the way round): the turn's momentum is not braked at 25° there. Absent: never. */
  wide?(): boolean;
  orbitPitch?(): number;
  setOrbitPitch?(rad: number): boolean;
  /** Whether this view turns at all; where it does not, two fingers move it. Absent: it turns. */
  turns?(): boolean;
  /** The turn stays where the viewer left it: no spring home after 2 s, no soft stop (the inspector's free turn, `?inspect`). Absent: false. */
  holdTurn?(): boolean;
  /** A tap on the figure at canvas point (x, y); `touch` when a finger made it (a finger's reach is wider). */
  tap(x: number, y: number, touch?: boolean): void;
  /** What is selected now (a vessel or an organ: the host's own token), and a way to put it back (a double click's first click selected one). */
  picked(): unknown;
  setPicked(sel: unknown): void;
  /** Right click, or a long press that lifts without moving (a finger's `touch`): the figure's menu for what is there. */
  context(x: number, y: number, touch?: boolean): void;
  /** Whether a tap at (x, y) lands on a named vessel or organ the host would pick (free play). A finger's tap there picks at once (no 0.32 s wait); a second tap frames it and keeps
   *  the card, or, off any name, puts the pick back and zooms (the mouse's double click, I-10). Absent: every finger tap waits for a possible second one. */
  named?(x: number, y: number, touch: boolean): boolean;
  /** A double tap or double click (zoom in) at (x, y): the host frames the named vessel or organ there as a slide would and answers true,
   *  or answers false and the ×2 zoom about the point runs. Absent: always the zoom. */
  frame?(x: number, y: number, touch: boolean): boolean;
  /** Fit after a frame: the host goes back to the shot the frame left (true), or it has none to go back to (false: Fit brings the hand home to the shot as usual). */
  unframe?(): boolean;
}

export { TAP_SLOP_TOUCH, TAP_SLOP_MOUSE, DOUBLE_TAP_MS, DOUBLE_TAP_PX, HOLD_MS };
/** One-finger zoom after a double tap (Google Maps): the zoom's log per pixel of slide; sliding down zooms in, up zooms out. */
export const DZOOM_PER_PX = 0.007;
/** A touch that starts this close to the screen's edge is the system's. */
export const isSystemEdge = (e: { pointerType: string; clientX: number; clientY: number }, vp: { w: number; h: number }): boolean =>
  e.pointerType === 'touch' && (e.clientY > vp.h - 34 || e.clientX < 12 || e.clientX > vp.w - 12);

type Drag =
  // (`held`: the finger held still first, lifted without moving it asks for the menu)
  // (`still`: the turn is held (a talk or a held camera): the drag only tells a tap from a move, it turns nothing)
  | { type: 'rotate'; x: number; y: number; orbit0: number; pitch0?: number; moved: boolean; trail: number[]; touch: boolean; held?: boolean; still?: boolean; pair?: PairTurn }
  // (`after`: the finger left from two, never a tap; `spin`: the speed those two let go with)
  | { type: 'pan'; x: number; y: number; v0: View; moved: boolean; trail: number[]; noFling: boolean; touch: boolean; held?: boolean; after?: boolean; spin?: number; at?: number }
  // (`a0`, `b0`: where the two fingers began, so the travel they share turns the figure; `turn`: that travel once past a tap's)
  | { type: 'pinch'; pa: [number, number]; pb: [number, number]; a0: [number, number]; b0: [number, number]; d0: number; k0: number; anchor: Pt
    orbit0: number; pitch0?: number; turn: { x: number; y: number } | null; trail: number[] }
  | { type: 'dzoom'; m: Pt; y0: number; k0: number; anchor: Pt; moved: boolean; prev: unknown; at: boolean }
  | { type: 'ignore' };

export interface Gestures {
  /** Whether a hand is on the figure or a gesture's momentum is running. */
  readonly active: boolean;
  /** A button took over (Fit, a zoom button, a new shot): stop what the hand started, and ignore the trackpad's momentum still arriving. */
  handsOff(): void;
  /** A guided step (a slide, a catheter step) is about to bring the turn home with the camera: stop the turn's own momentum and return so they do not fight it. */
  turnOff(): void;
  /** Glide the hand's view home to the shot's own framing. */
  refit(): void;
  /** A zoom button: zoom about the middle of the room by `factor` (1.4), gliding. */
  zoomStep(factor: number): boolean;
  /** Glide the hand's view to `to`. */
  animateTo(to: View, ms?: number): void;
  /** A hand that is not on this screen (the iPhone remote), in a talk too: turns by canvas px and zooms by `k`. False where the camera is held. */
  farHand(dx: number, dy: number, k: number): boolean;
  /** The phone's two fingers: zoom by `k` about (x, y), then slide by (dx, dy), at any zoom but never out of reach. */
  farPinch(x: number, y: number, dx: number, dy: number, k: number): boolean;
  /** The camera is held: no far hand moves it now. */
  held(): boolean;
  dispose(): void;
}

export interface GestureTarget {
  addEventListener(type: string, fn: (e: never) => void, opts?: unknown): void;
  removeEventListener(type: string, fn: (e: never) => void, opts?: unknown): void;
  setPointerCapture?(id: number): void;
}

export function createGestures(el: GestureTarget, host: GestureHost, env: GestureEnv, win: GestureTarget = el): Gestures {
  /** The figure is held: a held camera (a dive waiting, the chase, the split orbit) or a talk, whose screen is the slide's (owner, 4 Dec). One gate for every gesture below. */
  const still = (): boolean => !!env.locked?.() || !!env.guided?.();
  const pointers = new Map<number, [number, number]>();
  let drag: Drag | null = null;
  let fit: Rect | null = null;       // the figure's rectangle, read once per gesture and held
  let wheelKind: 'pad' | 'wheel' | null = null, wheelAt = -1e9, wheelMute = false, settleT = 0;
  const hand = createGlideTracker();
  let handAge = 80;
  const handSample = (age: number) => { hand.sample(host.hand(), env.now()); handAge = age; };
  let lastTap: { t: number; x: number; y: number; sel: unknown; at: boolean } | null = null;   // at: this finger tap picked at once (a named structure)
  let animId = 0, cancelFlick: (() => void) | null = null, flicking = false, orbitId = 0;
  const touchesDown = new Set<number>();
  let menuAt: { x: number; y: number; t: number } | null = null;   // where a right press just opened the menu
  let holdT = 0, tapT = 0;   // tapT: a finger's tap waits out the double-tap window before it picks
  const holdClear = () => { if (holdT) env.clearTimer(holdT); holdT = 0; };
  const offs: (() => void)[] = [];
  const on = (t: GestureTarget, type: string, fn: unknown, opts?: unknown) => {
    t.addEventListener(type, fn as (e: never) => void, opts);
    offs.push(() => t.removeEventListener(type, fn as (e: never) => void, opts));
  };

  const stage = () => { const v = env.viewport(); return { w: v.w, h: v.h }; };
  const fitRect = (): Rect => (fit ??= host.fitRect());
  const homeOf = () => host.home?.() ?? null;
  // (a finger placed the view: it keeps its pan at the fit; the mouse and trackpad, and the sinusoid, come home as before)
  let byFinger = false;
  const keep = () => byFinger && !host.recentre?.();
  const hardOf = (v: View, out?: View) => hardPan(v, fitRect(), host.centre(), out, homeOf(), keep());
  const soft = (v: View, out?: View) => softPan(v, fitRect(), host.centre(), stage(), out, homeOf(), keep());
  const unsoft = (v: View, out?: View) => unsoftPan(v, fitRect(), host.centre(), stage(), out, homeOf(), keep());
  const turns = () => host.turns?.() !== false;
  const motionNow = () => env.motionNow?.() ?? env.now();
  const gestureOn = () => !!drag || flicking || env.now() - wheelAt < 250;

  // ── the glide of the hand's view to a place (the spring-back, a double click, Fit): animateVT ────────────────────────
  let animGoal: View | null = null;   // where the glide now running is going (Fit judges from there, so a second press toggles as expected)
  function stopAnim() { if (animId) env.cancel(animId); animId = 0; }
  function animateTo(to: View, ms?: number, v0 = hand.take(env.now(), handAge)): void {
    stopAnim();
    const from = { ...host.hand() };
    animGoal = { ...to };
    if (sameView(from, to)) { host.setHand({ ...to }); return; }
    const full = ms ?? camMs(from, to, env.viewport().w, CAM_MS_MAX);
    if (full <= 0) { host.setHand({ ...to }); return; }
    // (Reduce Motion: the camera's short form, as the rig's glide has it (a11y/motion.ts motionFor('camera'), REDUCED_MOVE_MS), never a jump: one answer for one kind of move, review A8-01)
    const reduce = env.reduceMotion(), dur = reduce ? reducedMs(full, true) : full;
    const c0 = reduce ? 0 : springSlope(v0, from, to, env.viewport().w, dur);
    const t0 = motionNow(), cur: View = { k: 1, x: 0, y: 0 };
    const step = (now: number) => {
      animId = 0;
      const raw = clamp((now - t0) / dur, 0, 1);
      host.setHand(lerpView(from, to, carried(easeCamera(raw), raw, c0), cur));
      if (raw < 1) animId = env.ask(step);
      else { host.setHand({ ...to }); fit = null; }
    };
    animId = env.ask(step);
  }
  const animZoomAt = (x: number, y: number, factor: number, goal: View | null = animId && animGoal ? { ...animGoal } : null) => {
    // pressed again while a glide runs: the step stacks on where that glide is going (zoom reads vtTarget), so two quick presses are two steps, not one restarted from where the first has got to
    const v = goal ?? host.hand(), c = host.centre();
    const k = limitK(v.k * factor, kMin(), kMax()), f = k / v.k;
    const to = zoomAbout(v, f, { x, y }, c);
    // the last step out lands on the whole figure, centred, never short of it or past it
    animateTo(k <= FIT_K ? { k, ...homePan(k, homeOf()) } : hardOf(to), undefined, null);
  };


  // ── the spring-back: back inside the limits, never lost ────────────────────────────────────────────────────────────────────────
  const kMin = () => host.kMin?.() ?? K_MIN;
  const kMax = () => host.kMax?.() ?? K_MAX;
  let springAsk = 0;
  const springBack = () => { springAsk ||= env.ask(springRead); };
  function springRead() {
    springAsk = 0;
    if (drag || flicking || wheelGlide.active) { if (wheelGlide.active) settleSoon(60); return; }
    const v0 = hand.take(env.now(), handAge);
    const to = restingView(host.hand(), fitRect(), host.centre(), kMin(), !!host.recentre?.(), kMax(), homeOf(), keep());
    if (!sameView(to, host.hand())) animateTo(to, undefined, v0);
  }
  const settleSoon = (ms = 220) => { env.clearTimer(settleT); settleT = env.timer(springBack, ms); };

  // ── a flick: a pan let go at speed ───────────────────────────────────────────────────────────────────────────────────────────
  function stopFlick() { cancelFlick?.(); cancelFlick = null; flicking = false; }
  function fling(vx: number, vy: number) {
    if (env.reduceMotion() || Math.hypot(vx, vy) < FLICK.minSpeed) { springBack(); return; }
    const v = host.hand(), k = v.k, h0 = hardOf(v);
    // let go past the bounds: nothing to carry, it eases home from where it is
    if (Math.abs(v.x - h0.x) > 0.5 || Math.abs(v.y - h0.y) > 0.5) { springBack(); return; }
    flicking = true;
    cancelFlick = runFlick({
      x: v.x, y: v.y, vx, vy,
      hard: (x, y) => { const h = hardOf({ k, x, y }); return [h.x, h.y]; },
      apply: (x, y) => host.setHand({ k, x, y }),
      done: () => { flicking = false; cancelFlick = null; springBack(); },
      ask: env.ask, cancel: env.cancel, now: motionNow,
    });
  }

  // ── the turn's momentum: decays like the flick, stops at the ±25° limit ─────────────────────────────────────────────────────
  function stopOrbitMomentum() { if (orbitId) env.cancel(orbitId); orbitId = 0; }
  function orbitMomentum(v: number) {   // v: rad per ms
    if (env.reduceMotion() || Math.abs(v) < 0.0004) return;
    let last = motionNow();
    const step = (now: number) => {
      orbitId = 0;
      const dt = Math.min(clock.hitchCap(34), now - last); last = now;
      v *= Math.pow(FLICK.decay, dt);
      const o = host.orbit() + v * dt;
      host.setOrbit(o);
      if (!host.holdTurn?.() && !host.wide?.() && Math.abs(o) >= ORBIT_LIMIT) v *= Math.pow(FLICK.brake, dt / 16);
      if (Math.abs(v) > 0.00006) orbitId = env.ask(step);
    };
    orbitId = env.ask(step);
  }

  // ── the turn's return: only Fit (refit) brings a turn home, critically damped; a free drag leaves the figure at the angle the viewer chose ──
  let homeId = 0;
  function stopOrbitHome() { if (homeId) env.cancel(homeId); homeId = 0; }
  function orbitToShot() {
    stopOrbitHome();
    if (host.holdTurn?.()) return;   // (the inspector holds the turn: only its own Reset brings it home)
    const o0 = wrapTurn(host.orbit()), p0 = host.orbitPitch?.() ?? 0;
    if (o0 === 0 && p0 === 0) return;
    // (Reduce Motion: the same critically damped return in the camera's short form (it settles in REDUCED_MOVE_MS, not about 1.3 s), never a jump: review A8-01)
    const pace = env.reduceMotion() ? ORBIT_HOME_SETTLE_MS / REDUCED_MOVE_MS : 1;
    const t0 = motionNow();
    let last = o0, lastP = p0;
    const step = (now: number) => {
      homeId = 0;
      if (host.orbit() !== last || (host.orbitPitch?.() ?? 0) !== lastP) return;   // something else moved the turn (a new shot eases it home itself): not ours to carry on
      const o = orbitHome(o0, (now - t0) * pace), p = orbitHome(p0, (now - t0) * pace);
      if (Math.abs(o) < 1e-4 && Math.abs(p) < 1e-4) { host.setOrbit(0); host.setOrbitPitch?.(0); return; }
      host.setOrbit(o); host.setOrbitPitch?.(p); last = host.orbit(); lastP = host.orbitPitch?.() ?? 0;
      homeId = env.ask(step);
    };
    homeId = env.ask(step);
  }

  // ── the turn comes home by itself (owner, 20 Nov): 2 s after the last finger lifts (and any spin has stopped) the tilt and turn spring back, critically damped (orbitToShot: no overshoot); a new touch restarts the wait
  let homeTimer = 0;
  function homeLater() {
    if (host.holdTurn?.()) return;
    if (homeTimer) env.clearTimer(homeTimer);
    homeTimer = env.timer(() => { homeTimer = 0; if (drag || orbitId) homeLater(); else orbitToShot(); }, HOME_AFTER_MS);
  }
  function homeCancel() { if (homeTimer) env.clearTimer(homeTimer); homeTimer = 0; stopOrbitHome(); }

  // ── wheel, trackpad ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const wheelGlide = createWheelGlide({
    ask: env.ask, cancel: env.cancel,
    apply: (d, x, y) => { zoomBy(Math.exp(d), x, y, false); handSample(300); },
  });
  function zoomBy(factor: number, x: number, y: number, stretch: boolean) {
    const v = host.hand();
    let k = v.k * factor;
    k = stretch ? softK(k, kMin(), kMax()) : clamp(k, kMin(), kMax());
    host.setHand(zoomAbout(v, k / v.k, { x, y }, host.centre()));
  }
  const wheelPx = (ev: WheelEv, d: number) => d * (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? env.viewport().h : 1);
  function handsOff() {
    if (env.now() - wheelAt < 250) wheelMute = true;
    stopFlick(); stopAnim(); stopOrbitMomentum(); wheelGlide.cancel(); env.clearTimer(settleT); fit = null;
  }
  interface WheelEv { deltaMode: number; deltaX: number; deltaY: number; wheelDeltaY?: number | null; ctrlKey: boolean; metaKey: boolean; clientX: number; clientY: number; preventDefault(): void }
  const onWheel = (ev: WheelEv) => {
    ev.preventDefault();
    if (still()) return;
    byFinger = false;
    const now = env.now();
    if (wheelMute) { if (now - wheelAt < 250) { wheelAt = now; return; } wheelMute = false; }
    host.holdHand(); stopAnim(); stopFlick(); stopOrbitMomentum();
    const dx = wheelPx(ev, ev.deltaX), dy = wheelPx(ev, ev.deltaY);
    const at = { x: ev.clientX, y: ev.clientY };
    if (ev.ctrlKey || ev.metaKey) {
      // a trackpad pinch (a wheel event with ctrlKey), or Ctrl/⌘ + wheel: zoom about the pointer, direct; the limits stretch and it springs back
      if (now - wheelAt > 250) { fit = null; wheelKind = null; hand.begin(); }
      wheelAt = now;
      zoomBy(Math.exp(-clamp(dy, -50, 50) * 0.01), at.x, at.y, true); handSample(300); settleSoon();
      return;
    }
    if (now - wheelAt > 250) { fit = null; hand.begin(); wheelKind = isPadWheel(ev) ? 'pad' : 'wheel'; }
    wheelAt = now;
    if (wheelKind === 'wheel') {
      const step = -clamp(dy, -120, 120) * 0.0015;
      if (env.reduceMotion()) zoomBy(Math.exp(step), at.x, at.y, false);
      else {
        // a notch glides about 100 ms and carries the speed of the one before; the zoom it asks for stays inside the limits counting what the glide still owes
        const k = host.hand().k, owed = wheelGlide.left(), kTo = clamp(k * Math.exp(owed + step), kMin(), kMax());
        wheelGlide.push(Math.log(kTo / k) - owed, at.x, at.y, motionNow());
      }
      settleSoon();
      return;
    }
    // a trackpad's two-finger scroll pans: the figure follows the fingers, on the rubber band
    const u0 = unsoft(host.hand());
    host.setHand(soft({ k: u0.k, x: u0.x - dx, y: u0.y - dy }));
    handSample(300); settleSoon();
  };
  on(el, 'wheel', onWheel, { passive: false });

  // Safari on a Mac can report a trackpad pinch as gesture events instead of Ctrl + wheel, and an iPhone or iPad sends them alongside the touches the figure
  // already follows. The page never zooms: a pinch with no Ctrl + wheel of its own is passed on as one; while a finger is down the touches alone move the figure.
  let gScale = 1, gWheel = false;
  const onGesture = (type: string) => (e: { preventDefault(): void; scale?: number; clientX?: number; clientY?: number; target?: { dispatchEvent?(e: unknown): void; isConnected?: boolean } }) => {
    e.preventDefault();
    if (type === 'start') { gScale = 1; gWheel = false; return; }
    if (type !== 'change') return;
    const r = (e.scale ?? 1) / gScale, x = e.clientX ?? 0, y = e.clientY ?? 0;
    gScale = e.scale ?? 1;
    if (!(r > 0) || r === 1 || touchesDown.size) return;
    env.ask(() => { if (!gWheel && !touchesDown.size) onWheel({ deltaMode: 0, deltaX: 0, deltaY: -Math.log(r) / 0.01, ctrlKey: true, metaKey: false, clientX: x, clientY: y, preventDefault() {} }); });
  };
  const gs = onGesture('start'), gc = onGesture('change'), ge = onGesture('end');
  on(el, 'gesturestart', gs, { passive: false });
  on(el, 'gesturechange', gc, { passive: false });
  on(el, 'gestureend', ge, { passive: false });
  const sawCtrlWheel = (e: { isTrusted?: boolean; ctrlKey: boolean }) => { if (e.isTrusted && e.ctrlKey) gWheel = true; };
  on(el, 'wheel', sawCtrlWheel, { capture: true, passive: true });
  const touchDown = (e: { pointerType: string; pointerId: number }) => { if (isFinger(e.pointerType)) touchesDown.add(e.pointerId); };
  const touchUp = (e: { pointerId: number }) => { touchesDown.delete(e.pointerId); };
  on(win, 'pointerdown', touchDown, { capture: true, passive: true });
  on(win, 'pointerup', touchUp, { capture: true, passive: true });
  on(win, 'pointercancel', touchUp, { capture: true, passive: true });

  // ── touch and mouse ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  interface PtrEv { pointerId: number; pointerType: string; isPrimary: boolean; button: number; shiftKey: boolean; ctrlKey?: boolean; clientX: number; clientY: number; preventDefault?(): void }
  const trail = (x: number, y: number): number[] => [env.now(), x, y];
  type Pan = Extract<Drag, { type: 'pan' }>;
  const startPan = (x: number, y: number, touch: boolean, moved = false, noFling = false): Pan => ({ type: 'pan', x, y, v0: { ...host.hand() }, moved, trail: trail(x, y), noFling, touch });
  function startPinch(): Drag {
    const [a, b] = [...pointers.values()] as [[number, number], [number, number]];
    const m = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
    return {
      type: 'pinch', pa: a, pb: b, a0: [a[0], a[1]], b0: [b[0], b[1]], d0: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])), k0: host.hand().k,
      anchor: anchorAt(m, host.hand(), host.centre()), orbit0: host.orbit(), pitch0: host.free?.() ? host.orbitPitch?.() ?? 0 : undefined, turn: null, trail: [],
    };
  }
  /** What two fingers' travel has in common along one axis: nothing when they part or close. */
  const shared = (p: number, q: number): number => (p * q > 0 ? Math.sign(p) * Math.min(Math.abs(p), Math.abs(q)) : 0);
  const turnBy = (o0: number, dx: number) => host.setOrbit(dragToOrbit(o0, dx));
  const stillDrag = (ev: PtrEv): Drag => ({
    type: 'rotate', x: ev.clientX, y: ev.clientY, orbit0: host.orbit(), moved: false, trail: trail(ev.clientX, ev.clientY), touch: isFinger(ev.pointerType), still: true,
  });
  const onDown = (ev: PtrEv) => {
    homeCancel();
    if (isSystemEdge(ev, env.viewport())) return;
    if (ev.isPrimary) { for (const id of pointers.keys()) releasePointer(id, FIGURE_CLAIM); pointers.clear(); }
    pointers.set(ev.pointerId, [ev.clientX, ev.clientY]);
    byFinger = isFinger(ev.pointerType);
    fit = null;
    host.holdHand(); stopAnim(); stopFlick(); stopOrbitMomentum(); stopOrbitHome(); wheelGlide.cancel(); hand.begin(); env.clearTimer(settleT);
    capturePointer(el as GestureTarget, ev.pointerId);
    // The context menu is the pick's: a right press, a trackpad's two-finger click, and a Mac's Control-click (a left press with Control,
    // which Mac browsers also send as a context menu). It opens on the press itself, so a browser that is slow to send the contextmenu
    // event, or never sends it, cannot leave a right click doing nothing; the event that follows only keeps the browser's own menu away.
    if (ev.button === 2 || (ev.button === 0 && ev.ctrlKey && !isFinger(ev.pointerType))) {
      drag = { type: 'ignore' };
      menuAt = { x: ev.clientX, y: ev.clientY, t: env.now() };
      host.context(ev.clientX, ev.clientY, false);
      return;
    }
    if (still()) { if (pointers.size < 2) drag = stillDrag(ev);
      else if (drag && drag.type === 'rotate') drag.moved = true;
      // (a talk: the touch is a tap or nothing; held still it asks for the figure's menu, which holds Copy and Save figure)
      if (isFinger(ev.pointerType) && pointers.size === 1) {
        holdT = env.timer(() => { holdT = 0; if (drag && drag.type === 'rotate' && !drag.moved && pointers.size === 1) drag.held = true; }, HOLD_MS);
      }
      return;
    }
    holdClear();
    if (pointers.size >= 2) { if (pointers.size === 2) { for (const id of pointers.keys()) claimPointer(id, FIGURE_CLAIM); drag = startPinch(); } return; }
    const touch = isFinger(ev.pointerType);
    // a finger that comes down again right after a tap, close to it: the double tap's second touch. Held and slid up or down it zooms about that point; lifted without sliding it is an ordinary tap
    if (touch && lastTap && env.now() - lastTap.t < DOUBLE_TAP_MS && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < DOUBLE_TAP_PX) {
      const m = { x: ev.clientX, y: ev.clientY };
      if (tapT) { env.clearTimer(tapT); tapT = 0; }   // the first tap never picks: the viewer is zooming
      claimPointer(ev.pointerId, FIGURE_CLAIM);   // (the slide's dock and swipe leave this finger alone: in a talk the zoom moved the data card too)
      drag = { type: 'dzoom', m, y0: ev.clientY, k0: host.hand().k, anchor: anchorAt(m, host.hand(), host.centre()), moved: false, prev: lastTap.sel, at: lastTap.at };
      return;
    }
    if (ev.shiftKey || ev.button === 1) { drag = startPan(ev.clientX, ev.clientY, touch); return; }
    if (touch) {
      drag = startPan(ev.clientX, ev.clientY, true);
      holdT = env.timer(() => {
        holdT = 0;
        if (!still() && pointers.size === 1 && drag?.type === 'pan' && !drag.moved) drag.held = true;
      }, HOLD_MS);
      return;
    }
    drag = {
      type: 'rotate', x: ev.clientX, y: ev.clientY, orbit0: host.orbit(), pitch0: host.free?.() ? host.orbitPitch?.() ?? 0 : undefined,
      moved: false, trail: trail(ev.clientX, ev.clientY), touch,
    };
  };
  const pushTrail = (tr: number[], x: number, y: number) => {
    const now = env.now();
    tr.push(now, x, y);
    while (tr.length > 6 && now - tr[0]! > 90) tr.splice(0, 3);
  };
  const onMove = (ev: PtrEv) => {
    const pt = pointers.get(ev.pointerId);
    if (!pt || !drag || drag.type === 'ignore') return;
    pt[0] = ev.clientX; pt[1] = ev.clientY;
    if (still()) {
      // (nothing moves, but a touch that travelled is not a tap; with the split orbit's pair up, that travel turns the pair: PairTurn)
      if (drag.type === 'rotate' && !drag.moved && Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y) > (drag.touch ? TAP_SLOP_TOUCH : TAP_SLOP_MOUSE)) {
        drag.moved = true;
        const pair = pointers.size < 2 ? env.turnPair?.() ?? null : null;
        if (pair) { drag.pair = pair; pair.begin(drag.x); }
      }
      if (drag.type === 'rotate' && drag.pair) drag.pair.move(ev.clientX - drag.x);
      return;
    }
    if (drag.type === 'dzoom') {
      const dy = ev.clientY - drag.y0;
      if (!drag.moved) {
        if (Math.abs(dy) + Math.abs(ev.clientX - drag.m.x) <= TAP_SLOP_TOUCH) return;
        drag.moved = true; lastTap = null;
        drag.y0 = ev.clientY;
        return;
      }
      const k = softK(drag.k0 * Math.exp((ev.clientY - drag.y0) * DZOOM_PER_PX), kMin(), kMax()), p = panFor(drag.m, drag.anchor, k, host.centre());
      host.setHand({ k, x: p.x, y: p.y }); handSample(80);
      return;
    }
    if (drag.type === 'pinch') {
      if (pointers.size !== 2) return;
      const a = drag.pa, b = drag.pb;
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
      // the travel the fingers share turns the figure; the rest of their midpoint's move, and the spread, place and zoom it
      const common = turns();
      const sx = common ? shared(a[0] - drag.a0[0], b[0] - drag.b0[0]) : 0, sy = common ? shared(a[1] - drag.a0[1], b[1] - drag.b0[1]) : 0;
      const k = softK((drag.k0 * d) / drag.d0, kMin(), kMax()), p = panFor({ x: m.x - sx, y: m.y - sy }, drag.anchor, k, host.centre());
      host.setHand({ k, x: p.x, y: p.y }); handSample(80);
      // (the turn starts where that travel left a tap's circle, however far one event carried it)
      const far = Math.hypot(sx, sy);
      if (!drag.turn && far > TAP_SLOP_TOUCH) drag.turn = { x: (sx * TAP_SLOP_TOUCH) / far, y: (sy * TAP_SLOP_TOUCH) / far };
      if (drag.turn) {
        turnBy(drag.orbit0, sx - drag.turn.x);
        if (drag.pitch0 != null) host.setOrbitPitch?.(dragToPitch(drag.pitch0, sy - drag.turn.y));
        pushTrail(drag.trail, sx, sy);
      }
      return;
    }
    const slop = drag.touch ? TAP_SLOP_TOUCH : TAP_SLOP_MOUSE;
    if (drag.type === 'rotate' && drag.still) { if (!drag.moved && Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y) > slop) drag.moved = true; return; }
    if (drag.type === 'rotate') {
      const dx = ev.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) + Math.abs(ev.clientY - drag.y) > slop) { drag.moved = true; drag.x = ev.clientX; drag.y = ev.clientY; }
      else if (drag.moved) { turnBy(drag.orbit0, dx); if (drag.pitch0 != null) host.setOrbitPitch?.(dragToPitch(drag.pitch0, ev.clientY - drag.y)); pushTrail(drag.trail, ev.clientX, ev.clientY); }
      return;
    }
    // pan (a finger that held still first is placing the figure: it is never thrown)
    if (!drag.moved && Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y) > slop) {
      drag.moved = true; drag.noFling ||= !!drag.held; drag.x = ev.clientX; drag.y = ev.clientY; drag.v0 = { ...host.hand() };
    }
    if (drag.moved) {
      host.setHand(soft({ k: host.hand().k, x: drag.v0.x + (ev.clientX - drag.x), y: drag.v0.y + (ev.clientY - drag.y) }));
      handSample(80); pushTrail(drag.trail, ev.clientX, ev.clientY);
    }
  };
  const onUp = (ev: PtrEv & { type: string }) => {
    if (!pointers.delete(ev.pointerId)) return;
    releasePointer(ev.pointerId, FIGURE_CLAIM);
    holdClear();
    if (!pointers.size) homeLater();
    const d = drag;
    if (!d) return;
    if (d.type === 'ignore') { if (!pointers.size) { drag = null; springBack(); } return; }
    if (d.type === 'dzoom') {
      drag = null;
      // (the first tap picked at once, as it landed on a name: the slide-zoom is not a pick, so what it picked is put back;
      // a lifted second tap frames that name and keeps the card, else it puts the pick back and zooms)
      if (d.moved) { if (d.at) host.setPicked(d.prev); springBack(); }
      else if (ev.type === 'pointerup') {
        lastTap = null;
        if (!host.frame?.(ev.clientX, ev.clientY, true)) { if (d.at) host.setPicked(d.prev); animZoomAt(ev.clientX, ev.clientY, 2); }
      }
      return;
    }
    if (d.type === 'pinch') {
      // one finger stays down: it carries on as a pan past a tap's travel (never as a tap, never thrown on release). The turn's throw waits for that finger
      const rest = [...pointers.values()][0];
      const tr = d.trail, tb = tr.length - 3, dt = tb >= 0 ? tr[tb]! - tr[0]! : 0;
      const spin = d.turn && ev.type === 'pointerup' && tb >= 6 && dt >= 30 && env.now() - tr[tb]! < 50 ? (-(tr[tb + 1]! - tr[1]!) / dt) * ORBIT_PER_PX : 0;
      drag = rest && pointers.size === 1 ? { ...startPan(rest[0], rest[1], true, false, true), after: true, spin, at: env.now() }
        : pointers.size >= 2 ? startPinch() : null;
      if (!drag) springBack();
      return;
    }
    drag = null;
    const tr = d.trail, tb = tr.length - 3, dt = tb >= 0 ? tr[tb]! - tr[0]! : 0;
    const flickable = d.moved && !(d.type === 'pan' && d.noFling) && tb >= 6 && dt >= 30 && env.now() - tr[tb]! < 50;
    if (d.type === 'rotate') {
      // a finger that held still and lifts without having moved asks for the menu (never a pick, and the figure stays exactly where it was)
      if (d.pair) d.pair.end();
      if (!d.moved) { if (ev.type === 'pointerup') { if (d.held) host.context(ev.clientX, ev.clientY, true); else tap(ev); } return; }
      if (flickable && !d.still) orbitMomentum((-(tr[tb + 1]! - tr[1]!) / dt) * ORBIT_PER_PX);   // pixels per ms to radians per ms, the same sign as the drag
      return;
    }
    // (both of the two have lifted: the turn they threw runs on; a finger that went on to pan, or stayed, ends it)
    if (d.after && !d.moved && d.spin && env.now() - d.at! < 150) orbitMomentum(d.spin);
    if (!d.moved) {
      // (a finger that held still and lifts asks for the menu: never a pick, and the figure stays where it was)
      if (ev.type === 'pointerup' && !d.after) { if (d.held) host.context(ev.clientX, ev.clientY, true); else tap(ev); }
      else if (d.after) springBack();
      return;
    }
    if (flickable) {
      const vx = (tr[tb + 1]! - tr[1]!) / dt, vy = (tr[tb + 2]! - tr[2]!) / dt, sp = Math.hypot(vx, vy), cap = Math.min(1, 2 / (sp || 1));
      fling(vx * cap, vy * cap);
    } else springBack();
  };
  function tap(ev: PtrEv) {
    const now = env.now();
    // the second click of a double click zooms (and puts back whatever the first click picked); never by touch, where the first tap picks and a second would fight it
    if (!still() && !isFinger(ev.pointerType) && lastTap && now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < DOUBLE_TAP_PX) {
      const prev = lastTap.sel;
      lastTap = null;
      // a double click on a named vessel or organ frames it and keeps the card the first click opened (it is that vessel's): no open, close, open flash (I-10). Anywhere else
      // (or with Shift) it is the zoom, and the first click's pick is put back
      if (!ev.shiftKey && host.frame?.(ev.clientX, ev.clientY, false)) return;
      host.setPicked(prev);
      if (ev.shiftKey) animZoomAt(ev.clientX, ev.clientY, 1 / 2); else animZoomAt(ev.clientX, ev.clientY, 2);
      return;
    }
    const finger = isFinger(ev.pointerType);
    const at = finger && !still() && !!host.named?.(ev.clientX, ev.clientY, true);
    lastTap = { t: now, x: ev.clientX, y: ev.clientY, sel: host.picked(), at };
    // a finger's tap on a named structure picks at once (INT-04, owner 16 Dec): a second tap frames it and keeps the card, as a double click does
    if (at) { host.tap(ev.clientX, ev.clientY, true); return; }
    if (finger && !still()) {
      // a finger's tap waits for a possible second tap (a double tap zooms and never highlights, not even for a moment); then it picks as before
      const x = ev.clientX, y = ev.clientY;
      if (tapT) env.clearTimer(tapT);
      tapT = env.timer(() => { tapT = 0; host.tap(x, y, true); }, DOUBLE_TAP_MS);
      return;
    }
    host.tap(ev.clientX, ev.clientY, isFinger(ev.pointerType));
  }
  const onContext = (ev: PtrEv) => {
    ev.preventDefault?.();
    if (isFinger(ev.pointerType)) return;
    // (the press that began this context menu has opened it already: the same place, in the last second)
    const m = menuAt;
    menuAt = null;
    if (m && env.now() - m.t < 1000 && Math.hypot(ev.clientX - m.x, ev.clientY - m.y) < 6) return;
    host.context(ev.clientX, ev.clientY, false);
  };
  on(el, 'pointerdown', onDown);
  on(el, 'pointermove', onMove);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) on(el, t, onUp);
  on(el, 'contextmenu', onContext);
  // iOS opens its selection loupe and callout on a double tap and hold, and a pointer event's preventDefault does not stop it: the touch itself is the figure's, so it is not given to the browser
  on(el, 'touchstart', (e: { cancelable?: boolean; preventDefault(): void }) => { if (e.cancelable !== false) e.preventDefault(); }, { passive: false });

  return {
    get active() { return gestureOn() || wheelGlide.active || !!animId || !!orbitId || !!homeId; },
    handsOff,
    turnOff() { stopOrbitMomentum(); homeCancel(); },
    refit() {
      // Fit on the Circuit toggles (stage-fit.js: "Fit's second press toggles the circuit between its map and its close-up"): from the shot's framing (a slide's close-up of the map) to the whole map,
      // and from the whole map back. Judged from where a glide in progress is going. Everywhere else, and when the shot already is the whole map, Fit goes to the shot's framing.
      // (after a double tap framed a vessel, the host goes back to the shot it left, and the hand comes home with it: Fit is the whole figure again, I-11)
      if (host.unframe?.()) { handsOff(); fit = null; animateTo({ ...IDENTITY }, undefined, null); orbitToShot(); return; }
      const whole = host.fitToggles?.() ? homeOf() : null, at = animId && animGoal ? animGoal : { ...host.hand() };
      handsOff(); fit = null;
      const toWhole = !!whole && sameView(at, IDENTITY);
      animateTo(toWhole ? { ...whole! } : { ...IDENTITY }, undefined, null); orbitToShot();
    },
    animateTo(to, ms) { handsOff(); animateTo(to, ms, null); },
    held() { return !!env.locked?.(); },
    farHand(dx, dy, k) {
      if (env.locked?.()) return false;
      homeCancel(); handsOff(); host.holdHand();
      if (k !== 1) { const c = host.centre(); zoomBy(k, c.x, c.y, false); }
      // (no spring home after: the turn stays where it was put until the talk moves)
      if (!dx && !dy) return true;
      if (turns()) { turnBy(host.orbit(), dx); if (host.free?.()) host.setOrbitPitch?.(dragToPitch(host.orbitPitch?.() ?? 0, dy)); }
      else { const v = host.hand(); host.setHand(reachPan({ k: v.k, x: v.x + dx, y: v.y + dy }, fitRect(), host.centre())); }
      return true;
    },
    farPinch(x, y, dx, dy, k) {
      if (env.locked?.()) return false;
      homeCancel(); handsOff(); host.holdHand();
      if (k !== 1) zoomBy(k, x, y, false);
      const v = host.hand();
      host.setHand(reachPan({ k: v.k, x: v.x + dx, y: v.y + dy }, fitRect(), host.centre()));
      return true;
    },
    zoomStep(factor) { if (still()) return false; const goal = animId && animGoal ? { ...animGoal } : null; handsOff(); const c = host.centre(); animZoomAt(c.x, c.y, factor, goal); return true; },
    dispose() {
      handsOff(); stopOrbitHome(); holdClear(); if (tapT) env.clearTimer(tapT); tapT = 0;
      for (const off of offs) off();
      offs.length = 0;
    },
  };
}

