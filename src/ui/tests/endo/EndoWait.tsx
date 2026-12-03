// The card's round picture waits for the figure's scope (owner, 2 Dec 2026: "put some generic loading or something instead of the view until the scope is in position"). The
// picture is the scope's own view, so while the scope on the figure is still on its way to the site the card shows (it advances and turns back in the stomach, or unwinds and comes
// back up to the esophagus's hold) a calm loader lies over it and the readings stand as they are. Where the scope stands comes from the scene's devices (`useScope.placed`,
// probes/layer.ts); a slide's card, the Wall view and a scope that is not travelling never wait.
// The loader over the Tests card's round picture while the figure's scope is on its way (scope-state.ts). It is always there and fades in and out, so nothing pops; it lies inside
// the picture's own box, so the card never changes size.
import { useEffect, useState } from 'react';
import { clock } from '../../../clock/frame.ts';
import { useScope, waitingFor, WAIT_GIVE_UP_MS } from './scope-state.ts';
import { GASTRIC_WORDS as G, type ScopeSite } from './gastric.ts';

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

/** The loader itself; `on` is useScopeWait's answer, which the view also writes on the picture's box (`data-wait`) so the picture fades out under it (endo.css). */
export function EndoWait({ on }: { on: boolean }) {
  return (
    <div className="endo-wait" data-on={on || undefined} role="status" aria-hidden={on ? undefined : true}>
      <i />
      <span>{G.waiting}</span>
    </div>
  );
}
