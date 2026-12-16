// The layout widths a printed chart is drawn at (a .ts file of its own so node tests read them without the notes' React).
/** The width a printed chart is laid out at, px. The card's words keep the sizes the card gives them (12 to 13.6 px, its type floor), and the picture is set to its column: laid out at 420 px a
 *  chart's smallest word prints at 7 pt in the narrowest column (87 mm), a journal figure's labels, where laid out at the 330 px of a side card on a Mac they printed at 9 pt, as large as the body. */
export const PRINT_CHART_W = 420;
/** The layout widths a chart is also drawn at, px, widest first (`data-tall`): a narrower layout is a taller picture with larger words. The least width is where the card's largest word
 *  (13.6 px) prints at the key line's size (10.5 pt) in the widest column. */
export const TALL_WIDTHS: readonly number[] = [370, 345, 320];
/** Every layout width a printed chart is drawn at; a picture a chart lays under its shapes (the Doppler's spectrum) is made once for each (tests/doppler-print-width.test.ts). */
export const SPECTRUM_WIDTHS: readonly number[] = [PRINT_CHART_W, ...TALL_WIDTHS];
