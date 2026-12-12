// The controls a slide's cards offer (tabs, radios, switches, pressed buttons, the audit's own `data-audit-select` marks), as the audit's capture meets them:
// which stand now, what each is called, what pressing one does to the cards.
// One definition for the walk (capture-all.ts) and the snapshot method (capture-fast.ts), so a choice is the same thing to both.
// The page's side only: the selectors and the pure
// rules that choose what to press are capture-model.ts and capture-fast-plan.ts (choicePlan).
import { readBox, readStyle } from '../../layout-snap.ts';
import { CHOICE_SEL, CHOICE_ON_SEL, CHOICE_ROOTS, pressable, choiceName } from '../../capture/capture-model.ts';
import { useInteract } from '../../deck/interact-state.ts';
import { useUi } from '../../ui-store.ts';
import { wasRight } from '../../../decks/interact.ts';
import type { ChoiceRef } from './capture-fast-plan.ts';
export type { ChoiceRef };

/** The standing controls of the slide's cards that match `sel`: pressable (not the Tests card, the toolbar, the presenter bar), drawn (a box, not faded out) and not disabled. */
export const standing = (sel: string): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(CHOICE_ROOTS))
  .flatMap((c) => Array.from(c.querySelectorAll<HTMLElement>(sel)))
  .filter((t) => {
    if (!pressable(t)) return false;
    // (a control that is hidden or inert is not one a person can press: a question's options after the room has committed are still in the card, `visibility: hidden` and `inert`, and a press on
    //  them is a press nobody can make. Looked for as standing, they were pressed again over the first answer and shot as the same picture: One patient, ten years 18, build fd652199)
    const r = readBox(t), st = readStyle(t);
    return r.width > 1 && r.height > 1 && Number(st.opacity) > 0.1 && st.visibility !== 'hidden' && !t.closest('[inert]') && !(t as HTMLButtonElement).disabled;
  });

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

/** A question that asks (decks/interact.ts, InteractControls.tsx) keeps the FIRST answer: a second press is ignored until the slide is left.
 *  The capture presses every option of it, each from the question as it was asked: this opens it again (the room has not committed), and says whether it did anything. */
export function reopenQuestion(): boolean {
  const s = useInteract.getState();
  if (!s.committed) return false;
  useInteract.setState({ answer: null, committed: false });
  return true;
}
/** The question's options are pressable again: the card's ask is not inert. */
export const questionAsking = (): boolean => !document.querySelector('.pz-int[data-done], .pz-int-ask[inert]');

/** The question an option belongs to and its place in it (the order the options are drawn and authored in), or null when the control is no option of one. */
export function optionOf(el: Element): { index: number } | null {
  const opts = el.closest('.pz-int-opts');
  if (!opts || !el.closest('.pz-int[data-kind="choose"]')) return null;
  const index = Array.from(opts.children).indexOf(el);
  return index >= 0 ? { index } : null;
}
/** The room has committed to this option and the card has taken it in: the store holds it, the card says it is done and prints the feedback line. */
export const answerTaken = (index: number): boolean => {
  const s = useInteract.getState();
  return s.committed && s.answer === index && !!document.querySelector('.pz-int[data-done] .pz-int-said p');
};
/** What is wrong with the feedback the card shows for option `index`, against what the slide authored (`right: true`): '' when it agrees. The card says "Right." and "Not quite." in its first line
 *  and carries `data-right`; both must be the authored answer. */
export function feedbackProblem(index: number): string {
  const u = useUi.getState(), stop = u.stops[u.pos.stop], c = stop && stop.kind === 'slide' ? stop.slide.interact?.commit : undefined;
  if (!c || c.kind !== 'choose') return '';
  const opt = c.options[index], want = wasRight(c, index), card = document.querySelector('.pz-int[data-done] .pz-int-said');
  if (!opt || !card) return `the card shows no feedback for option ${index + 1}`;
  const said = card.getAttribute('data-right'), line = card.querySelector('.pz-int-p')?.textContent ?? '';
  if (said !== String(want)) return `option ${index + 1} "${opt.text}" is ${want ? 'right' : 'wrong'} as authored, the card says ${said === 'true' ? 'right' : 'wrong'}`;
  if (!line.startsWith(want ? 'Right.' : 'Not quite.')) return `option ${index + 1} "${opt.text}" is ${want ? 'right' : 'wrong'} as authored, its feedback line reads "${line.slice(0, 40)}"`;
  if (!line.includes(opt.why)) return `option ${index + 1} "${opt.text}": the card's feedback is not the authored explanation of that option`;
  return '';
}
