// A simple fraction as the app's own faces can set it: the numerator, the fraction slash (U+2044) and the denominator ("1⁄3"). The one-character
// fractions (⅓ ⅔ and the rest of U+2150 to U+215E) are in none of the app's faces (Inter, the display face and the mono face carry only ¼ ½ ¾), so the
// browser drew them from a system face and the notes' PDF, which sets text only in the app's own faces, had no glyph for them and made no PDF at all (16
// Dec 2026: the NCPH talk's slider figures, ⅓ and ⅔, stopped that talk's Print notes and the whole Complete Book). Anything a figure, a label or a
// slide's words says as a fraction is written with this (tests/print-glyphs.test.ts holds every printable source to characters the PDF's fonts carry).
export const FRACTION_SLASH = '\u2044';
export const fraction = (n: number, d: number): string => `${n}${FRACTION_SLASH}${d}`;
