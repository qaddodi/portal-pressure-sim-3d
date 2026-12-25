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
/** The maths face's family name, as public/fonts/fonts.css declares it (the one maths exception to the two families). */
export const MATHS_FAMILY = 'STIX Two Math';
type MathsSlide = { eq?: readonly unknown[]; tool?: { kind: string } };
/** Loads the maths face's part an equation is set with (not in the install list: scripts/pwa.mjs LATE) and resolves when it is in or has failed.
 *  Called under a talk's start cover when a slide of the talk has an equation (shell/talk.ts), so its letters are set in it from the first frame; `text` is the talk's
 *  equations (mathsText), so a character only the whole file holds has it in under the cover too. boot/fonts-ahead.ts reads the part behind the first picture for every other case.
 *  Its glyph widths are a table (charts/math-metrics.ts), so a chart's layout never waits on the file; only the letters' shapes do. */
export const loadMaths = (text = ''): Promise<unknown> => {
  if (typeof document === 'undefined' || !document.fonts?.load) return Promise.resolve();
  return document.fonts.load(`400 16px "${MATHS_FAMILY}"`, `x\u{1d465}\u03c3${text}`).catch(() => undefined);
};
/** Every character a talk's equations are written with (and the punctuation of the data around them, which the face's part holds). */
export const mathsText = (deck: { slides: readonly MathsSlide[] }): string => JSON.stringify(deck.slides.map((s) => s.eq ?? []));
/** Whether a talk draws equation letters: a slide with an equation (the teaching card's MathML) or the fluid chart (its Starling equation and the wall's symbols, charts/fluid/wall.ts). */
export const deckNeedsMaths = (deck: { slides: readonly MathsSlide[] }): boolean =>
  deck.slides.some((s) => (s.eq?.length ?? 0) > 0 || s.tool?.kind === 'fluid');
/** The size-adjust of the lowercase Greek the display face is given from Inter's files (it has none of its own): Inter's x-height (0.546 em) set against Fraunces's (0.482) at the display face's own
 *  93%, so an α or a σ in a serif line stands as tall as its neighbours (at 93% it stood 13% taller). The capitals keep DISPLAY_SIZE_ADJUST (their cap heights agree). It is the `size-adjust` of the
 *  Greek rules in public/fonts/fonts.css and in the notes' font list (handout.ts), and the PDF painter's (pdf-fonts.ts); tests/font-coverage.test.ts holds the three. */
export const DISPLAY_GREEK_ADJUST = 0.82;

/** The weight an equation is set at, everywhere: the app's chart, the notes' figures and equations, the PDF (Mohammad, 16 Dec 2026, on the Starling equation above Ascites Fig. 1:
 *  "equation should be bold"; set at STIX Two Math's regular beside the figure's 600-weight labels it read as faint). STIX Two Math ships one weight, so a browser draws 700 by
 *  emboldening the outline and the PDF's painter by a stroke of EQ_STROKE_EM in the letter's own colour (pdf-draw.ts): the same weight in every place an equation is set,
 *  with no second font file. tests/notes-equation-bold.test.ts holds it. */
export const EQ_WEIGHT = 700;
/** The stroke a PDF lays round an equation's letters to match what a browser's synthetic bold does to STIX Two Math, em. */
export const EQ_STROKE_EM = 0.04;
