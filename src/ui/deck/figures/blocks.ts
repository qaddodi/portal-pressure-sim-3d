// Which blocks of the Lecture notes print the slide's figure, and the moment and paper box each is drawn at (owner, 13 Dec 2026: figures with the app's own labels in the notes;
// he picked option A of /mnt/project-files/notes-figures-12dec/recs.md, drawn on the reader's device when Print notes is pressed). Pure: node judges it over every talk.
//
// A block prints a figure where the room sees one (the slide has a scene or a named shot, and no summary table or centred 2D panel over a faded figure), and only where the
// picture differs from the block before it: the same view, camera, lens, names, patient and catheter make the same picture, so it prints once (recs.md section 4, choice 3).
// The moment is the slide as the room last sees it: the last card of a cut slide at its last beat (the walk in the frame steps to the slide's end, capture-jump.ts stepToEnd).
import type { Deck, Slide, SlideScene } from '../../../decks/schema.ts';
import { blocksOf } from '../notes-model.ts';
import { isExaggerated } from '../../../decks/exaggerated.ts';
import { FIG_MAX, figKey, type OtherCase } from './group.ts';
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import { procPlanOf } from '../procs-plan.ts';
import { withStates } from './states.ts';
import { figureStops, sliderOf } from './slider-stops.ts';
import { withDays, type Rest } from './timeline.ts';
import { withSteps } from './proc-steps.ts';
import { stationWidenFor } from '../camera-ask.ts';

/** The paper box a figure is drawn in, CSS px (recs.md section 4, choice 4): neither a phone's nor a Mac's framing but the same for every reader. Both short sides are under 390 px, so the
 *  names take the phone's sizes (scene/labels/type.ts fluid) and print at about 8 to 9 pt at a column's width. `tall` is for a subject taller than it is wide (the whole body). */
export const BOX = { wide: { w: 340, h: 280 }, tall: { w: 340, h: 400 } } as const;
export type BoxName = keyof typeof BOX;
/** The box for a subject of this shape (its width over its height, as the layout judges a slide's room: plan.ts figureAspect). */
export const boxFor = (aspect: number): BoxName => (aspect < 1 ? 'tall' : 'wide');

/** A slide whose figure is a microscope picture: the lobule or the sinusoid (the drawing is 1 to 2 px lines and fine tissue, printed at the width of a column or more). */
export const isMicroscope = (s: Slide): boolean => s.scene?.view === 'lobule' || s.scene?.view === 'sinusoid';
/** The least pixel ratio a microscope figure is drawn at (about 300 dpi at 110 mm on paper), and the JPEG quality it is kept at (the thin coloured lines of the tissue keep their edges). */
export const MICRO_RATIO = 2, MICRO_QUALITY = 0.92;

/** The moment of a slide a figure is drawn at: the slide's end (its last beat, its procedure done, as the room last sees it),
 *  or one of its camera views (`n` 0 is the slide's own, 1 on are its beats).
 *  or, on a slide whose slider moves the model, the slider put at `x` (the figure `n` of `of` along it: slider-stops.ts, slider-step.ts).
 *  A timeline's figure is at one of the two rests of its days (`rest`: day 0, or the days done; timeline.ts).
 *  A procedure's figure is at the end of one of its steps (`step`: the `n`th of `of`, 0 the first; proc-steps.ts), the readings settled. */
export type Moment = { k: 'end' } | { k: 'view'; n: number } | { k: 'slider'; x: number; n: number; of: number } | { k: 'rest'; rest: Rest } | { k: 'step'; n: number; of: number };

// (the figures of a block are kept under figKey(of, k), at most FIG_MAX: figures/group.ts, the one contract of every figure thread)
export { FIG_MAX, figKey };

export interface FigureAsk {
  /** the key the figure is kept under (figKey): the block's first slide id for its first figure, `<id>#2`, `<id>#3`... for the others */
  block: string;
  /** the block it prints in: its first slide's id (the notes place the figure under that block's title) */
  of: string;
  /** the slide whose state is drawn: the block's last card for the end, the slide's own for a view of it or its start */
  slide: string;
  /** the lens the figure is coloured by (its key prints under the figure), or null */
  lens: string | null;
  /** where in the slide it is drawn */
  at: Moment;
  /** a few plain words for a panel of a group (the view's name: "Portal tract"), or null where the view has none of its own */
  label: string | null;
  /** the figure is one of a slide's compare buttons' (states.ts): the button's place in the slide's row, its words, and whether it is the slide's own state (drawn as the slide ends; any
   *  other is pressed first) */
  button?: { k: number; of: number; label: string; own: boolean; other?: OtherCase };
  /** drawn in the wide frame (WIDE_FRAME): the view stretches across the page (WIDE_VIEWS), so the app frames it in a room as wide as it is,
   *  and it prints across the sheet (notes-wrap.ts WIDE_MARK) */
  wide?: true;
}

/** The views whose subject lies across the stage (plan.ts figureAspect: the sinusoid, 3.4 along by 1.9 across). The app frames one in the free room it is given, so a square room
 *  (the Mac's frame, a card at its side) shows it as a band across a square tile, small once printed. Drawn in a frame as wide as the subject, the app itself lays the view across
 *  the whole width, shows more of it and names it where it stands (Mohammad, 15 Dec: "the sinusoidal view span the entirety of the upper portion of the page ... now it's squished").
 *  tests/notes-wide.test.ts keeps this list to plan.ts's own judgement of every view. */
export const WIDE_VIEWS: ReadonlySet<string> = new Set(['sinusoid']);
/** The least width over height at which plan.ts judges a view's subject wide (the Mac's frame), and the frame such a figure is drawn in, CSS px:
 *  the shape of the whole free room, not the Mac's. */
export const WIDE_ASPECT = 1.7;
export const WIDE_FRAME = { w: 1700, h: 800 } as const;
/** What a panel shows of its view's own station: its view's name for a panel of a stepped group (Lobule Fig. 1: portal tract, sinusoid, central vein), none for a compare button's panel (its
 *  name is the state it shows, "Pressure" or "Pressure drop", on the same camera). */
const stationName = (a: Pick<FigureAsk, 'label' | 'button'>): string | null => (a.button ? null : a.label);
/** How much wider the notes frame this figure's station (camera-ask.ts stationWidenFor): not when its block steps from one station to the next. */
export const widenOf = (asks: readonly FigureAsk[], a: FigureAsk): number => stationWidenFor(stationName(a), asks.filter((x) => x.of === a.of).map(stationName));

/** A block's figures are all drawn in the wide frame when every one of them shows a wide view (they share one stage and one scale, group.ts: never one wide panel beside a square one). */
export function withWide(d: Pick<Deck, 'slides'>, asks: FigureAsk[]): FigureAsk[] {
  const view = (a: FigureAsk): string | undefined => d.slides.find((s) => s.id === a.slide)?.scene?.view;
  const wide = new Set([...new Set(asks.map((a) => a.of))].filter((of) => asks.filter((a) => a.of === of).every((a) => WIDE_VIEWS.has(view(a) ?? ''))));
  return asks.map((a) => (wide.has(a.of) ? { ...a, wide: true as const } : a));
}

/** The lobule's and the sinusoid's own camera views, named as a textbook names the places (a panel of the lobule dive carries it). */
const CAM_WORDS: Readonly<Record<string, string>> = {
  'lobule': 'Whole lobule', 'lobule:fit': 'Whole lobule', 'lobule:triad': 'Portal tract', 'lobule:triad-close': 'Portal tract', 'lobule:sinusoid': 'Sinusoid', 'lobule:sinusoid-close': 'Sinusoid',
  'lobule:central': 'Central vein', 'lobule:central-close': 'Central vein', 'sinusoid': 'Sinusoid',
};
const wordsOf = (sc: SlideScene | undefined | null): string | null => (sc?.lobuleCam ? CAM_WORDS[sc.lobuleCam] ?? null : null);

/** What makes a slide's picture: the view, the camera, the lens, the names on it, the patient, the catheter and the time-lapse. Two slides with the same say the same picture.
 *  (The raw fields: a slide that names no patient keeps the one before it, which `pictureOf` below knows and this does not.) */
export function pictureSig(s: Slide): string {
  const sc = s.scene;
  return JSON.stringify([
    s.shot ?? null,
    sc ? [sc.view, sc.shot, sc.lens, [...sc.labels].sort(), sc.lobuleCam, sc.circuit ?? null] : null,
    s.model ?? null, s.cath ?? null, s.lapse ?? null, s.tool?.kind ?? null,
  ]);
}

/** The cards that speak of people the figure is not: a paper's own cohort (a 1985 series, dogs, a trial's arms) and the pooled effects of several trials (the forest plot).
 *  The room keeps the last patient on the figure behind them, so on paper it would sit beside a text that is not about that patient
 *  (14 Dec 2026, Mohammad: "a lot of those figures make no sense based on text"; HVPG "HVPG and bleeding in 93 patients" printed the catheter in the wedged vein).
 *  A trial that follows the slide's own patient (`trial`, `trialpair`) keeps its figure: the patient is in its words. */
export const NO_PATIENT_TOOLS: readonly string[] = ['study', 'forest'];

/** A slide the room sees the figure on, and whose figure is about what the block says: one with a scene or a named shot, not a summary table, a centred 2D panel over the faded figure,
 *  nor a card about other people's data (NO_PATIENT_TOOLS). */
export const showsFigure = (s: Slide): boolean =>
  !!(s.scene || s.shot) && !isExaggerated(s) && !s.table && !s.visual && !NO_PATIENT_TOOLS.includes(String((s.tool as { kind?: unknown } | undefined)?.kind ?? ''));

/** One picture as the notes judge it: `base` is what the picture is of (the camera and lens, the patient it stands on, the catheter, the time-lapse, the procedure's state, a split orbit), and
 *  `names` the names it carries. Two pictures with the same base show the same thing; the one with more names says more (a subset's names are all on the other). */
interface Picture { base: string; names: string[] }

const geo = (sc: SlideScene | undefined | null, shot: Slide['shot']): string => (sc ? JSON.stringify([sc.view, sc.shot, sc.lobuleCam, sc.lens, sc.circuit ?? null]) : JSON.stringify([shot ?? null]));

/** The picture a slide leaves at `view` (0 its own scene, 1 on its beats), standing on `patient` (the one the talk is on there: a slide that names none keeps the one before it, which is how the
 *  app plays it: ui/talk/deck-model.ts), `done` when its procedure has been played. */
function pictureOf(s: Slide, view: number, patient: string, done: boolean): Picture {
  const sc = view > 0 ? s.beats?.[view - 1] : s.scene;
  return {
    // (the time-lapse is in the picture until it has run: where the slide ends it has, and the picture is the settled patient, the same as any later slide on that patient:
    // hyperdynamic "Is the heart failing?" printed the figure the lapse slide before it ended on, 15 Dec 2026)
    base: JSON.stringify([geo(sc, s.shot), patient, s.cath ?? null, view >= (s.beats?.length ?? 0) ? null : s.lapse ?? null, done, s.split ? [s.split.with ?? null] : null]),
    names: sc ? [...new Set(sc.labels)].sort() : [],
  };
}
const subset = (a: readonly string[], b: readonly string[]): boolean => a.every((x) => b.includes(x));
/** True when picture `a` shows nothing that `b` does not: the same base, every name of `a` on `b`. */
const within = (a: Picture, b: Picture): boolean => a.base === b.base && subset(a.names, b.names);

/** The state of the patient each slide stands on, as a key: two slides with the same key are on the same patient, the same numbers.
 *  The 2D deck's fields apply to the slide before's in order (decks/hp/types.ts: a preset,
 *  its days, parameters, action, ramp), so a slide that sets none leaves the patient as it was, and `sameAs` goes back to an earlier slide's settled state. A talk with no such fields (a person's own)
 *  has each slide's `model`, kept the same way. */
export function patientStates(d: Pick<Deck, 'slides'>, cs: { slides: readonly unknown[] } | undefined): string[] {
  const keys: string[] = [], index = new Map<string, number>();
  let now = '';
  d.slides.forEach((s, i) => {
    const x = (cs?.slides[i] ?? {}) as Record<string, unknown>;
    const set = (v: unknown): boolean => v != null && !(Array.isArray(v) && !v.length) && v !== false;
    const back = typeof x.sameAs === 'string' ? index.get(x.sameAs) : undefined;
    if (back != null) now = keys[back]!;
    else if (['preset', 'presetDays', 'params', 'action', 'days', 'relax', 'ramp'].some((k) => set(x[k]))) now = `s${i}`;
    else if (s.model) now = JSON.stringify(s.model);
    keys.push(now);
    index.set(s.id, i);
  });
  return keys;
}

/** How many of the last printed figures a picture is compared with: one that came more pages ago is printed again (a reader cannot look back that far). */
const LOOK_BACK = 4;

/** What a block prints: its figures, in the order they print, each its moment. */
interface Plan { block: string; slide: string; at: Moment; lens: string | null; label: string | null }

/** The figures of a talk, block by block, in print order (`blocksOf`): a block prints its slide's picture at the slide's end, and
 *  - not a picture that is no news: the same picture as one of the last figures printed, or one whose names are all on it; a block whose picture only adds names to the figure printed just before
 *    it takes that figure's place (the one with the fuller names prints, in the later block);
 *  - and what the end alone leaves out: each other camera view the slide's beats go through (the lobule dive's four); the figures print in the order the room sees them, the end last. */
export function figureAsks(d: Pick<Deck, 'id' | 'slides'>): FigureAsk[] {
  const bs = blocksOf(d), cs = copiedOf(d.id);
  const patients = patientStates(d, cs);
  const at = new Map(d.slides.map((s, i) => [s.id, i]));
  const out: { of: string; plans: Plan[]; end: Picture }[] = [];
  /** the pictures of the figures printed, newest last (each with the block it is in) */
  const shown: { pic: Picture; of: string }[] = [];
  for (const b of bs) {
    const last = b.parts.at(-1)!, first = b.parts[0]!;
    const i = at.get(last.id)!;
    const proc = procPlanOf(cs?.slides[i] as { procedure?: unknown } ?? {});
    const nBeats = last.beats?.length ?? 0;
    const end = pictureOf(last, nBeats, patients[i]!, !!proc);
    if (!showsFigure(last)) continue;
    // (a slide whose slider moves the model prints its figures along the slider, both ends and evenly between, whatever figures went before it: slider-stops.ts)
    const w = sliderOf(last);
    if (w) {
      const xs = figureStops(w), lens = last.scene?.lens ?? null;
      out.push({ of: first.id, plans: xs.map((x, k): Plan => ({ block: first.id, slide: last.id, at: { k: 'slider', x, n: k + 1, of: xs.length }, lens, label: null })), end });
      continue;
    }
    const recent = shown.slice(-LOOK_BACK);
    // (the views a slide's beats go through: each camera a person sees that the end does not show again)
    const plans: Plan[] = [];
    const lensOf = (v: number): string | null => (v > 0 ? last.beats?.[v - 1]?.lens : last.scene?.lens) ?? null;
    const views: { v: number; pic: Picture }[] = [];
    for (let v = 0; v < nBeats; v++) {
      const pic = pictureOf(last, v, patients[i]!, false);
      if (!views.some((x) => x.pic.base === pic.base) && pic.base !== end.base) views.push({ v, pic });
    }
    for (const x of views) {
      if (plans.length >= FIG_MAX - 1) break;
      const sc = x.v > 0 ? last.beats?.[x.v - 1] : last.scene;
      plans.push({ block: first.id, slide: last.id, at: { k: 'view', n: x.v }, lens: lensOf(x.v), label: wordsOf(sc) });
    }
    // (the end: skipped when it is no news, but a block that has other figures keeps its end, which is the slide as it stands)
    const news = !recent.some((r) => within(end, r.pic));
    const upgrade = news && shown.length && recent.at(-1) && recent.at(-1)!.pic.base === end.base && subset(recent.at(-1)!.pic.names, end.names) && !plans.length;
    if (!news && !plans.length) continue;
    const mine: Plan[] = [...plans];
    if (news || plans.length) mine.push({ block: first.id, slide: last.id, at: { k: 'end' }, lens: lensOf(nBeats), label: wordsOf(nBeats > 0 ? last.beats![nBeats - 1] : last.scene) });
    if (upgrade) {
      // (the figure printed just before shows the same view with fewer names: this block's takes its place)
      const prev = out.at(-1);
      if (prev && prev.plans.length === 1 && shown.at(-1)!.of === prev.of) { out.pop(); shown.pop(); }
    }
    out.push({ of: first.id, plans: mine, end });
    for (const p of mine) shown.push({ pic: p.at.k === 'view' ? pictureOf(last, p.at.n, patients[i]!, false) : end, of: first.id });
  }
  const flat = out.flatMap((o) => o.plans.map((p, k): FigureAsk => ({ block: figKey(o.of, k + 1), of: o.of, slide: p.slide, lens: p.lens, at: p.at, label: o.plans.length > 1 ? p.label : null })));
  // (a slide that plays days is a group of its own, its day 0 and its days done, whatever the plan above judged: figures/timeline.ts)
  // (a slide that plays a procedure is a group of its own, one figure for each step, unless a slider, buttons or days already make it one: figures/proc-steps.ts)
  return withWide(d, withSteps(d, withDays(d, withStates(d, flat))));
}
