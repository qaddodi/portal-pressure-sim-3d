// A trial question card on a wide screen says its trial itself (mock 45, 21 Dec): the data card folds into the words card. Pure, so a test walks it.
import type { Deck, Slide } from '../../decks/schema.ts';
import { copiedSlideOf } from '../../decks/hp/copied-of.ts';
import { layoutOf } from '../layout/card-rules.ts';
import { fitTrial, metricsOfFp, trialOf, type Fit, type Trial } from '../charts/trial/model.ts';
import { lessonOf } from './trial-lesson.ts';
import { sentences } from './pages.ts';

/** The shortest wide screen the merged card fits on whole (measured, mock 45 at 1440 x 900 is 700 px tall); below it the two cards stay. */
export const MERGE_MIN_H = 820;

type Rec = Record<string, unknown>;

/** The trial a slide's words card carries inside itself on this screen, or null: a wide screen tall enough, a slide whose own words are all said on the part before it,
 *  whose data card is its trial, whole or the half with the arms (not the half that says who) and whose trial has two arms and an approved lesson. */
export function mergedTrialOf(deck: Deck | undefined, slide: Slide | null | undefined, vp: { w: number; h: number }): Trial | null {
  if (!deck || !slide || layoutOf(vp.w, vp.h) !== 'wide' || vp.h < MERGE_MIN_H) return null;
  if (sentences(slide.line).length || slide.lineAhead) return null;
  const tool = copiedSlideOf(deck.id, slide)?.tool as Rec | undefined;
  if (tool?.kind !== 'trial' || tool.only === 'who' || typeof tool.id !== 'string' || !lessonOf(deck, slide)) return null;
  const t = trialOf(tool.id);
  return t && t.arms.length === 2 ? t : null;
}

/** An arm as the card says it: its name, its share, and the people behind it ("16 of 100"). */
export function armRows(t: Trial): { label: string; rate: string; of: string | null; side: 'treat' | 'control'; w: number }[] {
  return t.arms.map((a) => ({ label: a.label, rate: `${a.rate}%`, of: a.events != null && a.n != null ? `${a.events} of ${a.n}` : null, side: a.side, w: Math.max(0, Math.min(100, a.rate)) }));
}

/** The line over the arms: the paper, its year and its size. */
export const sourceLine = (t: Trial): string => `${t.journal} ${t.year} · ${t.n} patients`;

/** The trial's fit for the patient the slide stands on, as the data card works it out (ToolCardBody fitFor): the state of the slide the tool names with `at`, else the slide's own. */
export function fitOf(t: Trial, tool: Rec, own: Rec | null, states: readonly ({ fp?: Rec; params?: unknown } | undefined)[] | undefined, slides: readonly { id?: unknown }[]): Fit | null {
  const at = typeof tool.at === 'string' ? slides.findIndex((x) => x.id === tool.at) : -1, st = at >= 0 ? states?.[at] : undefined, f = st?.fp ?? own;
  if (!f) return null;
  // lint-ok unsafe-cast: the copied tool and the state are untyped JSON, read as ToolCardBody's fitFor reads them
  try { return (fitTrial(t as never, metricsOfFp(f as never), (st?.params ?? null) as never, (tool.facts as never) ?? null) as Fit | null) ?? null; } catch { return null; }
}
