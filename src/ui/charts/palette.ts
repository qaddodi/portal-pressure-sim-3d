// The colours a chart draws with, for one look: the look table itself (theme-tokens.js with the figure's tones laid over it by looks.ts), every token worked out
// to a colour here, so a chart and the card it sits on always agree. It once read a baked copy (tokens.generated.ts) that kept Light's old amber in every ink mixed
// from it (4 Dec UI review C-01); tests/palette-one-source.test.ts fails on a second copy.
import { LOOKS, type LookId } from '../../looks/looks.ts';
import { tokensOfLook } from './kit/theme-tokens.js';
import { parseCssColor } from './kit/css-color.js';
import { mix, parseColour, withAlpha, type Rgba } from './colour.ts';
import { pressureViolet, pressureWine } from '../../scene/lenses/pressure-ramp.ts';
import { LENS_SHARED } from '../../scene/lenses/tokens.ts';

export interface Palette {
  look: LookId;
  dark: boolean;
  /** A token of the original chart looks by its name without the dashes ('text', 'surface-2', 'tr-wedge'). A name that does not exist throws: never a quiet fallback. */
  tok(name: string): Rgba;
  has(name: string): boolean;
  /** Every token of this look (the original chart looks resolve their colours through it, so a chart and the card agree). */
  table(): Readonly<Record<string, Rgba>>;
  mix: typeof mix;
  alpha(c: Rgba, a: number): Rgba;
}

const cache = new Map<LookId, Palette>();

/** How far each tint beside the surface sits from it toward the text, measured once in the original's own table (the original's surface-2 against its surface and text). */
const TINT_RATIOS: Record<LookId, Record<'surface-2' | 'surface-3' | 'border' | 'border-strong', number>> = {
  light: { 'surface-2': 0.0428, 'surface-3': 0.1077, border: 0.1756, 'border-strong': 0.3158 },
  soft: { 'surface-2': 0.0837, 'surface-3': 0.1838, border: 0.2484, 'border-strong': 0.3941 },
  dark: { 'surface-2': 0.0334, 'surface-3': 0.0735, border: 0.0786, 'border-strong': 0.184 },
  navy: { 'surface-2': 0.0307, 'surface-3': 0.0776, border: 0.0773, 'border-strong': 0.1775 },
  black: { 'surface-2': 0.0317, 'surface-3': 0.0678, border: 0.1125, 'border-strong': 0.202 },
};
// A token written as another token (var(--x), a color-mix of var()s) is read through the same table, as the page's cascade reads it (the rule of chart-looks/resolve.js
// withVarsResolved, kept here so the palette does not pull the chart-look tables into whatever imports it).
const VAR_RE = /var\(\s*--([\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g;
function resolved(src: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...src };
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (const n in out) {
      const v = out[n];
      if (typeof v !== 'string' || !v.includes('var(')) continue;
      const r = v.replace(VAR_RE, (all, name: string, fb?: string) => (name !== n && typeof out[name] === 'string' ? (out[name] as string) : fb != null ? fb.trim() : all));
      if (r !== v) { out[n] = r; changed = true; }
    }
    if (!changed) break;
  }
  return out;
}
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;
/** Every token of a look that is one colour, as numbers (to 4 places, as the charts have always drawn them). A ramp, a length or a token left with a var() it cannot fill is not a colour. */
export function chartTokens(id: LookId): Record<string, Rgba> {
  const g = chartTokensSteps(id, Infinity);
  for (;;) { const s = g.next(); if (s.done) return s.value; }
}
const tokenMemo = new Map<LookId, Record<string, Rgba>>();
/** `chartTokens` a step at a time: a step ends after every `per` tokens parsed (the first also resolves the look's var()s). The first read of a look was a 3 to 5 ms step in node (the
 *  background's cap is 4); the quiet background reads it in parts (SinusoidView.warmTokens). The same table, memoed when the last step ends; one asked for whole meanwhile finds it made. */
export function* chartTokensSteps(id: LookId, per = 60): Generator<void, Record<string, Rgba>, void> {
  const kept = tokenMemo.get(id);
  if (kept) return kept;
  const out: Record<string, Rgba> = {};
  const all = Object.entries(resolved(tokensOfLook(id)));
  if (per !== Infinity) yield;
  let n = 0;
  for (const [k, v] of all) {
    if (typeof v !== 'string' || v.includes('var(') || k === 'color-scheme') continue;
    const c = parseCssColor(v) as ArrayLike<number> | null;
    if (c) out[k] = [r4(c[0]!), r4(c[1]!), r4(c[2]!), r4(c[3]!)];
    if (++n % per === 0) { yield; const made = tokenMemo.get(id); if (made) return made; }
  }
  tokenMemo.set(id, out);
  return out;
}

export function paletteOf(id: LookId): Palette {
  const hit = cache.get(id);
  if (hit) return hit;
  const l = LOOKS[id];
  const base = chartTokens(id);
  const own: Record<string, Rgba> = {
    surface: parseColour(l.card), text: parseColour(l.text), 'text-2': parseColour(l.text2), 'text-3': parseColour(l.text3),
    ok: parseColour(l.ok), caution: parseColour(l.caution), danger: parseColour(l.danger), accent: parseColour(l.accent), 'accent-soft': parseColour(l.accentSoft),
    'vein-portal': parseColour(l.portal), 'vein-systemic': parseColour(l.systemic),
    // the pressure ramp's 12 and 20 mmHg stops as flat colours (the HVPG against PPG plane's violet and wine zones): the same stops as the vessels wear (scene/lenses/pressure-ramp.ts), never a second typed copy
    'ramp-violet': parseColour(pressureViolet(id)), 'ramp-wine': parseColour(pressureWine(id)),
    // the splenic vein's and the SMV's chart colours are the figure's origin colours, one value in every look (tokens.css --tr-sv: var(--origin-spleen), --tr-smv: var(--origin-smv);
    // LENS_SHARED.origin is SMV, IMV, splenic vein, artery, systemic): read from there, never a second typed copy (I-06, 4 Dec)
    'tr-sv': parseColour(LENS_SHARED.origin[2]), 'tr-smv': parseColour(LENS_SHARED.origin[0]),
  };
  // the tints beside the surface keep the original distance from it, measured from the 3D card toward the 3D text
  for (const n of ['surface-2', 'surface-3', 'border', 'border-strong'] as const) {
    const k = TINT_RATIOS[id][n] * 100;
    own[n] = mix('srgb', own.text!, k, own.surface!, 100 - k);
  }
  const table: Record<string, Rgba> = { ...base, ...own };
  const p: Palette = {
    look: id,
    dark: l.scheme === 'dark',
    tok(name) {
      const c = table[name];
      if (!c) throw new Error(`chart token "${name}" is not in the ${id} look`);
      return c;
    },
    has: (name) => name in table,
    table: () => table,
    mix,
    alpha: withAlpha,
  };
  cache.set(id, p);
  return p;
}
