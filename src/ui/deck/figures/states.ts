// The figures of a slide's BUTTON states in the Lecture notes (owner, 14 Dec 2026: "Buttons slides should have all states depending on what button figures"). A slide whose compare row
// (treatment, patient, lens, the lobule's drawing: decks/controls.ts) changes the figure prints one figure per button, each captioned with what was chosen: the room presses the button, so
// the notes press it too (snap-walk.ts presses it with the snapshot host's own press, press-opt.ts) and draw the result settled. Pure: node judges it over every talk.
//
// What counts as a button that changes the figure: a compare button that moves the model (a treatment, a patient, another slide's state), the colours (a lens) or the lobule's drawing (a unit).
// A button that only moves an instrument (`gate`, `tool`: the Doppler's sample spot, an instrument option) leaves the 3D figure as it is and prints nothing. The scale pill is not on any slide
// (ui/cards/SlideControls.tsx SCALE_PILL), so a scale never prints. A question's options (decks/interact.ts) change no figure, the answer slide after them does.
//
// The shape the group is read in (the one key scheme of every figure thread, group.ts figKey): the figures of a block's row are `<block>`, `<block>#2`, `#3`... in the row's order, left to right,
// the slide's own button where it falls; each is tagged with the button's caption words and its lens (data-panel, data-lens). The own button is drawn as the slide's own state at its end,
// every other button is pressed. A button whose figure came out exactly as another figure of its slide (a patient whose change shows in no drawing or number) is kept as a bare
// `<svg data-same="<key>">` so the walk counts it drawn and the notes can leave it out.
import type { Deck, Slide } from '../../../decks/schema.ts';
import type { CompareOpt } from '../../../decks/controls.ts';
import { blocksOf } from '../notes-model.ts';
import type { FigureAsk } from './blocks.ts';
import { showsFigure } from './shows-figure.ts';
import { sliderOf } from './slider-stops.ts';
import type { OtherCase } from './group.ts';

/** A compare button as the notes read it: its place in the row (k), the caption words, whether it is the slide's own state, and the lens the figure it makes is coloured by. */
export interface ButtonState { k: number; label: string; own: boolean; how: CompareOpt['how']; lens: string | null; other: OtherCase | null }

/** What a button's figure is where it is not the slide's own case: another patient (a preset, or a button the deck flags `patient`); null for the own button, a lens or a unit (the same patient looked
 *  at another way), a time point of the slide's talk (`slide`: the same patient at another stage) and a button that patches the model's parameters (a treatment, a dose, a stent: the same patient with
 *  another thing done, which the panel's own words name; "another case" over the same patient's other stent was wrong, tips-complete Fig. 16, design lead 15 Dec 2026). */
export function otherOf(o: CompareOpt, own: boolean): OtherCase | null {
  if (own || o.how === 'lens' || o.how === 'unit' || o.how === 'stain') return null;
  return o.preset || o.patient ? 'patient' : null;
}

/** The key a button's figure is kept under: the block's first slide id for the first button, then `<block>#2`, `#3`... (the figure threads' one key scheme). */
export const stateKey = (block: string, k: number): string => (k === 0 ? block : `${block}#${k + 1}`);

/** A button that moves the 3D figure: not one that only sets an instrument's sample spot or option. */
export const movesFigure = (o: CompareOpt): boolean => !o.gate && !o.tool;

/** The buttons of a slide's compare row that print a figure, in the row's order, the slide's own among them; null when the slide has no such row (fewer than two buttons move the figure).
 *  The own button is the one the slide marks, else the first (SlideControls.tsx Compare). */
export function buttonStates(s: Pick<Slide, 'controls' | 'scene'>): ButtonState[] | null {
  const row = s.controls?.compare?.opts;
  if (!row || row.length < 2 || !row.every(movesFigure)) return null;
  const own = Math.max(0, row.findIndex((o) => o.own));
  const base = s.scene?.lens ?? null;
  // (a stained panel is coloured by tissue, not by the slide's lens: its key says so, and the lens's scale keeps to the unstained panels)
  const stained = (o: CompareOpt, k: number): boolean => o.how === 'stain' && k !== own && o.stain !== 'gross';
  const lensOf = (o: CompareOpt, k: number): string | null => (o.how === 'lens' && !o.own && o.lens ? o.lens : stained(o, k) ? STAIN_LENS : base);
  return row.map((o, k) => ({ k, label: o.note ?? o.label, own: k === own, how: o.how, lens: lensOf(o, k), other: otherOf(o, k === own) }));
}

/** The asks of a talk with its buttons' figures put in: a block whose slide has such a row is asked for as a group, one figure for each button of the row in the row's order, the slide's own
 *  button drawn as the slide's own state (even where the plan leaves the block's figure out as a repeat of the block before it: a group needs its first member). `asks` is the plan, in the
 *  talk's order; every other ask stands as it was. */
export function withStates(d: Pick<Deck, 'id' | 'slides'>, asks: readonly FigureAsk[]): FigureAsk[] {
  const group = new Map<string, FigureAsk[]>();
  for (const b of blocksOf(d)) {
    const id = b.parts[0]!.id, last = b.parts.at(-1)!, states = showsFigure(last) && !sliderOf(last) ? buttonStates(last) : null;
    if (!states) continue;
    group.set(id, states.map((st): FigureAsk => ({
      block: stateKey(id, st.k), of: id, slide: last.id, lens: st.lens, at: { k: 'end' }, label: st.label,
      button: { k: st.k, of: states.length, label: st.label, own: st.own, ...(st.other ? { other: st.other } : {}) },
    })));
  }
  const out: FigureAsk[] = [];
  for (const b of blocksOf(d)) {
    const id = b.parts[0]!.id, g = group.get(id);
    if (g) out.push(...g); else out.push(...asks.filter((a) => a.of === id));
  }
  return out;
}

/** The lens a stained panel is marked with: no scale of its own, a tissue key (handout.ts figKeyHTML). */
export const STAIN_LENS = 'stain';
/** A stained panel's SVG without the pressure readings beside its names ("+16 mmHg" says how far the colour is above healthy, and the stain has no such colour): the structure names stay. */
export const withoutPressures = (svg: string): string => svg.replace(/<text\b[^>]*>[+\u2212-]?\d+(?:\.\d+)? mmHg<\/text>/g, '');

/** The figure's SVG marked as the picture of a button: its caption words (what was chosen) and the lens its colours are read by (group.ts tagPanel reads the same two). */
export function stampState(svg: string, a: FigureAsk): string {
  if (!a.button) return svg;
  if (a.lens === STAIN_LENS) svg = withoutPressures(svg);
  const label = a.button.label.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return svg.replace(/^<svg /, `<svg data-panel="${label}"${a.lens ? ` data-lens="${a.lens}"` : ''}${a.button.own ? ' data-own=""' : ''}${a.button.other ? ` data-other="${a.button.other}"` : ''} `);
}
/** The mark of a button whose figure came out as the one of key `same`: no picture is kept twice. */
export const sameAs = (same: string, own = false): string => `<svg xmlns="http://www.w3.org/2000/svg" data-same="${same}"${own ? ' data-own=""' : ''} width="0" height="0"/>`;
/** A figure's SVG without what makes it the figure of this key (its mask's id, the panel's marks): two figures of one slide that are the same picture compare equal. */
export function sameKey(svg: string, key: string): string {
  const id = `fm-${key.replace(/[^\w-]/g, '')}`;
  return svg.replace(/ data-(panel|lens|other)="[^"]*"| data-own=""/g, '').split(id).join('fm-');
}

/** The block's own figure for a notes block that prints one figure: the figure under the block's key, or, for a button group, the one marked as the slide's own button (the first button's figure may
 *  be another state), following a `data-same` mark to the figure it stands for. Null where it was not drawn. */
export function ownFigure(figures: ReadonlyMap<string, string>, block: string): string | null {
  const first = figures.get(block);
  if (!first) return null;
  const head = (v: string): string => v.slice(0, 240);
  if (!/\sdata-panel=|\sdata-same=/.test(head(first))) return first;
  for (let n = 1; n <= 6; n++) {
    const v = figures.get(n === 1 ? block : `${block}#${n}`);
    if (!v || !/\sdata-own=""/.test(head(v))) continue;
    const same = /\sdata-same="([^"]+)"/.exec(head(v))?.[1];
    return (same ? figures.get(same) : v) ?? null;
  }
  return null;
}
