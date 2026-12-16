// The printed notes' paper and type, kept apart from the notes page (handout.ts, its own chunk). The waiting page it once held is gone (13 Dec 2026): Print notes now leaves the app for the
// notes page, ./?notes=<id>, which shows the figures being drawn while the notes are made (deck/figures/notes-page.ts).
/** The notes' inks and paper, as CSS custom properties (the page is paper: light whatever the app's look). `--accent` is the one house ink of the printed notes, for the kickers and
 *  labels (notes critique 13 Dec, rec 11, his "Do it"); oxblood, with the inks and rule of the magazine samples he approved (14 Dec); `--ink-4` the quiet grey of a block's number. */
// lint-ok raw-colour: the printed page's own inks, light whatever the app's look, declared once here
export const PAPER_VARS = '--ink: #1b1a18; --ink-2: #5c5953; --ink-3: #69655e; --ink-4: #76726a; --accent: #8b2635; --rule: #d8d4cc; --panel: #f6f3ed; --paper: #fff; --ok: #2e6b45;';
/** The notes' body type. */
export const PAPER_FONT = "15px/1.55 Inter, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

