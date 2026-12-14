// The snapshot host's presses on a slide's own controls (docs/snapshot.md, "Choices"): a tab, a radio, a switch or a pressed button of the slide's cards is clicked
// the way a finger clicks it, the page is waited for until the press has reached the slide and the model is paused again, and the controls are put back as they stood.
// These are the STEPS of `coordinator.again` and `act`: the passes that follow them (settle, commit, quiet) are the coordinator's own,
// so a picture after a press is judged by exactly the rules the slide's own picture is.
import { pressWaiting } from '../../ui/talk/press-pending.ts';
import { warmPending } from '../../ui/talk/controls-run.ts';
import { useUi } from '../../ui/ui-store.ts';
import {
  choiceEl, cardIds, testsCardUp, reopenQuestion, questionAsking, optionOf, answerTaken, feedbackProblem, type ChoiceRef,
} from '../../ui/debug/audit/capture-choices.ts';
import { HOLD_MODEL_S, HOLD_PACE, PACE_NORMAL } from './hold-pace.ts';
import { pinModel, pinStale, heldModel, sendUntapped } from './host-pin.ts';
import { live } from '../../engine/index.ts';
import { clock } from '../../clock/frame.ts';
import { pausedForSure, untilReal, note } from './host-lib.ts';
import type { ChoiceStep } from '../../ui/debug/audit/capture-fast-plan.ts';
import type { Req } from './coordinator.ts';

/** The longest a press is waited for to reach the slide (the engine works the patient out, the charts read it, the figure eases to it), ms of real time. */
const PRESS_MS = 20000;
/** The control a press opened (aria-expanded): closed again before the next press and at the end, so the next state starts from the slide as it arrived. */
let opened: HTMLElement | null = null;

/** The most real time the held model is waited for, ms (a worker that is slow, or does not run, is named by the wait's own note). */
const HOLD_MAX_MS = 12000;
/** A control that works only while a finger holds it (`data-hold`): a click does nothing,
 *  so it is pressed with a pointer going down and kept down until the controls are put back. */
const isHold = (el: HTMLElement): boolean => el.hasAttribute('data-hold');
let held: { el: HTMLElement; back: (r: Req) => Promise<string> } | null = null;
const pointer = (el: HTMLElement, type: 'pointerdown' | 'pointerup'): void => {
  const buttons = type === 'pointerdown' ? 1 : 0;
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
};
/** The hold control goes down and stays down for HOLD_MS while the model runs; the model is then paused (the control is still down, as a picture of a held button shows it).
 *  Returns what is wrong when the model did not run while it was held ('' otherwise). */
async function holdDown(r: Req, el: HTMLElement, name: string): Promise<string> {
  held = { el, back: heldModel() };
  const t0 = live.frame?.t, w0 = clock.nowReal();
  pointer(el, 'pointerdown');
  try {
    sendUntapped({ type: 'run', speed: HOLD_PACE });
    await untilReal(r, () => t0 === undefined || (live.frame?.t ?? t0) - t0 >= HOLD_MODEL_S, HOLD_MAX_MS);
    sendUntapped({ type: 'run', speed: PACE_NORMAL });
    const t1 = live.frame?.t;
    const from = t0 === undefined ? '?' : t0.toFixed(2), to = t1 === undefined ? '?' : t1.toFixed(2);
    note(`press: "${name}" held down ${Math.round(clock.nowReal() - w0)} ms at a pace of ${HOLD_PACE}; the model's time ${from} to ${to} s`);
    return t0 !== undefined && t1 === t0 ? `the model did not run while "${name}" was held (its time stood at ${t0.toFixed(2)} s)` : '';
  } catch (e) { sendUntapped({ type: 'run', speed: PACE_NORMAL }); letGoOf(el); held = null; throw e; }
}
function letGoOf(el: HTMLElement): void { if (el.isConnected) pointer(el, 'pointerup'); }
/** Lets go of what is held and puts the model back on the slide's moment (the strain the hold began is the model's, so letting go alone leaves it away from the slide's state). */
async function letGo(r: Req): Promise<void> {
  const h = held; held = null;
  if (!h) return;
  note('put back: the held control let go');
  letGoOf(h.el);
  await afterPress(r);
  if (!r.live()) return;
  await h.back(r);
}

/** The press has reached the slide: no control holds a token (press-pending.ts), and the model is back on its moment, paused (a choice that eases the patient is waited for to its end). */
export async function afterPress(r: Req): Promise<void> {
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

/** The most a press waits for the slide's buttons to be worked out ahead, ms of real time (the second engine queues them behind the deck's states). */
const WARM_WAIT_MS = 60000;
/** The slide's buttons are worked out ahead (decks/hp/link.ts warmControls, started for every slide of the run at its prepare step): a press waits for them,
 *  so it finds its patient made instead of working the same one out a second time on the live worker, which the model's restore then queues behind. */
async function warmFirst(r: Req): Promise<void> {
  const u = useUi.getState(), st = u.stops[u.pos.stop], id = u.deck?.id;
  const key = st && st.kind === 'slide' && id ? `${id}/${st.slide.id}` : '';
  const pending = key ? warmPending(key) : null;
  if (!pending) return;
  const t0 = clock.nowReal();
  let done = false;
  void pending.then(() => { done = true; }, () => { done = true; });
  await untilReal(r, () => done, WARM_WAIT_MS);
  note(`press: waited ${Math.round(clock.nowReal() - t0)} ms for the slide's buttons to be worked out ahead${done ? '' : ' (not finished: pressed anyway)'}`);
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
      if (held && !held.el.isConnected) held = null;
      // (every option of a question is pressed from the question as it was asked: it keeps the first answer otherwise, and a second press is a picture of the first.
      //  The button is looked for again in the card as it stands now, never held from before the question was opened again)
      if (reopenQuestion()) { note(`press: the question asked again`); await untilReal(r, () => questionAsking() && !!choiceEl(name, false), PRESS_MS); }
      await warmFirst(r);
      const el = choiceEl(name, false);
      if (!el) { outcome = 'gone'; note(`press: "${name}" is not on the slide`); return; }
      const ids0 = cardIds(), tests0 = testsCardUp(), option = optionOf(el);
      note(`press: "${name}"`);
      if (isHold(el)) problem = await holdDown(r, el, name); else el.click();
      if (el.hasAttribute('aria-expanded')) opened = el;
      await afterPress(r);
      if (!r.live()) return;
      if (problem) note(`press: ${problem}`);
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
    if (held && !held.el.isConnected) held = null;
    await letGo(r);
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
      if (el && !grouped(el) && !isHold(el)) { note(`put back: "${c.name}" off`); el.click(); await afterPress(r); }
    }
  };
}
