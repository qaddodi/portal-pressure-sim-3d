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
import type { FigureAsk } from './blocks.ts';
import { readPanel, tagPanel } from './group.ts';
import { fadeInset } from './grow.ts';
import { FEATHER, GRID_W, SEAM } from './wrap.ts';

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

/** A slider's panels each name the value and the key reading there ("None · Ascites 5.0 L"). A reading that is the same at every stop is one the slider cannot have moved: the model's state at a
 *  value is worked out from the slide's own, and a reading that builds over days (the ascites of Budd–Chiari 1: 5.0 L at "None" with no thrombus at all) keeps the slide's own number. Printed under
 *  each panel it says the slider does not matter, so the panels keep their values and lose that reading. Three panels or more, the same words after the value in all of them. */
export function withoutFlatReadings(figures: ReadonlyMap<string, string> | undefined): ReadonlyMap<string, string> | undefined {
  if (!figures?.size) return figures;
  const groups = new Map<string, string[]>();
  for (const k of figures.keys()) { const base = k.split('#')[0]!; groups.set(base, [...(groups.get(base) ?? []), k]); }
  let out: Map<string, string> | null = null;
  for (const keys of groups.values()) {
    const tails = keys.map((k) => /^(.+?) · (.+)$/.exec(readPanel(figures.get(k)!).label)?.[2] ?? null);
    if (keys.length < 3 || tails.some((t) => !t) || new Set(tails).size !== 1) continue;
    out ??= new Map(figures);
    for (const k of keys) {
      const svg = figures.get(k)!, { label, lens } = readPanel(svg);
      out.set(k, tagPanel(svg, { label: label.replace(/ · .+$/, ''), lens }));
    }
  }
  return out ?? figures;
}

/** The share of a figure's shorter side kept as air beyond the fade at its frame (the subject never touches the fade). */
export const FRAME_AIR = 0.01;
/** The air, in the figure's own units, that a lobule or sinusoid keeps inside the frame of a figure w by h: the fade at the picture's own edge (what names stay out of, grow.ts fadeInset) and
 *  FRAME_AIR more. The walks give it to the camera while they draw (scene/camera/notes-frame.ts), so the subject lies whole inside the tile, whatever the room (the design lead's ruling,
 *  14 Dec 2026: the tile stays, the framing is the fix). */
export const frameInset = (w: number, h: number): number => fadeInset({ w, h }, SEAM, GRID_W, FEATHER) + FRAME_AIR * Math.min(w, h);

/** Whether a figure stands alone in its block, so its picture may be cropped to its own subject (wrap.ts inkCrop): the panels of a group (a timeline's moments, a slider's stops, a button's states, a
 *  procedure's steps, a view of the lobule) share one stage and one scale (group.ts), so each is drawn on the room as it is and the group is judged as one. */
export const aloneInBlock = (asks: readonly FigureAsk[], a: FigureAsk): boolean =>
  !a.button && !a.label && (a.at.k === 'end' || a.at.k === 'view') && asks.filter((x) => x.of === a.of).length === 1;
