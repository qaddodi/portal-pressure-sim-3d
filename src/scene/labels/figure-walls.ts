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

export type WallSource = (typeof WALL_SOURCES)[number];
/** The walls the anatomy layer's own frame writes (its callouts, its probe labels): it never wakes on them, or each solve wakes the next (60 fps at rest, 1802cae). */
export const ANATOMY_OWN_WALLS: readonly WallSource[] = ['callouts', 'probe'];

/** Calls `wake` whenever any wall may have moved, except the walls in `own` (written by the caller's own frame); returns the remover. */
export function onFigureWalls(wake: () => void, own: readonly WallSource[] = []): () => void {
  const on = (k: WallSource, sub: (fn: () => void) => () => void) => (own.includes(k) ? () => undefined : sub(wake));
  const offs = [
    on('callouts', calloutClaims.subscribe), on('chrome', chromeClaims.subscribe), on('credit', creditClaim.subscribe), on('probe', probeClaims.subscribe),
    on('scope', scopeClaims.subscribe), on('tests', useTestsRoom.subscribe), on('footNote', useFootNote.subscribe),
    on('boxes', (fn) => useUi.subscribe((s, p) => { if (s.boxes !== p.boxes || s.vp !== p.vp) fn(); })),
  ];
  return () => { for (const off of offs) off(); };
}
