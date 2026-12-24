// How a slide's braces print, as the card prints them (callout-math.js valueText, presenter-words.js rich): one place for every deck and for the line on the card.
//   {hvpg}  a reading as its tile prints it, with its unit      {hvpg:0}  the same whole      {ppg@clot}  the reading at another slide of the deck
//   {map:mean}  the mean arterial pressure alone ("76 mmHg"), where the words say MAP; {map} is the blood pressure with its mean in brackets
//   {>=10 mmHg}  a cut-off, its sign kept                         {2 to 3 mg/24 h}  a typed number (a rule, not the patient)      {#2}  a figure's step marker
import { TILE } from '../charts/tiles.generated.ts';
import { fmt, NOT_SHOWN, plateletReading, unitAfter } from '../charts/fmt.ts';
import { meanOf } from '../charts/mean.ts';
import { varixFloorRunning } from '../cuts.ts';
import { VALUE_PENDING } from '../../engine/hales/portal/pressure-cuts.js';
import { readingGoneWord, readingGone, readingNotMeasurable, NOT_MEASURABLE } from '../../engine/hv-flag.ts';
import { readingOrLeak } from '../../engine/wedge-leak.ts';

export { meanOf };
export type Fp = Readonly<Record<string, number | boolean | null | undefined | number[]>>;
export { VALUE_PENDING };

/** A reading as the card prints it in words (callout-math.js valueText): to its tile's decimals, with its unit; a whole number when asked; "…" while unknown. */
const bp = (sbp: number, dbp: number, map: number) => {
  const r = (v: number) => String(Math.round(v));
  if (!Number.isFinite(map)) return NOT_SHOWN;
  return Number.isFinite(sbp) && Number.isFinite(dbp) ? `${r(sbp)}/${r(dbp)} (${r(meanOf(sbp, dbp, map))})` : `MAP ${r(map)}`;
};
/** The mean alone out of a printed blood pressure ("107/60 (76) mmHg" -> "76 mmHg"): the room a {map:mean} needs is the bracket's, never the whole pressure's. */
export const meanPart = (bpText: string): string => { const m = /\((\d+)\)/.exec(bpText); return m ? `${m[1]} mmHg` : bpText.replace(/^MAP /, ''); };
/** Where a reading is printed: in a tile or a table cell ('tile'), where a word may stand in for the number ("Use the PSG", "Not measurable"), or inside a sentence ('prose': a slide's line,
 *  its notes, the Presenter view, the handout, the lecture export), where a tile's word breaks the sentence ("The HVPG falls to Use the PSG", review 3 Dec L-01). */
export type Place = 'tile' | 'prose' | 'paper';
/** The pressures read at one place in the circuit (a station), as against a gradient between two (HVPG, PPG, EUS-PPG, across a stent). On paper ('paper': the printed notes) every
 *  pressure and every gradient prints whole, as the charts print a station (owner, 14 Dec 2026: "Whole numbers for stations", then "Round gradients whole too"; Sites 7 said
 *  "the right atrium is 3.5 mmHg" over a chart that read 3). The app is unchanged. */
/** Whether a reading prints whole on paper: every reading in mmHg, a station or a gradient. The one rule for the notes' words, tables, readouts and keys. */
export const paperWholeKey = (key: string): boolean => TILE[key]?.u === 'mmHg';
/** A reading that is the difference of two others the page prints beside it, as paper works it: from those two AS PRINTED, so a reader's sum on the page gives it. The abdominal perfusion
 *  pressure is the MAP minus the IAP (its tile's own definition): Kidney 5 printed "118/68 (85) mmHg and an IAP of 7 mmHg ... the APP is 77 mmHg", the model's 84.45 − 7.40 (design lead,
 *  15 Dec, NUMBERS: "MAP 85 minus IAP 7 printed as APP 77"). The MAP in it is the one the blood pressure prints in its brackets (charts/mean.ts meanOf). */
export const PAPER_DIFFERENCE: Readonly<Record<string, readonly [string, string]>> = { rpp: ['map', 'iap'] };
/** A gradient and the two stations it is the difference of, [high, low]: the HVPG is the wedged less the free hepatic venous pressure, the PPG the portal vein less the IVC (the tiles' own
 *  definitions, table-marks.js). On paper every station and every gradient prints whole, each rounded once from its own raw number, so 20.4 less 7.5 (13 beside a WHVP of 20 and an FHVP of 8)
 *  does not subtract. The gradient decides thresholds and keeps its own rounding; the LOW station takes the rounding difference, so the page's subtraction checks (owner, 15 Dec, H3:
 *  "keep the gradient's own rounding and adjust the low station by the rounding difference"). The EUS-PPG and the stent's drop stand between points no tile prints, and are left. */
export const PAPER_GRADIENT: Readonly<Record<string, readonly [string, string]>> = { hvpg: ['whvp', 'fhvp'], ppg: ['pv', 'ivc'] };
/** The gradient a station is the low end of, with its high end: fhvp of the hvpg, ivc of the ppg. */
const LOW_END: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(Object.entries(PAPER_GRADIENT).map(([g, [hi, lo]]) => [lo, [g, hi] as const]));
/** A volume left after an amount taken off, as paper works it: the printed start less the printed amount, each as its tile prints it, so a reader's subtraction on the page gives it. The albumin
 *  talk's tap printed "6.4 L ... drains 6 L, leaving 0.5 L" (the model's 6.449 less its 5.998 left 0.451, each rounded alone); it prints 0.4 (owner, 15 Dec: "print the remainder as the printed
 *  start minus the printed drain"). Returns the remainder in the reading's own unit (mL for the ascites), or null where the rule does not apply: an unknown start, a drain that is not smaller
 *  than the start, or a remainder that is more than the last digit's rounding from the model's own (a different thing, left alone). */
export function paperLeft(key: string, start: unknown, taken: number, own: unknown): number | null {
  const T = TILE[key], num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  if (!T || !num(start) || !num(own) || !(taken > 0)) return null;
  const x = T.x ?? 1, d = T.d ?? 1, step = 10 ** -d;
  // (a reading as its tile prints it, in the tile's own unit, to the tile's decimals)
  const shown = (v: number) => Number(fmt(v * x, d).replace('−', '-'));
  const left = Number((shown(start) - shown(taken)).toFixed(d));
  // (only ever the last digit's rounding: a remainder further from the model's own is a different thing, left alone)
  return left >= step && Math.abs(left - shown(own)) <= step * 1.001 ? Math.round(left / x) : null;
}
/** A reading's number as paper prints it, rounded once from the model's own value; a difference from its printed parts (PAPER_DIFFERENCE); the MAP as its brackets print it. Null where
 *  the reading is not a whole number on paper or is not known. */
export function paperNumber(key: string, fp: Readonly<Record<string, unknown>> | null | undefined): number | null {
  const v = readingOrLeak(key, fp), num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  if (key === 'map') return num(v) ? meanOf(fp!.sbp as number, fp!.dbp as number, v) : null;
  const parts = PAPER_DIFFERENCE[key];
  if (parts) {
    const a = paperNumber(parts[0], fp), b = paperNumber(parts[1], fp);
    if (a != null && b != null) return a - b;
  }
  const own = paperWholeKey(key) && num(v) ? Math.round(v) : null;
  // (a gradient printed beside its whole stations: the low station is the high one less the gradient, only ever by the last digit's rounding)
  const low = LOW_END[key];
  if (own != null && low && fp && !readingGone(low[0], fp as Fp)) {
    const g = paperNumber(low[0], fp), hi = paperNumber(low[1], fp);
    if (g != null && hi != null && Math.abs(hi - g - own) <= 1) return hi - g;
  }
  return own;
}
/** A pressure's reading or its change, written whole for paper: every decimal number in the text rounded ("8.3" -> "8", "+17.0 vs healthy" -> "+17 vs healthy"); a change that rounds to
 *  nothing loses its sign. */
export const paperWhole = (text: string): string => text.replace(/([+−-]?)(\d+\.\d+)/g, (_, sign: string, num: string) => {
  const r = Math.round(Number(num));
  return r === 0 ? '0' : `${sign}${r}`;
});
/** A pressure as a chart or a figure prints it: on paper whole, rounded ONCE from the model's own number, never from the tenth the card prints (9.46 is 9 on paper, as in the words and
 *  the tables; rounding the card's "9.5" again made it 10 beside words that said 9: design lead, 15 Dec, NUMBERS); on screen the card's own text, `screen`, unchanged. */
export const paperOnce = (v: number | null | undefined, paper: boolean, screen: string): string => (paper && v != null && Number.isFinite(v) ? fmt(v, 0) : screen);
/** What a reading that is not taken says inside a sentence: lower case, no instruction, so "the HVPG is not measurable" reads as words. A slide's own words never put such a reading in a sentence
 *  (tests/prose-tokens.test.ts expands every line in every state its slide and its buttons give); this is only what a live state no slide planned prints. */
export const PROSE_NOT_MEASURABLE = NOT_MEASURABLE.toLowerCase();
export const PROSE_BESIDE_STENT = 'not read with a stent in';
export const proseGoneWord = (key: string, fp: Fp | null | undefined): string | null =>
  (readingGone(key, fp) ? (readingNotMeasurable(key, fp) ? PROSE_NOT_MEASURABLE : PROSE_BESIDE_STENT) : null);
export function valueText(key: string, fp: Fp | null | undefined, whole = false, place: Place = 'tile', mean = false, tenths = false): string {
  const T = TILE[key], v = readingOrLeak(key, fp);
  // (the HVPG of a patient whose hepatic vein is blocked is no number: ui/cuts.ts, "Not measurable")
  // (or beside a stent: no HVPG is read, the PSG is, F-17: hv-flag.ts)
  const gone = place === 'tile' ? readingGoneWord(key, fp) : proseGoneWord(key, fp);
  if (place === 'paper' && paperWholeKey(key) && !tenths) whole = true;
  if (gone) return gone;
  if (!T || typeof v !== 'number' || !Number.isFinite(v)) return VALUE_PENDING;
  const floor = varixFloorRunning(key, v);
  if (floor) return floor;
  if (key === 'plt') return plateletReading(v);
  if (key === 'map' && mean) return `${meanOf(fp!.sbp as number, fp!.dbp as number, v)} ${T.u}`;
  if (key === 'map') return `${bp(fp!.sbp as number, fp!.dbp as number, v)} ${T.u}`;
  // (paper: one rounding, from the model's number; a difference from its parts as printed: paperNumber)
  const onPaper = place === 'paper' && !tenths ? paperNumber(key, fp) : null;
  if (onPaper != null) return `${fmt(onPaper, 0)}${unitAfter(T.u)}`;
  return `${fmt(v * (T.x ?? 1), whole ? 0 : T.d ?? 1)}${unitAfter(T.u)}`;
}

export type Token =
  | { kind: 'value'; key: string; whole: boolean; at: string | null; mean?: true }
  | { kind: 'cut'; text: string }
  | { kind: 'literal'; text: string }
  | { kind: 'step'; n: number };

/** A cut-off keeps its sign: "≥10 mmHg" (table-marks.js cutText). */
export const cutText = (c: string) => c.replace(/^>=\s*/, '≥').replace(/^<=\s*/, '≤').replace(/^([<>≥≤])\s+/, '$1');

/** What the inside of one pair of braces is, in the order: a step marker, a reading, a reading whole, a reading at another slide, a cut-off, a typed number. */
export function parseToken(body: string): Token {
  let m: RegExpExecArray | null;
  if ((m = /^#(\d+)$/.exec(body))) return { kind: 'step', n: Number(m[1]) };
  if (TILE[body]) return { kind: 'value', key: body, whole: false, at: null };
  // ({key:0} asks for a whole number only where the tile prints one: a pressure is one number at one decimal on a slide, in its words as on its chart, tests/one-number.test.ts)
  if ((m = /^(\w+):0$/.exec(body)) && TILE[m[1]!]) return { kind: 'value', key: m[1]!, whole: TILE[m[1]!]!.d === 0, at: null };
  if ((m = /^(\w+)@([\w-]+)$/.exec(body)) && TILE[m[1]!]) return { kind: 'value', key: m[1]!, whole: false, at: m[2]! };
  // (the MAP alone, where the words name the MAP: "lowers his MAP to 76 mmHg", never "to 107/60 (76) mmHg": review 4 Dec W-11)
  if ((m = /^map:mean(?:@([\w-]+))?$/.exec(body))) return { kind: 'value', key: 'map', whole: true, at: m[1] ?? null, mean: true };
  if (/^[<>≥≤]=?/.test(body)) return { kind: 'cut', text: cutText(body) };
  return { kind: 'literal', text: body };
}

/** Every `{…}` of a text, in order. */
export function tokensOf(text: string): { raw: string; token: Token }[] {
  return [...text.matchAll(/\{([^}]+)\}/g)].map((m) => ({ raw: m[0], token: parseToken(m[1]!) }));
}

/** A text with its braces filled in as the card prints them: plain text, for the accessible name, the handout and the number test. `fpAt(id)` gives another slide's fingerprint. */
/** On paper a reading the words call approximate ("about", "around", "roughly", "nearly", "~") prints whole: "about 11.0 mmHg" claimed a precision the word denies (Sites 6, 14 Dec). */
export const APPROXIMATE = /(?:\babout|\baround|\broughly|\bnearly|~)\s*$/i;
/** The two readings a page sets side by side to say they agree but are not the same number: the wedged and the sinusoidal pressure. Where one text or one figure prints both, paper keeps
 *  each to a tenth, or both read "18" (owner, 18 Dec 2026: "those should be decimal 18.something to show that they're different"). */
export const TENTHS_PAIR: readonly [string, string] = ['whvp', 'sin'];
export const hasTenthsPair = (text: string): boolean => TENTHS_PAIR.every((k) => new RegExp(`\\{${k}(?:@[\\w-]+)?(?::0)?\\}`).test(text));
export function plainText(text: string, fp: Fp | null, fpAt: (id: string) => Fp | null = () => null, place: 'prose' | 'paper' = 'prose'): string {
  return text.replace(/\{([^}]+)\}/g, (_, body: string, at: number) => {
    const t = parseToken(body);
    switch (t.kind) {
      case 'value': {
        const tenths = place === 'paper' && TENTHS_PAIR.includes(t.key) && hasTenthsPair(text);
        return valueText(t.key, t.at ? fpAt(t.at) : fp, !tenths && (t.whole || (place === 'paper' && APPROXIMATE.test(text.slice(0, at)))), place, !!t.mean, tenths);
      }
      case 'cut': return t.text;
      case 'literal': return t.text;
      case 'step': return String(t.n);
    }
  });
}
