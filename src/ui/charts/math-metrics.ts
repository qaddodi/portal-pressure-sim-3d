// An equation's letters (STIX Two Math, the one maths exception to the app's two families: docs/approved/type.md, Mohammad 4 Dec 2026) and their widths, so a chart can lay an
// equation out term by term with no page: the advance widths (em) of the glyphs a chart's equation uses, read from STIX Two Math's own hmtx table (fontTools, 9 Dec 2026).
// A glyph not in the table counts as 0.55 em.

/** The family stack an equation's letters are set in (the same as .pz-eq math, app-04-presenter.css). */
export const MATH_STACK = '"STIX Two Math", "Cambria Math", "Latin Modern Math", math';

/** Mathematical italic letters (U+1D400 block): the letters of a formula, as STIX sets them. */
export const MI = { P: '\u{1D443}', c: '\u{1D450}', i: '\u{1D456}', sigma: '\u{1D70E}', pi: '\u{1D70B}' } as const;

const ADV: Readonly<Record<number, number>> = {
  0x20: 0.235, 0xA0: 0.235, 0x28: 0.357, 0x29: 0.357, 0x2212: 0.72, 0x2B: 0.72,
  0x3D: 0.72, 0x1D443: 0.569, 0x1D450: 0.414, 0x1D456: 0.274, 0x1D70E: 0.57, 0x1D70B: 0.634,
};

/** The width of `s` in STIX Two Math at `size` px. */
export function measureMath(s: string, size: number): number {
  let em = 0;
  for (const ch of s) em += ADV[ch.codePointAt(0)!] ?? 0.55;
  return em * size;
}
