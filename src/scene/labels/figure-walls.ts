// The one list of what moves a wall the figure's words keep off: every claim store, the Tests card, the foot note, the cards' boxes and the screen.
// Each label layer wakes on all of it; before 19 Dec each picked its own subset and some never heard the © or the Tests card move (review C-2).
import { calloutClaims } from './callout-claims.ts';
import { chromeClaims } from './chrome-claims.ts';
import { creditClaim } from './credit-claim.ts';
import { probeClaims } from './probe-claims.ts';
import { scopeClaims } from './scope-claims.ts';
import { useFootNote } from '../../shared/foot-note.ts';
// lint-ok scene-imports-ui: the cards' boxes and the screen are the shell's (layers.md debt); read, never written
import { useUi } from '../../ui/ui-store.ts';
// lint-ok scene-imports-ui: the Tests card's place, the same read LabelLayer had
import { useTestsRoom } from '../../ui/tests/room.ts';

/** Every source of a wall, by name (tests/figure-walls checks each layer hears all of them). */
export const WALL_SOURCES = ['callouts', 'chrome', 'credit', 'probe', 'scope', 'tests', 'footNote', 'boxes'] as const;

/** Calls `wake` whenever any wall may have moved; returns the remover. */
export function onFigureWalls(wake: () => void): () => void {
  const offs = [
    calloutClaims.subscribe(wake), chromeClaims.subscribe(wake), creditClaim.subscribe(wake), probeClaims.subscribe(wake), scopeClaims.subscribe(wake),
    useTestsRoom.subscribe(wake), useFootNote.subscribe(wake), useUi.subscribe((s, p) => { if (s.boxes !== p.boxes || s.vp !== p.vp) wake(); }),
  ];
  return () => { for (const off of offs) off(); };
}
