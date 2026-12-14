// The printed notes' names under the HVPG catheter. The app hides every station name while the catheter is up (controller.ts active(): "the HVPG catheter's readings stand alone"),
// which is right for the moving figure and wrong for a still in a textbook, where the route needs its stations named (owner's audit, 14 Dec 2026: "HVPG Fig. 1 has no station names").
// The notes' walk sets `on` while it takes pictures (ui/deck/figures/snap-walk.ts, in-app.ts) and clears it after; nothing else reads or writes it, so the app is as it was.
export const notesNames = { on: false };
