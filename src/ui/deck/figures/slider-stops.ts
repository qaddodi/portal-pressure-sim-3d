// Slider slides in the Lecture notes (owner, 14 Dec 2026: "Slider slides where I can change a slider should get multiple figures at set intervals of the slider"). A slide whose card carries
// a what-if slider that moves the model prints SEVERAL figures along the slider instead of the one at the slide's own value: both ends and evenly spaced values between, each named by its
// value and the key reading there, so the reader sees the trend a listener would see by dragging. Pure: node judges the stops and the words over every talk; the walk (snap-walk.ts) takes
// the pictures.
import { movesReadings, type WhatIf } from '../../../decks/controls.ts';
import type { Slide } from '../../../decks/schema.ts';
import { TILE } from '../../charts/tiles.generated.ts';
import { valueText, type Fp } from '../../text/tokens.ts';
import { fraction } from '../../text/fraction.ts';
import { LABEL_MAX } from './group.ts';

/** The slider counts tried, in order of preference: four figures when the four values fall on the slider's own step (6 to 12 mm in steps of 1 gives 6, 8, 10, 12), else five (a slider from
 *  0 to 1 gives quarters), else three; else four snapped to the step. Never fewer than three or more than five. */
const COUNTS = [4, 5, 3] as const;

/** The values a slider slide's figures are taken at: the slider's low end, its high end and evenly spaced values between, each on the slider's step. Pure. */
export function figureStops(w: Pick<WhatIf, 'min' | 'max' | 'step'>): number[] {
  const step = w.step > 0 ? w.step : (w.max - w.min) / 20 || 1, dp = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9)) + 1;
  const at = (n: number, k: number, snap: boolean): number => {
    const raw = k >= n - 1 ? w.max : w.min + ((w.max - w.min) * k) / (n - 1);
    return +Math.min(w.max, Math.max(w.min, snap ? w.min + Math.round((raw - w.min) / step) * step : raw)).toFixed(dp);
  };
  for (const n of COUNTS) {
    const raw = Array.from({ length: n }, (_, k) => at(n, k, false)), snapped = Array.from({ length: n }, (_, k) => at(n, k, true));
    if (raw.every((v, k) => Math.abs(v - snapped[k]!) < step * 1e-6)) return snapped;
  }
  return [...new Set(Array.from({ length: COUNTS[0] }, (_, k) => at(COUNTS[0], k, true)))];
}

/** A slide that prints its figures along its slider: the slider moves the model (an instrument's own slider moves no figure) and the slide shows the figure. */
export const sliderOf = (s: Slide): WhatIf | null => {
  const w = s.controls?.whatIf;
  return w && movesReadings(w) ? w : null;
};

/** How far along between the two ends a value stands: the nearest simple fraction (1⁄4 1⁄3 1⁄2 2⁄3 3⁄4: the ends have their own words), else a percentage. Written as numerator, fraction slash and
 *  denominator, which every face of the app and of the PDF carries: the one-character ⅓ and ⅔ are in none of them (text/fraction.ts). */
const FRACTIONS: [number, string][] = [[1 / 4, fraction(1, 4)], [1 / 3, fraction(1, 3)], [1 / 2, fraction(1, 2)], [2 / 3, fraction(2, 3)], [3 / 4, fraction(3, 4)]];
const along = (share: number): string => FRACTIONS.find(([f]) => Math.abs(f - share) < 0.02)?.[1] ?? `${Math.round(share * 100)}%`;

/** The words of one value of the slider, short: a number and its unit where the slider has one, else the end's own word at an end and how far along between (a quarter, halfway) elsewhere. */
export function valueWords(w: Pick<WhatIf, 'min' | 'max' | 'step' | 'unit' | 'ends'>, x: number): string {
  if (w.unit) return `${+x.toFixed(w.step >= 1 ? 0 : 1)} ${w.unit}`;
  const span = w.max - w.min, share = span > 0 ? (x - w.min) / span : 0;
  if (w.ends) {
    if (share < 1e-9) return w.ends[0];
    if (share > 1 - 1e-9) return w.ends[1];
    return along(share);
  }
  return String(+x.toFixed(2));
}

/** What a slider figure says of itself, beside its number: the slider's name, its value in words and the key reading there (the slide's own first tile, as the card prints it). */
export interface Setting { name: string; value: string; reading?: { name: string; value: string } }

/** The key reading of a slide: the tile its card leads with, or null. */
export const keyReading = (s: Slide): string | null => {
  return [...(s.tiles?.key ?? []), ...(s.tiles?.keys ?? [])].find((k) => !!TILE[k]) ?? null;
};
/** The slider figure's setting at value `x`, `fp` being the model's readings there (null when they are not in). */
export function settingOf(s: Slide, x: number, fp: Fp | null): Setting | null {
  const w = sliderOf(s);
  if (!w) return null;
  const key = keyReading(s), T = key ? TILE[key] : null;
  const value = key && fp ? valueText(key, fp, false, 'prose') : '';
  const reading = key && T && value && /\d/.test(value) ? { name: T.n ?? T.t, value } : undefined;
  return { name: w.label, value: valueWords(w, x), ...(reading ? { reading } : {}) };
}

/** The setting as one line for a screen reader and a caption fallback: "Fibrosis: Severe; Liver stiffness 22 kPa". */
export const settingLine = (g: Setting): string => `${g.name}: ${g.value}${g.reading ? `; ${g.reading.name} ${g.reading.value}` : ''}`;

/** How much of the reading a panel's label holds, the same for every panel of one slider (so the group's caption reads evenly): the reading's name and number ('name'), the number and its unit alone
 *  ('number'), or the value alone. Chosen from the widest the label can come to: the longest value word, the reading's name and a number of up to nine characters ("99.9 mmHg"). */
export type LabelForm = 'name' | 'number' | 'value';
export function labelForm(s: Slide): LabelForm {
  const w = sliderOf(s), key = keyReading(s), T = key ? TILE[key] : null;
  if (!w || !T) return 'value';
  const widest = Math.max(...figureStops(w).map((x) => valueWords(w, x).length)), SEP = 3, NUM = 9;
  return widest + SEP + (T.n ?? T.t).length + 1 + NUM <= LABEL_MAX ? 'name' : widest + SEP + NUM <= LABEL_MAX ? 'number' : 'value';
}
/** The label a panel carries under the group's one caption: the slider's value and, in the form the slider's panels share, the key reading there. The slider's own name stays on the figure
 *  (`data-setting`) for the caption that heads the group; it is not repeated in every panel's label. */
export function labelOf(g: Setting, form: LabelForm = 'name'): string {
  // (the form is chosen from a guess at the reading's width, nine characters; a reading that runs longer ("BP 114/65 (81) mmHg") steps down a form, never cut mid-word: the cut printed
  // "BP 114/65 (81) m", owner's audit 14 Dec 2026)
  const forms: LabelForm[] = form === 'name' ? ['name', 'number', 'value'] : form === 'number' ? ['number', 'value'] : ['value'];
  for (const f of forms) {
    const r = g.reading && f !== 'value' ? (f === 'name' ? `${g.reading.name} ${g.reading.value}` : g.reading.value) : '';
    const said = r ? `${g.value} · ${r}` : g.value;
    if (said.length <= LABEL_MAX) return said;
  }
  // (a value word longer than the room is cut at its last whole word)
  const cut = g.value.slice(0, LABEL_MAX + 1), at = cut.lastIndexOf(' ');
  return (g.value.length <= LABEL_MAX ? g.value : at > 0 ? cut.slice(0, at) : g.value.slice(0, LABEL_MAX)).trimEnd();
}
