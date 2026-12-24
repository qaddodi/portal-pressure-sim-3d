// The figure key: a slide's colour key, beside the slide pill (Mohammad, 2 Dec 2026, option B; key-dock.ts). Pure: the words, numbers and colours of a key for a lens in a look,
// all the free play legend's (scene/lenses/legend.ts: the ramps the vessels are painted from, through the vessels' transform). Its colours once came from a second the table and drew
// green for Pressure drop while the vessels were purple (22 Nov); its words and numbers did until 2 Dec. `tests/key-colours.test.ts` and `tests/key-one-model.test.ts` fail on any divergence.
import { LABEL_NAMES } from './names.ts';
import type { LookId } from '../../looks/looks.ts';
import { rampStops as lensRampStops, deltaStops, legendFor, LG_MAX } from '../lenses/legend.ts';
import type { LensId } from '../lenses/model.ts';
import { TRI_HEX, WALL_TISSUE_HEX } from '../lobule/trichrome.ts';

export interface KeyModel {
  lens: string;
  /** The lens's name, capitalised ("Pressure"). */
  name: string;
  /** A colour scale (a CSS gradient) with its end numbers (the free play legend's first and last: 0 and 30 mmHg; lens key study, 2 Dec), or named swatches. */
  scale: { gradient: string; lo: string; hi: string;
    /** the legend's own numbers along the bar, 0 to 100: the one-line key writes each under its place (Mohammad, 23 Dec 2026) */
    nums: { at: number; text: string }[]; /** the legend's middle word (Normal, 0) and the bar in two halves around it */ mid?: string; halves?: [string, string] } | null;
  swatches: { colour: string; label: string; short?: string }[] | null;
  /** The unit the lens counts in, said beside its name once: the reading labels of that unit stand bare (unit-rule.ts); null for a lens that counts in none. */
  unit: string | null;
  /** The key's words for a screen reader. */
  aria: string;
}


/** The key's gradient for a ramp lens in a look: the legend's own stops (the vessels' colours), in OKLab like the legend bar. */
export function gradientOf(lens: string, look: LookId): string {
  const stops = lens === 'delta' ? deltaStops(look) : lensRampStops(look, lens as Parameters<typeof lensRampStops>[1], lens === 'pressure' ? LG_MAX : 1);
  return `linear-gradient(in oklab to right, ${stops.map(([c, at]) => `${c} ${+at.toFixed(1)}%`).join(', ')})`;
}

/** Short names for the two-line form (a phone, an upright iPad, a phone on its side: key-dock.ts keyFormOf), decided by the screen, never by what happens to fit
 *  (Mohammad, 28 Nov: "fit almost always"). The long word stays the screen reader's. */
const SHORT: Record<string, Record<string, string>> = { system: { 'Collateral or shunt': 'Shunt' } };

/** The key's name where the lens's own name needs a word more on a slide (Mohammad, 2 Dec: "not ammonia" stays in First pass's name). */
const KEY_NAME: Partial<Record<string, string>> = { firstpass: 'First pass, not ammonia' };

/** Two half bars (low to the middle, the middle to high) for a scale whose legend names its middle (Velocity's Normal, Change's 0). */
function halves(stops: [string, number][]): [string, string] {
  const css = (list: [string, number][]) => `linear-gradient(in oklab to right, ${list.map(([c, at]) => `${c} ${+at.toFixed(1)}%`).join(', ')})`;
  return [css(stops.filter(([, p]) => p <= 50).map(([c, p]) => [c, p * 2])), css(stops.filter(([, p]) => p >= 50).map(([c, p]) => [c, (p - 50) * 2]))];
}

/**
 * The one key of a lens (lens key study, 2 Dec 2026; Mohammad picked one set of words): its name, unit, numbers and colours are the free play legend's (lenses/legend.ts legendFor),
 * wherever it stands: beside the slide pill, in the instrument card's first row, or in the lens button. Root cause it replaces: a slide's key read the copied table, so it
 * said other words than free play, had no numbers, and called Velocity's relative colour cm/s.
 */
export function keyModel(lens: string | null, look: LookId): KeyModel | null {
  if (!lens) return null;
  if (lens === STAIN_KEY) {
    // (smooth muscle is its own entry: the arteriole's coat and, in porto-sinusoidal vascular disease, a portal venule's, read in red beside the collagen's blue)
    const swatches = [{ colour: TRI_HEX.collagen, label: 'Collagen' }, { colour: WALL_TISSUE_HEX.trichrome.muscle, label: 'Smooth muscle' }, { colour: TRI_HEX.cyto1, label: 'Hepatocytes' }];
    return { lens, name: 'Trichrome', scale: null, swatches, unit: null, aria: `Trichrome stain: ${swatches.map((w) => w.label.toLowerCase()).join(', ')}` };
  }
  if (!KEY_LENSES.includes(lens)) throw new Error(`no figure key for the lens "${lens}"`);
  const g = legendFor(lens as LensId, look), name = KEY_NAME[lens] ?? g.name;
  // (Congestion counts from a reference: its unit is the title's, "mmHg above healthy"; every other ramp's is the caption's)
  const unit = g.title ? (lens === 'heat' ? g.title[1] : (g.caption ?? g.title)[1]) || null : null;
  if (g.bar) {
    const nums = g.bar.nums, lo = nums[0]!.text, hi = nums.at(-1)!.text, mid = nums.find((n) => n.at === 50 && !n.optional)?.text;
    const ramp = lens === 'since' ? 'delta' : lens;
    return {
      lens, name, swatches: null, unit,
      scale: { gradient: gradientOf(ramp, look), lo, hi, nums: nums.map(({ at, text }) => ({ at, text })), ...(mid ? { mid, halves: halves(g.bar.stops) } : {}) },
      aria: `Vessels colored by ${name.toLowerCase()}${unit ? `, ${unit}` : ''}: ${lo}${mid ? ` through ${mid}` : ''} to ${hi}`,
    };
  }
  const dots = g.dots ?? [];
  return {
    lens, name, scale: null, unit: null,
    swatches: dots.map((d) => ({ colour: d.colour, label: d.name, ...(SHORT[lens]?.[d.name] ? { short: SHORT[lens]![d.name]! } : {}) })),
    aria: `Vessels colored by ${name.toLowerCase()}: ${dots.map((d) => d.name).join(', ')}`,
  };
}

/** The key of a stained lobule (a slide's Stain button): not a lens, so it is in no lens list, and stands in the lens key's place while the stain is on (Sites 5, 17 Dec 2026). */
export const STAIN_KEY = 'stain';

/** The lenses the key table names (names.ts), then the two it never did, that the figure wears all the same. */
export const KEY_LENSES_BASE: readonly string[] = Object.keys(LABEL_NAMES.LENS_KEY);
export const KEY_LENSES: readonly string[] = [...KEY_LENSES_BASE, 'since', 'system'];
/** Whether a lens colours the figure (so it must have a key): every lens but Anatomy, which keeps the vessels' own tones. `tests/labels-deck-key.test.ts` pins that each of these is in KEY_LENSES. */
export const lensColours = (lens: LensId): boolean => lens !== 'neutral';

/** Where a lens's key stands (Mohammad, 22 Nov: "just choose best location"). The stream lenses name the same things the instrument card beside them counts
 *  (Origin: the inflows, First pass: the clearance), so their key is the first row of that card and comes and goes with it; every other key stands beside the
 *  slide pill, joined to it (2 Dec, option B; key-dock.ts). docs/HUMANIZED-DESIGN.md has the rule. */
export const CARD_KEY_LENSES: readonly string[] = ['origin', 'firstpass'];
export const keyPlace = (lens: string): 'card' | 'dock' => (CARD_KEY_LENSES.includes(lens) ? 'card' : 'dock');

/**
 * One name per lens on a screen (review F-D11, owner W19: "Pressure | Pressure drop" over a key that said "Pressure drop" again).
 * Where a button of the slide carries the lens's name, the key keeps its unit and its scale and leaves the name to the button;
 * where none does, the key names the lens. Pure: the names are lower case.
 */
export const keyNameShown = (lensName: string, controls: readonly string[]): boolean => !controls.includes(lensName.trim().toLowerCase());

