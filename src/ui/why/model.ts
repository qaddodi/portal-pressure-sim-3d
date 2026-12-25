// "Why?" (why.js): one causal sentence, a contribution waterfall and the formula, for a number the model made. The rows, as a pure function of the worker's `explain` answer.
import { fmt } from '../charts/fmt.ts';
import { PSG } from '../../engine/hv-flag.ts';

export interface Contribution { label: string; delta: number; other?: boolean }
/** valid false: the engine could not take the number at all (an HVPG with every hepatic vein shut): the sentence says why, and there is no waterfall. */
export interface Explanation { label: string; sentence: string; unit: string; digits: number; total: number; contributions: Contribution[]; formula?: string; valid?: boolean }
/** Beside a stent the portal gradient is the PSG on every surface (hv-flag.ts): the engine's answer names it the PPG. */
export const asPsg = (r: Explanation): Explanation => {
  const say = (t: string) => t.replace(/\bPPG\b/g, PSG.short);
  return { ...r, label: say(r.label), sentence: say(r.sentence), ...(r.formula ? { formula: say(r.formula).replace(/\(normal ≤[^)]*\)/, `(${PSG.tail})`) } : {}) };
};
export interface WfRow { key: string; short: string; full: string; left: string; width: string; kind: 'up' | 'down' | 'other'; value: string }

/** A short name on the row ("Cirrhosis"), the full one with its amount in the tooltip ("Cirrhosis 85%"). */
export const shortLabel = (l: string) => l.replace(/\s[+×]?[\d.]+(\s?(%|mm|mL|L|g\/dL))?$/, '');

export function waterfall(r: Explanation): WfRow[] {
  if (r.valid === false) return [];
  const tiny = Math.pow(10, -r.digits) * 0.5;
  const shown: Contribution[] = r.contributions.filter((c) => Math.abs(c.delta) >= tiny).slice(0, 8);
  // The changes reverted one at a time do not add up to the whole (they interact): the rest is a row of its own, so the bars always sum to the change shown above them.
  const rest = r.total - shown.reduce((a, c) => a + c.delta, 0);
  if (shown.length && Math.abs(rest) >= Math.max(tiny, 0.05 * Math.abs(r.total))) shown.push({ label: WHY.other, delta: rest, other: true });
  // The scale is taken from every row that will be drawn, the rest included (11 Dec review: four +1 changes on a total of 1 leave a rest of -3,
  // which was drawn from -100% and 150% wide, across its own label).
  const maxAbs = Math.max(1e-6, ...shown.map((c) => Math.abs(c.delta)), Math.abs(r.total));
  return shown.map((c, i) => {
    // (the least a bar shows is 1%; a negative bar's left edge is taken from that width, so a tiny one stays on its side of the zero line)
    const w = Math.max(1, (Math.abs(c.delta) / maxAbs) * 50);
    const value = (c.delta >= 0 ? '+' : '−') + fmt(Math.abs(c.delta), r.digits);
    return {
      key: `${i}:${c.label}`, short: shortLabel(c.label), full: c.label, left: c.delta >= 0 ? '50%' : `${50 - w}%`, width: `${w}%`,
      kind: c.other ? 'other' : c.delta >= 0 ? 'up' : 'down', value,
    };
  });
}

/** The words, from why.js; tests/compare-words.test.ts finds each in the source when PPS_2D_REPO points at a checkout. */
export const WHY = {
  title: 'Why?', calculating: 'Calculating the contributions…', failed: 'The model couldn’t calculate this right now.', other: 'Interaction and other',
  waterfall: (unit: string) => `Contribution of each change · ${unit}`,
  note: 'Estimated by reverting each change on its own. A bar to the right raises the value, a bar to the left lowers it. The paler bar is the interaction between changes and other effects.',
} as const;
