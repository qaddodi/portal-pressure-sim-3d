// The ink of a printed chart's words (design lead, 15 Dec 2026, every chart: "number labels").
// A series' colour is picked to read as a line or a dot; as a word 7 pt high on white paper the amber (3.1 to 1),
// the teal (3.3), the orange (3.2) and the green (2.3 to 2.8) of the legends and readings, and the grey of a unit at 70% or 50% (3.4 to 3.6), are too pale. One rule for every picture of every card:
// a word on the paper's white stands at 4.5 to 1 or more (WCAG AA for small text), its hue kept and only darkened. Lines, dots, fills and any word on a dark ground (white on a bar) are not touched.
const lin = (c: number): number => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (r: number, g: number, b: number): number => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
/** Contrast of a colour against white paper. */
export const contrastOnWhite = (r: number, g: number, b: number): number => 1.05 / (lum(r, g, b) + 0.05);
/** The least contrast a printed word keeps against the paper. */
export const PAPER_TEXT_CONTRAST = 4.5;

/** One colour (rgba() or #rrggbb) with its opacity laid on white, or null when it is not one this reads. */
export function onWhite(fill: string, opacity = 1): [number, number, number] | null {
  let r: number, g: number, b: number, a = 1;
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(fill.trim()), h = /^#([0-9a-f]{6})$/i.exec(fill.trim());
  if (m) { r = +m[1]!; g = +m[2]!; b = +m[3]!; a = m[4] == null ? 1 : +m[4]!; } else if (h) { const n = parseInt(h[1]!, 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; } else return null;
  a *= opacity;
  return [r * a + 255 * (1 - a), g * a + 255 * (1 - a), b * a + 255 * (1 - a)];
}

/** The colour darkened (toward black, its hue kept) until it reads at `min` to 1 on white; the colour itself when it already does. */
export function inkFor(c: readonly [number, number, number], min = PAPER_TEXT_CONTRAST): [number, number, number] {
  const at = (k: number): [number, number, number] => [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k)];
  if (contrastOnWhite(...c) >= min) return [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])];
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (contrastOnWhite(...at(mid)) >= min) lo = mid; else hi = mid; }
  return at(lo);
}

/** A picture's markup with every word that is pale on white darkened to the least ink that reads (a word's fill and opacity only). */
export function inkWords(svg: string): string {
  return svg.replace(/<text ([^>]*)>/g, (all, a: string) => {
    const fill = /(?:^|\s)fill="([^"]*)"/.exec(a)?.[1], op = /(?:^|\s)opacity="([\d.]+)"/.exec(a)?.[1];
    if (!fill) return all;
    const eff = onWhite(fill, op == null ? 1 : +op);
    // (a word on a dark ground, or one not on the page, is left as it is)
    if (!eff || (op != null && +op === 0) || lum(...eff) > 0.45 || contrastOnWhite(...eff) >= PAPER_TEXT_CONTRAST) return all;
    const [r, g, b] = inkFor(eff);
    return `<text ${a.replace(/(?:^|\s)fill="[^"]*"/, ` fill="rgb(${r},${g},${b})"`).replace(/(?:^|\s)opacity="[\d.]+"/, '').replace(/\s+/g, ' ').trim()}>`;
  });
}
