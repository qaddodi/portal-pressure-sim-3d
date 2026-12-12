// What the audit's capture reads of a slide's procedure to plan its pictures (capture-fast.ts): the steps its card lists, and the beat they play on. The procedure link (ui/deck/procs-link.ts)
// plays them one a Next on the first beat that shows the slide's own words, so a picture at the end of each step is taken there; the plan itself is pure (debug/snapshot/static/pictures.ts).
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import { procPlanOf, stepsOfPlan } from '../../deck/procs-plan.ts';
import { viewAt, type Stop } from '../../deck/presenter-machine.ts';
import type { Deck } from '../../../decks/schema.ts';
import type { StopProc } from '../../../debug/snapshot/static/pictures.ts';

/** The slide's procedure, or null when it has none (or the talk's copied data is not in). `steps` counts the reading played after the run (TIPS, then its gradient) as the card does. */
export function procOfStop(deck: Deck, stops: readonly Stop[], stop: number): StopProc | null {
  const s = stops[stop];
  if (!s || s.kind !== 'slide') return null;
  const i = deck.slides.indexOf(s.slide), cs = i < 0 ? undefined : copiedOf(deck.id)?.slides[i];
  const plan = cs ? procPlanOf(cs) : null;
  if (!plan) return null;
  const steps = stepsOfPlan(plan);
  if (!steps.length) return null;
  // (the link is up only where the words are the slide's own: not on a case card, not on a slide that is one centred table)
  let beat = -1;
  for (let b = 0; b < s.beats && beat < 0; b++) if (viewAt(stops as Stop[], { stop, beat: b }).words === 'teach') beat = b;
  if (beat < 0) return null;
  return { steps: steps.length, beat, titles: steps.map((st) => String(st[1] ?? st[0] ?? '')) };
}
