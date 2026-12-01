// After a meal (owner's yes to rec 88, 1 Dec 2026: /mnt/project-files/reviews/2026-12-01-cards-opus-first-principles/RECS.md): the slide decks' flow-time card (charts/flowtime FlowTimeCard,
// A day in the portal vein's "After eating") on the patient on screen. The engine runs the slide's meal for this patient, from fasting, on the sweep engines (side-run.ts), never the live one,
// so the figure, the Doppler and the traces go on as they are: the meal is the card's, not the patient's. A healthy adult's same meal is the dotted line. The card opens fasting (the lines drawn
// to the meal, the heads at it); Eat a meal plays the meal on the card as the slide plays it, and Back to fasting draws it back. Read in when the card is first shown (catalogue.tsx).
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { clock } from '../../clock/frame.ts';
import { FlowTimeCard } from '../charts/flowtime/FlowTimeCard.tsx';
import type { Trail } from '../charts/flowtime/model.ts';
import { sideRun } from '../charts/curve/side-run.ts';
import { useResting } from '../cards/CardBoundary.tsx';
import { useLiveSlide } from './decide.tsx';
import { FAST_MS, MEAL, MEAL_STEPS, MEAL_WORDS, healthyMealStep, mealLine, mealLines, mealStep } from './meal-steps.ts';

type Got = { id: string; trail: Trail } | null;
const trailOf = (r: unknown): Trail | null => {
  const t = (r as { trail?: unknown } | null | undefined)?.trail;
  return Array.isArray(t) && t.length >= 2 ? (t as Trail) : null;
};

// (the healthy adult's meal is the same for every patient: asked once a page, for each pair of lines, and asked again only when it failed)
const healthy = new Map<string, Promise<Trail | null>>();
function healthyTrail(lines: readonly string[]): Promise<Trail | null> {
  const key = lines.join();
  let p = healthy.get(key);
  if (!p) {
    p = sideRun([healthyMealStep(lines)], null).then((rs) => trailOf(rs?.[0]));
    healthy.set(key, p);
    void p.then((t) => { if (!t && healthy.get(key) === p) healthy.delete(key); });
  }
  return p;
}

export function MealPicture(): ReactNode {
  const live = useLiveSlide(), resting = useResting();
  const lines = mealLines(live?.slide.fp as Record<string, unknown> | undefined);
  const lk = lines.join();
  const [got, setGot] = useState<Got>(null), [ghost, setGhost] = useState<Trail | null>(null);
  // (this patient's meal, once a patient has stood still and the card is seen: useLiveSlide asks nothing while it rests; the last answer stays until the next is in)
  const want = live ? `${live.id}|${lk}` : null;
  useEffect(() => {
    if (!live || !want || got?.id === want) return undefined;
    let on = true;
    void sideRun([mealStep(lines)], live.slide.snap).then((rs) => { const t = trailOf(rs?.[0]); if (on && t) setGot({ id: want, trail: t }); });
    void healthyTrail(lines).then((t) => { if (on && t) setGhost(t); });
    return () => { on = false; };
  }, [want]);  // eslint-disable-line react-hooks/exhaustive-deps

  // The play: `at` steps of MEAL_STEPS toward `goal` (all of them: eaten, none: fasting), one every so often, the heads gliding between them (FlowTimeCard), as the slide's time-lapse steps.
  // A card put away mid-meal jumps to where it was going and stays there.
  const [at, setAt] = useState(0), [goal, setGoal] = useState(0);
  useEffect(() => {
    if (at === goal) return undefined;
    if (resting) { setAt(goal); return undefined; }
    const ms = (goal > at ? MEAL.ms : FAST_MS) / MEAL_STEPS;
    const t = clock.after(() => setAt((a) => a + Math.sign(goal - a)), ms, 'card:meal');
    return () => clock.cancel(t);
  }, [at, goal, resting]);
  const ready = !!got && !!ghost, eaten = goal === MEAL_STEPS;
  const k = useMemo(() => at / MEAL_STEPS, [at]);
  return (
    <>
      <FlowTimeCard trail={got?.trail ?? null} ghost={ghost} k={k} lines={lines} clock="meal" />
      <div className="wg-actline">
        <span className="wg-actw">{mealLine(lines)}</span>
        {/* (the button keeps the width of its longest word, so the line never moves: a card never changes size) */}
        <button type="button" className="btn primary sm wg-actb" disabled={!ready} onClick={() => setGoal(eaten ? 0 : MEAL_STEPS)}>
          <span>{eaten ? MEAL_WORDS.fast : MEAL_WORDS.eat}</span><span aria-hidden="true">{MEAL_WORDS.longest}</span>
        </button>
      </div>
    </>
  );
}
