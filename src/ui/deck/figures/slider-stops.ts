// Slider slides in the Lecture notes (owner, 14 Dec 2026: "Slider slides where I can change a slider should get multiple figures at set intervals of the slider"). A slide whose card carries
// a what-if slider that moves the model prints SEVERAL figures along the slider instead of the one at the slide's own value: both ends and evenly spaced values between, each named by its
// value and the key reading there, so the reader sees the trend a listener would see by dragging. Pure: node judges the stops and the words over every talk; the walk (snap-walk.ts) takes
// the pictures.
import { movesReadings, type WhatIf } from '../../../decks/controls.ts';
import type { Slide } from '../../../decks/schema.ts';
import { TILE } from '../../charts/tiles.generated.ts';
import { valueText, type Fp } from '../../text/tokens.ts';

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

/** How far along between the two ends a value stands, in a word or two: the nearest simple fraction, else a percentage. */
const FRACTIONS: [number, string][] = [[1 / 4, 'a quarter'], [1 / 3, 'a third'], [1 / 2, 'halfway'], [2 / 3, 'two thirds'], [3 / 4, 'three quarters']];
const along = (share: number): string => FRACTIONS.find(([f]) => Math.abs(f - share) < 0.02)?.[1] ?? `${Math.round(share * 100)}% along`;
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** The words of one value of the slider, short: a number and its unit where the slider has one, else the end's own word at an end and how far along between (a quarter, halfway) elsewhere. */
export function valueWords(w: Pick<WhatIf, 'min' | 'max' | 'step' | 'unit' | 'ends'>, x: number): string {
  if (w.unit) return `${+x.toFixed(w.step >= 1 ? 0 : 1)} ${w.unit}`;
  const span = w.max - w.min, share = span > 0 ? (x - w.min) / span : 0;
  if (w.ends) {
    if (share < 1e-9) return w.ends[0];
    if (share > 1 - 1e-9) return w.ends[1];
    return cap(along(share));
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
  const reading = key && T && value && /\d/.test(value) ? { name: T.long ?? T.t, value } : undefined;
  return { name: w.label, value: valueWords(w, x), ...(reading ? { reading } : {}) };
}

/** The setting as one line for a screen reader and a caption fallback: "Fibrosis: Severe; Liver stiffness 22 kPa". */
export const settingLine = (g: Setting): string => `${g.name}: ${g.value}${g.reading ? `; ${g.reading.name} ${g.reading.value}` : ''}`;

/** The longest a panel's label may be (the notes' group contract, figures/group.ts). */
export const LABEL_MAX = 32;
/** The label a panel carries under the group's one caption: the slider's name, its value and the key reading where they fit in LABEL_MAX characters, else the shorter forms in turn. */
export function labelOf(g: Setting): string {
  const r = g.reading ? `${g.reading.name} ${g.reading.value}` : '';
  const forms = [`${g.name}: ${g.value}${r ? ` · ${r}` : ''}`, `${g.name}: ${g.value}`, `${g.value}${r ? ` · ${r}` : ''}`, g.value];
  return forms.find((t) => t.length <= LABEL_MAX) ?? g.value.slice(0, LABEL_MAX);
}
