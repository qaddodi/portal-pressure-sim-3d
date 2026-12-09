// A reading's width is fixed for the slide (Plan 45): its arrival ("…" → "9.8 mmHg"), its ticks ("9.8" → "10.2") and a slider never re-wrap the words around it. The Roll's sizer holds this text,
// not the shown one: every digit is a zero (the digits are tabular: one width each), a whole part under two digits gets a second, a value that can be negative has a minus slot, and a reading
// not yet known ("…") reserves a typical value and its unit. Pure; tests/roll-reserve.test.ts pins it.
import { TILE } from '../charts/tiles.generated.ts';
import { PLATELET_UNIT, unitAfter } from '../charts/fmt.ts';
import { VALUE_PENDING, valueText } from '../text/tokens.ts';
import { NOT_MEASURABLE } from '../cuts.ts';

/** The readings that can come out below zero (a difference of two pressures): they hold a minus sign's room. */
export const SIGNED: ReadonlySet<string> = new Set(['dipsDp', 'eus', 'hvpg', 'ppg', 'rpp']);
const MINUS = '−';
/** The least digits in a whole part: a blood pressure reads three ("120/80 (93)"), the platelets' thousands three ("150K"), every other reading two. */
const leastDigits = (key?: string): number => (key === 'map' || key === 'plt' ? 3 : 2);

/** What else a reading's box has to hold on this slide.
 *  `seen`: the texts the reading takes on the slide (a time-lapse's two ends and every day of its chart): the box is as wide as the widest of them and no wider, so no padding stands after a reading that never gets that long
 *  ("16.5 mmHg,   the serum albumin falls and 3.8 L   of ascites", recompensation 4, review bbe955e5).
 *  `minus`: whether a reading that can go below zero holds a minus slot while it is not negative (only a slider or a strain can take it there; false on every other slide: "1.4 mmHg   and varices are rare", varices 8). */
export interface ReserveOpts { seen?: readonly string[]; minus?: boolean; /** the slider can only raise the reading (fibrosis, cirrhosis), so no minus slot stands in front of it, but it still holds two whole digits (a slider can reach 10) */ raises?: boolean }

/** The slider parameters that only push pressure up from where the slide starts: a reading they drive never goes below zero, so it holds no minus slot ("6.1 mmHg.      An LSM", Stiffness 3, capture 572259fd). */
// (the response to a beta-blocker only lowers the HVPG, from a start well above zero, so its reading holds no minus slot either:
//  "12.9 mmHg,     and the blood pressure", Treatment 4, capture 49141fb9)
export const RAISING: ReadonlySet<string> = new Set(['cirrhosis', 'nsbbGain']);
/** Whether a slide's controls can only raise its readings: a slider whose every parameter is in RAISING, and no strain. */
export const raisesOnly = (ctl?: { whatIf?: { paths: readonly string[] }; strain?: unknown }): boolean => !!ctl?.whatIf && !ctl.strain && ctl.whatIf.paths.length > 0 && ctl.whatIf.paths.every((p) => RAISING.has(p));

/** `still`: no control on the slide can bring a very different reading (no slider, hold-to-strain, time-lapse or patient switch), so a shown reading reserves only its own width: the padding (a second digit, a minus slot)
 *  is for a reading that can change its size, and left after one that cannot it reads as a gap before the next word, "18.2 mmHg   to" and "1.1 L   of ascites" (TIPS Doppler review, 23 Nov 2026).
 *  A reading not yet in reserves its typical value, so its arrival does not re-wrap the line. */
export function reserveOf(text: string, key?: string, whole = false, still = false, opts: ReserveOpts = {}): string {
  // (a reading that cannot be taken is a word, with no digits to pad and no minus to hold room for)
  if (still && text !== VALUE_PENDING || text === NOT_MEASURABLE) return text;
  const unit = key ? (TILE as Record<string, { u?: string } | undefined>)[key]?.u ?? '' : '';
  const slot = opts.minus === false || opts.raises ? '' : key && SIGNED.has(key) ? MINUS : '';
  if (text === VALUE_PENDING) {
    if (key === 'plt') return `000${PLATELET_UNIT}`;
    if (key === 'map') return `000/000 (000) ${unit}`;
    const d = (TILE as Record<string, { d?: number } | undefined>)[key ?? '']?.d, dot = d === 0 || whole ? '' : '.0';
    return `${slot}${'0'.repeat(leastDigits(key))}${dot}${unitAfter(unit)}`;
  }
  const zeros = (t: string) => t.replace(/\d/g, '0');
  // (the widest text the reading takes on the slide, digits as zeros: every digit is one width)
  if (opts.seen?.length) return [text, ...opts.seen].map(zeros).reduce((a, b) => (b.length > a.length ? b : a));
  // (an index out of 1 never has a second whole digit: a padded one stood after "0.80 /1." as a gap, tips-complete 10, audit f9a5d2e0)
  // (exact: with no slider or strain on the slide (`minus: false`) and no list of what the reading takes, the values it can show are the one it shows, so it holds its own digits and nothing more:
  //  "9.0 mmHg,   but" closes up; a slider or strain (`minus` not false) can reach 10, so it holds the second digit; an index out of 1 never has one)
  const least = key === 'he' || (opts.minus === false && leastDigits(key) === 2) ? 1 : leastDigits(key);
  // a whole part (a digit run not after a decimal point) is padded to the least; a decimal part keeps the digits its tile prints; a grouped number's later groups are three digits already
  if (key === 'plt' && text.endsWith(PLATELET_UNIT)) return `${'0'.repeat(Math.max(least, text.length - PLATELET_UNIT.length))}${PLATELET_UNIT}`;
  const body = text.replace(/[-−]/g, '').replace(/(^|[^\d.,])(\d+)/g, (_m, pre: string, d: string) => `${pre}${'0'.repeat(Math.max(least, d.length))}`).replace(/\d/g, '0');
  return `${/^[-−]/.test(text) ? MINUS : slot}${body}`;
}

/** The texts a reading's box has to hold when every one of them is known (`seen`: the values it takes on this slide, a time-lapse's days among them): the box is as wide as the widest of THEM, measured as they stand, so the
 *  digits can be proportional and a "1" takes the room of a "1", not of a "0" ("1 6.8 mmHg", "11.1  mmHg": a tabular "1" is a cell 0.2 em wider than its ink, and the zeros of the sizer stood wider than the shown digits, Precipitants 3, capture 6ec6d323).
 *  `undefined` where the values are not all known (a slider can reach any): the box then holds its zero-filled reserve, as before. */
export function altsOf(text: string, still = false, opts: ReserveOpts = {}): string[] | undefined {
  if (still || text === VALUE_PENDING || !opts.seen?.length) return undefined;
  const all = [...new Set([text, ...opts.seen])].filter((t) => t !== VALUE_PENDING);
  return all.length ? all : undefined;
}

/** The two ends of a reading that prints from its whole fingerprint (the blood pressure with its two numbers, the platelets in thousands), as the card prints them: its lowest and its highest.
 *  They stand as `seen`, so "175K" and "117/69 (82)" hold their own width and no gap stands after them (cause treated 11, capture 49141fb9). */
export function printedEnds(key: string, fps: readonly Readonly<Record<string, number | null | undefined>>[], whole = false): readonly string[] | undefined {
  const have = fps.filter((f) => typeof f[key] === 'number' && Number.isFinite(f[key]));
  if (!have.length) return undefined;
  const by = [...have].sort((a, b) => (a[key] as number) - (b[key] as number));
  return [by[0]!, by[by.length - 1]!]
    .map((f) => valueText(key, f, whole, 'prose')).filter((t) => t !== VALUE_PENDING);
}

/** The texts a reading takes across a set of settled states (the slide's own and every compare button's, or a what-if slider's stops: controls-run.ts
 *  warmControls), as the card prints them. A reading none of them moves comes back as its one
 *  text, so its box is its own width and no gap stands after it; one they move holds the widest. `undefined` when the reading has no text in any of them. */
export function seenAcross(key: string, fps: readonly Readonly<Record<string, number | null | undefined>>[], whole = false): readonly string[] | undefined {
  if (key === 'map' || key === 'plt') return printedEnds(key, fps, whole);
  const t = [...new Set(fps.map((f) => valueText(key, f, whole, 'prose')))].filter((x) => x !== VALUE_PENDING);
  return t.length ? t : undefined;
}

/** Whether a slide's readings hold only their own width (no room for what another button gives):
 *  every compare button has words of its own, so each stands as its own paragraph and the press
 *  cross-fades them, and nothing on the slide (a time-lapse, a strain, a what-if slider on the
 *  model) takes a reading far from its button's number. Capture 94f3447 S14, Meso-Rex 10:
 *  "7.0 mmHg   , from" held the room of a 12.1 that only another button's paragraph shows.
 *  tests/roll-reserve.test.ts. */
export const readingsApart = (own: { variants: number; lapse: boolean; strain: boolean; slider: boolean }): boolean => own.variants > 1 && !own.lapse && !own.strain && !own.slider;

/** Whether a shared line's readings ease to their own width: the box takes the shown value's width as it rolls, the words beside it gliding,
 *  instead of holding room for the widest another button gives. The slide's only controls are compare buttons that move the model (`moves`), the line is one paragraph
 *  for every button (no `variants`), and nothing else takes a reading far (no time-lapse, strain or slider). A narrower box can only shorten a line, never lengthen it,
 *  so the card's locked height holds. Meso-Rex 8, capture 9369d93e: "92%   of normal" held the room of 125%. tests/roll-reserve.test.ts. */
export const readingsEase = (
  own: { variants: number; moves: boolean; lapse: boolean; strain: boolean; slider: boolean },
): boolean => own.variants <= 1 && own.moves && !own.lapse && !own.strain && !own.slider;
