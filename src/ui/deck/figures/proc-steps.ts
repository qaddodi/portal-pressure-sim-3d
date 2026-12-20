// The figures of a procedure's STEPS in the Lecture notes (owner, 14 Dec 2026: "Procedures picture have to be taken at steps too all their steps. Readings settle ..."). A slide that plays a procedure
// (a TIPS, a banding, a paracentesis, a catheter or needle measurement: the steps its card lists) printed one figure, the procedure done. A textbook shows each step, so the notes now print one
// figure for each step as a lettered group (a Catheter in, b Needle across, c Tract dilated, d Stent in), each drawn as the step leaves the figure: the audit's own picture at the end of every
// step (debug/snapshot/static/pictures.ts), taken after the step has landed on its stop and the readings have settled (the procedure's graph run out first: host-proc.ts runOutGraph).
// Pure: node judges which slides and which words over every talk; the walk (snap-walk.ts) takes the pictures.
import type { Deck } from '../../../decks/schema.ts';
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import { blocksOf } from '../notes-model.ts';
import { procPlanOf, specFor, stopOf, type ProcPlan } from '../procs-plan.ts';
import type { PrintStep } from '../../charts/print-step.ts';
import { stopsOf } from '../presenter-machine.ts';
import { procOfStop } from '../proc-of-stop.ts';
import type { FigureAsk } from './blocks.ts';
import { showsFigure } from './shows-figure.ts';
import { FIG_MAX, LABEL_MAX, figKey } from './group.ts';

/** A procedure slide as the notes read it: how many steps its card lists and the words of each (the card's own title for the step). */
export interface StepPlan { steps: number; titles: string[] }

/** The steps a slide plays that the room walks through with Next, or null for a slide with no procedure (or one the words do not play on: a case card, one centred table). */
export function stepPlanOf(deck: Pick<Deck, 'id' | 'slides'>, slideId: string): StepPlan | null {
  const full = deck as Deck, stops = stopsOf(full), stop = stops.findIndex((s) => s.kind === 'slide' && s.slide.id === slideId);
  const p = stop < 0 ? null : procOfStop(full, stops, stop);
  return p && p.steps >= 2 && p.steps <= FIG_MAX ? { steps: p.steps, titles: [...p.titles] } : null;
}

/** The words under one step's figure: the card's own title for the step, said short ("Catheter in", "Stent in"); the step's place stands in its letter. */
export const stepWords = (title: string, k: number): string => (title.trim().replace(/\s+/g, ' ').slice(0, LABEL_MAX) || `Step ${k + 1}`);

/** The asks of a talk with its procedures' steps put in: the block of a slide that plays a procedure is asked for as a group, one figure for each step in the order the room plays them,
 *  each captioned with the step's own title. The last step is the procedure done, which the slide's single figure was.
 *  A compare row's own button gives its place to the steps and its other buttons stay; a block that is already a group of another kind
 *  (a slider's values, a time-lapse's two rests) keeps it. Every other ask stands as it was, in the talk's order. */
export function withSteps(d: Pick<Deck, 'id' | 'slides'>, asks: readonly FigureAsk[]): FigureAsk[] {
  const out: FigureAsk[] = [];
  for (const b of blocksOf(d)) {
    const id = b.parts[0]!.id, mine = asks.filter((a) => a.of === id);
    const along = mine.some((a) => a.at.k === 'slider' || a.at.k === 'rest');
    // (a slide cut into cards plays its procedure on one of them: the steps are that card's, whichever card ends the block)
    const at = along ? undefined : [...b.parts].reverse().find((p) => showsFigure(p) && stepPlanOf(d, p.id));
    const plan = at ? stepPlanOf(d, at.id) : null;
    // (a slide that is also a compare row: its own button is the slide as the procedure leaves it,
    //  so the steps take that button's place in the row and every other button stays)
    const own = mine.find((a) => a.button?.own);
    const buttons = mine.some((a) => a.button);
    // (the own button stands on the block's last card, the steps on the card that plays them: one block either way)
    if (!at || !plan || (buttons && (!own || !b.parts.some((p) => p.id === own.slide)))) { out.push(...mine); continue; }
    const lens = at.scene?.lens ?? null;
    const steps = Array.from({ length: plan.steps }, (_, k): FigureAsk => (
      { block: '', of: id, slide: at.id, lens: own?.lens ?? lens, at: { k: 'step', n: k, of: plan.steps }, label: stepWords(plan.titles[k] ?? '', k) }));
    const list = buttons ? mine.flatMap((a) => (a === own ? steps : [a])) : steps;
    if (list.length > FIG_MAX) { out.push(...mine); continue; }
    out.push(...list.map((a, k): FigureAsk => ({ ...a, block: figKey(id, k + 1) })));
  }
  return out;
}

/** Whether an ask is the last step of its procedure: the picture the slide's single figure was (the one a block that cannot print its group prints instead). */
export const isLastStep = (a: Pick<FigureAsk, 'at'>): boolean => a.at.k === 'step' && a.at.n === a.at.of - 1;

/** The figure's SVG marked as a step's picture (`data-step`: the page sets the procedure's monitor under it), and as the block's own when it is the last step (data-own: figures/states.ts ownFigure
 *  reads it back for a block that prints one figure). Any other ask's figure is as it was. */
export const stampStep = (svg: string, a: Pick<FigureAsk, 'at'>): string => (a.at.k === 'step' ? svg.replace(/^<svg /, `<svg data-step=""${isLastStep(a) ? ' data-own=""' : ''} `) : svg);

/** The key a procedure slide's monitors at its steps are kept under in the notes' charts (notes-charts.ts deckCharts), beside the slide's own picture. */
export const stepsKey = (slideId: string): string => `${slideId}#steps`;
/** Whether a figure's SVG is a step's picture. */
export const isStepFigure = (svg: string): boolean => /^<svg (?:[^>]*\s)?data-step=""/.test(svg.slice(0, 300));

/** A monitor's picture without the ids its pieces carry (a step's picture has ids of its own), to tell whether two steps draw the same. */
const plainMonitor = (svg: string): string => [...svg.matchAll(/\sid="([^"]+)"/g)].reduce(
  (t, m) => t.split(`id="${m[1]}"`).join('id=""').split(`(#${m[1]})`).join('(#)').split(`"#${m[1]}"`).join('"#"'), svg);
export const sameMonitor = (a: string, b: string): boolean => plainMonitor(a) === plainMonitor(b);

/** The monitors the figure groups of a talk print under their panels, by the block's first slide id: a block whose panels are a procedure's steps (every panel drawn) and whose slide has a monitor
 *  drawn at each step. The slide's own single monitor is the last step's, so it is taken out of `charts` (it would print twice).
 *  A block that printed fewer panels than the procedure has steps keeps its
 *  own monitor and prints none by step. */
export function takeStepMonitors(
  blocks: readonly { parts: readonly { id: string }[] }[], drawn: ReadonlyMap<string, readonly string[]>, charts: Map<string, string[]>,
  panels: (block: string) => readonly string[],
): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const b of blocks) {
    const id = b.parts[0]!.id, ps = panels(id), slide = b.parts.find((p) => drawn.has(stepsKey(p.id)));
    if (ps.length < 2 || !isStepFigure(ps[0]!) || !slide) continue;
    const mons = drawn.get(stepsKey(slide.id))!;
    if (mons.length !== ps.length) continue;
    // (a monitor that reads as the step before's is not printed again: it stands once, under the first panel it applies to; the group keeps its panels' height)
    out.set(id, mons.map((m, k) => (k > 0 && sameMonitor(m, mons[k - 1]!) ? '' : m)));
    charts.delete(slide.id);
  }
  return out;
}

/** The procedure's clocks at the end of each of its steps, for the monitor printed beside the step's figure (the same stops the room's Next stops at, procs-plan.ts stopOf): a step of the main run
 *  stands at its stop with the reading's kind not yet started; a step of the reading played after it (`then`: the TIPS, then its gradient) has the main run played through. `applied` is whether the
 *  procedure's change has been made to the patient by then (the room makes it as the run passes the spec's `T.apply`, procs-link.ts). Null for a procedure the plan cannot read. */
export function stepClocks(plan: ProcPlan): PrintStep[] | null {
  const main = specFor(plan.kind), then = plan.then ? specFor(plan.then) : null;
  if (!main) return null;
  const out: PrintStep[] = [];
  main.steps.forEach((_, k) => { const t = stopOf(plan.kind, k); if (t != null) out.push({ clocks: { [plan.kind]: t }, applied: t >= main.T.apply }); });
  if (plan.then && then) then.steps.forEach((_, k) => { const t = stopOf(plan.then!, k); if (t != null) out.push({ clocks: { [plan.kind]: main.T.end, [plan.then!]: t }, applied: true }); });
  return out.length === main.steps.length + (then?.steps.length ?? 0) ? out : null;
}

/** A slide's procedure as the notes read it (the copied slide's plan), or null. */
export const planOfSlide = (deckId: string, deck: Pick<Deck, 'slides'>, slideId: string): ProcPlan | null => {
  const i = deck.slides.findIndex((s) => s.id === slideId), cs = i < 0 ? undefined : copiedOf(deckId)?.slides[i];
  return cs ? procPlanOf(cs as { procedure?: unknown }) : null;
};
