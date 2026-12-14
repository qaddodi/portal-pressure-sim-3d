// Which blocks of the Lecture notes print the slide's figure, and the moment and paper box each is drawn at (owner, 13 Dec 2026: figures with the app's own labels in the notes;
// he picked option A of /mnt/project-files/notes-figures-12dec/recs.md, drawn on the reader's device when Print notes is pressed). Pure: node judges it over every talk.
//
// A block prints a figure where the room sees one (the slide has a scene or a named shot, and no summary table or centred 2D panel over a faded figure), and only where the
// picture differs from the block before it: the same view, camera, lens, names, patient and catheter make the same picture, so it prints once (recs.md section 4, choice 3).
// The moment is the slide as the room last sees it: the last card of a cut slide at its last beat (the walk in the frame steps to the slide's end, capture-jump.ts stepToEnd).
import type { Deck, Slide } from '../../../decks/schema.ts';
import { blocksOf } from '../notes-model.ts';
import { withStates } from './states.ts';
import { figKey } from './group.ts';
import { figureStops, sliderOf } from './slider-stops.ts';

/** The paper box a figure is drawn in, CSS px (recs.md section 4, choice 4): neither a phone's nor a Mac's framing but the same for every reader. Both short sides are under 390 px, so the
 *  names take the phone's sizes (scene/labels/type.ts fluid) and print at about 8 to 9 pt at a column's width. `tall` is for a subject taller than it is wide (the whole body). */
export const BOX = { wide: { w: 340, h: 280 }, tall: { w: 340, h: 400 } } as const;
export type BoxName = keyof typeof BOX;
/** The box for a subject of this shape (its width over its height, as the layout judges a slide's room: plan.ts figureAspect). */
export const boxFor = (aspect: number): BoxName => (aspect < 1 ? 'tall' : 'wide');

export interface FigureAsk {
  /** the block's first slide id: the notes place the figure under that block's title */
  block: string;
  /** the slide whose end state is drawn: the block's last card */
  slide: string;
  /** the lens the figure is coloured by (its key prints under the figure), or null */
  lens: string | null;
  /** the figure is one of a slide's compare buttons' (states.ts): the button's place in the slide's row, its words, and whether it is the slide's own state (drawn as the slide ends; any
   *  other is pressed first) */
  button?: { k: number; of: number; label: string; own: boolean };
  /** the figure is one of a slide's figures along its slider (slider-stops.ts): the slider's value, and the figure's place (from 1) among `of`; drawn with the slider put at `x` */
  slider?: { x: number; k: number; of: number };
}

/** What makes a slide's picture: the view, the camera, the lens, the names on it, the patient, the catheter and the time-lapse. Two slides with the same say the same picture. */
export function pictureSig(s: Slide): string {
  const sc = s.scene;
  return JSON.stringify([
    s.shot ?? null,
    sc ? [sc.view, sc.shot, sc.lens, [...sc.labels].sort(), sc.lobuleCam, sc.circuit ?? null] : null,
    s.model ?? null, s.cath ?? null, s.lapse ?? null, s.tool?.kind ?? null,
  ]);
}

/** A slide the room sees the figure on: one with a scene or a named shot, not a summary table nor a centred 2D panel over the faded figure. */
export const showsFigure = (s: Slide): boolean => !!(s.scene || s.shot) && !s.table && !s.visual;

/** The blocks of a talk that print a figure, in order. */
export function figureAsks(d: Pick<Deck, 'id' | 'slides'>): FigureAsk[] {
  const out: FigureAsk[] = [];
  let prev = '';
  for (const b of blocksOf(d)) {
    const last = b.parts.at(-1)!;
    if (!showsFigure(last)) { prev = ''; continue; }
    // (a slide with a slider that moves the model prints its figures along the slider, both ends and evenly between: always, whatever the block before showed)
    const w = sliderOf(last);
    if (w) {
      const xs = figureStops(w), id = b.parts[0]!.id;
      xs.forEach((x, i) => out.push({ block: figKey(id, i + 1), slide: last.id, lens: last.scene?.lens ?? null, slider: { x, k: i + 1, of: xs.length } }));
      prev = '';
      continue;
    }
    const sig = pictureSig(last);
    if (sig === prev) continue;
    prev = sig;
    out.push({ block: b.parts[0]!.id, slide: last.id, lens: last.scene?.lens ?? null });
  }
  return withStates(d, out);
}
