// The one Half rule the sheet tests ask (4 Dec 2026 bug hunt S1, S2, S3): Half stops at least WANT_CLEAR under Full (Mohammad, 4 Dec: "Half stops 100 px under Full"), except where a Tests
// pane's least alone needs more (his pick, 4 Dec: "Nothing scrolls, smaller gap"); then Half is that least, never past FULL_CLEAR under Full. liftedBy is that least (0 where there is none).
import { NEEDS, resolveNeed } from '../src/ui/tests/pane-need.ts';
import { wantCap, halfCap, HEAD_H } from '../src/ui/tests/place.ts';
import type { PaneId } from '../src/ui/tests/panes.ts';

export function liftedBy(w: number, h: number, half: number, R: number): number {
  let most = 0;
  for (const pane of Object.keys(NEEDS) as PaneId[]) for (const organ of ['liver', 'spleen'] as const) {
    const r = resolveNeed(pane, { w, h, organ }, half, R, HEAD_H);
    if (r.leastH > wantCap(half, R)) most = Math.max(most, r.leastH);
  }
  // (held FULL_CLEAR under Full at most: past that the pane scrolls)
  return most && Math.min(most, halfCap(half, R));
}
