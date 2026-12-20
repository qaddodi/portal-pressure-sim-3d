// The lens ramps and colours, per look. Once a copy of the original table; since 4 Dec 2026 (UI review C-01) the per-look ones are read from the one look table,
// theme-tokens.js (ramp-*, artery, flow-*, tr-*), so the figure, its key and the page's stylesheet cannot disagree (tests/palette-one-source.test.ts).
import '../../looks/looks.ts';   // (the figure's tones are laid over the table first)
import { tokensOfLook } from '../../ui/charts/kit/theme-tokens.js';
export type Ramp = readonly (readonly [string, number])[];
export interface LensTokens {
  pressure: Ramp; flow: Ramp; velocity: Ramp; heat: Ramp; drop: Ramp; oxygen: Ramp;
  artery: string; flowNormal: string; flowReversed: string; trPv: string; trIvc: string; trVar: string;
}
type Id = 'light' | 'soft' | 'dark' | 'navy' | 'black';
/** A ramp token ("#B8D5ED 0, #85B6E9 5, …") as its stops. */
const ramp = (css: string): Ramp => css.split(',').map((s) => { const [c, at] = s.trim().split(/\s+/); return [c!.toUpperCase(), Number(at)] as const; });
function lensTokens(id: Id): LensTokens {
  const t = tokensOfLook(id) as Record<string, string>;
  // (a hex as the lens has always held it, upper case)
  const need = (n: string) => { const v = t[n]; if (v == null) throw new Error(`lens token ${n} is not in the ${id} look`); return /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : v; };
  return {
    pressure: ramp(need('ramp-pressure')), flow: ramp(need('ramp-flow')), velocity: ramp(need('ramp-velocity')), heat: ramp(need('ramp-heat')), drop: ramp(need('ramp-drop')), oxygen: ramp(need('ramp-oxygen')),
    artery: need('artery'), flowNormal: need('flow-normal'), flowReversed: need('flow-reversed'), trPv: need('tr-pv'), trIvc: need('tr-ivc'), trVar: need('tr-var'),
  };
}
export const LENS_TOKENS: Record<Id, LensTokens> = { light: lensTokens('light'), soft: lensTokens('soft'), dark: lensTokens('dark'), navy: lensTokens('navy'), black: lensTokens('black') };
/** The blood origin lens's five streams, SMV, IMV, splenic vein, hepatic artery, systemic: the look table's origin-* (the same in every look). */
const ORIGIN = ['origin-smv', 'origin-imv', 'origin-spleen', 'origin-artery', 'origin-systemic'].map((n) => (tokensOfLook('light') as Record<string, string>)[n]!.toUpperCase());
/** Colours that do not change with the look (styles/tokens.css :root). origin = SMV, IMV, splenic vein, hepatic artery, systemic. */
export const LENS_SHARED = { "deltaLow": "#2D6CDF", "deltaMid": "#9696A0", "deltaHigh": "#D22846", "origin": ORIGIN, "firstPassRaw": "#D9731F", "firstPassClear": "#2BB5A0", "neutral": "#9698A2", "chevron": "#14141A", "chevronLight": "#FFEEDC", "bloodInkLight": "#FFFFFF", "dye": "#C7F533" } as const;
