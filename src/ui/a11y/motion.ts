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
export const reduced = (): boolean => {
  const fn = typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia : null;
  if (!fn) return false;
  if (!cached || cached.fn !== fn) cached = { fn, mql: reducedMql() };
  return !!cached.mql?.matches;
};

/** `ms` as Reduce Motion has it for a move: the same, or at most REDUCED_MOVE_MS. (`on`: the answer to use, default reduced().) */
export const reducedMs = (ms: number, on: boolean = reduced()): number => (on ? Math.min(ms, REDUCED_MOVE_MS) : ms);
/** A fade's length as Reduce Motion has it: a fade is not motion, so it stays, between D_SMALL and D_SURFACE; never 0. Without Reduce Motion, `ms` itself. */
export const fadeMs = (ms: number, on: boolean = reduced()): number => (on ? Math.max(D_SMALL, Math.min(ms, D_SURFACE)) : ms);
