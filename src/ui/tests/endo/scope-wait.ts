// The card's round picture waits for the figure's scope (owner, 2 Dec 2026: "put some generic loading or something instead of the view until the scope is in position"). The
// picture is the scope's own view, so while the scope on the figure is still on its way to the site the card shows (it advances and turns back in the stomach, or unwinds and comes
// back up to the esophagus's hold) a calm loader lies over it and the readings stand as they are. Where the scope stands comes from the scene's devices (`useScope.placed`,
// probes/layer.ts); a slide's card, the Wall view and a scope that is not travelling never wait.
import { useEffect, useState } from 'react';
import { clock } from '../../../clock/frame.ts';
import { useScope } from './scope-state.ts';
import type { ScopeSite } from './gastric.ts';

/** The longest the picture waits (ms): a scope that never arrives (a stalled clock, a figure that is off) must not leave the card blank, so the picture comes back. */
export const WAIT_GIVE_UP_MS = 5000;

/** Whether the picture of `site` waits: the scope has not got there (`placed` is the site it stands at, null on the way), and it is the live card's own picture. */
export const waitingFor = (site: ScopeSite, placed: ScopeSite | null, off: boolean, gaveUp: boolean): boolean => !off && !gaveUp && placed !== site;

/** The picture of `site` is waiting for the scope; `off` for a view that never waits (a slide's card, a view on its way out of the switch). */
export function useScopeWait(site: ScopeSite, off: boolean): boolean {
  const placed = useScope((s) => s.placed);
  const want = waitingFor(site, placed, off, false);
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    if (!want) { setGaveUp(false); return undefined; }
    const t = clock.after(() => setGaveUp(true), WAIT_GIVE_UP_MS, 'endo-wait');
    return () => clock.cancel(t);
  }, [want]);
  return want && !gaveUp;
}
