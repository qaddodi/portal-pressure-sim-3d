// The device materials and the stent's tokens, per look (the --dev-* and stent tokens). Once a copy of the original table; since 4 Dec 2026 (UI review C-01) read from the
// one look table, theme-tokens.js, so a device and the page's stylesheet cannot disagree (tests/palette-one-source.test.ts).
import { tokensOfLook } from '../../../ui/charts/kit/theme-tokens.js';
export type DeviceTokens = Record<'poly' | 'polyEdge' | 'latex' | 'latexEdge' | 'latexA' | 'nylon' | 'steel' | 'platinum' | 'glue' | 'ptfe' | 'graft' | 'stentWire' | 'stentGlint' | 'stentGold' | 'stentMetal' | 'stentMarker' | 'sutureThread' | 'sutureEdge' | 'trWedge' | 'trPv' | 'trIvc' | 'trScler' | 'monFree' | 'monWedge' | 'monAlarm' | 'scope' | 'scopeTip' | 'scopeFace' | 'scopeEdge' | 'port' | 'dopHeadRim' | 'dopHeadInk' | 'dopFace' | 'dopGlow', string>;
type DeviceKey = keyof DeviceTokens;
const KEYS: readonly DeviceKey[] = ['poly', 'polyEdge', 'latex', 'latexEdge', 'latexA', 'nylon', 'steel', 'platinum', 'glue', 'ptfe', 'graft', 'stentWire', 'stentGlint', 'stentGold', 'stentMetal',
  'stentMarker', 'sutureThread', 'sutureEdge', 'trWedge', 'trPv', 'trIvc', 'trScler', 'monFree', 'monWedge', 'monAlarm', 'scope', 'scopeTip', 'scopeFace', 'scopeEdge', 'port', 'dopHeadRim',
  'dopHeadInk', 'dopFace', 'dopGlow'];
const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
/** One look's device tokens: each key is the table's --dev-<name>, or the shared token of that name (tr-wedge, mon-free, stent-metal). A key the table lacks throws. */
function deviceTokens(id: 'light' | 'soft' | 'dark' | 'navy' | 'black'): DeviceTokens {
  const t = tokensOfLook(id) as Record<string, string>, out = {} as Record<DeviceKey, string>;
  for (const k of KEYS) {
    const v = t['dev-' + kebab(k)] ?? t[kebab(k)];
    if (v == null) throw new Error(`device token ${k} is not in the ${id} look`);
    out[k] = v;
  }
  return out;
}
export const DEVICE_TOKENS: Record<'light' | 'soft' | 'dark' | 'navy' | 'black', DeviceTokens> = {
  light: deviceTokens('light'), soft: deviceTokens('soft'), dark: deviceTokens('dark'), navy: deviceTokens('navy'), black: deviceTokens('black'),
};
