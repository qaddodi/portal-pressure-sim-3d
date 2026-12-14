// A figure that says nothing to the text beside it stays off the paper (14 Dec 2026, Mohammad: "a lot of those figures make no sense based on text";
// coordinator: drop a figure that teaches nothing, give the room to words). The room keeps the whole body behind a card whether or not the card is about it,
// and a slide that asks for no station, no term, no catheter and no other colouring draws only the organ names on a pressure-coloured body: a reader sees no
// number to follow, and Terlipressin or sodium retention is set beside it. The first such figure of a talk stays (it is the reader's orientation, the figure
// the rest of the talk goes back to); a later one is left out once it is drawn and carries no number on it. A figure with a number (a station the slide's
// tiles name), a lens other than pressure, a lobule, a catheter, a time-lapse or any station label is never touched.
// The same pass takes the hard edge off a plate (softPlate): tissue that runs to the frame printed as a rounded tile, a box on the paper (14 Dec 2026, the notes art-direction review, item 10:
// "Hard crops"; Mohammad, 13 Dec: "no harsh transitions like squares inside it figure"). It melts out in an ellipse instead, so no straight edge and no corner is left.
// Pure: node judges it over every talk with stand-in pictures, and the notes call it before they lay out.
import type { Deck, Slide } from '../../../decks/schema.ts';
import { DEFAULT_LENS } from '../../../scene/lenses/model.ts';
import { blocksOf } from '../notes-model.ts';
import { readPanel, tagPanel } from './group.ts';

/** Whether a drawn figure carries a number on it (a station's reading, a drop, a rate): any name with a digit. */
export const carriesNumber = (svg: string): boolean => /<text\b[^>]*>[^<]*\d/.test(svg);

/** A slide whose figure is only the body in the default colours: no shot of its own, no station named, no term lit, no catheter, no time-lapse, no beats, no other body to compare, no split. */
export function bareBody(s: Slide): boolean {
  const sc = s.scene;
  return !!sc && !s.shot && sc.view === 'body' && sc.lens === DEFAULT_LENS && !sc.labels.length && !sc.terms.length && !s.cath && !s.lapse && !s.beats?.length && !s.split;
}

/** Where a plate's picture is whole and where it has melted away, as a share of the way from its middle to the middle of each edge (an ellipse that touches all four edges: a rectangle is never
 *  the shape). Whole out to PLATE_CORE, then a smootherstep fall to nothing at the edge, so the fade has no visible start and no visible end; the corners are past the edge and are paper. */
export const PLATE_CORE = 0.7;
const PLATE_STEPS = 8;
const smoother = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (6 * x - 15) + 10); };

/** The alpha of a plate's picture at `r` (0 at the middle, 1 at the middle of an edge, past 1 toward a corner). */
export const plateAlpha = (r: number): number => 1 - smoother((r - PLATE_CORE) / (1 - PLATE_CORE));

/** A plate (figures/svg.ts: tissue run to its frame, `data-plate`, clipped to a rounded corner) with its clip turned to a soft mask that fades the picture out toward the frame in an ellipse. Only the
 *  picture wears it: the names stay real text over it. A figure that is no plate, a plate already softened, or one whose clip is not the one figureSvg writes,
 *  comes back as it came (the same string). */
export function softPlate(svg: string): string {
  const open = /^<svg\b[^>]*>/.exec(svg)?.[0];
  if (!open || !/\sdata-plate=""/.test(open)) return svg;
  const clip = /<clipPath id="(fm-[\w-]+)"><rect x="0" y="0" width="([\d.]+)" height="([\d.]+)"[^>]*\/><\/clipPath>/.exec(svg);
    if (!clip || !svg.includes(` clip-path="url(#${clip[1]})"`)) return svg;
  const [whole = '', id = '', w = '', h = ''] = clip;
  const stops = [`<stop offset="0" stop-color="#fff"/>`];
  for (let i = 0; i <= PLATE_STEPS; i++) {
    const at = PLATE_CORE + ((1 - PLATE_CORE) * i) / PLATE_STEPS;
    stops.push(`<stop offset="${+at.toFixed(4)}" stop-color="#fff" stop-opacity="${+plateAlpha(at).toFixed(4)}"/>`);
  }
  // (a radial gradient of r = 1/2 on the box is the ellipse through the middle of each edge; spread pad keeps the corners at the last stop, nothing)
  const soft = `<radialGradient id="${id}-g" cx="0.5" cy="0.5" r="0.5">${stops.join('')}</radialGradient>`
    + `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect x="0" y="0" width="${w}" height="${h}" fill="url(#${id}-g)"/></mask>`;
  return svg.replace(whole, soft).replace(` clip-path="url(#${id})"`, ` mask="url(#${id})"`);
}

/** The figures with every plate softened (softPlate); the map as it came when there is none. */
export function withSoftPlates(figures: ReadonlyMap<string, string> | undefined): ReadonlyMap<string, string> | undefined {
  if (!figures?.size) return figures;
  let out: Map<string, string> | null = null;
  for (const [k, v] of figures) {
    const soft = softPlate(v);
    if (soft !== v) { out ??= new Map(figures); out.set(k, soft); }
  }
  return out ?? figures;
}

/** A drawn panel's own colouring when it says one (a button's lens, figures/states.ts stampState): null when it says none. */
const lensOfPanel = (svg: string): string | null => /\sdata-lens="([^"]*)"/.exec(svg.slice(0, 240))?.[1] ?? null;

/** The figures of a talk without those that carry nothing, and every plate softened at its edge (softPlate; handout.ts calls this one first, so no other file need change).
 *  Without the figures that carry nothing: a block's figure (or its group of button states: a treatment, a patient) when its slide is a bare body, no panel has a number on it
 *  and no panel is coloured by another lens than pressure, except the first figure the talk prints. Returns the map as it came when nothing is left out. */
export function withoutBlankFigures(d: Pick<Deck, 'id' | 'slides'>, figures: ReadonlyMap<string, string> | undefined): ReadonlyMap<string, string> | undefined {
  return withSoftPlates(dropBlank(d, figures));
}

function dropBlank(d: Pick<Deck, 'id' | 'slides'>, figures: ReadonlyMap<string, string> | undefined): ReadonlyMap<string, string> | undefined {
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
