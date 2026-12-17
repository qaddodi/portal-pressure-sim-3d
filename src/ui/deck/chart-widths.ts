// The layout widths a printed chart is drawn at (a .ts file of its own so node tests read them without the notes' React).
/** The width a printed chart is laid out at, px. The card's words keep the sizes the card gives them (12 to 13.6 px, its type floor), and the picture is set to its column: laid out at 420 px a
 *  chart's smallest word prints at 7 pt in the narrowest column (87 mm), a journal figure's labels, where laid out at the 330 px of a side card on a Mac they printed at 9 pt, as large as the body. */
export const PRINT_CHART_W = 420;
/** The layout width a printed chart is drawn at, and so the one a picture it lays under its shapes (the Doppler's spectrum) is made at. A chart fills a blank by being drawn taller, its words kept. */
export const SPECTRUM_WIDTHS: readonly number[] = [PRINT_CHART_W];
