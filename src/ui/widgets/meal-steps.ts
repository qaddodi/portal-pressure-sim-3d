// The After a meal card's question to the engine (owner's yes to rec 88, 1 Dec 2026: /mnt/project-files/reviews/2026-12-01-cards-opus-first-principles/RECS.md): the meal the slide decks play
// (A day in the portal vein, "After eating": `ramp: { meal: [0, 1] }` over its days, the time-lapse's seconds), run from this patient fasting, on the sweep engines (charts/curve/side-run.ts), never
// the live one. A healthy adult's meal, the same step from the Healthy patient, is the dotted line. Pure: no React, no engine, so node reads it.
import { DAY } from '../../decks/ag/day.copied.ts';
import { hvpgNotMeasurable } from '../../engine/hv-flag.ts';

interface MealSlide { days: number; ramp: { meal: [number, number] }; lapse: { seconds: number } }
// (the slide's own meal: its days, its ramp and how long it plays, read from the deck, so the card and the slide are one meal)
const RAW = DAY.slides.find((s) => s.id === 'meal')!;
const SLIDE: MealSlide = { days: Number(RAW.days), ramp: RAW.ramp as MealSlide['ramp'], lapse: RAW.lapse as MealSlide['lapse'] };

/** The meal: how many of the engine's steps it is ramped over, and how long the card plays it, ms (the slide's time-lapse seconds). */
export const MEAL = { days: SLIDE.days, ramp: SLIDE.ramp, ms: SLIDE.lapse.seconds * 1000 } as const;
/** How many steps the card's play takes: the heads glide between them (charts/plot/follow.ts), so the lines draw on as one movement. */
export const MEAL_STEPS = 48;
/** How long the card takes back to fasting, ms: the same lines drawn back, quicker. */
export const FAST_MS = 1200;

/** The card's two lines: the HVPG (the left axis) and the portal flow (the right). Where the hepatic vein is blocked the HVPG cannot be taken (engine/hv-flag.ts), so the card plots the portal
 *  pressure instead, as the slide does. */
export function mealLines(fp: Readonly<Record<string, unknown>> | null | undefined): readonly ['hvpg' | 'pv', 'pvFlow'] {
  return hvpgNotMeasurable(fp) ? ['pv', 'pvFlow'] : ['hvpg', 'pvFlow'];
}

/** The one step: the patient fasting (meal 0, settled), then the meal ramped 0 to 1 over the slide's days, the two lines kept day by day (worker-core.js 'sequence' trail). */
export function mealStep(lines: readonly string[]): Record<string, unknown> {
  return { params: { meal: 0 }, days: MEAL.days, ramp: { meal: [...MEAL.ramp.meal] }, fine: true, trail: [...lines] };
}
/** The dotted line's step: the same meal in a healthy adult (no start state: a fresh model). */
export function healthyMealStep(lines: readonly string[]): Record<string, unknown> {
  return { preset: 'healthy', ...mealStep(lines) };
}

/** The card's words (clinical wording approved as drafted by the owner, 1 Dec 2026 5:50 PM; docs/approved/widget-cards.md). The button keeps the width of its longest word. */
export const MEAL_WORDS = { eat: 'Eat a meal', fast: 'Back to fasting', longest: 'Back to fasting' } as const;
/** The line beside the button: what the meal does, in the words of the lines the card plots, and whose the dotted lines are. */
export const mealLine = (lines: readonly string[]): string =>
  `A meal dilates the gut's arterioles, so portal flow and the ${lines[0] === 'hvpg' ? 'HVPG' : 'portal pressure'} rise. Dotted: a healthy adult.`;
