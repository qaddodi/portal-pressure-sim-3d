// The slide's own numbers for the Tests instruments in a data card (presenter-tools.js pin(fp): the fingerprint of the slide's settled state, the numbers its tiles and words show).
// A reading instrument on a slide shows these, not the beat-to-beat live value, so every screen reads the same number at any moment of the slide. ToolCard writes it when the card comes up and
// whenever the slide's state changes; the panes read it only while `slide` (a data card) is on. Pure state: nothing here draws.
import { create } from 'zustand';
import type { ScopeRecord } from '../../../shared/scope-record.ts';
import { NODES } from '../../../engine/hales/portal/topology.js';
const VAR = (NODES as { id: string }[]).findIndex((n) => n.id === 'VAR');

export type Fp = Record<string, unknown> | null | undefined;
const num = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? x : NaN);

interface SlidePin { fp: Fp; n: number; /** the slide (deck/slide) whose cards follow the live model now, or null: slide-live.ts */ live: string | null }
export const useSlidePin = create<SlidePin>(() => ({ fp: null, n: 0, live: null }));

/** The slide's state (a fingerprint), or null when the card leaves. */
export function setSlidePin(fp: Fp): void {
  useSlidePin.setState((s) => ({ fp: fp ?? null, n: s.n + 1 }));
}
/** The slide's numbers, or null while the live model is played away from them (`live`: a held strain and its recovery): a reading then follows the live model, as the figure does. */
export const slideFp = (): Fp => { const s = useSlidePin.getState(); return s.live !== null ? null : s.fp; };

/** The slide whose cards follow the live model, or null (ui/talk/slide-live.ts judges it from the live frame on every frame: the model is away from the slide's own state, by a held strain,
 *  a slider being dragged, or anything else a control plays on it, with no pressed state to show instead). Every data card on that slide (its tiles and header, a beat card, an instrument's
 *  readings, the words' numbers) then reads the live model; the moment the slide changes it is null again, so another slide's card can never read it.
 *  (Portal day 7, 4 Dec 2026: the figure rose with the strain while the cards stood at 17.7 and 113/72; bug hunt S-1: the same on the 19 what-if slider slides mid-drag.) */
export function setSlideLive(key: string | null): void {
  if (useSlidePin.getState().live === key) return;
  useSlidePin.setState((s) => ({ live: key, n: s.n + 1 }));
}
/** Whether a slide's cards follow the live model now (`key` the deck/slide; without it, whichever slide is on show). */
export const slideLive = (key?: string): boolean => { const l = useSlidePin.getState().live; return key === undefined ? l !== null : l === key; };

/** The slide's varix: its size at rest and the pressure in it (createEndoscopy pin: fp.varix and the varix node's pressure of the slide's own state), or null off a slide. */
export interface VarixPin { d: number; ptm: number; scope?: ScopeRecord; fp?: Fp }
export function pinnedVarix(): VarixPin | null {
  const fp = slideFp() as (Record<string, unknown> & { scope?: ScopeRecord; at?: { P?: ArrayLike<number> } }) | null | undefined;
  if (!fp || !Number.isFinite(num(fp.varix))) return null;
  const P = fp.at?.P;
  return { d: num(fp.varix), ptm: P ? num(P[VAR]) : NaN, scope: fp.scope, fp };
}
/** The slide's stiffness for an organ (fibroscan.js pin): lsm for the liver, ssm for the spleen; null when the slide has none. */
export function pinnedStiff(organ: 'liver' | 'spleen'): number | null {
  const x = num((slideFp() as Record<string, unknown> | null | undefined)?.[organ === 'liver' ? 'lsm' : 'ssm']);
  return Number.isFinite(x) ? x : null;
}
/** The slide's velocity of a vessel as the scanner reads it (doppler.js pinnedVel): given `dopplerVel` of the slide's flows and widths. */
export const pinnedAt = (): { Q?: ArrayLike<number>; D?: ArrayLike<number>; P?: ArrayLike<number> } | null => (slideFp() as { at?: { Q?: ArrayLike<number>; D?: ArrayLike<number>; P?: ArrayLike<number> } } | null | undefined)?.at ?? null;
