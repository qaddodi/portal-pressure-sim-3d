// The walk of the twelve core talks (the ten-out-of-ten plan, move 4, 28 Nov 2026): every stop, every beat, every lens a slide draws, every screen size. Shared by the four rule tests
// (key-fits-card, card-box-sequences, catheter-ring-turns, core-asks-nothing). Node only; it reads the decks as the app plays them (loadBuiltin), never the 2D copies.
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf, viewAt, lastSlideShot, type Stop, type View } from '../src/ui/deck/presenter-machine.ts';
import { keyAtStop, keyHomes, copiedSlideOf } from '../src/scene/labels/deck-link.ts';
import { dataKeys } from '../src/ui/cards/keep.ts';
import { gatedSlide } from '../src/ui/cards/proc-gate.ts';
import { UI } from '../src/ui/strings.generated.ts';

/** The core twelve, in the menu's order (plan 28 Nov, move 1). */
export const CORE = [
  'circulation', 'hvpg', 'stiffness', 'varices', 'carvedilol', 'variceal-bleed', 'next-bleed', 'tips-candidacy', 'tips-complete', 'ascites', 'encephalopathy', 'recompensation',
] as const;
export type CoreId = (typeof CORE)[number];

/** What stands on screen at one stop and beat of a core talk. */
export interface Beat { deck: CoreId; stop: number; beat: number; stopOf: Stop; view: View; where: string; /** the lens the figure wears here (its key is somewhere) */ lens: string | null; /** the lens whose key stands in the dock (a pill on the figure), null when none or when the data card holds it */ dockLens: string | null }

/** Every beat of every core talk (the title and the quick check included), once. */
export async function coreBeats(ids: readonly CoreId[] = CORE): Promise<Beat[]> {
  const out: Beat[] = [];
  for (const deck of ids) {
    const d = await loadBuiltin(deck);
    if (!d) throw new Error(`core talk "${deck}" does not load`);
    const stops = stopsOf(d), shot = lastSlideShot(stops), data = dataKeys(d, stops);
    stops.forEach((stopOf, stop) => {
      const n = stopOf.kind === 'slide' ? stopOf.beats : 1;
      for (let beat = 0; beat < n; beat++) {
        const view = viewAt(stops, { stop, beat }, shot);
        const lens = keyAtStop(stops, stop, beat);
        // (labelsAt's own rule: a stream lens's key is the data card's first row when that card stands there, else the dock's)
        const cardStands = data[stop]?.kind === 'ladder' && !gatedSlide(view.slide, view.slide ? copiedSlideOf(deck, view.slide) : undefined);
        const dockLens = view.words === 'case' || !view.slide ? null : keyHomes({ own: lens, buttons: false, pressed: null, cardStands }).dock;
        out.push({ deck, stop, beat, stopOf, view, where: `${deck}#${stop}.${beat}${view.slide ? ` (${view.slide.id})` : ''}`, lens, dockLens });
      }
    });
  }
  return out;
}

/** The ids the menu lists, so a renamed talk fails here and not in silence. */
export const MENU_IDS = (): string[] => UI.decks.map((d) => d.id);
