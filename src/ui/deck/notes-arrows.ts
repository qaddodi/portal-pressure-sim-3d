// The arrow of the notes' tables, drawn as a shape (owner, 16 Dec 2026, on Variceal bleed Table 9: "I hate the arrowheads, use better ones, not thin ones", then "arrows, not just heads"). One place for
// the summary tables' marks (notes-table.ts) and the lab tables' flags (notes-labs.ts).

/** The marks of a row against the reference: a real arrow, a thick shaft and a solid head, drawn as one filled shape (owner, 16 Dec, on Variceal bleed Table 9: "I hate the arrowheads, use better
 *  ones, not thin ones", then "arrows, not just heads"). The text arrows (↑ ↓) were thin at any size and no heavier face carries a solid arrow with a shaft, so each is a small SVG path,
 *  which the PDF draws as the vector it is (notes-svg-pdf.ts). Taller than wide, the shaft a third of the width, the head the whole of it. A dot stays a dot. */
export const ARROW_PATH = { up: 'M5 0L10 6L6.7 6L6.7 16L3.3 16L3.3 6L0 6Z', down: 'M5 16L10 10L6.7 10L6.7 0L3.3 0L3.3 10L0 10Z' } as const;
/** An arrow's proportions: width over height, the gap between a double arrow's two (mm). */
export const ARROW_RATIO = 10 / 16, ARROW_GAP_MM = 0.9;
export const oneArrow = (dir: 'up' | 'down', cls = ''): string => `<svg class="ar ${dir}${cls}" viewBox="0 0 10 16" aria-hidden="true"><path d="${ARROW_PATH[dir]}"/></svg>`;
/** A mark as the table's cell prints it: one or two arrows, or the dot. `n` is the card's own arrow: 2 and 1 up, -1 and -2 down, 0 unchanged. */
export function markHTML(n: number | string | null | undefined, cls = ''): string {
  const k = Number(n);
  if (k === 0 || !Number.isFinite(k)) return k === 0 ? '•' : '';
  return oneArrow(k > 0 ? 'up' : 'down', cls).repeat(Math.min(2, Math.abs(k)));
}
/** A table's markup with its arrows said as the text arrows they stand for (↑ ↓), for a test or a reader of the words: the shapes carry no text. */
export const marksAsText = (h: string): string => h.replace(/<svg class="ar up[^"]*"[\s\S]*?<\/svg>/g, '↑').replace(/<svg class="ar down[^"]*"[\s\S]*?<\/svg>/g, '↓');
