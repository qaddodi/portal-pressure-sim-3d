// The one gesture table (controls review, 2 Dec 2026, rec 1; owner's pick "Build all, in ranked order"). Before it, 18 recognisers each kept their own list of what a touch
// must leave alone (12 lists, no two alike) and their own numbers for a tap, a hold and a double tap, so a control added in one place was taken from in another: a press just
// off a slide's slider zoomed the card, a pushed page knew a range input but not a role="slider".
// Here: what kind of control an element is (one table of selectors, by job), and the numbers every recogniser reads. A recogniser asks `ownsDrag`, `isControl`, `above` or
// `keyTarget`; it never writes a selector list of its own (lint rule `touch-owner-list`) and never types a gesture number (tests/gesture-table.test.ts).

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
export const ABOVE = '[role="dialog"], [role="menu"], [aria-modal="true"], .menu, .modal, .sh-sheet, .pz-jump, .pz-black, .dk-jump, .dk-black';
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
/** How far either side of a drawn grip a press takes it (px): half the tap size, so a finger has 44 px and a mouse 24. */
export const gripReach = (pointerType: string | undefined): number => (pointerType === 'mouse' ? 12 : 22);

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
