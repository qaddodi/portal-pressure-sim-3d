// The absolute reading under each panel of a figure group made of a slide's compare buttons (reviewer, 14 Dec 2026, Landmark trials Fig 7: the text gave a portal vein pressure of 21.0 and 24.0
// mmHg while the panels showed only a change, so two reference pressures stood side by side). A button that stands on a slide of the talk, or is the slide's own state, has that slide's state:
// its caption says the slide's key reading beside the button's words ("One unit · portal vein pressure 21.0 mmHg"), written as the slide's tile writes it. A button that is a patient or a
// parameter has no slide to read, and then no panel of the group carries a number: all say it or none does.
import type { Slide } from '../../../decks/schema.ts';
import type { Fp } from '../../talk/slide-states.ts';
import { movesFigure } from './states.ts';
import { reading } from '../line-text.ts';
import { nameOf } from '../notes-trials.ts';
import { readingName } from '../../../decks/say/prose.ts';

/** The panels' extra caption words by the button's caption (what the panel is tagged with), or null where the slide has no compare row to read or a button has no state to read. */
export function panelReadings(s: Slide, fpAt: (id: string) => Fp | null): ReadonlyMap<string, string> | null {
  const row = s.controls?.compare?.opts, key = s.tiles?.key?.[0];
  if (!row || !key || row.length < 2 || !row.every(movesFigure)) return null;
  const own = Math.max(0, row.findIndex((o) => o.own)), out = new Map<string, string>();
  for (const [k, o] of row.entries()) {
    const at = k === own ? s.id : o.slide;
    const v = at ? reading(key, at, false, null, fpAt, false, 'paper') : '—';
    if (v === '—') return null;
    out.set(o.note ?? o.label, `${readingName(nameOf(key)).replace(/^([A-Z])([a-z])/, (_m, a: string, b: string) => `${a.toLowerCase()}${b}`)} ${v}`);
  }
  return out;
}
