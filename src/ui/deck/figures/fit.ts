// A figure that says nothing to the text beside it stays off the paper (14 Dec 2026, Mohammad: "a lot of those figures make no sense based on text";
// coordinator: drop a figure that teaches nothing, give the room to words). The room keeps the whole body behind a card whether or not the card is about it,
// and a slide that asks for no station, no term, no catheter and no other colouring draws only the organ names on a pressure-coloured body: a reader sees no
// number to follow, and Terlipressin or sodium retention is set beside it. The first such figure of a talk stays (it is the reader's orientation, the figure
// the rest of the talk goes back to); a later one is left out once it is drawn and carries no number on it. A figure with a number (a station the slide's
// tiles name), a lens other than pressure, a lobule, a catheter, a time-lapse or any station label is never touched.
// Pure: node judges it over every talk with stand-in pictures, and the notes call it before they lay out.
import type { Deck, Slide } from '../../../decks/schema.ts';
import { DEFAULT_LENS } from '../../../scene/lenses/model.ts';
import { blocksOf } from '../notes-model.ts';

/** Whether a drawn figure carries a number on it (a station's reading, a drop, a rate): any name with a digit. */
export const carriesNumber = (svg: string): boolean => /<text\b[^>]*>[^<]*\d/.test(svg);

/** A slide whose figure is only the body in the default colours: no shot of its own, no station named, no term lit, no catheter, no time-lapse, no beats, no other body to compare, no split. */
export function bareBody(s: Slide): boolean {
  const sc = s.scene;
  return !!sc && !s.shot && sc.view === 'body' && sc.lens === DEFAULT_LENS && !sc.labels.length && !sc.terms.length && !s.cath && !s.lapse && !s.beats?.length && !s.split;
}

/** A drawn panel's own colouring when it says one (a button's lens, figures/states.ts stampState): null when it says none. */
const lensOfPanel = (svg: string): string | null => /\sdata-lens="([^"]*)"/.exec(svg.slice(0, 240))?.[1] ?? null;

/** The figures of a talk without those that carry nothing: a block's figure (or its group of button states: a treatment, a patient) when its slide is a bare body, no panel has a number on it
 *  and no panel is coloured by another lens than pressure, except the first figure the talk prints. Returns the map as it came when nothing is left out. */
export function withoutBlankFigures(d: Pick<Deck, 'id' | 'slides'>, figures: ReadonlyMap<string, string> | undefined): ReadonlyMap<string, string> | undefined {
  if (!figures?.size) return figures;
  let first = true;
  const out = new Map(figures);
  for (const b of blocksOf(d)) {
    const key = b.parts[0]!.id, panels = [...figures.entries()].filter(([k]) => k === key || k.startsWith(`${key}#`)).map(([, v]) => v);
    if (!panels.some((v) => v.startsWith('<svg'))) continue;
    if (first) { first = false; continue; }
    const blank = panels.every((v) => !carriesNumber(v) && [null, DEFAULT_LENS].includes(lensOfPanel(v) as typeof DEFAULT_LENS | null));
    if (blank && bareBody(b.parts.at(-1)!)) for (const k of figures.keys()) if (k === key || k.startsWith(`${key}#`)) out.delete(k);
  }
  return out.size === figures.size ? figures : out;
}
