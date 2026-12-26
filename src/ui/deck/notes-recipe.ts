// A recorded laying: which version each sheet of a talk took after a long search (scripts/notes-recipes.mjs), so the page maker lays the tight pages in one pass instead of searching for them.
// Each sheet is found by where it starts; a talk whose words have changed since misses, and is searched as before (docs/decisions.md, 22 Dec).
import type { LayRule, LayWatch, SheetPlan, SheetsOf, Try } from './notes-lay-base.ts';
import { readBox } from '../layout-snap.ts';
import recipes from './notes-recipes.json' with { type: 'json' };

/** A talk's recipe: the way it is laid again (the rule's knobs, the monitors at their size) and, for each sheet, where it starts and the version it is laid in.
 *  `over`: how many of its pages are over BLANK_AIM, which a laying with a sheet the record does not know may not pass. */
export interface Recipe { rule: Pick<LayRule, 'twoLine' | 'noise' | 'leadHere' | 'wide' | 'wait'>; flat: boolean; sheets: [string, Try][]; over?: number }
// lint-ok unsafe-cast: the file is the recorder's own
const TALKS = (recipes as unknown as { talks: Record<string, Recipe> }).talks;
export const recipeOf = (talk: string | null | undefined): Recipe | undefined => (talk ? TALKS[talk] : undefined);
/** The versions the searched sheets took, by where each starts: what a later laying of the same talk asks first. */
export type Memo = Map<string, { t: Try; tried: SheetPlan['alts'] }>;
export const memoOf = (r: Recipe): Memo => new Map(r.sheets.map(([k, t]) => [k, { t, tried: [] }]));
/** The recipe of a finished laying. */
export const recipeFrom = (rule: LayRule, flat: boolean, plan: readonly SheetPlan[]): Recipe => ({
  rule: { twoLine: rule.twoLine, noise: rule.noise, leadHere: rule.leadHere, wide: rule.wide, wait: rule.wait }, flat, sheets: plan.map((x) => [x.at, x.t]),
});

/** The versions only the recorder's search tries: figure sizes between those of TRIES. */
export const SEARCH_TRIES: readonly Try[] = [0.8, 0.93, 1.07, 1.24].map((scale) => ({ scale, spill: true }));
/** What a sheet's blank rectangles add to a version's score while the recorder searches: each one, and more for a large one. */
export const sheetCost = (holes: readonly { x0: number; y0: number; x1: number; y1: number }[]): number =>
  holes.reduce((a, r) => a + 0.08 + Math.max(0, (r.x1 - r.x0) * (r.y1 - r.y0) - 2000) / 8000, 0);
/** Each drawn figure of a laying or a sheet by its caption, with the width it is set at, px. */
export const figWidths = (root: HTMLElement): Map<string, number> => new Map(Array.from(root.querySelectorAll('figure.fig .fig-pic > svg'), (svg, i): [string, number] => {
  const fig = svg.closest('figure.fig'), cap = (fig?.querySelector('figcaption')?.textContent ?? String(i)).replace(/^Fig\. \d+/, '');
  return [`${cap}|${Array.from(fig?.querySelectorAll('.fig-pic > svg') ?? []).indexOf(svg)}`, readBox(svg).width];
}));
/** How many of these figures the search set under SMALL of the width the app's own laying gives them: a recorded page never fills a blank by shrinking a picture past reading. */
export const shrunk = (figs: ReadonlyMap<string, number>, base: ReadonlyMap<string, number> | undefined): number =>
  [...figs].filter(([k, w]) => w < SMALL * (base?.get(k) ?? 0)).length;
const SMALL = 0.75;
/** A search of its own (the recorder's): how many layings, the versions of a sheet and how far back they are tried, how much a sheet's blanks weigh, what a laying costs, the recipe found. */
export interface Search {
  lays: number; alts: number; back: number; weight: number; cost(o: SheetsOf): number; spots(o: SheetsOf): number[];
  found?: Recipe; base?: Map<string, number>; own?: LayWatch
}
