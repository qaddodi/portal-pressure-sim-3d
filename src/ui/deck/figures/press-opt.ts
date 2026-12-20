// A compare button pressed for the notes' figure (14 Dec 2026, "Buttons slides should have all states depending on what button figures"). The snapshot host's own press (debug/snapshot/host-press.ts,
// the audit's choice pictures) clicks a control of the slide's card by its name, waits until the press has reached the slide (the patient worked out, the figure eased to it) and the model is
// paused again; this finds the button of the slide's row by its place and hands it to that press, so the notes' figure is a state the room reaches by the same finger.
import { choiceName } from '../../capture/capture-model.ts';
import type { ChoiceStep } from '../../debug/audit/capture-fast-plan.ts';

/** The row's buttons as the card draws them, in the row's order (the hold-to-strain button is not one of them). */
const ROW = '.pz-ab:not(.pz-strain) > .pz-abb';

/** The step that presses the row's k-th button, `of` buttons in all (a row that does not stand as the slide says is not pressed: `outcome` reads 'gone'). */
export function pressOption(k: number, of: number): ChoiceStep {
  let inner: ChoiceStep | null = null, missing = false;
  return {
    outcome: () => (missing ? 'gone' : inner?.outcome() ?? 'gone'),
    problem: () => inner?.problem?.() ?? '',
    async run(r) {
      // (fetched, never imported: lint debug-import; snap-walk.ts has already loaded both)
      const [{ standing }, { pressStep }] = await Promise.all([import('../../debug/audit/capture-choices.ts'), import('../../../debug/snapshot/host-press.ts')]);
      const row = standing(ROW), el = row[k];
      if (!el || row.length !== of) { missing = true; return; }
      inner = pressStep(choiceName(el.textContent, el.getAttribute('aria-label'), k));
      await inner.run(r);
    },
  };
}
