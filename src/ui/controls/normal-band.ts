// Where a slider that sets the body shows its normal range (owner's pick 5 of the 5 Dec UI critique: "Yes, band, no fill"). One table of normal ranges per model setting,
// the Advanced physiology controls' own (advanced.generated.ts `normal`, from the original inspector, never retyped here), read by every slider that sets that setting: Settings > Advanced,
// a slide's What if, the organ and vessel cards. A slider with no normal in that table (a device, a dose, a severity whose normal is none) draws no band. Pure.
import type { CSSProperties } from 'react';
import { ADV_CONTROLS, type AdvSlider } from '../settings/advanced.generated.ts';

/** Normal ranges of settings the Advanced controls do not carry, each the owner's word. Contractility is a multiple of normal (1 = normal, the card's 0.15 to 1.6), so its band is
 *  the same ±15% as the arteriolar tones (Mohammad, 5 Dec 2026: "add a Contractility normal band of 0.85 to 1.15"). */
export const OWN_NORMAL: Readonly<Record<string, readonly [number, number]>> = { contractility: [0.85, 1.15] };

const BY_KEY: ReadonlyMap<string, readonly [number, number]> = new Map([
  ...Object.values(ADV_CONTROLS).flatMap((c) => (c.type === 'slider' && (c as AdvSlider).normal ? [[(c as AdvSlider).path.join('.'), (c as AdvSlider).normal!] as const] : [])),
  ...Object.entries(OWN_NORMAL),
]);

/** The normal range of the model setting at `key` (a dotted path, or a top-level key), or null where the table has none. */
export const normalOf = (key: string | null | undefined): readonly [number, number] | null => (key ? BY_KEY.get(key) ?? null : null);

/** The band's place on the track, on the thumb's own scale (the original inspector's slider): null with no normal, or one that falls wholly outside the track. */
export function bandStyle(min: number, max: number, normal: readonly [number, number] | null | undefined): CSSProperties | null {
  if (!normal || !(max > min)) return null;
  const a = Math.max(min, normal[0]), b = Math.min(max, normal[1]);
  if (!(b > a)) return null;
  const span = max - min;
  return { left: `calc(var(--tw) / 2 + (100% - var(--tw)) * ${(a - min) / span})`, width: `calc((100% - var(--tw)) * ${(b - a) / span})` };
}
