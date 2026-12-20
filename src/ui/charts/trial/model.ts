// The trial card as data (ported from the original tool-trial.js): one landmark trial, laid out at a width and a base type size. Pure: the same trial,
// width, size and fit always give the same drawing. The trial records and the fit rules are copied from the original by the retired copy script.
import { TRIALS, type Trial, type TrialArm } from './trials.generated.ts';
import { lcFirst } from './trial-fit.generated.js';
import type { Measure } from '../flows/layout.ts';
import { paperOnce } from '../../text/tokens.ts';

export { fitTrial, metricsOfFp } from './trial-fit.generated.js';
export type { Trial };

export const trialOf = (id: unknown): Trial | null => (typeof id === 'string' && Object.hasOwn(TRIALS, id) ? TRIALS[id]! : null);
export const trialSource = (t: Trial) => `${t.journal} ${t.year} · ${t.firstAuthor}`;
export const UNCHECKED = 'Not yet checked against the paper';
export const ALL_LINES = Infinity;

/** What fitTrial answers for a patient. */
export interface Fit { verdict: 'fits' | 'no' | 'unknown'; rows?: { rule?: string; state?: string; value?: unknown }[]; met?: number; of?: number }

/** look → [weight, size in em of the base size] (the original chart-looks/trial.js TYPE table: one table the layout measures with, so what is measured is what is drawn). */
export const TYPE: Record<string, readonly [number, number]> = {
  'trial.name': [600, 1.25], 'trial.src': [500, 1], 'trial.v': [500, 1], 'trial.lab': [500, 1], 'trial.pct': [600, 2.5], 'trial.big': [600, 4.75], 'trial.n': [500, 1],
  'trial.eff': [600, 1.08], 'trial.note': [500, 1], 'trial.warn': [600, 1], 'trialfit.t': [500, 1.08],
  'study.top': [600, 0.85], 'study.lab': [600, 0.8], 'study.hero': [600, 3.4], 'study.hero2': [600, 3.4],
};
export const TONE: Record<string, string> = { treat: 's1', control: 'text-3' };

/** Words cut into lines no wider than w (greedy); at most `max` lines, the last ending in an ellipsis when words were left (a trial card passes Infinity: it never cuts its words). */
export function wrapWords(text: string, w: number, f: number, wt: number, meas: Measure, max: number): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean), all: string[] = [];
  const fits = (s: string) => meas(s, f, wt) <= w + 1e-6;
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (fits(next) || !cur) cur = next;
    else { all.push(cur); cur = word; }
  }
  if (cur) all.push(cur);
  if (all.length <= max) return all;
  const out = all.slice(0, max);
  let s = `${out[max - 1]}…`;
  while (s.length > 2 && !fits(s)) s = `${s.slice(0, -2)}…`;
  out[max - 1] = s;
  return out;
}

/** The ratio kind in words: a trial card and the Trials pane never print "HR", which is the heart rate in the same card's header row
 *  (Mohammad, 3 Dec 2026, PREDESCI card: "HR 71 /min" over "HR 0.51"). */
export const KIND_WORDS: Record<'HR' | 'OR' | 'RR', string> = { HR: 'Hazard ratio', OR: 'Odds ratio', RR: 'Relative risk' };
const TIME = /(\d[\d.]*)\s*(day|week|month|year)/gi;
/** Whether the endpoint already names the follow-up time ("Alive at 6 weeks, 6 weeks" would read it twice). */
export function sameTime(endpoint: string, followUp: string): boolean {
  // The whole follow-up phrase already inside the endpoint ("days 3 to 15" in "..., days 3 to 15"), whatever its shape.
  const fu = String(followUp).trim().toLowerCase();
  if (fu && String(endpoint).toLowerCase().includes(fu)) return true;
  const f = [...String(followUp).matchAll(TIME)];
  if (f.length !== 1) return false;
  const [, n, u] = f[0]!, e = String(endpoint);
  return new RegExp(`\\b${n!.replace('.', '\\.')}\\b`).test(e) && new RegExp(u!, 'i').test(e);
}
/** What was counted, and for how long: "Decompensation or death, median 37 months". */
export const endpointOf = (t: Trial) => (t.followUp && !sameTime(t.endpoint, t.followUp) ? `${t.endpoint}, ${lcFirst(t.followUp)}` : t.endpoint);

/** The line about the slide's patient, in clinical words and never about the model (Mohammad, 3 Dec 2026: "I don't like mentioning the model in those cards"):
 *  "This patient would qualify", or "This patient would not qualify: HVPG 16.0" (the patient's own value for the first rule that keeps them out). null when it
 *  cannot be answered (a rule the slide cannot check is open): the card then says nothing about the patient. */
export function fitWords(fit: Fit | null | undefined): string | null {
  if (!fit) return null;
  if (fit.verdict === 'fits') return 'This patient would qualify';
  if (fit.verdict !== 'no') return null;
  const r = (fit.rows ?? []).find((x) => x?.state === 'no');
  const v = typeof r?.value === 'string' ? r.value : Number.isFinite(r?.value as number) ? String(r!.value) : '';
  // (the value as the patient's reading: "HVPG 16.0" (its unit left to the Patients line), "Large varices, 6.0 mm"; a bare value ("A") names its rule too)
  const said = v.replace(/ mmHg$/, '').replace(/^(Small|Medium|Large)\b/, '$1 varices');
  if (!said) return 'This patient would not qualify';
  return /[a-z]{2}/i.test(said) ? `This patient would not qualify: ${lcFirst(said)}` : `This patient would not qualify: ${lcFirst(String(r?.rule ?? ''))} (this patient: ${said})`;
}
export interface TText { x: number; y: number; t: string; look: string; anchor: 'start' | 'middle' | 'end' }
export interface TRect { x: number; y: number; w: number; h: number; r: number; look: string; tone?: string }
export interface TPath { pts: number[]; look: string }
export interface TrialLayout { texts: TText[]; rects: TRect[]; paths: TPath[]; H: number }
/** The HVPG scale over a trial's arms (owner, 29 Nov: the carvedilol slide): the slide's own HVPG before and now, against the CSPH line. null: no reading yet. */
export interface TrialPressure { from: number | null; to: number | null }
export const PRESSURE_MAX = 16, CSPH_MMHG = 10;
/** only: the card cut at a row onto two slides where it cannot stand whole at full size (17 Dec, text never shrinks): 'who' the three labelled lines, 'result' the arms, the result,
 *  the line about the patient and the source (screen-cuts.ts `tools`). */
export interface TrialOpts { head?: boolean; zero?: boolean; only?: 'who' | 'result' }

/** The HVPG scale alone (owner, 29 Nov): a scale from 0 to 16 mmHg with the CSPH line at 10, the fall from the earlier HVPG to this one as a band, the two numbers and the percent fall.
 *  rule: a hairline under it, where a trial's arms follow. Drawn from the slide's own readings, so it moves with the slide's controls. */
export function pressureLayout(pressure: TrialPressure, W: number, f: number, meas: Measure, rule = false, paper = false): TrialLayout {
  const texts: TText[] = [], rects: TRect[] = [], paths: TPath[] = [];
  const px = (look: string) => TYPE[look]![1] * f, wt = (look: string) => TYPE[look]![0], lh = (look: string) => px(look) * 1.32;
  const mt = (s: string, look: string) => meas(s, px(look), wt(look));
  const say = (x: number, y: number, s: string, look: string, anchor: TText['anchor'] = 'start') => texts.push({ x, y, t: s, look, anchor });
  let y = 0;
  const b = pressure.to, a = pressure.from;
  if (b == null) return { texts, rects, paths, H: 0 };
  for (const l of wrapWords('HVPG, mmHg · model', W, px('trial.v'), wt('trial.v'), meas, ALL_LINES)) { say(0, y + px('trial.v'), l, 'trial.v'); y += lh('trial.v'); }
  y += f * 0.5;
  const X = (v: number) => (W * Math.max(0, Math.min(PRESSURE_MAX, v))) / PRESSURE_MAX, sh = Math.max(6, Math.round(f * 0.55));
  const ty = y + f * 1.3, moved = a != null && Math.abs(a - b) > 0.01;
  rects.push({ x: 0, y: ty, w: W, h: sh, r: sh / 2, look: 'trial.track' });
  if (moved) { const x0 = X(Math.min(a, b)), x1 = X(Math.max(a, b)); rects.push({ x: x0, y: ty, w: x1 - x0, h: sh, r: sh / 2, look: 'trial.bar', tone: 's1' }); }
  paths.push({ pts: [X(CSPH_MMHG), ty - f * 0.25, X(CSPH_MMHG), ty + sh + f * 0.25], look: 'trialfit.x' });
  say(X(CSPH_MMHG), ty - f * 0.4, `CSPH ${CSPH_MMHG}`, 'trial.n', 'middle');
  y = ty + sh + f * 0.5;
  const N2 = px('trial.pct'), base = y + N2 * 0.76;
  if (moved) {
    // (on paper a pressure is whole, rounded once from the model's own number, as the words and the tables print it: "17 to 15", never "16.6 to 14.5" over words that say 17)
    const fall = Math.round(((a - b) / a) * 100), pa = paperOnce(a, paper, a.toFixed(1)), pb = paperOnce(b, paper, b.toFixed(1)), x1 = mt(pa, 'trial.n') + f * 0.7;
    say(0, base, pa, 'trial.n');
    say(W, base, `${fall > 0 ? '−' : '+'}${Math.abs(fall)}%`, 'trial.eff', 'end');
    say(x1, base, 'to', 'trial.n');
    say(x1 + mt('to', 'trial.n') + f * 0.7, base, pb, 'trial.pct');
  } else say(0, base, paperOnce(b, paper, b.toFixed(1)), 'trial.pct');
  y += N2 * 0.76 + f * 1.4;
  if (rule) rects.push({ x: 0, y: y - f * 0.6, w: W, h: 1, r: 0, look: 'trial.track' });
  else y -= f * 0.9;
  return { texts, rects, paths, H: Math.ceil(y) };
}

/** The card's drawing for trial t at width W and base type size f (D1, Mohammad, 3 Dec 2026, docs/approved/trial-card.md): three labelled lines (Patients, Treatment,
 *  Outcome), each arm's share giant over a heavy bar (side by side where they fit, else one under the other, never smaller), the result in plain words, the line about
 *  the slide's patient, and the journal and year. head false: no journal line (the Tests pane's open trial, which names its source itself). zero: every bar at no
 *  width (the drawing a grow starts from). The slide's data card names the trial in its own header (talk/tool-title.ts), so the drawing never names it. */
export function trialLayout(t: Trial, W: number, f: number, meas: Measure, fit: Fit | null = null, { head = true, zero = false, only }: TrialOpts = {}): TrialLayout {
  const texts: TText[] = [], rects: TRect[] = [], paths: TPath[] = [];
  const px = (look: string) => TYPE[look]![1] * f, wt = (look: string) => TYPE[look]![0], lh = (look: string) => px(look) * 1.32;
  const mt = (s: string, look: string) => meas(s, px(look), wt(look));
  const say = (x: number, y: number, s: string, look: string, anchor: TText['anchor'] = 'start') => texts.push({ x, y, t: s, look, anchor });
  let y = 0;
  const lines = (s: string, look: string, max: number, x = 0, w = W - x) => {
    const L = wrapWords(s, w, px(look), wt(look), meas, max);
    L.forEach((l, i) => say(x, y + px(look) + i * lh(look), l, look));
    y += L.length * lh(look);
    return L;
  };
  const words = t.card;
  // Patients, Treatment, Outcome: the label in its own column where the words keep room beside it, else over its words
  const LABELS = [['Patients', words.patients], ['Treatment', words.treatment], ['Outcome', words.outcome]] as const;
  const lw = Math.max(...LABELS.map(([l]) => mt(l, 'trial.src'))) + f * 0.9, beside = W - lw >= f * 12;
  for (const [l, v] of only === 'result' ? [] : LABELS) {
    const top = y;
    if (beside) { lines(v, 'trial.v', ALL_LINES, lw); say(0, top + px('trial.src'), l, 'trial.src'); }
    else { lines(l, 'trial.src', ALL_LINES); lines(v, 'trial.v', ALL_LINES); }
    y += f * 0.3;
  }
  // (the first of the card's two slides ends with its source, so it is never a card with no paper named)
  if (only === 'who') { if (head) { y += f * 0.2; lines(`${t.journal} ${t.year}`, 'trial.src', ALL_LINES); } return { texts, rects, paths, H: Math.ceil(y + f * 0.35) }; }
  if (only !== 'result') y += f * 0.4;
  const arms = t.arms, N = px('trial.big'), thick = Math.round(f), br = Math.min(thick / 2, f * 0.25), pct = (a: TrialArm) => `${a.rate}%`;
  const bar = (a: TrialArm, x: number, by: number, w: number) => {
    rects.push({ x, y: by, w, h: thick, r: br, look: 'trial.track' });
    const bw = zero ? 0 : Math.max(thick, (w * a.rate) / 100);
    rects.push({ x, y: by, w: bw, h: thick, r: Math.min(br, bw / 2), look: 'trial.bar', tone: TONE[a.side] || 'text-3' });
  };
  if (!arms.length) {
    // (no result per arm: the result is the card, "No difference" large, then what it is about)
    y += f * 0.3;
    const P = px('trial.pct');
    for (const l of wrapWords(words.big ?? 'No difference', W, P, wt('trial.pct'), meas, ALL_LINES)) { say(0, y + P * 0.8, l, 'trial.pct'); y += P * 1.05; }
    y += f * 0.1;
  } else {
    const n = arms.length, cg = f * 1.6, cw = (W - cg * (n - 1)) / n;
    // an arm's name as drawn: in full where its column holds it, else its own short name ("LVP"); null: neither fits, the arms go one under the other
    const nameIn = (a: TrialArm, w: number) => [a.label, a.short].find((s) => s && mt(s, 'trial.lab') <= w) ?? null;
    const side = n > 1 && arms.every((a) => nameIn(a, cw) != null && meas(pct(a), N, wt('trial.big')) <= cw);
    if (side) {
      arms.forEach((a, i) => {
        const x = i * (cw + cg);
        say(x, y + px('trial.lab'), nameIn(a, cw)!, 'trial.lab');
        say(x, y + lh('trial.lab') + N * 0.82, pct(a), 'trial.big');
        bar(a, x, y + lh('trial.lab') + N * 0.82 + f * 0.8, cw);
      });
      y += lh('trial.lab') + N * 0.82 + f * 0.8 + thick;
    } else {
      arms.forEach((a, i) => {
        if (i) y += f * 1.1;
        lines(a.label, 'trial.lab', ALL_LINES);
        say(0, y + N * 0.82, pct(a), 'trial.big');
        bar(a, 0, y + N * 0.82 + f * 0.8, W);
        y += N * 0.82 + f * 0.8 + thick;
      });
    }
    y += f * 0.6;
  }
  lines(words.result, 'trial.name', ALL_LINES);
  if (t.status !== 'checked') { y += f * 0.3; lines(UNCHECKED, 'trial.warn', 1); }
  const fw = fitWords(fit);
  if (fw) {
    y += f * 0.8;
    const d = Math.round(px('trialfit.t') * 1.15), tx = d + f * 0.55, top = y;
    const L0 = lines(fw, 'trialfit.t', ALL_LINES, tx);
    const cy = top + (L0.length > 1 ? lh('trialfit.t') / 2 : (y - top) / 2) + px('trialfit.t') * 0.04, r = d / 2, cx = r;
    rects.push({ x: 0.75, y: cy - r + 0.75, w: d - 1.5, h: d - 1.5, r: r - 0.75, look: 'trialfit.ring' });
    const q = r * 0.36;
    // a cross (would not qualify) or a tick (would qualify)
    if (fit!.verdict === 'no') paths.push({ pts: [cx - q, cy - q, cx + q, cy + q], look: 'trialfit.x' }, { pts: [cx + q, cy - q, cx - q, cy + q], look: 'trialfit.x' });
    else paths.push({ pts: [cx - r * 0.34, cy + r * 0.02, cx - r * 0.08, cy + r * 0.28, cx + r * 0.36, cy - r * 0.24], look: 'trialfit.x' });
    y = Math.max(y, cy + r);
  }
  if (head) { y += f * 0.6; lines(`${t.journal} ${t.year}`, 'trial.src', ALL_LINES); }
  return { texts, rects, paths, H: Math.ceil(y + f * 0.35) };
}

/** The card's spoken summary: the four lines, each arm's share, the line about the patient, the source. */
export function trialWords(t: Trial, fit: Fit | null = null): string {
  const c = t.card, fw = fitWords(fit), arms = t.arms.map((a) => `${a.label} ${a.rate}%`).join(', ');
  return `${t.short}. Patients: ${c.patients}. Treatment: ${c.treatment}. Outcome: ${c.outcome}.${arms ? ` ${arms}.` : ''} ${c.big ? `${c.big}: ${lcFirst(c.result)}` : c.result}.`
    + `${fw ? ` ${fw}.` : ''} ${trialSource(t)}.${t.status === 'checked' ? '' : ` ${UNCHECKED}.`}`;
}
