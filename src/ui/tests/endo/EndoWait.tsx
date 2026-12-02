// The loader over the Tests card's round picture while the figure's scope is on its way (scope-wait.ts). It is always there and fades in and out, so nothing pops; it lies inside
// the picture's own box, so the card never changes size.
import { GASTRIC_WORDS as G, type ScopeSite } from './gastric.ts';
import { useScopeWait } from './scope-wait.ts';

export function EndoWait({ site, off }: { site: ScopeSite; off: boolean }) {
  const on = useScopeWait(site, off);
  return (
    <div className="endo-wait" data-on={on || undefined} role="status" aria-hidden={on ? undefined : true}>
      <i />
      <span>{on ? G.waiting : ''}</span>
    </div>
  );
}
