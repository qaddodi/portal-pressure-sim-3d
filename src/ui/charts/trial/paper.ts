// The trial card as a printed table (the Lecture notes): the card's own rows, set as a textbook sets a trial, plain words, a rule between rows, the numbers in the table's right column.
// On screen the card shows each arm's share giant over a bar and says whether the slide's patient would have qualified; neither belongs on paper (a reader has no slide patient, and a
// bar says nothing the share does not). The words are the trial record's own (trials.generated.ts), so a result is typed once. Pure: the same trial and width always give the same drawing.
import { type Trial, type TText, type TRect, type TrialLayout, TYPE, UNCHECKED, wrapWords, ALL_LINES } from './model.ts';
import type { Measure } from '../flows/layout.ts';

/** A row of the table: its label, and its lines (a line may carry a figure for the right-hand column). */
export interface Line { t: string; fig?: string; look?: string }
export interface Row { label: string; lines: Line[] }

/** The rows of a trial's table: who, what was given, what was counted, each arm's result, the effect, the finding. */
export function paperRows(t: Trial): Row[] {
  const c = t.card;
  const rows: Row[] = [
    { label: 'Patients', lines: [{ t: `${t.n} patients: ${c.patients}` }] },
    { label: 'Treatment', lines: [{ t: c.treatment }] },
    { label: 'Outcome', lines: [{ t: c.outcome }] },
  ];
  // (the result's own parenthesis names the ratio the Effect line gives with its interval: said once)
  const result = t.effect ? c.result.replace(/\s*\((?=[^)]*(?:ratio|risk|hazard|odds))[^)]*\)\s*$/i, '') : c.result;
  const found: Line[] = t.arms.map((a) => ({ t: a.label, fig: a.events != null && a.n != null ? `${a.rate}% (${a.events} of ${a.n})` : `${a.rate}%` }));
  if (c.big && !t.arms.length) found.push({ t: c.big, look: 'trial.eff' });
  if (t.effect) found.push({ t: t.effect });
  found.push({ t: result });
  rows.push({ label: 'Result', lines: found });
  return rows;
}

/** The table at width W and base type size f. */
export function trialPaperLayout(t: Trial, W: number, f: number, meas: Measure): TrialLayout {
  return tableLayout(t.short, `${t.journal} ${t.year}${t.status === 'checked' ? '' : ` · ${UNCHECKED}`}`, paperRows(t), W, f, meas);
}

/** A textbook table: a head (the name, then its source line), then rows of a label and its words, a figure to the right where a line has one, a hairline between rows. The trial card and
 *  the study card print as this on paper. */
export function tableLayout(name: string, source: string, rows: readonly Row[], W: number, f: number, meas: Measure): TrialLayout {
  const texts: TText[] = [], rects: TRect[] = [];
  const px = (look: string) => TYPE[look]![1] * f, wt = (look: string) => TYPE[look]![0], lh = (look: string) => px(look) * 1.32;
  const mt = (s: string, look: string) => meas(s, px(look), wt(look));
  const lw = Math.max(...rows.map((r) => mt(r.label, 'trial.src'))) + f * 0.9;
  const figW = Math.max(0, ...rows.flatMap((r) => r.lines.map((l) => (l.fig ? mt(l.fig, 'trial.v') : 0)))) + f * 0.8;
  const rule = (y: number) => rects.push({ x: 0, y, w: W, h: 1, r: 0, look: 'trial.track' });
  let y = 0;
  // (the table's head: the name, then its source)
  for (const s of wrapWords(name, W, px('trial.name'), wt('trial.name'), meas, ALL_LINES)) {
    texts.push({ x: 0, y: y + px('trial.name'), t: s, look: 'trial.name', anchor: 'start' });
    y += lh('trial.name');
  }
  for (const s of wrapWords(source, W, px('trial.src'), wt('trial.src'), meas, ALL_LINES)) {
    texts.push({ x: 0, y: y + px('trial.src'), t: s, look: 'trial.src', anchor: 'start' });
    y += lh('trial.src');
  }
  y += f * 0.35;
  rule(y);
  y += f * 0.55;
  for (const r of rows) {
    const top = y;
    texts.push({ x: 0, y: top + px('trial.src'), t: r.label, look: 'trial.src', anchor: 'start' });
    for (const l of r.lines) {
      const look = l.look ?? 'trial.v', w = W - lw - (l.fig ? figW : 0);
      const L = wrapWords(l.t, w, px(look), wt(look), meas, ALL_LINES);
      L.forEach((s, i) => texts.push({ x: lw, y: y + px(look) + i * lh(look), t: s, look, anchor: 'start' }));
      if (l.fig) texts.push({ x: W, y: y + px('trial.v'), t: l.fig, look: 'trial.v', anchor: 'end' });
      y += L.length * lh(look) + f * 0.15;
    }
    y = Math.max(y, top + lh('trial.src')) + f * 0.4;
    rule(y - f * 0.2);
    y += f * 0.35;
  }
  return { texts, rects, paths: [], H: Math.ceil(y + f * 0.2) };
}

/** The table's sentence (its caption's head and the picture's label): "PREDESCI trial: …", the name before the colon so the caption names the trial, then the rows as words. */
export function paperWords(t: Trial): string {
  const said = (r: Row) => `${r.label.toLowerCase()} ${r.lines.map((l) => (l.fig ? `${l.t} ${l.fig}` : l.t)).join('; ')}`;
  return `${t.short} trial: ${paperRows(t).map(said).join('. ')}.`;
}
