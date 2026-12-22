// Which tables an upright short phone cuts once more, and the screen height it is decided from (moved out of overlay.ts 12 Dec). A short phone's deck has more slides than the file the build
// baked for the talk; it reads that one file through its own slides (hp/baked-states.ts, baked/store.ts forScreen), so no screen's cut needs a file of its own (16 Dec).

/** Slides cut one more time on a SHORT upright phone.
 *  Three summary tables (capture 3c89c597, an iPhone at 440 x 736: the cut above was measured at 844 high, and these three stood
 *  58 to 81 px past their card, their legend under the pill; his pick 9 Dec: "cut by screen height").
 *  Two words slides with a data card, Pregnancy 5 and NCPH 11: the words and the card need about 20 px more than the 440 x 736
 *  screen holds at the 12 px floor, so the controls or the teaching text stood under the presenter bar (his pick 12 Dec:
 *  "Split them on short phones"). Same gradient 9, the one table cut
 *  into three there (13 Dec, build 9ee899b3: its second part stood 19 px past its card at 440 x 736 with every air given back), shows its reference row with each of the others.
 *  Varices 8, the two-trials card (review 13 Dec, 440 x 736): the pair needs 282 px at the 12 px floor and its room was about 176, so it drew at 8 to 9 px. A short phone gets one trial a slide, the
 *  words shared out by sentence (the coordinator's call, his 12 Dec pick to split slides on short phones): overlay.ts SHORT_PHONE_TOOLS.
 *  Ascites 11, the protein walls (13 Dec audit, 440 x 736): the words and the picture stood 43 px past the card at the 12 px floor; the three sentences are shared out, as NCPH 11 and Pregnancy 5.
 *  Over two slides the first held two of them and still stood 22 px past (4 lines of words at 440 x 736): one sentence a slide,
 *  and a title of one line on the middle one (title and words stand at most 4 lines).
 *  Gastric varices 4 cannot be cut further (a part shows the rows it reads against). */
// (written as entries: tests/deck-overlay.test.ts keeps every "deck/slide": line out of the app, but the overlay)
export const SHORT_PHONE_PAGES: Readonly<Record<string, number>> = Object.fromEntries([
  ['albumin/summary', 2], ['treatment/summary', 2], ['tips-candidacy/summary', 2], ['ncph/path-psvdscore', 2], ['pregnancy/scope', 2],
  ['same-gradient/summary', 3], ['varices/primary', 2], ['ascites/walls', 3], ['gastric-varices/summary', 5], ['treatment/lad', 2], ['cause-treated/allpatients', 2], ['where-resistance/ladders', 2],
]);
/** An upright phone shorter than this (css px) gets the extra cuts above, unless the table has its own height below. */
export const SHORT_PHONE_H = 800;
/** The screen height (css px) under which an upright phone gets a slide's extra cut, where it needs more than SHORT_PHONE_H: these stood past their card on a 402 x 874 iPhone and fit at 440 x 956.
 *  Tips candidacy on 9 Dec, Gastric varices' summary and Treatment's ladders on 22 Dec (layout-check). A slide with no entry here is cut under SHORT_PHONE_H. */
export const SHORT_PHONE_NEEDS: Readonly<Record<string, number>> = Object.fromEntries([
  ['tips-candidacy/summary', 920], ['ascites/walls', 1000], ['gastric-varices/summary', 920], ['treatment/lad', 920],   // (walls: every upright phone)
]);
/** Which drawing each part of the cut walls slide shows: the gut capillary, then the sinusoid for its two sentences (both panels zoomed to 0.76 to 0.89 on every iPhone).
 *  Two panels and their words never stand in one phone card at full size. */
export const SHORT_PHONE_PANELS: Readonly<Record<string, readonly string[]>> = Object.fromEntries([['ascites/walls', ['gut', 'sin', 'sin']]]);
/** The cases each part of a cut ladders slide draws, [from, to) of its rows; the first row, which the others read against, stands on every part.
 *  Treatment 13 stood 138 px past the card at 440 x 736 once its panel stopped zooming. */
export const SHORT_PHONE_WINDOWS: Readonly<Record<string, readonly (readonly [number, number])[]>> = Object.fromEntries([
  ['treatment/lad', [[0, 3], [3, 6]]], ['where-resistance/ladders', [[0, 3], [3, 6]]],
]);
let phoneHigh: number | undefined;
/** The height of an upright phone (null on any other screen), decided once, when the first talk is read in,
 *  so the menu, the slides and the notes agree for the session (a toolbar sliding in changes the height, never the cut). */
export function uprightPhoneHeight(): number | null {
  if (phoneHigh === undefined) phoneHigh = typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth <= 500 ? window.innerHeight : -1;
  return phoneHigh < 0 ? null : phoneHigh;
}
export function isShortPhone(): boolean {
  const h = uprightPhoneHeight();
  return h != null && h < SHORT_PHONE_H;
}
/** The extra cuts a phone `h` high gets (null: not an upright phone): each table in SHORT_PHONE_PAGES whose need (SHORT_PHONE_NEEDS, else SHORT_PHONE_H) is above `h`. Pure. */
export function shortPhonePagesAt(h: number | null): Readonly<Record<string, number>> {
  if (h == null) return {};
  return Object.fromEntries(Object.entries(SHORT_PHONE_PAGES).filter(([k]) => h < (SHORT_PHONE_NEEDS[k] ?? SHORT_PHONE_H)));
}


/** Summary tables whose short-phone cut puts the WORDS on a slide of their own, ahead of the table parts ("words, then table"):
 *  the table is cut as on a tall screen and each part is the table and its own title.
 *  Gastric varices' summary: every part of the four (words and rows together) stood 34 to 81 px past its card at 440 x 736
 *  with the table at its 12 px floor and its air given back (13 Dec audit), and no part can show fewer rows, since each shows
 *  the rows its arrows read against. So a short phone gets five slides: the words, then the four parts. Counted in SHORT_PHONE_PAGES (5). */
export const SHORT_PHONE_WORDS_FIRST: ReadonlySet<string> = new Set(['gastric-varices/summary']);
