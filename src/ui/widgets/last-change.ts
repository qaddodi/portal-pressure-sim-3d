// Rec 83 (1 Dec 2026, his "all yes", option 1: gallery and pinned cards only): the last change, kept faintly. The Pressure along the circuit card keeps the patient as they stood before
// your last change (a slider, a treatment, a preset) as the dotted earlier line Compare's Then draws (his P1), and lets it fade to nothing after a few seconds or when you make the next
// change. Compare's pinned moment wins when there is one, so there is never more than one earlier line. This file is the pure timing; widgets/live.ts feeds it the changes.

/** The earlier line's name on the card (the slide chart's own default for the state before). */
export const LAST_NAME = 'Before';
/** The line eases in and out over this, ms (the chart's own fade, profile/glide.ts FADE_MS's order). */
export const LAST_FADE_MS = 400;
/** How long the line stays after the last change, ms ("a few seconds"). */
export const LAST_HOLD_MS = 4000;
/** Changes closer together than this are one change (a slider dragged, a treatment's several settings): the line keeps the state before the first of them. */
export const LAST_BURST_MS = 700;

export interface Kept<F> {
  /** the patient before the change, as the cards printed it */
  fp: F;
  /** when it starts to ease in, ms of page time */
  from: number;
  /** when it starts to ease out */
  until: number;
  /** the last change it covers */
  touch: number;
  /** the opacity it eases out from (one let go mid-fade starts from where it was, never from full) */
  cap: number;
}
export interface LastChange<F> { cur: Kept<F> | null; old: Kept<F> | null }
export const NO_CHANGE: LastChange<never> = { cur: null, old: null };

const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** A kept line's opacity at `now`, 0 to 1. */
export function alphaOf<F>(k: Kept<F> | null, now: number): number {
  if (!k) return 0;
  return Math.min(ease((now - k.from) / LAST_FADE_MS), k.cap * (1 - ease((now - k.until) / LAST_FADE_MS)));
}

/** A change was made at `now`; `before` is the patient as the cards printed them just before it (null: nothing printed yet, nothing kept). */
export function noteChange<F>(s: LastChange<F>, now: number, before: F | null): LastChange<F> {
  const cur = s.cur;
  // (one change still going: the line keeps the state before its start and stays its few seconds from this touch)
  if (cur && now - cur.touch < LAST_BURST_MS && now < cur.until + LAST_FADE_MS) return { old: s.old, cur: { ...cur, touch: now, until: Math.max(cur.until, now + LAST_HOLD_MS) } };
  if (before == null) return settle({ cur: cur && alphaOf(cur, now) > 0 ? letGo(cur, now) : null, old: null }, now);
  // (the next change: the line shown eases out from where it stands, and the new one eases in after it, so two lines never show at once)
  const shown = cur && alphaOf(cur, now) > 0 ? cur : s.old && alphaOf(s.old, now) > 0 ? s.old : null;
  const old = shown ? letGo(shown, now) : null;
  const from = old ? now + LAST_FADE_MS : now;
  return { old, cur: { fp: before, from, until: from + LAST_FADE_MS + LAST_HOLD_MS, touch: now, cap: 1 } };
}
const letGo = <F>(k: Kept<F>, now: number): Kept<F> => ({ ...k, cap: alphaOf(k, now), until: now, from: Math.min(k.from, now - LAST_FADE_MS) });
/** Drops the lines that have eased out by `now`. */
export function settle<F>(s: LastChange<F>, now: number): LastChange<F> {
  const gone = (k: Kept<F> | null) => !k || now >= k.until + LAST_FADE_MS;
  const old = gone(s.old) ? null : s.old, cur = gone(s.cur) ? null : s.cur;
  return old === s.old && cur === s.cur ? s : { old, cur };
}
/** The line to draw now (the one easing out first, then the new one), or null. */
export function shownAt<F>(s: LastChange<F>, now: number): Kept<F> | null {
  if (s.old && now < s.old.until + LAST_FADE_MS) return s.old;
  return s.cur && now < s.cur.until + LAST_FADE_MS ? s.cur : null;
}
/** When the next thing about the lines changes after `now` (the one shown hands over, or the last eases out), or null when nothing is kept. */
export function nextAt<F>(s: LastChange<F>, now: number): number | null {
  const ends = [s.old, s.cur].filter((k): k is Kept<F> => !!k).map((k) => k.until + LAST_FADE_MS).filter((t) => t > now);
  return ends.length ? Math.min(...ends) : null;
}
