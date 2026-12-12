// Writes the room the app's own chrome takes on the figure (scene/labels/chrome-claims.ts) for every writer of words on the figure. The numbers the UI publishes (the Tests card, a case's
// stop card, sheet and
// bar) are written the moment they change; the painted chips (the view pill, the zoom pill, the dock, the figure's key) are read once the layout has settled, never in a frame.
import { useEffect } from 'react';
import { clock, type TimerId } from '../../clock/frame.ts';
import { chromeBoxes, chromeClaims } from '../../scene/labels/chrome-claims.ts';
import type { Box } from '../../scene/labels/geometry.ts';
import { readUiWalls } from '../../scene/circuit/ui-walls.ts';
import { useUi } from '../ui-store.ts';
import { useTestsRoom } from '../tests/room.ts';
import { useCase } from '../case/store.ts';
import { caseBarUp, useCaseRoom } from '../case/room.ts';
import { usePanelRoom } from '../surface/room.ts';
import { layoutClass } from './room.ts';
import { footBlocker, useFootNote } from './foot-note.ts';
import { useSplitUi } from '../../scene/twin/split.ts';
import { splitNameBoxes } from '../../scene/twin/fit.ts';
import { useLabels } from '../../scene/labels/store.ts';

/** The open panels' boxes but the Tests card's (which the names read by its place). */
const otherPanels = () => Object.entries(usePanelRoom.getState().boxes).flatMap(([id, b]) => (id !== 'tests' && b ? [b.rect] : []));

export function useChromeClaims(thumb: boolean): void {
  useEffect(() => {
    const d = layoutClass(thumb);
    let walls: Box[] = [], timer: TimerId | null = null;
    const put = () => {
      const c = useCaseRoom.getState();
      chromeClaims.set([
        ...chromeBoxes({
          vp: useUi.getState().vp, d, caseUp: caseBarUp(useCase.getState().phase), cut: c.cut, cardH: c.cardH,
          // (every open panel is a wall: the Tests card by its place, the rest by the boxes they publish to the one room channel)
          tests: useTestsRoom.getState().place, panels: otherPanels(),
          dockUp: !useUi.getState().deck, note: footBlocker(useFootNote.getState().rect), split: splitNameBoxes(useSplitUi.getState()),
        }),
        ...walls,
      ]);
    };
    const later = () => { clock.cancel(timer); timer = clock.after(() => { walls = readUiWalls(); put(); }, 260); };
    const both = () => { put(); later(); };
    both();
    chromeClaims.reread = later;
    // (the read with no 260 ms wait: the pending one is dropped and its result is written now)
    chromeClaims.rereadNow = () => { clock.cancel(timer); timer = null; walls = readUiWalls(); put(); };
    addEventListener('resize', later);
    const offs = [
      // (the figure key stands where it docks: read again when it comes, goes or changes its size. From the labels' store, not from the key's element: an observer bound to the element
      //  that stood when this ran kept watching a detached node after the label layer remounted, review 3 Dec P-22)
      useLabels.subscribe((s, p) => { if (s.key !== p.key || s.keyBox !== p.keyBox) later(); }),
      useFootNote.subscribe(put),
      useSplitUi.subscribe(put),
      useUi.subscribe((s, p) => { if (s.vp !== p.vp || s.dockShown !== p.dockShown || s.boxes !== p.boxes || s.deck !== p.deck) both(); }),
      useCase.subscribe((s, p) => { if (s.phase !== p.phase) both(); }),
      useCaseRoom.subscribe(both),
      useTestsRoom.subscribe(both),
      usePanelRoom.subscribe(both),
    ];
    return () => { clock.cancel(timer); removeEventListener('resize', later); for (const o of offs) o();
      chromeClaims.reread = () => undefined; chromeClaims.rereadNow = () => undefined; chromeClaims.set([]);
    };
  }, [thumb]);
}
