// The step that moves a slide's what-if slider for a notes figure (owner, 14 Dec 2026: slider slides print figures along the slider). It does what a finger does on the card
// (talk/controls-run.ts setWhatIfSettled: the slide's state at the value is worked out and the model is sent to it, the charts read it)
// and waits, as the snapshot host waits after a press of a control
// of the slide (host-press.ts afterPress), until that has reached the slide and the model is paused again. The host's `again` then settles, commits and hands back a new ticket of the state.
// (what it drives is read in when a figure needs it: the notes' pure parts and their node tests never load the card's code)
import type { Req } from '../../../debug/snapshot/coordinator.ts';
import type { SnapshotApi, Ticket } from '../../../debug/snapshot/types.ts';
import type { Deck, Slide } from '../../../decks/schema.ts';
import type { Fp } from '../../text/tokens.ts';
import { settingOf, sliderOf, type Setting } from './slider-stops.ts';

/** The step: the slide's slider put at `x`. Waits for the press to reach the slide. */
export function sliderStep(deck: Deck, i: number, x: number): (r: Req) => Promise<void> {
  const w = sliderOf(deck.slides[i]!);
  return async (r) => {
    if (!w) return;
    const [{ setWhatIfSettled }, { afterPress }] = await Promise.all([import('../../talk/controls-run.ts'), import('../../../debug/snapshot/host-press.ts')]);
    await setWhatIfSettled(deck, i, w.paths, x, w.days ?? 0);
    await afterPress(r);
  };
}

/** The readings the slide shows at the slider's present value: the state the drag worked out, or (the slider at the slide's own value) the slide's own. */
export async function readingsHere(deck: Deck, i: number): Promise<Fp | null> {
  const s = deck.slides[i];
  if (!s) return null;
  const [{ variantStateOf }, { useStates }] = await Promise.all([import('../../talk/variant-words.ts'), import('../../../decks/hp/calc.ts')]);
  return variantStateOf(`${deck.id}/${s.id}`)?.fp ?? useStates.getState().results[deck.id]?.[i]?.fp ?? null;
}

/** What the figure just drawn says of the slider (name, value, key reading), or null for a slide with no slider that moves the figure. */
export async function settingHere(deck: Deck, s: Slide, x: number): Promise<Setting | null> {
  return settingOf(s, x, await readingsHere(deck, deck.slides.indexOf(s)));
}

/** The ticket of the slide with its slider put at `x` (the snapshot host's `again`: the same passes follow the press, a new ticket of the state comes back). */
export async function pressSlider(api: Pick<SnapshotApi, 'again'>, ticket: Ticket, deck: Deck, slideId: string, x: number): Promise<Ticket> {
  const i = deck.slides.findIndex((s) => s.id === slideId);
  if (i < 0 || !sliderOf(deck.slides[i]!)) throw new Error(`${slideId} has no slider that moves the figure`);
  if (!api.again) throw new Error('this page cannot press a control of the slide');
  return api.again(ticket, sliderStep(deck, i, x));
}
