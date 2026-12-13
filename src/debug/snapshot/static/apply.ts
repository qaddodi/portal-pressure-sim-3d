// The static renderer's direct apply (docs/snapshot.md, "Static method"): a compiled `SlideState` is put on the page by setting the talk's stop and beat pointer straight to it, the same fields the
// presenter's own `go` and `move` set (the pointer, the cards' entry side, the wallet for a new slide, the page of a split card), with no press and no earlier slide walked. Everything the presenter
// does on a new position (the figure link, the scene link, the card layer, the camera shot, the cath, the visibility) hangs off that pointer, so it runs as it does for a press. The model's own moment
// is then put back by the host's existing pin (host-pin.ts, called by host-slide.ts `land`), not here. Debug only; off unless `setStaticApply(true)` (apply-pos.ts).
import { useUi } from '../../../ui/ui-store.ts';
import { goto } from '../../../ui/deck/presenter-machine.ts';
import { resetForSlide } from '../../../ui/wallet/wallet-machine.ts';
import { cardsTurn } from '../host-lib.ts';
import { tagged } from '../pos-trace.ts';
import { directPos, atPos, dirTo } from './apply-pos.ts';
import type { Req } from '../coordinator.ts';
import type { SlideState } from './compile.ts';

export { setStaticApply, staticApplyOn } from './apply-pos.ts';

/** Sets the pointer to a stop and beat (a null beat is the slide as a link meets it, the presenter's `goto`). True when the pointer then stands there; false leaves the page untouched.
 *  `written` is called in the same step as the write, before the page has rendered the slide: the page's own sends for the new slide (its saved state for the model) are made by then. */
export async function applyPos(stop: number, beat: number | null, r: Req, written?: () => void): Promise<boolean> {
  const ui = useUi.getState();
  if (!ui.stops.length) return false;
  const to = beat === null ? goto(ui.stops, stop) : { stop, beat };
  const want = directPos(ui.stops, to.stop, to.beat);
  if (!want) return false;
  if (!atPos(ui.pos, want)) {
    // (the press has reached the page once the cards change, as in host-slide.ts)
    const turned = cardsTurn(r);
    tagged('direct apply', () => useUi.getState().putPosition({ pos: want, dir: dirTo(ui.pos, want), wallet: resetForSlide(ui.wallet), page: 0, pageCount: 1 }));
    written?.();
    await turned;
  }
  const p = useUi.getState().pos;
  return atPos(p, want);
}

/** Puts a compiled state's stop and beat on the open talk in one step. The talk must be open on the state's deck (host-slide.ts opens it); when the pointer cannot be set, nothing is changed and
 *  the caller's walk reaches the slide as before. The model's moment is the pin's (host-pin.ts). */
export async function applySlideState(state: SlideState, r: Req): Promise<void> {
  if (state.refusal) return;
  await applyPos(state.stop, state.beat, r);
}
