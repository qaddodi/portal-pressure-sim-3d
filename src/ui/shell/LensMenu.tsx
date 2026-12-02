// The lens menu: the lenses the view offers (lenses/in-view.ts lensesFor, the one table), each with what it colours in this view where that differs from the menu's own words.
// One ruled list of Rows on every device (UI production audit, 2 Dec 2026: the wide-screen menu was two columns of bordered tiles ringed in accent, which section 0 of
// docs/HUMANIZED-DESIGN.md bans, and the upright one a list: one menu, two looks picked by a media query). Each row: the lens's colour bar, its name, its line;
// the lens in force by weight and a check (owner's pick, 2 Dec). tests/surface-row.test.ts.
import { UI } from '../strings.generated.ts';
import { useShell } from './store.ts';
import { LENS_IDS } from './store.ts';
import { useLens } from '../../scene/lenses/store.ts';
import { sceneApi } from '../../scene/api.ts';
import type { LensId } from '../../scene/lenses/model.ts';
import { lensNoteIn, lensesFor, shownLens } from '../../scene/lenses/in-view.ts';
import { lensSwatch } from './lens-art.ts';
import { useLook } from '../../scene/lenses/Legend.tsx';
import { Row, RowGroup } from '../surface/Row.tsx';

export const LENS_MENU_LABEL = 'Color the vessels by';

export function LensMenu() {
  const view = useShell((s) => s.view);
  const lens = shownLens(view, useLens((s) => s.lens));
  const look = useLook();
  return (
    <RowGroup label={LENS_MENU_LABEL}>
      {lensesFor(view, LENS_IDS).map((id) => {
        const l = UI.lenses.find((x) => x.id === id)!;
        return (
          <Row key={id} className="lens-row" lead={<i className="rw-bar" style={{ background: lensSwatch(id, look) }} />} name={l.name}
            line={lensNoteIn(view, id) ?? l.note} end={{ kind: 'check', on: lens === id }} onClick={() => setLens(id)} />
        );
      })}
    </RowGroup>
  );
}
export function setLens(id: LensId) { sceneApi.setLens(id); }
