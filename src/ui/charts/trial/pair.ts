// The two-trial card (tool kind 'trialpair', ids [a, b]): two trials side by side in the same rows, so what differs between them is read straight across (who was enrolled,
// what was given, what was counted, what was found). Mock 06 of the deck review (11 Dec 2026). The words are each trial's own record (trials.generated.ts, the same lines the
// single trial card prints: docs/approved/trial-card.md), so a result is typed once; a slide may add rows of its own ("Where", "Today") that are plain words. Pure: the same
// pair, width and size always give the same drawing, and the rows stand at the same height whatever the readings, so nothing moves when a slide changes.
import { type Trial, type TText, type TRect, type TrialLayout, TYPE, UNCHECKED, trialOf, trialSource, wrapWords } from './model.ts';
import type { Measure } from '../flows/layout.ts';

/** A row a slide adds to the card: its label and one line of plain words for each trial. */
export interface PairRow { label: string; a: string; b: string }
export interface PairOpts { /** the question for the room, in the card's title weight under the rows */ ask?: string; /** rows after the four every pair has */ rows?: PairRow[] }

/** The trials a slide names, in order; null when either is unknown or the two are the same (a pair compares two). */
export function pairOf(ids: unknown): [Trial, Trial] | null {
  if (!Array.isArray(ids) || ids.length !== 2 || ids[0] === ids[1]) return null;
  const a = trialOf(ids[0]), b = trialOf(ids[1]);
  return a && b ? [a, b] : null;
}

/** The short name of each, for the card's heading ("ANSWER and ATTIRE"). */
export const pairTitle = (ids: unknown): string => { const p = pairOf(ids); return p ? `${p[0].short} and ${p[1].short}` : 'Two trials'; };

/** What a cell holds: plain lines, and the arms' shares (a share in the weight of a result, then the arm's name). */
type Cell = ({ t: string; look: string } | { share: string; arm: string } | { gap: true })[];
interface Row { label: string; a: Cell; b: Cell }

const text = (s: string): Cell => [{ t: s, look: 'trial.v' }];
/** Found: each arm's share and name, then the result in the card's own words. A trial with no result per arm (MACHT) says its big words first. */
function foundOf(t: Trial): Cell {
  const out: Cell = t.arms.map((a) => ({ share: `${a.rate}%`, arm: a.label }));
  if (t.card.big) out.push({ t: t.card.big, look: 'trial.eff' });
  if (t.arms.length) out.push({ gap: true });
  out.push({ t: t.card.result, look: 'trial.v' });
  return out;
}

/** Patients: how many, then who. */
const patientsOf = (t: Trial): Cell => [{ t: `${t.n} patients`, look: 'trial.eff' }, { t: t.card.patients, look: 'trial.v' }];

/** The rows: Patients, Treatment, Outcome and Result for each trial, then the slide's own. The labels are the single card's (D1). */
export function pairRows(a: Trial, b: Trial, extra: readonly PairRow[] = []): Row[] {
  return [
    { label: 'Patients', a: patientsOf(a), b: patientsOf(b) },
    { label: 'Treatment', a: text(a.card.treatment), b: text(b.card.treatment) },
    { label: 'Outcome', a: text(a.card.outcome), b: text(b.card.outcome) },
    { label: 'Result', a: foundOf(a), b: foundOf(b) },
    ...extra.map((r) => ({ label: r.label, a: text(r.a), b: text(r.b) })),
  ];
}

/** The card at width W and base type size f. The label column stands beside the two columns where each keeps 12 em; on a narrower card each label is over its row's words. */
export function pairLayout(a: Trial, b: Trial, W: number, f: number, meas: Measure, { ask, rows: extra = [] }: PairOpts = {}): TrialLayout {
  const texts: TText[] = [], rects: TRect[] = [];
  const px = (look: string) => TYPE[look]![1] * f, wt = (look: string) => TYPE[look]![0], lh = (look: string) => px(look) * 1.32;
  const mt = (s: string, look: string) => meas(s, px(look), wt(look));
  const say = (x: number, y: number, s: string, look: string, anchor: TText['anchor'] = 'start') => texts.push({ x, y, t: s, look, anchor });
  const rows = pairRows(a, b, extra);
  const lw = Math.max(...rows.map((r) => mt(r.label, 'trial.src'))) + f * 0.9, gap = f * 1.2;
  const beside = W - lw - gap >= f * 24, x0 = beside ? lw : 0, cw = (W - x0 - gap) / 2, xs = [x0, x0 + cw + gap] as const;
  const rule = (y: number) => rects.push({ x: 0, y, w: W, h: 1, r: 0, look: 'trial.track' });
  /** a cell's lines drawn from y; the height it took */
  const cell = (c: Cell, x: number, y0: number): number => {
    let y = y0;
    for (const it of c) {
      if ('gap' in it) y += f * 0.35;
      else if ('share' in it) {
        const sw = mt(it.share, 'trial.eff') + f * 0.7;
        say(x, y + px('trial.eff'), it.share, 'trial.eff');
        const L = wrapWords(it.arm, Math.max(f * 4, cw - sw), px('trial.v'), wt('trial.v'), meas, Infinity);
        L.forEach((l, i) => say(x + sw, y + px('trial.eff') + i * lh('trial.v'), l, 'trial.v'));
        y += Math.max(lh('trial.eff'), L.length * lh('trial.v'));
      } else {
        const L = wrapWords(it.t, cw, px(it.look), wt(it.look), meas, Infinity);
        L.forEach((l, i) => say(x, y + px(it.look) + i * lh(it.look), l, it.look));
        y += L.length * lh(it.look);
      }
    }
    return y - y0;
  };
  let y = 0;
  const heads: [number, number] = [0, 0];
  // the heads: each trial's short name, then its journal and year; an unchecked record says so
  for (const [i, t] of [a, b].entries()) {
    let yy = y;
    for (const l of wrapWords(t.short, cw, px('trial.name'), wt('trial.name'), meas, Infinity)) { say(xs[i]!, yy + px('trial.name'), l, 'trial.name'); yy += lh('trial.name'); }
    for (const l of wrapWords(`${t.journal} ${t.year}`, cw, px('trial.src'), wt('trial.src'), meas, Infinity)) { say(xs[i]!, yy + px('trial.src'), l, 'trial.src'); yy += lh('trial.src'); }
    if (t.status !== 'checked') {
      for (const l of wrapWords(UNCHECKED, cw, px('trial.warn'), wt('trial.warn'), meas, Infinity)) { say(xs[i]!, yy + px('trial.warn'), l, 'trial.warn'); yy += lh('trial.warn'); }
    }
    heads[i] = yy;
  }
  y = Math.max(heads[0], heads[1]) + f * 0.4;
  rule(y);
  y += f * 0.7;
  rows.forEach((r, k) => {
    if (!beside) { say(0, y + px('trial.src'), r.label, 'trial.src'); y += lh('trial.src') + f * 0.15; }
    else say(0, y + px('trial.src'), r.label, 'trial.src');
    const ha = cell(r.a, xs[0], y), hb = cell(r.b, xs[1], y);
    y += Math.max(ha, hb, beside ? lh('trial.src') : 0) + f * 0.6;
    if (k < rows.length - 1) { rule(y - f * 0.25); y += f * 0.45; }
  });
  if (ask) {
    y += f * 0.4;
    for (const l of wrapWords(ask, W, px('trial.name'), wt('trial.name'), meas, Infinity)) { say(0, y + px('trial.name'), l, 'trial.name'); y += lh('trial.name'); }
  }
  return { texts, rects, paths: [], H: Math.ceil(y + f * 0.2) };
}
/** The card's spoken form: both trials, row by row. */
export function pairWords(a: Trial, b: Trial, { ask, rows: extra = [] }: PairOpts = {}): string {
  const say = (c: Cell) => c.flatMap((x) => ('gap' in x ? [] : ['share' in x ? `${x.arm} ${x.share}` : x.t])).join('; ');
  const body = pairRows(a, b, extra).map((r) => `${r.label}: ${a.short}, ${say(r.a)}. ${b.short}, ${say(r.b)}.`).join(' ');
  return `${a.short} and ${b.short}, side by side. ${trialSource(a)}; ${trialSource(b)}. ${body}${ask ? ` ${ask}` : ''}`;
}
