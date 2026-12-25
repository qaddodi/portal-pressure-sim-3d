// Whether the slide on show has its data cards follow the live model, judged from the live frame itself, one rule for every control (bug hunt 4 Dec, S-1 and S-6).
//
// The cards of a slide print its settled state (rule 11: from the moment they land until they leave). But some controls play the live model with no settled state to show instead:
// the hold-to-strain button (Portal day 7: the figure rose, the tiles stood at 17.7 and 113/72) and a what-if slider while it is dragged (19 slides: the figure and its labels moved,
// the tiles and words waited until the slider had rested and its state was worked out). Each control remembering to raise a flag is how the second one was missed, so the rule
// reads the fact instead: the slide's cards follow the live model while
//   - the model has once stood at rest on the slide's own state (scene/labels/settled.ts atRest: the arrival is over; a slide whose live model never comes to rest on it keeps its own numbers),
//   - it is away from that state now (not atRest), and not by the slide's own running bleed alone (owner, 25 Dec, choice A: only the tracing moves then),
//   - and nothing on the slide gives a state to show instead: no pressed compare button or rested slider (`useVariant`, unless a slider is being dragged again), no time-lapse playing
//     (its tiles follow the days themselves), no procedure (its graph and `after` state), no morph to another state under way.
// It is keyed by the slide (pin.ts setSlideLive(key)) and cleared the moment the slide changes (setLiveSlide, from decks/hp/link.ts), so the next slide's cards never read a recovering model.
import { onFrame } from '../../engine/index.ts';
import { atRest, setBleedsOn, shownFp } from '../../scene/labels/settled.ts';
import { setSlideLive } from '../tests/slide/pin.ts';
import { useVariant } from './variant-words.ts';
import { sliderMoving, strainOn } from './controls-run.ts';
import { useLapse } from '../../decks/hp/lapse.ts';
import { useProc } from '../deck/procs-state.ts';

interface FrameLike { P: ArrayLike<number>; Pf?: ArrayLike<number>; Q: ArrayLike<number>; Qf?: ArrayLike<number>; morphing?: boolean; metrics?: object }

let cur: string | null = null, armed = false, off: (() => void) | null = null;
let strained = false;   // (the strain was held since the model last stood at rest: what the bleeding patient does until then is the strain's)

/** The slide on show (deck/slide), or null off a slide. A new slide starts unarmed and not live. */
export function setLiveSlide(key: string | null): void {
  if (key === cur) return;
  cur = key; armed = false; strained = false;
  setBleedsOn(false);
  setSlideLive(null);
  if (key && !off) off = onFrame((f) => judgeLive(f));
  else if (!key && off) { off(); off = null; }
}

/** Whether something on the slide gives the cards a state of their own to show while the model is away. */
function ownState(key: string): boolean {
  const v = useVariant.getState();
  if (v.key === key && v.state && !sliderMoving()) return true;
  const l = useLapse.getState();
  if (l.key === key && !l.done) return true;
  const p = useProc.getState();
  return p.key === key && p.phase !== 'idle';
}

/** One frame: the slide's cards follow it or not. */
export function judgeLive(f: FrameLike): void {
  if (!cur) return;
  const rest = atRest(f, shownFp());
  if (rest) { armed = true; strained = false; }
  if (strainOn()) strained = true;
  const away = armed && !rest && !f.morphing && !ownState(cur);
  const bleeds = away && !!(f.metrics as { bleeding?: unknown } | undefined)?.bleeding && !strained && !sliderMoving();
  setBleedsOn(bleeds);
  setSlideLive(away && !bleeds ? cur : null);
}
