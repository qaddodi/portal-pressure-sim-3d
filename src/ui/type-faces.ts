// The display face's name, for the places CSS cannot reach: a picture drawn on a canvas, a flat SVG that leaves the page,
// the printed notes (their own document), and the loaders that wait for the face.
// The ONE token is `--display` in src/ui/shell/global.css: every title, name and sheet heading reads it, and `--font-display`
// (the slides' older name) is an alias of it. This file is its copy for non-CSS code.
// tests/display-one-token.test.ts fails when the two differ, or when any other file types a display family.
// To change the app's title font: change the two lines (global.css and here), the @font-face rules in public/fonts/fonts.css,
// and the cover's fallback in index.html, then run that test. Nothing else names the family.

/** The display face's family name, as public/fonts/fonts.css declares it. */
export const DISPLAY_FAMILY = 'Fraunces';
/** The display token's value: the family, then the stand-in a viewer without the file is shown. Equal to `--display` in global.css. */
export const DISPLAY_STACK = `'${DISPLAY_FAMILY}', Georgia, serif`;
/** How much larger or smaller the display face is drawn than its nominal size, so titles keep the footprint they were laid out for.
 *  Fraunces runs 5 to 9% wider than the Source Serif 4 that every title size, card width and line count was tuned on; at 100% a long title took a
 *  line more and the planner left a wide empty strip beside it (owner, 2 Dec 2026). 93% brings the line counts of all 555 slide titles back to
 *  the old distribution on Mac, iPad and iPhone (tests/title-measure.test.ts). It is the `size-adjust` of the face's @font-face rules in
 *  public/fonts/fonts.css, so it reaches CSS, SVG and canvas alike; the notes page and the scripts read it from here and from fonts.css. */
export const DISPLAY_SIZE_ADJUST = 0.93;
/** A `document.fonts.load` string for the display face at a weight and a size, so a loader waits for the face a title uses. */
export const displayLoad = (weight: number, size: string): string => `${weight} ${size} "${DISPLAY_FAMILY}"`;
