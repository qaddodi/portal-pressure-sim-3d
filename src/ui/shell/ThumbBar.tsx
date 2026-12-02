// The thumb dock's tab row (2D main.js wireThumbBar): Treat, Tests, Search, Layers, Settings as .nb-tab buttons in nav#thumbBar. A second tap on a tab closes it. Layers is always live: in Anatomy and Circuit it holds Fit to screen, Turn upright (Circuit) and the Blood rows, in the lobule its own layers (2D openLayersMenu; 2D dims no tab).
import { UI } from '../strings.generated.ts';
import { useShell } from './store.ts';
import { I, Icon } from './icons.tsx';
import { runFeature, type FeatureId } from './features.ts';
import { goToView } from './view-actions.ts';
import { useTests } from '../tests/store.ts';
import { useTreat } from '../treat/store.ts';
import { RecordStop } from '../capture/RecordIndicator.tsx';
import { Fragment } from 'react';
import { useUpdate } from '../../pwa/update-state.ts';
import { useWidgets } from '../widgets/store.ts';
import { useSettings } from '../../state/settings.ts';
// (the cards' layer is out of the boot entry while they are shelved: Shell.tsx reads it in once Settings › Diagnostics › Cards is on; this warms it and the cards with it, rec 63)
const warmWidgets = (): void => { void import('../widgets/WidgetsLayer.tsx').then((m) => m.warmWidgets(), () => undefined); };

const ICON: Record<string, string> = { treat: 'pill', tests: 'gauge', search: 'search', layers: 'layers', settings: 'gear' };
const FEATURE: Record<string, FeatureId> = { treat: 'treat', tests: 'tests' };

/** Cards: one card at the foot to browse (docs/approved/widget-cards.md, P1); a second tap shuts it. It shuts what else stands over the foot first.
 *  A finger's first touch reads the cards' code in (rec 63). */
function CardsTab() {
  const open = useWidgets((s) => s.open);
  // (shelved: off unless Settings › Diagnostics › Cards is on, widgets/store.ts cardsOn)
  if (!useSettings((s) => s.showCards)) return null;
  return (
    <button type="button" className="nb-tab" data-tab="cards" aria-pressed={open} onPointerDown={warmWidgets} onClick={() => {
      if (!open) useShell.getState().close();
      useWidgets.getState().toggle();
    }}>
      <Icon n="cards" /><span className="nb-l">Cards</span>
    </button>
  );
}

export function ThumbBar() {
  const sheet = useShell((s) => s.sheet);
  const view = useShell((s) => s.view);
  // (2D main.js wireThumbBar's sync: Treat is pressed while its card is open and Tests while the Tests card is; the stylesheet gives a pressed tab its pill and accent. Nothing here set it, so the open tab did not show.)
  const newer = useUpdate((u) => u.commit) !== null;   // (a newer build is out: the Settings tab turns accent, nothing added)
  const testsOpen = useTests((s) => s.open), treatOpen = useTreat((s) => s.open);
  return (
    <nav className="thumb-bar" id="thumbBar" aria-label="Patient tools">
      {UI.menus.thumbTabs.map((t) => {
        const sheetId = t.id === 'search' ? 'search' : t.id === 'settings' ? 'settings' : t.id === 'layers' ? 'layers' : null;
        return (
          <Fragment key={t.id}>
          {t.id === 'search' ? <CardsTab /> : null}
          {t.id === 'settings' ? <RecordStop tab /> : null}
          <button type="button" className={t.id === 'settings' && newer ? 'nb-tab upd-ready' : 'nb-tab'} data-tab={t.id} data-opens={sheetId ?? undefined} aria-expanded={sheetId ? sheet === sheetId : undefined} aria-haspopup={sheetId ? 'dialog' : undefined} aria-pressed={t.id === 'tests' ? testsOpen : t.id === 'treat' ? treatOpen : undefined}
            onClick={() => {
              // (Treat, Tests and Layers belong to the lobule and the anatomy: from the sinusoid view they first go back out to the lobule, and open there: 2D wireThumbBar outOfSin)
              if (view === 'sinusoid' && (t.id === 'treat' || t.id === 'tests' || t.id === 'layers')) goToView('lobule');
              if (sheetId) useShell.getState().toggle(sheetId); else runFeature(FEATURE[t.id], t.label);
            }}>
            <I n={ICON[t.id]} /><span className="nb-l">{t.label}</span>
          </button>
          </Fragment>
        );
      })}
    </nav>
  );
}
