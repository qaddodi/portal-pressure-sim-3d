// The arrow of the notes' tables, drawn as a shape. One place for the summary tables' marks (notes-table.ts) and the lab tables' flags (notes-labs.ts).
// Owner, 16 Dec 2026, on Variceal bleed Table 9: the thin text arrows, then solid triangles, then a thin-shafted block arrow were each "not good enough"; the shape is being chosen from mocks
// (live/tables/table9-eight-arrow-designs-0040.png). The shape is one path pair here, so the choice is one edit.
/** A mark of a row against the reference, drawn after the owner's own picture of the arrow he wants (16 Dec 2026): a short shaft, 1.4 times as tall
 *  as wide (owner, 16 Dec: "why are they so long"), at medium weight
 *  (about a quarter of the head's width: "too thick" at half and at 0.4) with a rounded tail under a wide triangle head with softened corners,
 *  one filled shape in the cell's colour. The text arrows (↑ ↓) are thin at any size and no heavier face carries one, so each is a small SVG path, which the PDF draws as the vector it is
 *  (notes-svg-pdf.ts). The path is inset by half the stroke so the round-joined outline (the soft corners) ends on the box. A dot stays a dot. */
export const ARROW_PATH = {
  up: 'M8 1L14.2 8.8L9.3 7.6V17H6.7V7.6L1.8 8.8Z', down: 'M8 17L14.2 9.2L9.3 10.4V1H6.7V10.4L1.8 9.2Z',
} as const;
/** How tall every summary-table arrow prints, pt: cells, numbered cells and legend alike (17 Dec, "the arrows are not all the same size"); the lab flags keep their row's scale. */
export const ARROW_PT = 15;
/** A mark's proportions: width over height, the gap between a double mark's two (mm). */
export const ARROW_RATIO = 16 / 18, ARROW_GAP_MM = 1.1;
export const oneArrow = (dir: 'up' | 'down', cls = ''): string =>
  `<svg class="ar ${dir}${cls}" viewBox="0 0 16 18" aria-hidden="true"><path d="${ARROW_PATH[dir]}" stroke="currentColor" stroke-width=".65" stroke-linejoin="round"/></svg>`;
/** A mark as the table's cell prints it: one or two arrows, or the dot. `n` is the card's own arrow: 2 and 1 up, -1 and -2 down, 0 unchanged. */
export function markHTML(n: number | string | null | undefined, cls = ''): string {
  const k = Number(n);
  if (k === 0 || !Number.isFinite(k)) return k === 0 ? '•' : '';
  return oneArrow(k > 0 ? 'up' : 'down', cls);
}
/** A table's markup with its arrows said as the text arrows they stand for (↑ ↓), for a test or a reader of the words: the shapes carry no text. */
export const marksAsText = (h: string): string => h.replace(/<svg class="ar up[^"]*"[\s\S]*?<\/svg>/g, '↑').replace(/<svg class="ar down[^"]*"[\s\S]*?<\/svg>/g, '↓');
