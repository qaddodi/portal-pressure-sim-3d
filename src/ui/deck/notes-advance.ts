// How wide a run of the notes' sans prints, from the advances of the face the PDF embeds: the one place a width is worked out from letters (the summary tables, the cover's title), pure, so the
// node tests and the page maker read the same numbers. (Moved out of notes-table.ts so the page maker needs nothing of the tables.)

/** The advances of the table's sans (Inter 600, the widest weight it prints in), em, for the letters a table prints: read from the face the PDF embeds
 *  (public/fonts/pdf/inter-600-14.json; tests/notes-table.test.ts checks every talk's table against it). A letter not listed counts as an arrow's width. */
const ADV_CHARS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\u2013\u2014\u00b7\u00d7\u00b1\u2264\u2265\u00b5\u00b0\u2191\u2193\u2022\u25cb";
const ADV_EM = [
  0.252, 0.321, 0.523, 0.644, 0.65, 1.004, 0.663, 0.326, 0.373, 0.373, 0.54, 0.673, 0.319, 0.465, 0.319, 0.379, 0.66, 0.423, 0.623, 0.636, 0.666, 0.612, 0.64, 0.576,
  0.64, 0.64, 0.319, 0.329, 0.673, 0.673, 0.673, 0.543, 0.999, 0.728, 0.659, 0.737, 0.722, 0.605, 0.588, 0.749, 0.746, 0.277, 0.58, 0.703, 0.565, 0.922, 0.759, 0.769,
  0.645, 0.773, 0.652, 0.65, 0.66, 0.736, 0.728, 1.02, 0.72, 0.713, 0.652, 0.373, 0.379, 0.373, 0.481, 0.469, 0.351, 0.574, 0.624, 0.583, 0.624, 0.591, 0.389, 0.625,
  0.612, 0.262, 0.262, 0.569, 0.262, 0.9, 0.612, 0.609, 0.624, 0.624, 0.397, 0.549, 0.353, 0.612, 0.587, 0.839, 0.569, 0.588, 0.566, 0.455, 0.359, 0.455, 0.673, 0.5,
  1.0, 0.319, 0.673, 0.673, 0.6, 0.6, 0.614, 0.458, 0.881, 0.881, 0.503, 0.914,
];
const advOf = (c: string): number => { const i = ADV_CHARS.indexOf(c); return i >= 0 ? ADV_EM[i]! : 0.84; };
/** How wide a run of the table's words prints, mm, at `pt`; `track`, its letter-spacing in em (the small capitals of the heads); `caps`, set in capitals. */
export function textMm(t: string, pt: number, track = 0, caps = false): number {
  let em = 0;
  for (const c of caps ? t.toUpperCase() : t) em += track + advOf(c);
  return em * pt * (25.4 / 72);
}
