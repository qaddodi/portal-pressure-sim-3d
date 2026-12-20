// What the Tests > Pressure chart is aimed at, in two keys (audit M4, 20 Dec 2026): the layout is cached on one, the numbers and states the motion follows are signed by the other,
// so a change that leaves the layout alone (the LPV alone, which no station shows) still aims the chart and tells the accessible table.
import type { Goal, Span } from '../../charts/profile/model.ts';

/** Every number and state the target is made of, to a printed digit (0.1 mmHg): stations, gradients, the EUS-PPG's validity and veins, hepatic readings, axis, brackets, healthy line, compared moment.
 *  A new string aims the motion again and tells the accessible table; the layout is cached apart, on `geoKey`. */
export const valueSig = (g: Goal, spans: readonly Span[], hl: boolean, bf: boolean): string => {
  const t = (v: number | undefined) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) : 'x');
  return [g.v.map(t).join(), t(g.hvpg), t(g.eus), t(g.ppg), t(g.top), t(g.whvp), t(g.fhvp), t(g.lpv), t(g.lhv), spans.map(([k, n]) => k + n).join(), hl ? 1 : 0, bf ? 1 : 0].join('|');
};
/** What fixes the layout, kept while it stands: the box, the brackets, the values the layout places around, the axis, the lines compared. */
export const geoKey = (w: number, h: number, spans: readonly Span[], g: Goal, hl: string, bf: string): string =>
  [w, h, spans.map(([k, n]) => k + n).join(), g.v.join(), g.hvpg, g.ppg, g.top, hl, bf].join('|');
