// The next slide's lobule plate, painted ahead (Mohammad, 13 Dec 2026; audit-to-app report, carry-over 5). A slide that changes the patient changes the tissue plate (congestion, septa, fibrosis,
// activity: plate.ts PlateState), and the plate used to be asked of the worker only once the slide had landed: a second or so of old tissue on Stiffness 4 (2048 px plate, his phone and iPad frames).
// The talk knows the next slide's state before it lands (decks/hp/calc.ts keeps every slide's result), so it says here what that slide's Lobule will want, and the Lobule (micro3d/lobule3d.ts
// paintAhead) paints it in the worker while it rests, with the stains it already paints ahead, and takes it when the slide lands. Nothing about the picture changes: the worker paints the same ask.
// Pure bookkeeping: no browser, no engine. One hint at a time, `null` when the next slide is not a Lobule slide or its state is not known yet.
import { tissueOf, healthyCvOf, type HealthyRef } from './model.ts';
import { stainGoal, type StainKind } from './trichrome.ts';
import { tissuePlate, type PlateState } from './plate.ts';

/** What the next slide's Lobule will ask the plate worker for: the tissue state as the plate is painted for it (plate.ts tissuePlate; raw, not yet rounded to the plate's steps:
 *  plateKey does that), the zones layer, and the stain it wears (none: the Gross). */
export interface NextPlate { s: PlateState; zones: boolean; stain: StainKind | null; nod?: boolean }

/** The hint for a slide from its saved state: its parameters and the central vein's pressure (the fingerprint's `cv`), the slide's layers (procs-plan.ts layersWant) and the healthy reference.
 *  null when a number is missing (the slide's state is not in yet). */
export function nextPlateOf(params: unknown, cv: unknown, layers: { zones: boolean; trichrome: boolean; reticulin: boolean; hne: boolean }, healthy?: HealthyRef | null): NextPlate | null {
  if (typeof cv !== 'number' || !Number.isFinite(cv) || params === null || params === undefined) return null;
  const t = tissueOf(params, cv, healthyCvOf(healthy));
  const s = tissuePlate({ congU: t.congU, septU: t.septU, fibSin: t.fibSin, act: t.act, fibPre: t.fibPre, fibPost: t.fibPost });
  return { s, zones: layers.zones, stain: stainGoal(layers), nod: t.nrhU > 0 || t.septU > 0 };
}

let hint: NextPlate | null = null;
const listeners = new Set<() => void>();
const KEYS = Object.keys(tissuePlate({ congU: 0, septU: 0, fibSin: 0, act: 0, fibPre: 0, fibPost: 0 })) as (keyof PlateState)[];
const same = (a: NextPlate | null, b: NextPlate | null): boolean =>
  a === b || (!!a && !!b && a.zones === b.zones && a.stain === b.stain && a.nod === b.nod && KEYS.every((k) => a.s[k] === b.s[k]));

/** The next slide's plate, or null. */
export const nextPlate = (): NextPlate | null => hint;
/** Says what the next slide will want (null: nothing). A hint that did not change tells nobody. */
export function setNextPlate(h: NextPlate | null): void {
  if (same(hint, h)) return;
  hint = h;
  for (const f of listeners) f();
}
/** `fn` runs when the hint changes; returns the way to stop. */
export function onNextPlate(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
