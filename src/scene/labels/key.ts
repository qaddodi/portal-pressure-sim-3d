// The figure key: a slide's colour key, drawn small on the figure instead of in the teaching card (Mohammad, 15 Oct, 2D app). Pure:
// the words and colours of a key for a lens in a look. Its words are the 2D app's (names.copied.ts LENS_KEY). Its COLOURS are the lens colour key's
// own (scene/lenses/legend.ts: the ramps the vessels are painted from, through the vessels' transform), never the 2D table: a key that kept its own
// copy drew green for Pressure drop while the vessels were purple (Mohammad, 22 Nov). `tests/key-colours.test.ts` fails on any divergence.
import { LABEL_NAMES } from './names.copied.ts';
import type { LookId } from '../../looks/looks.ts';
import { rampStops as lensRampStops, deltaStops, legendFor, LG_MAX } from '../lenses/legend.ts';
import type { LensId } from '../lenses/model.ts';
import { figureHex } from '../vessels/cel-ink.ts';
import { keyUnit } from './unit-rule.ts';

export type Scheme = 'light' | 'soft' | 'dark';
export const schemeOf = (look: LookId): Scheme => (look === 'light' ? 'light' : look === 'soft' ? 'soft' : 'dark');

export interface KeyModel {
  lens: string;
  /** The lens's name, capitalised ("Pressure"). */
  name: string;
  /** A colour scale (a CSS gradient) or named swatches. */
  scale: { gradient: string; lo: string; hi: string; /** the pressure drop key names its ends; the other scales are a bar alone */ ends: boolean } | null;
  swatches: { colour: string; label: string; short?: string }[] | null;
  /** The unit the lens counts in, said beside its name once: the reading labels of that unit stand bare (unit-rule.ts); null for a lens that counts in none. */
  unit: string | null;
  /** The key's words for a screen reader. */
  aria: string;
}

/** The 2D app names the ends of the pressure-drop key only ("a bare green bar did not say which end was which", 17 Oct design review). */
const ENDS = new Set(['drop']);

type Table = Record<string, string>;
const colours = (scheme: Scheme): Table => LABEL_NAMES.KEY_COLOURS[scheme] as unknown as Table;

/** The key's gradient for a ramp lens in a look: the legend's own stops (the vessels' colours), in OKLab like the legend bar. */
export function gradientOf(lens: string, look: LookId): string {
  const stops = lens === 'delta' ? deltaStops(look) : lensRampStops(look, lens as Parameters<typeof lensRampStops>[1], lens === 'pressure' ? LG_MAX : 1);
  return `linear-gradient(in oklab to right, ${stops.map(([c, at]) => `${c} ${+at.toFixed(1)}%`).join(', ')})`;
}

/** Short names the 2D table never gave (Mohammad, 28 Nov: "fit almost always"): a key too wide for the card's foot
 *  wears them before it leaves it (key-dock.ts). The long word stays the screen reader's. */
const SHORT_MORE: Record<string, Record<string, string>> = { direction: { Hepatopetal: 'To liver' }, system: { 'Collateral or shunt': 'Shunt' } };
const shorten = (lens: string, label: string, own?: string): string | undefined => own ?? SHORT_MORE[lens]?.[label];

export function keyModel(lens: string | null, look: LookId): KeyModel | null {
  if (!lens) return null;
  // (the two lenses the 2D key table never named: Since colours the vessels as Change does, so its key is Change's; System's key is the legend's three dots)
  if (lens === 'since') return { ...keyModel('delta', look)!, lens };
  if (lens === 'system') {
    const dots = legendFor('system', look).dots!;
    const aria = 'Vessels colored by system: portal, systemic, and the collaterals and shunts between them';
    return { lens, name: 'System', scale: null, unit: null, aria,
      swatches: dots.map((d) => ({ colour: d.colour, label: d.name, ...(shorten('system', d.name) ? { short: shorten('system', d.name)! } : {}) })) };
  }
  const spec = (LABEL_NAMES.LENS_KEY as unknown as Record<string, { name: string; ramp?: string; lo?: string; hi?: string; swatches?: { cssVar: string; label: string; short?: string }[] }>)[lens];
  if (!spec) throw new Error(`no figure key for the lens "${lens}"`);
  const name = spec.name[0].toUpperCase() + spec.name.slice(1);
  if (spec.ramp) {
    return {
      lens, name, swatches: null, unit: keyUnit(lens),
      scale: { gradient: gradientOf(spec.ramp, look), lo: spec.lo!, hi: spec.hi!, ends: ENDS.has(lens) },
      aria: `Vessels colored by ${spec.name}${keyUnit(lens) ? `, in ${keyUnit(lens)}` : ''}, ${spec.lo} to ${spec.hi}`,
    };
  }
  const t = colours(schemeOf(look));
  // Velocity's two ends are the ends of its ramp (what the vessels wear); every other swatch is a token colour put through the vessels' transform, as the legend's dots are.
  const vel = lens === 'velocity' ? lensRampStops(look, 'velocity', 1) : null;
  return {
    lens, name, scale: null, unit: keyUnit(lens),
    swatches: spec.swatches!.map((s, i) => {
      const token = t[s.cssVar.replace(/^--/, '')];
      if (!token) throw new Error(`no colour for ${s.cssVar} in the key of "${lens}"`);
      const colour = vel ? vel[i === 0 ? 0 : vel.length - 1]![0] : figureHex(token, look);
      const short = shorten(lens, s.label, s.short);
      return { colour, label: s.label, ...(short ? { short } : {}) };
    }),
    aria: `Vessels colored by ${spec.name}`,
  };
}

/** The lenses the 2D app's key table names (names.copied.ts), then the two it never did, that the figure wears all the same. */
export const KEY_LENSES_2D: readonly string[] = Object.keys(LABEL_NAMES.LENS_KEY);
export const KEY_LENSES: readonly string[] = [...KEY_LENSES_2D, 'since', 'system'];
/** Whether a lens colours the figure (so it must have a key): every lens but Anatomy, which keeps the vessels' own tones. `tests/labels-deck-key.test.ts` pins that each of these is in KEY_LENSES. */
export const lensColours = (lens: LensId): boolean => lens !== 'neutral';

/** Where a lens's key stands (Mohammad, 22 Nov: "just choose best location"). The stream lenses name the same things the instrument card beside them counts (Origin: the inflows, First pass: the clearance), so
 *  their key is the first row of that card and comes and goes with it; a ramp (pressure, drop, flow, heat) explains the figure's colouring, so it stands in the foot of the story card (key-dock.ts). docs/HUMANIZED-DESIGN.md has the rule. */
export const CARD_KEY_LENSES: readonly string[] = ['origin', 'firstpass'];
export const keyPlace = (lens: string): 'card' | 'dock' => (CARD_KEY_LENSES.includes(lens) ? 'card' : 'dock');

/**
 * One name per lens on a screen (review F-D11, owner W19: "Pressure | Pressure drop" over a key that said "Pressure drop" again).
 * Where a button of the slide carries the lens's name, the key keeps its unit and its scale and leaves the name to the button;
 * where none does, the key names the lens. Pure: the names are lower case.
 */
export const keyNameShown = (lensName: string, controls: readonly string[]): boolean => !controls.includes(lensName.trim().toLowerCase());

/** What a key can give up to stand in the teaching card (Mohammad, 28 Nov: "drop cm/s and stuff"): its unit,
 *  then (named swatches only: their words say it) its name too. A ramp keeps its name, a bar alone says nothing. */
export const keyLeans = (m: KeyModel): { unit: boolean; bare: boolean } => ({ unit: !!m.unit, bare: !!m.swatches });
