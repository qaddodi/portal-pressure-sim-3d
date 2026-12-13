// The snapshot host's presses on a slide's own controls (docs/snapshot.md, "Choices"): a tab, a radio, a switch or a pressed button of the slide's cards is clicked
// the way a finger clicks it, the page is waited for until the press has reached the slide and the model is paused again, and the controls are put back as they stood.
// These are the STEPS of `coordinator.again` and `act`: the passes that follow them (settle, commit, quiet) are the coordinator's own,
// so a picture after a press is judged by exactly the rules the slide's own picture is.
import { pressWaiting } from '../../ui/talk/press-pending.ts';
import {
  choiceEl, cardIds, testsCardUp, reopenQuestion, questionAsking, optionOf, answerTaken, feedbackProblem, type ChoiceRef,
} from '../../ui/debug/audit/capture-choices.ts';
import { pinModel, pinStale } from './host-pin.ts';
import { pausedForSure, untilReal, note } from './host-lib.ts';
import type { ChoiceStep } from '../../ui/debug/audit/capture-fast-plan.ts';
import type { Req } from './coordinator.ts';

/** The longest a press is waited for to reach the slide (the engine works the patient out, the charts read it, the figure eases to it), ms of real time. */
const PRESS_MS = 20000;
/** The control a press opened (aria-expanded): closed again before the next press and at the end, so the next state starts from the slide as it arrived. */
let opened: HTMLElement | null = null;

/** The press has reached the slide: no control holds a token (press-pending.ts), and the model is back on its moment, paused (a choice that eases the patient is waited for to its end). */
async function afterPress(r: Req): Promise<void> {
  await untilReal(r, () => !pressWaiting(), PRESS_MS);
  if (!r.live()) return;
  // (the same as a slide that eased to a state of its own: put back exactly when the page saved one, else the pause is confirmed and a morph or procedure waited for)
  // (the pause is waited for less long than the step's own 30 s limit, so a press that never ends is named by the worker's words, not by a bare timeout)
  if (pinStale()) { const pinned = await pinModel(r); if (!r.live()) return; if (!pinned) await pausedForSure(r, PRESS_MS); } else await pausedForSure(r, PRESS_MS);
}

function closeOpened(): boolean {
  const o = opened; opened = null;
  if (o && o.isConnected && o.getAttribute('aria-expanded') === 'true') { o.click(); return true; }
  return false;
}

/** The step that presses the standing control called `name` (one that is not the one on).
 *  A press that opens another card is undone inside the step: the outcome says so and the capture stops pressing. */
export function pressStep(name: string): ChoiceStep {
  let outcome: ReturnType<ChoiceStep['outcome']> = 'pressed', problem = '';
  return {
    outcome: () => outcome,
    problem: () => problem,
    async run(r) {
      problem = '';
      if (closeOpened()) await afterPress(r);
      // (every option of a question is pressed from the question as it was asked: it keeps the first answer otherwise, and a second press is a picture of the first.
      //  The button is looked for again in the card as it stands now, never held from before the question was opened again)
      if (reopenQuestion()) { note(`press: the question asked again`); await untilReal(r, () => questionAsking() && !!choiceEl(name, false), PRESS_MS); }
      const el = choiceEl(name, false);
      if (!el) { outcome = 'gone'; note(`press: "${name}" is not on the slide`); return; }
      const ids0 = cardIds(), tests0 = testsCardUp(), option = optionOf(el);
      note(`press: "${name}"`);
      el.click();
      if (el.hasAttribute('aria-expanded')) opened = el;
      await afterPress(r);
      if (!r.live()) return;
      // (that very answer is waited for, and what the card then says is read against what the slide authored: a card that says "Not quite" for the right answer is a failure, not a picture)
      if (option) {
        await untilReal(r, () => answerTaken(option.index), PRESS_MS);
        if (!r.live()) return;
        problem = answerTaken(option.index) ? feedbackProblem(option.index) : `the card did not take in "${name}" (option ${option.index + 1}) as the answer`;
        if (problem) note(`press: ${problem}`);
      }
      if (cardIds() !== ids0 || (!tests0 && testsCardUp())) {
        outcome = 'opened-card';
        note(`press: "${name}" changed which cards stand: put back`);
        if (el.isConnected) el.click();
        opened = null;
        await afterPress(r);
      }
    },
  };
}

const grouped = (e: HTMLElement): boolean => /^(tab|radio)$/.test(e.getAttribute('role') ?? '');

/** The step that puts every control back as it stood (`was`, listed before the first press): a group's first one is pressed again,
 *  a switch or pressed button that was off is turned off, an opener closed. */
export function restoreStep(was: readonly ChoiceRef[]): (r: Req) => Promise<void> {
  return async (r) => {
    if (closeOpened()) await afterPress(r);
    // (a question the room answered is asked again: the slide is left as it was asked)
    if (reopenQuestion()) { note('put back: the question asked again'); await untilReal(r, questionAsking, PRESS_MS); }
    // (a tab or radio that stood on and does not now: pressing it puts the one pressed after it off)
    for (const c of was.filter((x) => x.on)) {
      if (!r.live()) return;
      const el = choiceEl(c.name, false);
      if (el) { note(`put back: "${c.name}"`); el.click(); await afterPress(r); }
    }
    // (a switch or a pressed button that was off and is on now: pressed again)
    for (const c of was.filter((x) => !x.on)) {
      if (!r.live()) return;
      const el = choiceEl(c.name, true);
      if (el && !grouped(el)) { note(`put back: "${c.name}" off`); el.click(); await afterPress(r); }
    }
  };
}
