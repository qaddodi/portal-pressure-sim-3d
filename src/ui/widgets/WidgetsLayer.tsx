// The widget cards' place in the shell (docs/approved/widget-cards.md). Only this file is in the boot entry: the cards, the gallery and every chart they draw are their own chunk
// (WidgetsUi.tsx), read in the first time the gallery opens or when a card was pinned on an earlier visit, and read in ahead while the page is idle (warm), so a press opens a drawn card.
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { talkOn, useTalkOn } from '../../state/deck.ts';
import { lazyRetry } from '../../boot/lazy-retry.ts';
import { clock } from '../../clock/frame.ts';
import { bindGalleryRoom, bindOneSheet, gateCards, useWidgets } from './store.ts';
import { sheetMode } from '../surface/mode.ts';
import { isPanel } from '../surface/kinds.ts';
import { dialogOpen } from '../surface/dialog-stack.ts';
import { useTests } from '../tests/store.ts';
import { useTreat } from '../treat/store.ts';
import { usePanelRoom } from '../surface/room.ts';
import { useShell } from '../shell/store.ts';

/** The gallery and the foot card share their place with the panels (Tests, Treat, History, Compare, Why): opening the cards shuts Tests and Treat. Another right-hand box that opens (the
 *  liver or vessel card, which stands left of the gallery while cards are pinned; History, Compare, Why) leaves the gallery open while at least 320 px of figure stays clear between the
 *  columns, and shuts it on a smaller screen, on purpose (owner's pick, Fable rec 45, 1 Dec: before, a click on the liver shut the gallery under his hand on every screen).
 *  Neither ever moves the figure for the cards' sake (they take no room). The room rule is store.ts bindGalleryRoom (judged in node: tests/widget-gallery-stays.test.ts). */
function bindNeighbours(): () => void {
  const offs = [
    useWidgets.subscribe((s, p) => { if (s.open && !p.open) { if (useTests.getState().open) useTests.getState().close(); if (useTreat.getState().open) useTreat.getState().setOpen(false); } }),
    useTests.subscribe((s, p) => { if (s.open && !p.open) useWidgets.getState().close(); }),
    useTreat.subscribe((s, p) => { if (s.open && !p.open) useWidgets.getState().close(); }),
    bindGalleryRoom(usePanelRoom),
  ];
  return () => offs.forEach((o) => o());
}

// (Cards cannot show during a talk or under the full-width timeline chart: opening it then does nothing, store.ts gateCards, Fable rec 50)
gateCards(() => !talkOn() && useShell.getState().sheet !== 'timeline');

const load = () => import('./WidgetsUi.tsx');
const WidgetsUi = lazyRetry(() => load().then((m) => ({ default: m.WidgetsUi })));
/** Read the cards' code in ahead (the shell asks once the page is idle). */
export const warmWidgets = (): void => { void load().catch(() => undefined); };

export function WidgetsLayer({ thumb }: { thumb: boolean }): ReactNode {
  // (a talk, or the full-width timeline chart, which stands over the band the pinned cards hold: the cards ease out and come back after it, as in a talk; card review H, 1 Dec)
  const talk = useTalkOn(), chart = useShell((s) => s.sheet === 'timeline'), away = talk || chart;
  const want = useWidgets((s) => s.open || s.pinned.length > 0);
  // Esc shuts the gallery or the foot card, in the one Esc order (keys/escape.ts: a dialog, then a menu, then a panel): a menu or dialog standing over the gallery goes first, as it
  // does over every panel (before, Esc shut the gallery under an open menu and left the menu up)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !useWidgets.getState().open) return;
      const sh = useShell.getState();
      if (dialogOpen() || sh.dialog || (sh.sheet && !isPanel(sh.sheet))) return;
      useWidgets.getState().close(); e.stopPropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);
  useEffect(() => bindNeighbours(), []);
  // (one sheet at a time where surfaces are sheets: Cards is one of them; store.ts bindOneSheet)
  useEffect(() => bindOneSheet(useShell, sheetMode), []);
  // a talk shuts the gallery (the pinned cards ease out and come back after it)
  useEffect(() => { if (away) useWidgets.getState().close(); }, [away]);
  useEffect(() => { const t = clock.after(warmWidgets, 4000, 'widgets-warm'); return () => clock.cancel(t); }, []);
  // (once in, it stays mounted, so a gallery or card that shuts leaves on its own ease rather than being cut away)
  const [seen, setSeen] = useState(false);
  if (want && !seen) setSeen(true);
  return seen ? <Suspense fallback={null}><WidgetsUi thumb={thumb} away={away} /></Suspense> : null;
}
