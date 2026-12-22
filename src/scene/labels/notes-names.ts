// The printed notes' names under the HVPG catheter. The app hides every station name while the catheter is up (controller.ts active(): "the HVPG catheter's readings stand alone"),
// which is right for the moving figure and wrong for a still in a textbook, where the route needs its stations named (owner's audit, 14 Dec 2026: "HVPG Fig. 1 has no station names").
// The notes' walk sets `on` while it takes pictures (ui/deck/figures/snap-walk.ts, in-app.ts) and clears it after; nothing else reads or writes it, so the app is as it was.
// On the route slide the paper also names the SVC the catheter passes through, and the tip: the hepatic vein's tag says the catheter tip rests there (the route has no neck vessel to name:
// the catheter's lead-in from the jugular vein is off the picture, and the legend says it).
export const notesNames = {
  on: false,
  /** the stations the route slide names on paper besides the ones its words name */
  route: ['SVC'] as readonly string[],
  /** the words a route station wears on paper */
  rename: { RHV: 'Catheter tip, right hepatic vein' } as Readonly<Record<string, string>>,
};
/** Whether the route's extra names stand: the notes' walk is on and the slide is the catheter's route. */
export const routeNotes = (cath: string | null | undefined): boolean => notesNames.on && cath === 'route';
/** The names in the order they take their room. On paper an organ's caption comes last: it is set on its organ's middle after the solve, and whichever name an earlier figure drew first used to win,
 *  so "Varices 0.6" gave way to RIGHT ATRIUM (22 Dec). */
export const paperOrder = <S>(frame: ReadonlyMap<string, S>, organ: (id: string) => boolean): Iterable<[string, S]> =>
  (notesNames.on ? [...frame].sort((a, b) => Number(organ(a[0])) - Number(organ(b[0]))) : frame);
