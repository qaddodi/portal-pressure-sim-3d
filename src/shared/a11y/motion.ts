// Reduce Motion, in one place (the 2D app's motion.js policy; docs/accessibility.md). With Reduce Motion nothing travels, but nothing pops either
// (owner, 15 Nov 2026: "Nothing can pop in or out"): whatever appears, disappears or changes look cross-fades, over fadeMs below, never in one frame.
// Two moves keep a short form instead of a jump, because a jump of the whole figure is harder to follow: the camera's glide and the lobule dive run
// REDUCED_MOVE_MS. The figure still follows the hand (following is not an animation). Pure: no DOM at import, so a Node test loads it.

import { D_FLIP, D_SMALL, D_SURFACE } from '../motion.ts';
/** A state change; a word, chip, row or popover; a card, sheet, menu or lens crossfade (the 2D app's D_FLIP, D_SMALL, D_SURFACE, ms: src/ui/motion.ts, the one TS copy of tokens.css). */
export { D_FLIP, D_SMALL, D_SURFACE };
/** Under Reduce Motion, how long the moves that keep a short form take (the camera's glide), ms. */
export const REDUCED_MOVE_MS = 300;

const QUERY = '(prefers-reduced-motion: reduce)';
type HasMatchMedia = { matchMedia?: (query: string) => MediaQueryList };
/** The media query's list on `w` (default: this page), or null off the browser. Take it for a `change` listener; ask the answer with reducedOn. */
export const reducedMql = (w: HasMatchMedia = globalThis): MediaQueryList | null => { try { return typeof w.matchMedia === 'function' ? w.matchMedia(QUERY) : null; } catch { return null; } };
/** Whether Reduce Motion is on in window `w`. */
export const reducedOn = (w: HasMatchMedia): boolean => !!reducedMql(w)?.matches;
let cached: { fn: unknown; mql: MediaQueryList | null } | null = null;
/** Whether Reduce Motion is on right now: the code's one read of the media query (lint rule reduced-motion-read, tests/a11y-motion.test.ts). Live. */
/** The static capture holds decorative motion still for its run (a scope's bleeding jet, a pulse that never rests): every reader of `reduced()` then takes its settled form. Off outside it. */
let captureStill = false;
export const setCaptureStill = (on: boolean): void => { captureStill = on; };
/** Whether the static capture is running: the figure then lands each state at once (organs, disease), nothing eases for the capture to wait on. */
export const captureStillOn = (): boolean => captureStill;
export const reduced = (): boolean => {
  if (captureStill) return true;
  const fn = typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia : null;
  if (!fn) return false;
  if (!cached || cached.fn !== fn) cached = { fn, mql: reducedMql() };
  return !!cached.mql?.matches;
};

/** `ms` as Reduce Motion has it for a move: the same, or at most REDUCED_MOVE_MS. (`on`: the answer to use, default reduced().) */
export const reducedMs = (ms: number, on: boolean = reduced()): number => (on ? Math.min(ms, REDUCED_MOVE_MS) : ms);
/** A fade's length as Reduce Motion has it: a fade is not motion, so it stays, between D_SMALL and D_SURFACE; never 0. Without Reduce Motion, `ms` itself. */
export const fadeMs = (ms: number, on: boolean = reduced()): number => (on ? Math.max(D_SMALL, Math.min(ms, D_SURFACE)) : ms);

/**
 * The Reduce Motion POLICY (review A8-01, 3 Dec): a caller never asks "is it reduced?" to skip a change; it asks how its kind of change runs, and always runs it.
 *   'fade'    a fade or a colour change (a lens, a theme, a chart blend): it stays a fade, between D_SMALL and D_SURFACE.
 *   'travel'  something that moves to show a change (a page push, a roll, a card's place): under Reduce Motion it does not travel (`travel` false) and
 *             cross-fades in place over the fade time instead.
 *   'resize'  a card or a row that changes height: under Reduce Motion the same reveal over D_SMALL (reduced.css: "a card's glide to a new height is a reveal, kept");
 *             `travel` false asks a caller that can reveal by a clip alone (a deck card and its plate) to clip rather than scale.
 *   'settle'  what the hand moved, let go (a sheet, a menu page, the figure's fit): it settles in its short form (REDUCED_MOVE_MS at most); following the hand is not animation.
 *   'camera'  the camera's glide: its short form, REDUCED_MOVE_MS at most.
 * `ms` is the time the caller runs with Reduce Motion off. Never 0 for a shown change: nothing pops (owner, 15 Nov 2026).
 */
export type MotionKind = 'fade' | 'travel' | 'resize' | 'settle' | 'camera';
export interface Motion { ms: number; travel: boolean }
export const motionFor = (kind: MotionKind, ms: number, on: boolean = reduced()): Motion => {
  if (!on) return { ms, travel: true };
  switch (kind) {
    case 'fade': case 'travel': return { ms: fadeMs(ms, true), travel: false };
    case 'resize': return { ms: D_SMALL, travel: false };
    default: return { ms: reducedMs(ms, true), travel: true };
  }
};

const TRAVEL_KEYS = ['transform', 'translate', 'scale', 'rotate', 'offsetDistance'] as const;
/** Web Animations keyframes as Reduce Motion has them: every travel property dropped (opacity, colour and time kept), so a WAAPI roll or glide becomes a fade in place.
 *  The CSS distance tokens never reach WAAPI keyframes, so every WAAPI travel passes through here (review A8-09). Without Reduce Motion the frames are returned as they are. */
export const stillFrames = (frames: Keyframe[], on: boolean = reduced()): Keyframe[] => {
  if (!on) return frames;
  return frames.map((f) => { const c: Keyframe = { ...f }; for (const k of TRAVEL_KEYS) delete (c as Record<string, unknown>)[k]; return c; });
};
