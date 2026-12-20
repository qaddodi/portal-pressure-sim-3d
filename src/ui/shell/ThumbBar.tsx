// The thumb dock's tab row (the original main.js wireThumbBar): Treat, Tests, Search, Show, Settings as .nb-tab buttons in nav#thumbBar.
// The tabs, their words and their icons are the bar table's (features.ts barControls), the same table the top bar and the presenter pill read,
// so a control has one name wherever it stands: the tab that opens the Show menu says Show, as the laptop's button does (owner, 2 Dec: "Show everywhere").
// A second tap on a tab closes it. Show is always live: in Anatomy and Circuit it holds Fit to screen, Turn upright (Circuit) and the Show rows,
// in the lobule its own layers (the original openLayersMenu; the original dims no tab).
import { useShell } from './store.ts';
import { I } from './icons.tsx';
import { runFeature, barControls, type BarControl } from './features.ts';
import { goToView } from './view-actions.ts';
import { useTests } from '../tests/store.ts';
import { useTreat } from '../treat/store.ts';
import { RecordStop } from '../capture/RecordIndicator.tsx';
import { Fragment } from 'react';
import { useUpdate } from '../../pwa/update-state.ts';
import { useLayout } from '../layout/layout-class.ts';
import { opener, OPENER_POPUP } from '../surface/kinds.ts';
import { Control } from '../surface/Button.tsx';

/** The tabs that open a menu or a dialog of the shell: the others (Treat, Tests) run their feature and show their panel's state. */
const isOpener = (c: BarControl): boolean => c.feature === undefined && c.opens !== undefined;

/** `glass`: a case plays, and its bar is the tab row (the one glass of the dock then; otherwise the dock's face is, glass.css) */
export function ThumbBar({ glass }: { glass: boolean }) {
  const sheet = useShell((s) => s.sheet);
  const view = useShell((s) => s.view);
  const layout = useLayout();
  // (main.js wireThumbBar's sync: Treat is pressed while its card is open and Tests while the Tests card is; the stylesheet gives a pressed tab its pill. Nothing set it: the open tab did not show.)
  const newer = useUpdate((u) => u.commit) !== null;   // (a newer build is out: the Settings tab turns accent, nothing added)
  const testsOpen = useTests((s) => s.open), treatOpen = useTreat((s) => s.open);
  return (
    <nav className="thumb-bar" data-glass={glass || undefined} id="thumbBar" aria-label="Tools">
      {barControls('thumb', layout).map((c) => {
        const menu = isOpener(c) ? c.opens! : null;
        const open = menu !== null && sheet === menu;
        return (
          <Fragment key={c.id}>
          {c.id === 'settings' ? <RecordStop tab /> : null}
          <Control className={c.id === 'settings' && newer ? 'nb-tab upd-ready' : 'nb-tab'} data-tab={c.id}
            {...(menu ? opener(menu, open) : { 'aria-haspopup': OPENER_POPUP })} aria-pressed={c.id === 'tests' ? testsOpen : c.id === 'treat' ? treatOpen : undefined}
            onClick={() => {
              // (Treat, Tests and Show belong to the lobule and the anatomy: from the sinusoid view they first go back out to the lobule, and open there: the original wireThumbBar outOfSin)
              if (view === 'sinusoid' && (c.id === 'treat' || c.id === 'tests' || c.id === 'show')) goToView('lobule');
              if (menu) useShell.getState().toggle(menu as 'show' | 'settings' | 'search'); else runFeature(c.feature!, c.word);
            }}>
            <I n={c.icon!} /><span className="nb-l">{c.word}</span>
          </Control>
          </Fragment>
        );
      })}
    </nav>
  );
}
