// What the next slide's Lobule will want, said ahead of the slide (Mohammad, 13 Dec 2026; scene/lobule/next-plate.ts).
// The talk keeps every slide's state (calc.ts), so while one Lobule slide stands the worker can already paint the plate of the next, and a Next finds it painted.
// Only a slide that LANDS on its own state is said: a question's first beat holds the patient as it starts (answer-hold.ts), a time-lapse plays from another state (lapse.ts)
// and a procedure opens on the state before it (slide-motion.ts opensBefore), so for those the picture would be for a state the slide does not land on.
import { nextPlateOf, type NextPlate } from '../../scene/lobule/next-plate.ts';
import type { HealthyRef } from '../../scene/lobule/model.ts';
import { layersWant } from '../../ui/deck/procs-plan.ts';
import type { Stop } from '../../ui/deck/presenter-machine.ts';
import type { Slide } from '../schema.ts';
import type { CopiedSlide } from './types.ts';
import { holdOf } from './answer-hold.ts';

/** The viewer's own layers do not matter: a slide's zones and stains are its own (procs-plan.ts SLIDE_OWNED_LAYERS). */
const VIEWER = { lymph: true, zones: false, bile: false, trichrome: false, reticulin: false, hne: false };

/** The hint for the slide after stop `at` (a slide stop), or null when it is not a Lobule slide that lands on its own state, or its state is not in yet.
 *  `result(j)`: slide j's saved state (its parameters and fingerprint). */
export function nextLobuleHint(
  stops: readonly Stop[], at: number, slides: readonly Slide[], copied: readonly (CopiedSlide | undefined)[],
  result: (j: number) => { params?: unknown; fp?: { cv?: unknown } } | undefined, healthy: HealthyRef | null,
): NextPlate | null {
  const nx = stops[at + 1];
  if (!nx || nx.kind !== 'slide' || nx.slide.scene?.view !== 'lobule') return null;
  const j = at, cs = copied[j], slide = slides[j], r = result(j);
  if (!cs || !slide || !r || !healthy) return null;
  if (cs.lapse || cs.procedure || holdOf(slide, cs, 'case', j) !== null) return null;
  const want = layersWant(VIEWER, cs);
  return nextPlateOf(r.params, r.fp?.cv, want, healthy);
}
