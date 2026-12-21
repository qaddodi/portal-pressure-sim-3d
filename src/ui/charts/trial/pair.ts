// The two-trial card (tool kind 'trialpair', ids [a, b]): two trials side by side in the same rows, so what differs is read straight across.
// What was found leads, then who was enrolled, what was given and what was counted. Mock 06 of the deck review (11 Dec 2026), results first by mock 46 (21 Dec 2026).
// The words are each trial's own record (trials.generated.ts, the single trial card's lines: docs/approved/trial-card.md), so a result is typed once; a slide may add rows of its own.
// Pure: the same pair, width and size always give the same drawing, and the rows stand at the same height whatever the readings, so nothing moves when a slide changes.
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

/** What a cell holds: plain lines, one after the other. */
type Cell = { t: string; look: string }[];
interface Row { label: string; a: Cell; b: Cell }

const text = (s: string): Cell => [{ t: s, look: 'trial.v' }];

/** An arm's name as a caption under its share: lower case ("timolol", "beta-blocker"), an acronym ("TIPS") left as written. */
const caption = (a: { label: string; short?: string }): string => {
  const s = a.short ?? a.label, first = s.split(' ')[0]!;
  return /^[A-Z][a-z-]+$/.test(first) ? s[0]!.toLowerCase() + s.slice(1) : s;
};

/** The rows under the results (mock 46, 21 Dec 2026): Who, Treatment, Counted for each trial, then the slide's own. */
export function pairRows(a: Trial, b: Trial, extra: readonly PairRow[] = []): Row[] {
  return [
    { label: 'Who', a: text(a.card.patients), b: text(b.card.patients) },
    { label: 'Treatment', a: text(a.card.treatment), b: text(b.card.treatment) },
    { label: 'Counted', a: text(a.card.outcome), b: text(b.card.outcome) },
    ...extra.map((r) => ({ label: r.label, a: text(r.a), b: text(r.b) })),
  ];
}

/** Words cut into lines, a parenthesis kept whole ("(hazard ratio for death 0.62)") where it fits the column by itself, else its last two words. */
function wrapKeep(text: string, w: number, f: number, wt: number, meas: Measure): string[] {
  // (a parenthesis too wide for the column keeps at least its number with the word before it: "death 0.62)")
  const tie = (g: string) => g.replace(/ /g, '\u00A0');
  const glued = text.replace(/\([^)]*\)/g, (g) => (meas(g, f, wt) <= w ? tie(g) : g.replace(/(\S+) (\S+)$/, (_m, x: string, y: string) => tie(`${x} ${y}`))));
  const lines: string[] = [];
  let cur = '';
  for (const word of glued.split(' ').filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (!cur || meas(next, f, wt) <= w + 1e-6) cur = next;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  return lines.map((l) => l.replace(/\u00A0/g, ' '));
}

/** The card at width W and base type size f. The results lead, each trial's shares large with the arm's name under them, then its result in plain words; below, Who, Treatment and Counted
 *  with the label over its row and one hairline across both columns between rows. Nothing is cut or made smaller to fit: a pair of shares too wide for its column stands one under the other. */
export function pairLayout(a: Trial, b: Trial, W: number, f: number, meas: Measure, { ask, rows: extra = [] }: PairOpts = {}): TrialLayout {
  const texts: TText[] = [], rects: TRect[] = [];
  const px = (look: string) => TYPE[look]![1] * f, wt = (look: string) => TYPE[look]![0], lh = (look: string) => px(look) * 1.32;
  const mt = (s: string, look: string) => meas(s, px(look), wt(look));
  const say = (x: number, y: number, s: string, look: string, anchor: TText['anchor'] = 'start') => texts.push({ x, y, t: s, look, anchor });
  const rows = pairRows(a, b, extra);
  const gap = f * 1.2, cw = (W - gap) / 2, xs = [0, cw + gap] as const;
  const rule = (y: number) => rects.push({ x: 0, y, w: W, h: 1, r: 0, look: 'trial.track' });
  /** a cell's lines drawn from y; the height it took */
  const cell = (c: Cell, x: number, y0: number): number => {
    let y = y0;
    for (const it of c) {
      const L = wrapKeep(it.t, cw, px(it.look), wt(it.look), meas);
      L.forEach((l, i) => say(x, y + px(it.look) + i * lh(it.look), l, it.look));
      y += L.length * lh(it.look);
    }
    return y - y0;
  };
  /** a trial's results from y: the shares large with each arm's name under it (side by side where they fit the column, else one under the other), then the result in words */
  const result = (t: Trial, x: number, y0: number): number => {
    let y = y0;
    const P = px('pair.hero');
    if (t.arms.length) {
      const slots = t.arms.map((m) => ({ share: `${m.rate}%`, name: caption(m), look: m.side === 'treat' ? 'pair.hero' : 'pair.hero2' }));
      // (side by side: the shares in a row, the arms' names in one line under them in the same order, "timolol · placebo", mock 66)
      const sw = slots.map((m) => mt(m.share, m.look)), sg = f * 0.7, side = sw.reduce((p, q) => p + q, 0) + sg * (slots.length - 1) <= cw;
      const names = slots.map((m) => m.name).join(' · ');
      const under = (m: (typeof slots)[number], sx: number, sy: number) => {
        say(sx, sy + P * 0.82, m.share, m.look);
        say(sx, sy + P * 0.82 + f * 1.35, m.name, 'trial.src');
        return P * 0.82 + f * 1.35 + f * 0.4;
      };
      // (one under the other: the arm's name beside its share where it fits the column, else under it)
      const stacked = (m: (typeof slots)[number], sy: number) => {
        const sx = mt(m.share, m.look) + f * 0.6;
        if (sx + mt(m.name, 'trial.src') > cw) return under(m, x, sy);
        say(x, sy + P * 0.82, m.share, m.look);
        say(x + sx, sy + P * 0.82, m.name, 'trial.src');
        return P * 1.0;
      };
      if (side) {
        let sx = x;
        slots.forEach((m, i) => { say(sx, y + P * 0.82, m.share, m.look); sx += sw[i]! + sg; });
        const L = wrapWords(names, cw, px('trial.src'), wt('trial.src'), meas, Infinity);
        L.forEach((l, i) => say(x, y + P * 0.82 + f * 1.35 + i * lh('trial.src'), l, 'trial.src'));
        y += P * 0.82 + f * 1.35 + (L.length - 1) * lh('trial.src') + f * 0.3;
      } else slots.forEach((m, i) => { y += stacked(m, y + (i ? f * 0.1 : 0)) + (i ? f * 0.1 : 0); });
    } else {
      // (no result per arm, MACHT: its big words stand where the shares do)
      const L = wrapWords(t.card.big ?? 'No difference', cw, px('trial.name'), wt('trial.name'), meas, Infinity);
      L.forEach((l, i) => say(x, y + px('trial.name') + i * lh('trial.name'), l, 'trial.name'));
      y += L.length * lh('trial.name') + f * 0.2;
    }
    y += f * 0.1;
    const bold = t.arms.length ? 'trial.eff' : 'trial.v';
    return y - y0 + cell([{ t: t.card.result, look: bold }], x, y);
  };
  let y = 0;
  const heads: [number, number] = [0, 0];
  // the heads: each trial's short name, then its journal, year and how many patients; an unchecked record says so
  for (const [i, t] of [a, b].entries()) {
    let yy = y;
    const line = (s: string, look: string) => { for (const l of wrapWords(s, cw, px(look), wt(look), meas, Infinity)) { say(xs[i]!, yy + px(look), l, look); yy += lh(look); } };
    line(t.short, 'trial.name');
    // (a short name that already carries the year, "Timolol 2005", does not say it again)
    const src = t.short.includes(String(t.year)) ? t.journal : `${t.journal} ${t.year}`, withN = `${src} · ${t.n} patients`;
    if (mt(withN, 'trial.src') <= cw) line(withN, 'trial.src'); else { line(src, 'trial.src'); line(`${t.n} patients`, 'trial.src'); }
    if (t.status !== 'checked') line(UNCHECKED, 'trial.warn');
    heads[i] = yy;
  }
  y = Math.max(heads[0], heads[1]) + f * 0.5;
  const ra = result(a, xs[0], y), rb = result(b, xs[1], y);
  y += Math.max(ra, rb) + f * 0.4;
  rule(y);
  y += f * 0.55;
  rows.forEach((r, k) => {
    say(0, y + px('trial.src'), r.label, 'trial.src');
    // (the label is over its row in both columns: it names the row for the two words under it)
    y += lh('trial.src') + f * 0.05;
    y += Math.max(cell(r.a, xs[0], y), cell(r.b, xs[1], y)) + f * 0.4;
    if (k < rows.length - 1) { rule(y - f * 0.2); y += f * 0.35; }
  });
  if (ask) {
    y += f * 0.4;
    for (const l of wrapWords(ask, W, px('trial.name'), wt('trial.name'), meas, Infinity)) { say(0, y + px('trial.name'), l, 'trial.name'); y += lh('trial.name'); }
  }
  return { texts, rects, paths: [], H: Math.ceil(y + f * 0.2) };
}
/** The card's spoken form: both trials, the results first, then row by row. */
export function pairWords(a: Trial, b: Trial, { ask, rows: extra = [] }: PairOpts = {}): string {
  const shares = (t: Trial) => (t.arms.length ? `${t.arms.map((m) => `${caption(m)} ${m.rate}%`).join(', ')}; ` : t.card.big ? `${t.card.big}; ` : '');
  const results = `Results: ${a.short}, ${shares(a)}${a.card.result}. ${b.short}, ${shares(b)}${b.card.result}.`;
  const body = pairRows(a, b, extra).map((r) => `${r.label}: ${a.short}, ${r.a.map((x) => x.t).join('; ')}. ${b.short}, ${r.b.map((x) => x.t).join('; ')}.`).join(' ');
  return `${a.short} and ${b.short}, side by side. ${trialSource(a)}; ${trialSource(b)}. ${results} ${body}${ask ? ` ${ask}` : ''}`;
}
