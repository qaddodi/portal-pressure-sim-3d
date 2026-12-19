// Compare on screen (2D main.js renderBanner, compare.js section): the switch under the top bar (Then, Now, Change and the Differences button), the "Showing <then>" badge, and the
// Differences table (compare/Differences.tsx). They are always in the page and fade (opacity), never pop.
import { Control } from '../surface/Button.tsx';
import { useShell } from '../shell/store.ts';
import { useCompare, type CompareView } from './store.ts';
import { CMP, comparing, comparingAria, thenTitle, changeTitle, showing } from './words.ts';
import './compare.css';
import { useTalkOn } from '../../state/deck.ts';

export function CompareBanner() {
  const snap = useCompare((s) => s.snap), view = useCompare((s) => s.view);
  const talk = useTalkOn();
  const on = !!snap && !talk;
  const when = snap?.when ?? '';
  const [nA, nB] = snap?.names ?? [CMP.then, CMP.now];
  const pick = (v: CompareView) => useCompare.getState().setView(v);
  const seg: [CompareView, string, string][] = [['A', nA, thenTitle(when)], ['B', nB, CMP.live], ['D', CMP.change, changeTitle(when)]];
  return (
    <>
      <div className="cmp-banner" data-glass data-on={on} inert={!on}>
        <span className="cmp-label">{comparing(when)}</span>
        <div className="cmp-seg" role="group" aria-label={comparingAria(when)}>
          {seg.map(([v, name, title]) => <Control key={v} type="button" aria-pressed={view === v} title={title} onClick={() => pick(v)}><b>{name}</b></Control>)}
        </div>
        <Control className="cmp-table-btn" title={CMP.tableTitle} onClick={() => useShell.getState().open('compare')}>{CMP.tableBtn}</Control>
      </div>
      <div className="cmp-badge" data-on={on && view === 'A'} aria-hidden={!(on && view === 'A')}>{showing(when)}</div>
    </>
  );
}
