// The trial card as data (ported from the 2D app's tool-trial.js): one landmark trial, laid out at a width and a base type size. Pure: the same trial,
// width, size and fit always give the same drawing. The trial records and the fit rules are copied from the 2D app by the retired copy script.
import { TRIALS, type Trial, type TrialArm } from './trials.generated.ts';
import { FITS_HEAD, fitsWords, groupOf, lcFirst, possiblyWords, whyNot } from './trial-fit.generated.js';
import type { Measure } from '../flows/layout.ts';

export { fitTrial, metricsOfFp } from './trial-fit.generated.js';
export type { Trial };

export const trialOf = (id: unknown): Trial | null => (typeof id === 'string' && Object.hasOwn(TRIALS, id) ? TRIALS[id]! : null);
export const trialSource = (t: Trial) => `${t.journal} ${t.year} · ${t.firstAuthor}`;
export const UNCHECKED = 'Not yet checked against the paper';
export const ALL_LINES = Infinity;

/** What fitTrial answers for a patient. */
export interface Fit { verdict: 'fits' | 'no' | 'unknown'; rows?: { rule?: string; state?: string; value?: unknown }[]; met?: number; of?: number }

/** look → [weight, size in em of the base size] (the 2D chart-looks/trial.js TYPE table: one table the layout measures with, so what is measured is what is drawn). */
export const TYPE: Record<string, readonly [number, number]> = {
  'trial.name': [600, 1.25], 'trial.src': [500, 1], 'trial.v': [500, 1], 'trial.lab': [500, 1], 'trial.pct': [600, 2.5], 'trial.n': [500, 1],
  'trial.eff': [600, 1.08], 'trial.note': [500, 1], 'trial.warn': [600, 1], 'trialfit.t': [500, 1.08],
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

const two = (x: number) => (Number.isFinite(x) ? x.toFixed(Math.max(2, Math.min(3, (String(x).split('.')[1] || '').length))) : '?');
/** The trial's effect as reported: its own words, else its first ratio and interval, else null. */
export function effectOf(t: Trial): string | null {
  if (t.effect) return t.effect;
  const r = (t.ratios ?? [])[0];
  return r && Number.isFinite(r.est) ? `${r.kind} ${two(r.est)}${Number.isFinite(r.lo) && Number.isFinite(r.hi) ? ` (${two(r.lo)}–${two(r.hi)})` : ''}` : null;
}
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

/** The fit line's words for fitTrial's answer, or null when there is none. */
export function fitWords(fit: Fit | null | undefined): string | null {
  if (!fit) return null;
  if (fit.verdict === 'fits') return fitsWords(fit);
  if (fit.verdict === 'no') {
    const r = (fit.rows ?? []).find((x) => x?.state === 'no');
    if (!r?.rule) return 'Does not fit';
    const v = typeof r.value === 'string' || Number.isFinite(r.value as number) ? ` (this patient: ${typeof r.value === 'string' ? lcFirst(r.value) : r.value})` : '';
    return `Does not fit: ${lcFirst(String(r.rule))}${v}`;
  }
  return groupOf(fit) === 'possible' ? possiblyWords(fit) : 'Cannot tell from the model';
}
/** The fit line in short, the verdict and its one reason (the widget's Closest trial, whose card stands at the tallest any trial needs: the full line, with every rule still open,
 *  made that height about 500 px on a Mac; the Tests Trials pane keeps every rule). */
export function fitWordsShort(fit: Fit | null | undefined): string | null {
  if (!fit) return null;
  if (fit.verdict === 'fits') return FITS_HEAD;
  if (fit.verdict === 'no') { const w = whyNot(fit) as string | null; return w ? `Does not fit: ${lcFirst(w)}` : fitWords(fit); }
  return fitWords(fit);
}

/** A line under the card's own trial, where its fixed height leaves room: a trial's name (or what trials need) and why, in a line or two. `names`: trials listed
 *  in its second line, as many as fit two lines and then "and N more". */
export interface RestRow { head: string; why?: string; names?: readonly string[] }
export interface RestList { title: string; rows: readonly RestRow[] }

export interface TText { x: number; y: number; t: string; look: string; anchor: 'start' | 'middle' | 'end' }
export interface TRect { x: number; y: number; w: number; h: number; r: number; look: string; tone?: string }
export interface TPath { pts: number[]; look: string }
export interface TrialLayout { texts: TText[]; rects: TRect[]; paths: TPath[]; H: number }
/** The HVPG scale over a trial's arms (owner, 29 Nov: the carvedilol slide): the slide's own HVPG before and now, against the CSPH line. null: no reading yet. */
export interface TrialPressure { from: number | null; to: number | null }
export const PRESSURE_MAX = 16, CSPH_MMHG = 10;
export interface TrialOpts {
  head?: boolean; zero?: boolean; compact?: boolean; pressure?: TrialPressure | null;
  /** the least height the card stands at (the widget's Closest trial: the tallest any trial can need, so the card never grows when another trial becomes closest) */
  minH?: number;
  /** the fit line in short (fitWordsShort) */
  shortFit?: boolean;
  /** lines that fill the room the fixed height leaves under the trial, as many as fit whole */
  rest?: RestList | null;
}

/** The HVPG scale alone (owner, 29 Nov): a scale from 0 to 16 mmHg with the CSPH line at 10, the fall from the earlier HVPG to this one as a band, the two numbers and the percent fall.
 *  rule: a hairline under it, where a trial's arms follow. Drawn from the slide's own readings, so it moves with the slide's controls. */
export function pressureLayout(pressure: TrialPressure, W: number, f: number, meas: Measure, rule = false): TrialLayout {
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
    const fall = Math.round(((a - b) / a) * 100), x1 = mt(a.toFixed(1), 'trial.n') + f * 0.7;
    say(0, base, a.toFixed(1), 'trial.n');
    say(W, base, `${fall > 0 ? '−' : '+'}${Math.abs(fall)}%`, 'trial.eff', 'end');
    say(x1, base, 'to', 'trial.n');
    say(x1 + mt('to', 'trial.n') + f * 0.7, base, b.toFixed(1), 'trial.pct');
  } else say(0, base, b.toFixed(1), 'trial.pct');
  y += N2 * 0.76 + f * 1.4;
  if (rule) rects.push({ x: 0, y: y - f * 0.6, w: W, h: 1, r: 0, look: 'trial.track' });
  else y -= f * 0.9;
  return { texts, rects, paths, H: Math.ceil(y) };
}

/** The card's drawing for trial t at width W and base type size f. head false: no name or source line (the Tests card's open trial). zero: every bar at no width (the
 *  drawing a grow starts from). compact: the phone's card, the two large numbers carry the arms without their bars or their people. */
export function trialLayout(t: Trial, W: number, f: number, meas: Measure, fit: Fit | null = null,
  { head = true, zero = false, compact = false, pressure = null, minH = 0, shortFit = false, rest = null }: TrialOpts = {}): TrialLayout {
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
  if (pressure && pressure.to != null) {
    const pb = pressureLayout(pressure, W, f, meas, true);
    texts.push(...pb.texts); rects.push(...pb.rects); paths.push(...pb.paths); y = pb.H;
  }
  if (head) {
    if (!compact) { lines(t.name, 'trial.name', ALL_LINES); y += f * 0.15; }
    lines(`${trialSource(t)} · ${t.n} randomized`, 'trial.src', ALL_LINES);
    y += f * 0.35;
  }
  lines(compact && t.km ? `${endpointOf(t)} (Kaplan–Meier)` : endpointOf(t), 'trial.v', ALL_LINES);
  y += f * 0.9;
  const arms = t.arms, n = arms.length, cg = f * 1.2, cw = (W - cg * (n - 1)) / n, N = px('trial.pct'), L = px('trial.lab');
  const ks = Math.round(L * 0.62), kx = ks + f * 0.45, bh = Math.max(6, Math.round(f * 0.55)), pct = (a: TrialArm) => `${a.rate}%`;
  const bar = (a: TrialArm, by: number) => {
    rects.push({ x: 0, y: by, w: W, h: bh, r: bh / 2, look: 'trial.track' });
    const w = zero ? 0 : (W * a.rate) / 100;
    if (w > 0 || (zero && a.rate > 0)) rects.push({ x: 0, y: by, w, h: bh, r: Math.min(bh, w) / 2, look: 'trial.bar', tone: TONE[a.side] || 'text-3' });
  };
  const people = (a: TrialArm) => !compact && !!a.n;
  // an arm's name as drawn: in full where its column holds it, else the arm's own short name ("LVP"); null: neither fits, the arms stack
  const nameOf = (a: TrialArm) => [a.label, a.short].find((s) => s && mt(s, 'trial.lab') + kx <= cw) ?? null;
  const side = n <= 3 && arms.every((a) => nameOf(a) != null && mt(pct(a), 'trial.pct') <= cw && (!people(a) || mt(`n = ${a.n}`, 'trial.n') <= cw));
  if (side) {
    let foot = y;
    arms.forEach((a, i) => {
      const x = i * (cw + cg), tone = TONE[a.side] || 'text-3';
      rects.push({ x, y: y + L * 0.32, w: ks, h: ks, r: ks * 0.25, look: 'trial.key', tone });
      say(x + kx, y + L, nameOf(a)!, 'trial.lab');
      const nb = y + lh('trial.lab') + f * 0.2 + N * 0.76;
      say(x, nb, pct(a), 'trial.pct');
      let b = nb;
      if (people(a)) { b = nb + f * 0.45 + px('trial.n'); say(x, b, `n = ${a.n}`, 'trial.n'); }
      foot = Math.max(foot, b + f * 0.3);
    });
    y = foot + f * 0.6;
    if (compact) y -= f * 0.4;
    else for (const a of arms) { bar(a, y); y += bh + f * 0.4; }
  } else {
    for (const a of arms) {
      lines(a.label, 'trial.lab', ALL_LINES);
      const nb = y + f * 0.2 + N * 0.76;
      say(0, nb, pct(a), 'trial.pct');
      if (people(a)) say(mt(pct(a), 'trial.pct') + f * 0.6, nb, `n = ${a.n}`, 'trial.n');
      y = nb + f * 0.55;
      if (!compact) { bar(a, y); y += bh; }
      y += f * 0.8;
    }
    y -= f * 0.4;
  }
  if (t.km && !compact) { y += f * 0.1; lines('Rates are Kaplan–Meier estimates', 'trial.src', 1); }
  const eff = effectOf(t);
  if (eff) { y += f * 0.5; lines(eff, 'trial.eff', ALL_LINES); }
  if (t.note) { y += f * 0.3; lines(t.note, 'trial.note', ALL_LINES); }
  if (t.status !== 'checked') { y += f * 0.3; lines(UNCHECKED, 'trial.warn', 1); }
  const fw = shortFit ? fitWordsShort(fit) : fitWords(fit);
  if (fw) {
    y += f * 0.9;
    const d = Math.round(px('trialfit.t') * 1.15), tx = d + f * 0.55, top = y;
    const L0 = lines(fw, 'trialfit.t', ALL_LINES, tx);
    const cy = top + (L0.length > 1 ? lh('trialfit.t') / 2 : (y - top) / 2) + px('trialfit.t') * 0.04, r = d / 2, cx = r;
    rects.push({ x: 0.75, y: cy - r + 0.75, w: d - 1.5, h: d - 1.5, r: r - 0.75, look: 'trialfit.ring' });
    const q = r * 0.36;
    // a cross (does not fit), a tick (fits) or a dash (cannot tell), each one stroke or two
    if (fit!.verdict === 'no') { paths.push({ pts: [cx - q, cy - q, cx + q, cy + q], look: 'trialfit.x' }, { pts: [cx + q, cy - q, cx - q, cy + q], look: 'trialfit.x' }); }
    else paths.push({ pts: fit!.verdict === 'fits' ? [cx - r * 0.34, cy + r * 0.02, cx - r * 0.08, cy + r * 0.28, cx + r * 0.36, cy - r * 0.24] : [cx - q, cy, cx + q, cy], look: 'trialfit.x' });
    y = Math.max(y, cy + r);
  }
  const H = Math.max(minH, Math.ceil(y + f * 0.35));
  if (rest) packRest(rest, { texts, rects, paths, H }, y + f * 1.2, W, f, meas);
  return { texts, rects, paths, H };
}

/** Lays `rest` into the room between y and the card's foot: a hairline, its title, then whole rows while they fit (never a row cut, never the card taller). */
function packRest(rest: RestList, L: TrialLayout, y0: number, W: number, f: number, meas: Measure): void {
  // (a list of trial names takes two lines, or more while every row still fits, so few rows fill the room rather than leave it empty)
  for (let max = 8; max > 2; max--) {
    const T: TrialLayout = { texts: [], rects: [], paths: [], H: L.H };
    if (packRestAt(rest, T, y0, W, f, meas, max) === rest.rows.length) { L.texts.push(...T.texts); L.rects.push(...T.rects); return; }
  }
  packRestAt(rest, L, y0, W, f, meas, 2);
}
function packRestAt(rest: RestList, L: TrialLayout, y0: number, W: number, f: number, meas: Measure, maxNames: number): number {
  const px = (look: string) => TYPE[look]![1] * f, wt = (look: string) => TYPE[look]![0], lh = (look: string) => px(look) * 1.32;
  const wrap = (s: string, look: string) => wrapWords(s, W, px(look), wt(look), meas, ALL_LINES);
  const foot = L.H - f * 0.35;
  const whyOf = (r: RestRow): string[] => {
    if (!r.names?.length) return r.why ? wrap(r.why, 'trial.src') : [];
    const n = r.names.length;
    for (let k = n; k >= 1; k--) {
      const s = `${r.why ? `${r.why}: ` : ''}${r.names.slice(0, k).join(', ')}${k < n ? `, and ${n - k} more` : ''}`;
      const ls = wrap(s, 'trial.src');
      if (ls.length <= maxNames || k === 1) return ls;
    }
    return [];
  };
  const blocks: { lines: [string, string][]; h: number }[] = [];
  for (const r of rest.rows) {
    const lines: [string, string][] = [...wrap(r.head, 'trial.lab').map((l) => [l, 'trial.lab'] as [string, string]), ...whyOf(r).map((l) => [l, 'trial.src'] as [string, string])];
    blocks.push({ lines, h: lines.reduce((a, [, k]) => a + lh(k), 0) + f * 0.55 });
  }
  const titleH = f * 0.8 + lh('trial.src');
  let y = y0;
  if (!blocks.length || y + titleH + blocks[0]!.h - f * 0.55 > foot) return 0;
  L.rects.push({ x: 0, y, w: W, h: 1, r: 0, look: 'trial.track' });
  y += f * 0.8;
  L.texts.push({ x: 0, y: y + px('trial.src'), t: rest.title, look: 'trial.v', anchor: 'start' });
  y += lh('trial.src') + f * 0.35;
  let n = 0;
  for (const b of blocks) {
    if (y + b.h - f * 0.55 > foot) break;
    for (const [t, k] of b.lines) { L.texts.push({ x: 0, y: y + px(k), t, look: k, anchor: 'start' }); y += lh(k); }
    y += f * 0.55;
    n++;
  }
  return n;
}

/** The card's spoken summary (and whether the patient fits). */
export function trialWords(t: Trial, fit: Fit | null = null): string {
  const eff = effectOf(t), fw = fitWords(fit);
  return `${t.name}, ${trialSource(t)}. ${t.setting}. ${t.endpoint}: ${t.arms.map((a) => `${a.label} ${a.rate}%`).join(', ')}${t.km ? ' (Kaplan–Meier)' : ''}.${eff ? ` ${eff}.` : ''}${fw ? ` ${fw}.` : ''}${t.status === 'checked' ? '' : ` ${UNCHECKED}.`}`;
}

/** A value the model gives in words, as long as the longest it gives ("No ascites; earlier decompensation not in the model"), for the tallest fit line. */
const LONG_VALUE = 'No ascites; earlier decompensation not in the model, as recorded';
/** Every fit line a trial can carry, at its longest: none, each rule that can keep the patient out (with the longest value), a full match naming every rule
 *  still open and every rule from a case history, a partial match and cannot tell. */
export function fitsOf(t: Trial): (Fit | null)[] {
  const entry = (t as { entry?: { rule?: string; minor?: boolean }[] }).entry ?? [];
  const rule = (e: { rule?: string }) => String(e.rule ?? '');
  const no = entry.map((e) => ({ verdict: 'no' as const, rows: [{ rule: rule(e), state: 'no', value: LONG_VALUE }] }));
  const rows = entry.map((e) => (e.minor ? { rule: rule(e), state: 'na', defining: false } : { rule: rule(e), state: 'yes', source: 'case', defining: true }));
  return [null, ...no, { verdict: 'fits', rows, met: entry.length, of: entry.length }, { verdict: 'unknown', rows: [], met: 9, of: 9 }, { verdict: 'unknown', rows: [], met: 0, of: 0 }];
}
/** The tallest any trial card can stand at this width and size, over every trial and every fit line it can carry (the widget's Closest trial lands at this height). */
export function tallestTrialH(ids: readonly string[], W: number, f: number, meas: Measure, opts: TrialOpts = {}): number {
  let h = 0;
  for (const id of ids) {
    const t = trialOf(id);
    if (t) for (const fit of fitsOf(t)) h = Math.max(h, trialLayout(t, W, f, meas, fit, { ...opts, minH: 0, rest: null }).H);
  }
  return h;
}

/** The words of the Closest trial card when no trial is near the patient (owner, 1 Dec 3:21 PM: "closest trial is just empty; shouldn't be"). */
export const NO_TRIAL = {
  head: 'No trial is close to this patient yet',
  body: 'The landmark trials enrolled patients with cirrhosis and portal hypertension. Here is what each needs that this patient does not have.',
} as const;
/** That card's layout: its two lines, then what the trials need (`rest`), packed down the card's height `minH` (the height a trial's card takes on that screen, so the card
 *  never changes size when a trial comes near, and its room is used, not left empty). */
export function noTrialLayout(W: number, f: number, meas: Measure, minH = 0, rest: RestList | null = null): TrialLayout {
  const texts: TText[] = [];
  const px = (look: string) => TYPE[look]![1] * f, wt = (look: string) => TYPE[look]![0], lh = (look: string) => px(look) * 1.32;
  let y = 0;
  const lines = (s: string, look: string) => {
    for (const l of wrapWords(s, W, px(look), wt(look), meas, ALL_LINES)) { texts.push({ x: 0, y: y + px(look), t: l, look, anchor: 'start' }); y += lh(look); }
  };
  lines(NO_TRIAL.head, 'trial.name');
  y += f * 0.35;
  lines(NO_TRIAL.body, 'trial.v');
  const L: TrialLayout = { texts, rects: [], paths: [], H: Math.max(minH, Math.ceil(y + f * 0.35)) };
  if (rest) packRest(rest, L, y + f * 0.9, W, f, meas);
  return L;
}
