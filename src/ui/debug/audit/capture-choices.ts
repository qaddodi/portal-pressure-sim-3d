// The controls a slide's cards offer (tabs, radios, switches, pressed buttons, the audit's own `data-audit-select` marks), as the audit's capture meets them:
// which stand now, what each is called, what pressing one does to the cards.
// One definition for the walk (capture-all.ts) and the snapshot method (capture-fast.ts), so a choice is the same thing to both.
// The page's side only: the selectors and the pure
// rules that choose what to press are capture-model.ts and capture-fast-plan.ts (choicePlan).
import { readBox, readStyle } from '../../layout-snap.ts';
import { CHOICE_SEL, CHOICE_ON_SEL, CHOICE_ROOTS, pressable, choiceName } from '../../capture/capture-model.ts';
import type { ChoiceRef } from './capture-fast-plan.ts';
export type { ChoiceRef };

/** The standing controls of the slide's cards that match `sel`: pressable (not the Tests card, the toolbar, the presenter bar), drawn (a box, not faded out) and not disabled. */
export const standing = (sel: string): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(CHOICE_ROOTS))
  .flatMap((c) => Array.from(c.querySelectorAll<HTMLElement>(sel)))
  .filter((t) => { if (!pressable(t)) return false; const r = readBox(t); return r.width > 1 && r.height > 1 && Number(readStyle(t).opacity) > 0.1 && !(t as HTMLButtonElement).disabled; });

const nameOf = (e: HTMLElement, j: number): string => choiceName(e.textContent, e.getAttribute('aria-label'), j);
const everyChoice = (): HTMLElement[] => standing(`${CHOICE_SEL}, ${CHOICE_ON_SEL}`);

/** The controls standing now, in the page's order, each with the name a file carries and whether it is the one that stands on (an opener, `aria-expanded`, is closed again after its picture). */
export const choicesNow = (): ChoiceRef[] => everyChoice().map((e, j) => ({ name: nameOf(e, j), on: e.matches(CHOICE_ON_SEL), opener: e.hasAttribute('aria-expanded') }));

/** The control called `name` that stands in the state `on` now, or null (it left, or its state is not the one asked for). */
export const choiceEl = (name: string, on: boolean): HTMLElement | null => everyChoice().find((e, j) => e.matches(CHOICE_ON_SEL) === on && nameOf(e, j) === name) ?? null;

/** The slide's cards by their own names: what a press that opens another card changes (the capture then stops pressing on the slide). */
export const cardIds = (): string => [...document.querySelectorAll('.dk-card[data-card]:not([data-phase="out"])')].map((e) => e.getAttribute('data-card')).sort().join(',');
/** The Tests card is up (a press that opened it left the slide's own cards). */
export const testsCardUp = (): boolean => !!document.querySelector('.t-card');
