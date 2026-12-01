// The widget cards' place in the shell (docs/approved/widget-cards.md). Only this file is in the boot entry: the cards, the gallery and every chart they draw are their own chunk
// (WidgetsUi.tsx), read in the first time the gallery opens or when a card was pinned on an earlier visit, and read in ahead when the pointer comes onto Cards or a finger first touches
// its tab (warm), so a press opens a drawn card. It is never read in for a visit that does not go near Cards (Fable second card review, rec 63: it was read in 4 s after every start,
// a phone's included; the chunk is 38 kB of its own, 10 kB of styles, and the chart families it reads in with it).
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { talkOn, useTalkOn } from '../../state/deck.ts';
import { lazyRetry } from '../../boot/lazy-retry.ts';
import { bindGalleryRoom, bindOneSheet, gateCards, gateGiveBack, giveCardsBack, putCardsAway, useWidgets } from './store.ts';
import { sheetMode } from '../surface/mode.ts';
import { isPanel } from '../surface/kinds.ts';
import { dialogOpen } from '../surface/dialog-stack.ts';
import { popupHoldsEsc } from '../surface/outside.ts';
import { useTests } from '../tests/store.ts';
import { useTreat } from '../treat/store.ts';
import { usePanelRoom } from '../surface/room.ts';
import { useShell } from '../shell/store.ts';
import { useSelection } from '../action/selection.ts';
import { useEngine } from '../../engine/index.ts';
import { CardBoundary } from '../cards/CardBoundary.tsx';

/** The gallery and the foot card share their place with the panels (Tests, Treat, History, Compare, Why): opening the cards shuts Tests and Treat. Another right-hand box that opens (the
 *  liver or vessel card, which stands left of the gallery while cards are pinned; History, Compare, Why) leaves the gallery open while at least 320 px of figure stays clear between the
 *  columns, and shuts it on a smaller screen, on purpose (owner's pick, Fable rec 45, 1 Dec: before, a click on the liver shut the gallery under his hand on every screen).
 *  Neither ever moves the figure for the cards' sake (they take no room). The room rule is store.ts bindGalleryRoom (judged in node: tests/widget-gallery-stays.test.ts). */
function bindNeighbours(): () => void {
  const offs = [
    useWidgets.subscribe((s, p) => { if (s.open && !p.open) { if (useTests.getState().open) useTests.getState().close(); if (useTreat.getState().open) useTreat.getState().setOpen(false); } }),
    // (rec 87, 1 Dec: on a phone Cards comes back when Tests, Treat or the vessel's or organ's card, whichever put it away, goes, once none stands: store.ts putCardsAway, giveCardsBack)
    useTests.subscribe((s, p) => { if (s.open && !p.open) putCardsAway(sheetMode); else if (!s.open && p.open) giveCardsBack(sheetMode); }),
    useTreat.subscribe((s, p) => { if (s.open && !p.open) putCardsAway(sheetMode); else if (!s.open && p.open) giveCardsBack(sheetMode); }),
    useSelection.subscribe((s, p) => {
      if (!!s.sel === !!p.sel) return;
      if (s.sel) { if (sheetMode()) putCardsAway(sheetMode); } else giveCardsBack(sheetMode);
    }),
    bindGalleryRoom(usePanelRoom),
  ];
  return () => offs.forEach((o) => o());
}

// (Cards cannot show during a talk or under the full-width timeline chart: opening it then does nothing, store.ts gateCards, Fable rec 50)
gateCards(() => !talkOn() && useShell.getState().sheet !== 'timeline');
gateGiveBack(() => {
  const sh = useShell.getState();
  return !!sh.sheet || sh.panels.history || sh.panels.compare || sh.panels.why || useTests.getState().open || useTreat.getState().open || !!useSelection.getState().sel;
});

const load = () => import('./WidgetsUi.tsx');
const WidgetsUi = lazyRetry(() => load().then((m) => ({ default: m.WidgetsUi })));
let warmed = false;
/** Read the cards' code in ahead: the pointer has come onto Cards, or a finger has touched its tab (shell/TopBar.tsx, shell/ThumbBar.tsx). Once per visit. */
export const warmWidgets = (): void => { if (warmed) return; warmed = true; void load().catch(() => { warmed = false; }); };

/** Whether the cards stand aside: a talk is on, or the full-width timeline chart stands over the band the pinned cards hold. One answer for the layer (the cards ease out) and for each
 *  card's rest gate (widgets/catalogue.tsx: a card away draws nothing; Fable rec 61, the pins drew on under the chart). */
export function useCardsAway(): boolean {
  const talk = useTalkOn(), chart = useShell((s) => s.sheet === 'timeline');
  return talk || chart;
}

export function WidgetsLayer({ thumb }: { thumb: boolean }): ReactNode {
  // (a talk, or the full-width timeline chart, which stands over the band the pinned cards hold: the cards ease out and come back after it, as in a talk; card review H, 1 Dec)
  const away = useCardsAway();
  const want = useWidgets((s) => s.open || s.pinned.length > 0);
  // Esc shuts the gallery or the foot card, in the one Esc order (keys/escape.ts: a dialog, then a menu, then a panel): a menu or dialog standing over the gallery goes first, as it
  // does over every panel (before, Esc shut the gallery under an open menu and left the menu up)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !useWidgets.getState().open) return;
      const sh = useShell.getState();
      // (a popup over a card, its Vessel list or its right-click menu, closes first: surface/outside.ts popupHoldsEsc, external review #6)
      if (dialogOpen() || sh.dialog || (sh.sheet && !isPanel(sh.sheet)) || popupHoldsEsc()) return;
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
  // (once in, it stays mounted, so a gallery or card that shuts leaves on its own ease rather than being cut away)
  const [seen, setSeen] = useState(false);
  if (want && !seen) setSeen(true);
  // (the cards' code failing as a whole (the gallery itself, rec 60) takes the cards away and leaves the figure and the app; a new patient tries again)
  const who = useEngine((s) => s.presetId) ?? '';
  return seen ? <CardBoundary resetKey={who}><Suspense fallback={null}><WidgetsUi thumb={thumb} away={away} /></Suspense></CardBoundary> : null;
}
