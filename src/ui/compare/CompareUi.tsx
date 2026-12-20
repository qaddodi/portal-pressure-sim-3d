// Compare on screen (original main.js renderBanner, compare.js section): the switch under the top bar (Then, Now, Change and the Differences button), the "Showing <then>" badge, and the
// Differences table (compare/Differences.tsx). They are always in the page and fade (opacity), never pop.
import { Control } from '../surface/Button.tsx';
import { Seg, type SegOption } from '../surface/Seg.tsx';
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
  const seg: SegOption<CompareView>[] = [{ value: 'A', label: nA, title: thenTitle(when) }, { value: 'B', label: nB, title: CMP.live }, { value: 'D', label: CMP.change, title: changeTitle(when) }];
  return (
    <>
      <div className="cmp-banner" data-glass data-on={on} inert={!on}>
        <span className="cmp-label">{comparing(when)}</span>
        <Seg label={comparingAria(when)} options={seg} value={view} onChange={pick} />
        <Control className="cmp-table-btn" title={CMP.tableTitle} onClick={() => useShell.getState().open('compare')}>{CMP.tableBtn}</Control>
      </div>
      <div className="cmp-badge" data-on={on && view === 'A'} aria-hidden={!(on && view === 'A')}>{showing(when)}</div>
    </>
  );
}
