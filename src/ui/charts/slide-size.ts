// A slide chart's words on a lecture-room screen: larger, unless the larger ones would leave out a word or a value the laptop's size shows (Mohammad, 23 Dec 2026;
// docs/approved/type.md). Axis ticks may thin: a tick is not a reading.
import type { ChartCtx } from './Chart.tsx';
import type { ChartType } from './type.ts';
import type { Frame } from './scene.ts';

/** The words a frame prints, however they are wrapped, and its bold numbers. */
function said(f: Frame): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of f.shapes) if (s.k === 'text' && (s.alpha ?? 1) > 0) for (const w of s.s.split(/\s+/)) {
    if (/\p{L}/u.test(w) || (/\d/.test(w) && (s.weight ?? 400) >= 600)) m.set(w, (m.get(w) ?? 0) + 1);
  }
  return m;
}
export function wordsLost(was: Frame, now: Frame): number {
  const b = said(now);
  let n = 0;
  for (const [w, k] of said(was)) n += Math.max(0, k - (b.get(w) ?? 0));
  return n;
}

/** The size a slide's chart is drawn at. `small`: the laptop's, where the screen's is larger.
 *  It keeps the smaller for as long as `at` (its box) stands, so its words never change size as its numbers move. */
export class SlideSize {
  private held = '';
  now: ChartType | null = null;
  build(build: (c: ChartCtx) => Frame, c: ChartCtx, small: ChartType, at: string): Frame {
    const lap = { ...c, type: small };
    this.now = small;
    if (small.sm >= c.type.sm || this.held === at) return build(lap);
    // (the size that is drawn is built last: a family may keep the context it was built with)
    const was = build(lap), frame = build(c);
    if (wordsLost(was, frame)) { this.held = at; return build(lap); }
    this.now = c.type;
    return frame;
  }
}
