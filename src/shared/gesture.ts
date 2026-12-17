// The one gesture table (controls review, 2 Dec 2026, rec 1; owner's pick "Build all, in ranked order"). Before it, 18 recognisers each kept their own list of what a touch
// must leave alone (12 lists, no two alike) and their own numbers for a tap, a hold and a double tap, so a control added in one place was taken from in another: a press just
// off a slide's slider zoomed the card, a pushed page knew a range input but not a role="slider".
// Here: what kind of control an element is (one table of selectors, by job), and the numbers every recogniser reads. A recogniser asks `ownsDrag`, `isControl`, `above` or
// `keyTarget`; it never writes a selector list of its own (lint rule `touch-owner-list`) and never types a gesture number (tests/gesture-table.test.ts).

import { useCallback, useRef } from 'react';

// ── what an element is ──

/** Typed into: a field, a list, a text box, editable text. (A range input is a drag, below; a checkbox or a radio is a press.) */
export const TYPES = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="range"]), select, textarea, [contenteditable=""], [contenteditable="true"]';
/** Moved along a track: the arrows are theirs too. */
export const RANGES = 'input[type="range"], [role="slider"], [role="separator"]';
/** Takes a drag of its own: a range, the slider's box, the stent editor's figure, a strip a finger moves along (`data-scrub`), or anything that says so (`data-own`). */
export const DRAGS = `${RANGES}, .range-wrap, .stent-editor, [data-scrub], [data-own]`;
/** Everything a touch that starts on it stays with: typed into, or dragged. */
export const OWNS_DRAG = `${TYPES}, ${DRAGS}`;
/** Pressed: a link, a button, a tab, a switch, a choice. */
export const PRESSES = 'a[href], button, label, summary, [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"]';
/** The parts of a control that are not themselves the input (a slider's row: its name and value are the slider's, never the card's). */
export const PARTS = '.sl-row';
/** Any control: what a tap on "an empty part" of a card must not be. */
export const CONTROLS = `${PRESSES}, ${OWNS_DRAG}, ${PARTS}`;
/** Surfaces that stand over the slide and the figure: a gesture that starts on one is never the slide's, the dock's or the laser's. */
export const ABOVE = '[role="dialog"], [role="menu"], [aria-modal="true"], .menu, .modal, .sh-sheet, .pz-jump, .pz-black';
/** Keeps the arrow keys: a field, a range, and the lists and groups that move a choice with them. */
export const ARROW_KEYS = `${OWNS_DRAG}, [role="menu"], [role="menuitem"], [role="listbox"], [role="option"], [role="radiogroup"], [role="tablist"], [role="spinbutton"]`;
/** Text a person may select and paste into (global.css's own list: tests/ui-no-select.test.ts keeps the two equal). */
export const SELECTABLE = 'input, textarea, [contenteditable=""], [contenteditable="true"], .selectable';
/** What Tab reaches inside a dialog (the focus trap). */
export const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Closest { closest?(sel: string): unknown }
const near = (t: Closest | null | undefined, sel: string): boolean => !!t?.closest?.(sel);

/** A touch that starts here belongs to the control under it (a field, a slider, a strip): no sheet, page, tab or slide takes it. */
export const ownsDrag = (t: Closest | null | undefined): boolean => near(t, OWNS_DRAG);
/** Under a control of any kind (a press lands on it, it is not empty space). */
export const isControl = (t: Closest | null | undefined): boolean => near(t, CONTROLS);
/** On a surface standing over the slide and the figure. */
export const above = (t: Closest | null | undefined): boolean => near(t, ABOVE);

export type KeyTarget = 'page' | 'text' | 'range' | 'switch' | 'button' | 'figure';
/** Which keys the focused element keeps (keys/keymap.ts decides from it): a range its arrows, a field every key, a switch its arrows, Space and Enter. */
export function keyTarget(t: Closest | null | undefined): KeyTarget {
  if (!t?.closest) return 'page';
  if (near(t, RANGES)) return 'range';
  if (near(t, TYPES)) return 'text';
  if (near(t, '[role="switch"], [role="checkbox"]')) return 'switch';
  if (near(t, PRESSES)) return 'button';
  if (near(t, 'canvas')) return 'figure';
  return 'page';
}

// ── the numbers ──

/** How far a finger moves before a touch stops being a tap and its direction is decided (px); a mouse is steadier. */
export const TAP_SLOP_TOUCH = 8, TAP_SLOP_MOUSE = 4;
export const tapSlop = (pointerType: string | undefined): number => (pointerType === 'mouse' ? TAP_SLOP_MOUSE : TAP_SLOP_TOUCH);
/** A tap is over within this (ms); longer is a press that read something (the Chart's crosshair), not a tap. */
export const TAP_MAX_MS = 500;
/** Press and hold (ms): the figure's turn-and-tilt (owner, 25 Nov), a reading's link, Play's speed menu, the laser. */
export const HOLD_MS = 380;
/** A second tap this soon (ms) and this near (px) is a double tap. */
export const DOUBLE_TAP_MS = 320, DOUBLE_TAP_PX = 30;
/** After a drag lets go, the click the browser sends with the lift is not a tap (ms). */
export const CLICK_SWALLOW_MS = 400;
/** How far a finger moves before a swipe's axis is decided (px). */
export const AXIS_AT = TAP_SLOP_TOUCH;

/** One axis rule (07 interactions I-17, 3 Dec): which way a finger that has moved (dx, dy) is going. Null until it has moved AXIS_AT px; then sideways ('x') when it has gone at
 *  least as far across as up or down, else vertical ('y'). Every recogniser that splits a finger between a sideways and a vertical job asks this, so every angle has exactly
 *  one owner: before it, the sheet pull gave up anything past 45° and the tab swipe anything under 1.2:1 (about 40°), and a drag between was nobody's. */
export function axisFrom(dx: number, dy: number, at: number = AXIS_AT): 'x' | 'y' | null {
  if (Math.hypot(dx, dy) < at) return null;
  return Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
}

// ── who has a finger (07 interactions I-09, 3 Dec) ──
// One claim per pointer: a recogniser that takes a finger for a job no other may share (the figure's double-tap zoom and its pinch) claims it here; the others (the dock's swipe,
// the slide's sideways swipe) leave a claimed finger alone. Before it each judged a finger alone, so in a talk on a phone the double-tap-hold-slide zoom also moved the data card.
const claims = new Map<number, string>();
/** `owner` takes the finger `id` for the rest of its touch. */
export function claimPointer(id: number, owner: string): void { claims.set(id, owner); }
/** Who has claimed the finger, if anyone. */
export const claimedBy = (id: number): string | undefined => claims.get(id);
/** The finger is let go (by its owner, or by anyone when `owner` is left out). */
export function releasePointer(id: number, owner?: string): void { if (owner == null || claims.get(id) === owner) claims.delete(id); }

// ── the numbers of each swipe's commit (07 interactions I-30, 3 Dec: every gesture number lives here, with its reason) ──

/** The toast goes away on a drag down this far or sideways this far (px) (shell/Toast.tsx). */
export const TOAST_DOWN_PX = 18, TOAST_SIDE_PX = 40;
/** The wallet's swap (wallet/wallet-machine.ts): a swipe up or down this far (px), or this fast (px/ms) once past SWAP_FAST_MIN_PX, and twice as far up or down as across. */
export const SWAP_MIN_PX = 36, SWAP_FAST_PX_PER_MS = 0.45, SWAP_FAST_MIN_PX = 16, SWAP_AXIS_RATIO = 2;
/** A slide's sideways swipe lets go (cards/rail.ts commitOf): past this (px), this many times as far across as up or down, carried on by its speed over this (ms) to rest at least
 *  this far (px); a flick back the way it came this fast (px/ms) cancels it. */
export const COMMIT_MIN_PX = 14, COMMIT_AXIS_RATIO = 1.5, COMMIT_LOOKAHEAD_MS = 140, COMMIT_REST_PX = 72, COMMIT_BACK_PX_PER_MS = 0.6;
/** A mouse's sideways swipe on the figure in a talk (deck/presenter-machine.ts swipeMove): this many times as far across as up or down, and this far (px), or past
 *  MOUSE_SWIPE_FAST_PX this fast (px/ms). */
export const MOUSE_SWIPE_AXIS_RATIO = 1.6, MOUSE_SWIPE_FAR_PX = 56, MOUSE_SWIPE_FAST_PX = 24, MOUSE_SWIPE_FAST_PX_PER_MS = 0.5;
/** A trackpad's two-finger swipe (deck/wheel-swipe.ts): the fingers' travel (px) before its way is read, the ratio that decides it early, the travel that decides it late, the
 *  sideways travel that moves a slide, and the quiet (ms) that ends a gesture. */
export const WHEEL_DECIDE_PX = 10, WHEEL_AXIS_RATIO = 1.5, WHEEL_LATE_PX = 80, WHEEL_X = 80, WHEEL_QUIET = 250;
/** A pushed page's swipe back (surface/page-push.ts) must go this many times as far to the right as up or down (a page scrolls under it otherwise). */
export const PAGE_BACK_AXIS_RATIO = 1.2;

// ── the keys of a control that moves along a track ──

/** What a key does to a slider, a strip or a bar the arrows move (the keys a slider is expected to have: tests/gesture-table.test.ts). `step` moves by one step, `page` by ten,
 *  `grow` (Shift with an arrow) widens or narrows a window by one step, `start` and `end` go to the ends. Null: not a key of the track's. */
export type TrackKey = { kind: 'step' | 'page' | 'grow' | 'start' | 'end'; by: 1 | -1 } | null;
export function trackKey(key: string, shift = false): TrackKey {
  const by = key === 'ArrowRight' || key === 'ArrowUp' ? 1 : key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : 0;
  if (by) return { kind: shift ? 'grow' : 'step', by };
  if (key === 'PageUp' || key === 'PageDown') return { kind: 'page', by: key === 'PageUp' ? 1 : -1 };
  if (key === 'Home') return { kind: 'start', by: -1 };
  if (key === 'End') return { kind: 'end', by: 1 };
  return null;
}
/** Shift with an arrow moves a slider this many steps (a track key's `grow` on a slider). */
export const GROW_STEPS = 10;
/** A slider's − and + (tap its value, owner's pick A, 2 Dec 2026) fold back into the track after this long untouched (ms). */
export const STEPPER_IDLE_MS = 4000;
/** How far either side of a drawn grip a press takes it (px): half the tap size (--hit), so a finger has 44 px and a mouse 36 (4 Dec UI review K-17). */
export const gripReach = (pointerType: string | undefined): number => (pointerType === 'mouse' ? 18 : 22);

/** Where a finger at `x` puts a slider (07 interactions I-05, 3 Dec: the whole 44 px row is the slider's to press, docs/approved/sliders.md): the browser places the dot's
 *  centre from half the thumb's width (`thumb`, the CSS --tw) to the far end less half of it, so a finger maps back the same way, on a step and inside the range. */
export function valueAtX(x: number, left: number, width: number, thumb: number, r: Range): number {
  const run = Math.max(1, width - thumb), f = Math.min(1, Math.max(0, (x - left - thumb / 2) / run));
  return snap(r.min + f * (r.max - r.min), r);
}
/** Where a slider's dot is drawn for `v` (the centre, in the same px as `left`). */
export const dotAtValue = (v: number, left: number, width: number, thumb: number, r: Range): number =>
  left + thumb / 2 + Math.max(0, width - thumb) * Math.min(1, Math.max(0, (v - r.min) / (r.max - r.min || 1)));
/** A finger that lands within `reach` (gripReach) of the dot takes the dot where it is, so nothing jumps by the few px it missed the centre: the offset the drag keeps.
 *  Landing further away it jumps the dot to the finger (offset 0), then follows. */
export const grabOffset = (x: number, dot: number, reach: number): number => (Math.abs(x - dot) <= reach ? x - dot : 0);

/** A slider's values (controls review C2): where a key or a step of − and + takes it, always on a step and inside the range (controls/SliderRow.tsx). */
export interface Range { min: number; max: number; step: number }
/** A value on the range's steps, inside it (the step's own decimals, so 0.1 + 0.2 reads 0.3). */
export function snap(v: number, { min, max, step }: Range): number {
  const n = step > 0 ? Math.round((v - min) / step) * step + min : v;
  const dp = step > 0 ? (String(step).split('.')[1] ?? '').length : 6;
  return Math.min(max, Math.max(min, +n.toFixed(dp)));
}
/** Where a key takes a slider (the gesture table's track keys: an arrow a step, Shift with an arrow GROW_STEPS, Page a tenth, Home and End the ends), or null. */
export function keyValue(key: string, shift: boolean, v: number, r: Range): number | null {
  const k = trackKey(key, shift);
  if (!k) return null;
  if (k.kind === 'start') return r.min;
  if (k.kind === 'end') return r.max;
  const by = k.kind === 'step' ? r.step : k.kind === 'grow' ? r.step * GROW_STEPS : Math.max(r.step, (r.max - r.min) / 10);
  return snap(v + k.by * by, r);
}

// The one press-and-drag of a track (controls review C3, 2 Dec 2026): the Chart's plot and its strip, the case bar and the Tests divider. Before it each wrote its own
// capture and its own end, and they drifted: the plot read a cancelled touch (iOS taking the gesture back) as a tap and pinned a day or zoomed; the strip and the
// plot followed any finger, so a second finger's let-go ended the first one's drag; none but the divider heard a lost capture, so a drag could stay held. Here a
// track holds the pointers it took (one, or two where it pinches), captures each, hears only them, and ends each exactly once: `done` is true for a let-go and false
// for a cancel or a lost capture, which never counts as a tap or a commit. The keys are the gesture table's track keys (surface/gesture.ts trackKey).
// A JSX track (`role="slider"` or `role="separator"`) takes its press and its keys from here and from nowhere else (lint rule `track-through-scrub`).
// It lives with the gesture table so the first load parses no file more for it.

export interface ScrubHands {
  /** A press on the track (a mouse's main button, a finger, a pen). Return false to leave it alone (it is not this track's). */
  down(e: PointerEvent): boolean | void;
  /** A held pointer moved. */
  move?(e: PointerEvent): void;
  /** A held pointer is let go: `done` is false when the browser cancelled it or the capture was lost (never a tap, never a commit). */
  up?(e: PointerEvent, done: boolean): void;
  /** A pointer over the track with nothing held (a mouse's hover). */
  hover?(e: PointerEvent): void;
  /** A key on the focused track, with its track key (null for any other key). Return true when the track used it: the page's own use of it is held back. */
  key?(e: KeyboardEvent, k: TrackKey): boolean | void;
}
export interface ScrubOpts {
  /** How many pointers the track holds at once: 1, or 2 where two fingers pinch (the Chart's plot). */
  fingers?: 1 | 2;
}

/** Takes a pointer for `el` so its moves and its lift come to `el` wherever the finger goes (07 interactions INT-07: nine recognisers each wrote this, with and without the guard).
 *  A pointer that is gone already (a lifted finger, a synthetic event) is not an error: its lift or cancel still comes.
 *  The only place `setPointerCapture` is called (lint `pointer-capture-through-gesture`). */
export function capturePointer(el: { setPointerCapture?(id: number): void } | null | undefined, id: number): void {
  try { el?.setPointerCapture?.(id); } catch { /* (the pointer is gone: its up or cancel still comes) */ }
}
/** Gives a pointer back (`capturePointer`'s pair); nothing held is not an error. */
export function uncapturePointer(el: { releasePointerCapture?(id: number): void } | null | undefined, id: number): void {
  try { el?.releasePointerCapture?.(id); } catch { /* (no capture held) */ }
}

/** When a track's drag last let go (the event's time stamp, ms), for the click that lift sends. */
let trackDragEnd = -1e9;
/** Whether a click at `at` (its event's time stamp) is the one a track's drag let go with: it is not a tap, on the track or on whatever the card behind it is. */
export const clickAfterTrackDrag = (at: number): boolean => at >= trackDragEnd && at - trackDragEnd < CLICK_SWALLOW_MS;
/** Wires a track; returns the remover. `hands` is read at each event, so a component's latest handlers answer. */
export function scrub(el: HTMLElement, hands: () => ScrubHands, opts: ScrubOpts = {}): () => void {
  const held = new Set<number>(), most = opts.fingers ?? 1, from = new Map<number, [number, number]>();
  const down = (e: PointerEvent) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || held.has(e.pointerId) || held.size >= most) return;
    if (hands().down(e) === false) return;
    held.add(e.pointerId);
    from.set(e.pointerId, [e.clientX, e.clientY]);
    capturePointer(el, e.pointerId);
  };
  const move = (e: PointerEvent) => { if (held.has(e.pointerId)) hands().move?.(e); else if (!held.size) hands().hover?.(e); };
  const end = (done: boolean) => (e: PointerEvent) => {
    if (!held.delete(e.pointerId)) return;   // (a lost capture after the let-go, or a pointer that was never this track's)
    // a drag that went past a tap's slop leaves a click behind that is not a tap (a card reads it as a tap on its empty part: 07 interactions I-18)
    const at = from.get(e.pointerId);
    from.delete(e.pointerId);
    if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > tapSlop(e.pointerType)) trackDragEnd = e.timeStamp;
    hands().up?.(e, done);
  };
  const up = end(true), cancel = end(false);
  const key = (e: KeyboardEvent) => { if (hands().key?.(e, trackKey(e.key, e.shiftKey))) e.preventDefault(); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('lostpointercapture', cancel);
  el.addEventListener('keydown', key);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', cancel);
    el.removeEventListener('lostpointercapture', cancel);
    el.removeEventListener('keydown', key);
  };
}

/** The track's ref for a component: wires `scrub` to the element while it is mounted, with the latest handlers. `also` is another ref the element needs (a box measure). */
export function useScrub<T extends HTMLElement>(hands: ScrubHands, opts: ScrubOpts = {}, also?: (el: T | null) => void): (el: T | null) => void {
  const h = useRef(hands), off = useRef<(() => void) | null>(null), fingers = opts.fingers;
  h.current = hands;
  return useCallback((el: T | null) => {
    off.current?.(); off.current = null;
    if (el) off.current = scrub(el, () => h.current, { fingers });
    also?.(el);
  }, [also, fingers]);
}

// ── what a pointer is (07-interactions I-16, owner's ruling: the Apple Pencil acts as a finger everywhere) ──
/** A finger or an Apple Pencil: the figure pans under it, a hold is the laser in a talk, a swipe is a swipe, the dock follows it. Only a mouse (and a trackpad, which is a mouse) is not. */
export const isFinger = (pointerType: string | undefined): boolean => pointerType === 'touch' || pointerType === 'pen';
/** The figure's turn springs home this long after the last finger lifts (owner, 20 Nov; scene/gesture/controller.ts). Help › Touch reads it. */
export const TURN_HOME_MS = 2000;
/** A two-finger pinch on the Chart: the spread (at any angle) is read from this floor, so two fingers that come down close together cannot zoom 3x in one move (07-interactions I-13). */
export const PINCH_FLOOR_PX = 40;
/** The most one pinch event may zoom by (each way): a jumpy sample is spread over the next events, never a jump. */
export const PINCH_STEP_MAX = 1.25;
/** The zoom one pinch event asks for, from the spread before (`d0`) and now (`d`), floored and capped. Pure. */
export const pinchStep = (d0: number, d: number): number => Math.min(PINCH_STEP_MAX, Math.max(1 / PINCH_STEP_MAX, Math.max(PINCH_FLOOR_PX, d) / Math.max(PINCH_FLOOR_PX, d0)));
/** How long a mouse's double-click may take (the system's own is about 500 ms): the Chart's zoom from one is one move, and starts from before its first click. */
export const DOUBLE_CLICK_MS = 600;
