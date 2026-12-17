// The layout widths a printed chart is drawn at (a .ts file of its own so node tests read them without the notes' React).
/** The width a printed chart is laid out at, px. The card's words keep the sizes the card gives them (12 to 13.6 px, its type floor), and the picture is set to its column: laid out at 420 px a
 *  chart's smallest word prints at 7 pt in the narrowest column (87 mm), a journal figure's labels, where laid out at the 330 px of a side card on a Mac they printed at 9 pt, as large as the body. */
export const PRINT_CHART_W = 420;
/** The layout widths a chart is also drawn at, px, widest first (`data-tall`): a narrower layout is a taller picture with larger words. The least width is where the card's largest word
 *  (13.6 px) prints at the key line's size (10.5 pt) in the widest column. */
export const TALL_WIDTHS: readonly number[] = [370, 345, 320];
/** Every layout width a printed chart is drawn at; a picture a chart lays under its shapes (the Doppler's spectrum) is made once for each (tests/doppler-print-width.test.ts). */
export const SPECTRUM_WIDTHS: readonly number[] = [PRINT_CHART_W, ...TALL_WIDTHS];
/** How much taller than drawn a picture may be asked to be, its words kept, and the tallest shape (height over width) it may take (decisions.md, figures take the blank). */
export const STRETCH: readonly number[] = [1.15, 1.3, 1.45, 1.6, 1.8, 2, 2.3, 2.6], STRETCH_MAX_RATIO = 1.2;

/** The cards whose x axis is time: a record that reads longer, never distorted, when it is wider (the pressure trace over the talk or its beats, the catheter's reading as it is taken). */
export const TIME_AXIS_KINDS: readonly string[] = ['trace', 'reading'];

/** The most of its figure's width a picture that fills only the middle of its box (the lumen's circle) may be grown to (notes-pages.ts growNarrowIn). */
export const ROUND_CAP = 0.8;
/** A picture that fills only the middle of its box (the lumen's circle), cut to its square, set at the share of the figure it filled, `data-round`: the page grows it into a blank. */
export function roundCrop(svg: string): string {
  const m = /^<svg ([^>]*?)viewBox="0 0 ([\d.]+) ([\d.]+)" width="[\d.]+" height="[\d.]+" style="aspect-ratio: [\d.]+ \/ [\d.]+"/.exec(svg);
  if (!m) return svg;
  const w = Number(m[2]), h = Number(m[3]);
  if (!(w > h + 2)) return svg;
  const share = h / w, x0 = (w - h) / 2, pct = (share * 100).toFixed(1);
  const open = `<svg data-round="${share.toFixed(4)}" ${m[1]}viewBox="${x0} 0 ${h} ${h}" width="${h}" height="${h}" style="aspect-ratio: 1 / 1; width: ${pct}%; margin-inline: auto"`;
  return open + svg.slice(m[0].length);
}
