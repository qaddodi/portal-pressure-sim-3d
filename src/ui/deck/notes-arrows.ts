// The arrow of the notes' tables, drawn as a shape. One place for the summary tables' marks (notes-table.ts) and the lab tables' flags (notes-labs.ts).
// Owner, 16 Dec 2026, on Variceal bleed Table 9: the thin text arrows, then solid triangles, then a thin-shafted block arrow were each "not good enough"; the shape is being chosen from mocks
// (live/tables/table9-eight-arrow-designs-0040.png). The shape is one path pair here, so the choice is one edit.

/** A mark of a row against the reference: a fat arrow, a heavy shaft and a wide solid head in one filled shape, in the cell's colour. The text arrows (↑ ↓) are thin at any size and no heavier face
 *  carries one, so each is a small SVG path, which the PDF draws as the vector it is (notes-svg-pdf.ts). A dot stays a dot. */
export const ARROW_PATH = {
  up: 'M8 .5L15.5 8.5H11.2V15.5H4.8V8.5H.5Z', down: 'M8 15.5L15.5 7.5H11.2V.5H4.8V7.5H.5Z',
} as const;
/** A mark's proportions: width over height (a square box), the gap between a double mark's two (mm). */
export const ARROW_RATIO = 1, ARROW_GAP_MM = 0.9;
export const oneArrow = (dir: 'up' | 'down', cls = ''): string => `<svg class="ar ${dir}${cls}" viewBox="0 0 16 16" aria-hidden="true"><path d="${ARROW_PATH[dir]}"/></svg>`;
/** A mark as the table's cell prints it: one or two arrows, or the dot. `n` is the card's own arrow: 2 and 1 up, -1 and -2 down, 0 unchanged. */
export function markHTML(n: number | string | null | undefined, cls = ''): string {
  const k = Number(n);
  if (k === 0 || !Number.isFinite(k)) return k === 0 ? '•' : '';
  return oneArrow(k > 0 ? 'up' : 'down', cls).repeat(Math.min(2, Math.abs(k)));
}
/** A table's markup with its arrows said as the text arrows they stand for (↑ ↓), for a test or a reader of the words: the shapes carry no text. */
export const marksAsText = (h: string): string => h.replace(/<svg class="ar up[^"]*"[\s\S]*?<\/svg>/g, '↑').replace(/<svg class="ar down[^"]*"[\s\S]*?<\/svg>/g, '↓');
