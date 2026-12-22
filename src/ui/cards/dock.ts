// The data card's dock, (presenter.js dockTouch / dockTo, GRIP 34): on a phone or an upright iPad with both cards up, the instrument card follows a finger that pushes it up
// until only its edge (its handle) shows at the top, and follows a finger that pulls down anywhere to bring it back. Let go, it goes where it was heading: a quick flick (over 0.5 px/ms, just before
// letting go) decides by its direction, else how far it got (past half). `lvl` is how far it is docked: 0 open, 1 closed. The card stays up the whole time (it is only slid away by a CSS `translate`,
// and its words fade as it goes: dockShows), so a drag brings it back from where it is; written per frame on the one clock, transform-class properties and opacity only.

import { clock as theClock, type Clock, type FrameInfo, type Hold, DOM } from '../../clock/frame.ts';
import { easeArrive } from '../../clock/tween.ts';
import { GRIP } from '../layout/card-rules.ts';
import { D_SMALL, D_SURFACE } from '../../shared/motion.ts';

// (one sheet family, the owner's pick on the 19 Dec motion mock: opens in D_SURFACE, docks in D_SMALL; the arrive curve stays, it carries a finger on)
export const DOCK_MS = D_SMALL, OPEN_MS = D_SURFACE, FLICK = 0.5;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** How far the card travels to its closed place: its whole height but the edge (GRIP px) that stays showing. */
export const closedPx = (h: number): number => Math.max(0, h - GRIP);
/** A card at the foot that closes downward, `gap` px above the screen's foot: its travel, negative (the dock's travel is up when positive). */
export const downPx = (h: number, gap: number): number => -Math.max(0, h + gap - GRIP);
/** How much of the card's words show at a level (dockShows: whole until it is two thirds shut, then gone by the time it is). */
export const shows = (lvl: number): number => clamp((1 - lvl) / 0.35, 0, 1);
/** The card's translate at a level. */
export const translateAt = (lvl: number, px: number): string => `0 ${(-lvl * px).toFixed(2)}px`;
/** Where a let-go goes: closed (1) or open (0). `v` is the finger's speed in px/ms (up is negative). */
export function settleOf(lvl: number, v: number): 0 | 1 {
  if (Math.abs(v) > FLICK) return v < 0 ? 1 : 0;
  return lvl > 0.5 ? 1 : 0;
}

interface Styled { style: { setProperty(n: string, v: string, p?: string): void; removeProperty(n: string): unknown } }
interface Run { from: number; to: number; elapsed: number; ms: number; done: () => void; fade: boolean }
/** Reduce Motion: the card cross-fades instead of sliding (HUMANIZED-DESIGN.md section 2: 240-420 ms, nothing appears or vanishes in one frame). Out at its place, in at the new one. */
export const FADE_MS = D_SMALL;
/** The card's opacity part way through a Reduce Motion cross-fade (`p` 0..1): 1 to 0 over the first half, 0 to 1 over the second. */
export const fadeAt = (p: number): number => (p < 0.5 ? 1 - p * 2 : (p - 0.5) * 2);

export function createDock(clock: Clock = theClock) {
  let pos: Styled | null = null, inner: Styled | null = null, also: Styled[] = [], px = 0, lvl = 0, run: Run | null = null, hold: Hold | null = null, off: (() => void) | null = null;
  /** Told when a glide sets off (where it goes, how long it takes): the figure's camera sets off on the same clock (presenter-zoom.js dockTo: `layout()` then `reframe(ms)` as the glide starts). */
  let onGlide: ((to: 0 | 1, ms: number) => void) | null = null;
  let fadeOp: number | null = null;   // (the card's opacity while a Reduce Motion cross-fade runs; null otherwise)
  const paint = () => {
    if (!pos) return;
    if (fadeOp !== null) { pos.style.setProperty('opacity', fadeOp.toFixed(3)); for (const a of also) a.style.setProperty('opacity', fadeOp.toFixed(3)); }
    pos.style.setProperty('transition', 'none', 'important');
    pos.style.setProperty('translate', translateAt(lvl, px));
    for (const a of also) { a.style.setProperty('transition', 'none', 'important'); a.style.setProperty('translate', translateAt(lvl, px)); }   // (a phone on its side: the whole card column moves as one)
    if (inner) { inner.style.setProperty('transition', 'none', 'important'); inner.style.setProperty('opacity', shows(lvl).toFixed(3)); }
  };
  const rest = () => {   // (at the open place nothing is left written: the card is as the layout has it)
    if (!pos) return;
    pos.style.removeProperty('transition'); pos.style.removeProperty('translate'); pos.style.removeProperty('opacity');
    for (const a of also) { a.style.removeProperty('transition'); a.style.removeProperty('translate'); a.style.removeProperty('opacity'); }
    if (inner) { inner.style.removeProperty('transition'); inner.style.removeProperty('opacity'); }
  };
  const clearFade = () => { fadeOp = null; pos?.style.removeProperty('opacity'); for (const a of also) a.style.removeProperty('opacity'); };
  const stop = () => { hold?.release(); hold = null; off?.(); off = null; };
  function step(f: FrameInfo) {
    const r = run;
    if (!r) return;
    r.elapsed += f.motionDt;
    const p = Math.min(1, r.elapsed / r.ms);
    if (r.fade) { lvl = p < 0.5 ? r.from : r.to; fadeOp = p >= 1 ? null : fadeAt(p); if (fadeOp === null) clearFade(); }   // (the card jumps only while it is fully faded out)
    else lvl = r.from + (r.to - r.from) * easeArrive(p);
    paint();
    if (p >= 1) { run = null; stop(); land(r.to); r.done(); }
  }
  // (landed: open leaves nothing written; closed leaves the card where it is, as the layout then has it, until the layout says so)
  const land = (to: number) => { lvl = to; if (to === 0) rest(); else paint(); };
  return {
    get lvl() { return lvl; },
    get running() { return !!run; },
    /** Takes a card in hand at a level (a run in progress is taken from where it is). */
    begin(els: { pos: Styled; inner: Styled | null; also?: Styled[] }, closed: number, at: number) {
      if (run) { run = null; stop(); }
      if (fadeOp !== null) clearFade();
      pos = els.pos; inner = els.inner; also = els.also ?? []; px = closed; lvl = clamp(at, 0, 1);
      paint();
    },
    /** The finger has moved `dy` px since the drag began (down positive). */
    move(dy: number, lvl0: number) { if (!pos || !px) return; lvl = clamp(lvl0 - dy / px, 0, 1); paint(); },   // (toward `px` shuts it: up where positive)
    /** Glides to 0 or 1, then `done`. Under Reduce Motion it cross-fades out and back in at the new place (FADE_MS) instead of sliding. */
    glide(to: 0 | 1, ms: number, done: () => void, reduce = false) {
      if (!pos) { done(); return; }
      if (run) { run = null; stop(); }
      if (fadeOp !== null) clearFade();
      if (ms <= 0 || lvl === to) { land(to); done(); return; }
      run = { from: lvl, to, elapsed: 0, ms: reduce ? FADE_MS : ms, done, fade: reduce };
      if (!reduce) onGlide?.(to, ms);   // (under Reduce Motion the figure reframes once the card has landed, as before: no camera glide)
      if (!off) off = clock.on('tween', step, 25, { name: 'dock' });
      if (!hold) hold = clock.hold('card-dock', DOM);
    },
    set onGlide(fn: ((to: 0 | 1, ms: number) => void) | null) { onGlide = fn; },
    /** Lets go of the card (its layout took over). */
    release() { if (run) { run = null; stop(); } if (fadeOp !== null) clearFade(); pos = null; inner = null; also = []; },
  };
}

export const dock = createDock();
