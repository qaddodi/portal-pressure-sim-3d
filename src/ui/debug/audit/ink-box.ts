// The box a run of text is judged by when something clips it. An inline span's own box is the font's content area (ascent plus descent: 29 px for a 20.8 px
// face), taller than the line it stands in (23.9 px),
// and a window that clips at the line (the rolling readings, `.dk-roll { overflow: hidden }`) cuts only that empty margin, never a glyph: the audit read "."
// after a number as "3 px hidden" on Mac (30 Nov,
// A day in the portal vein 9). Text is therefore judged by its line box (the line-height, centred on the content area), which is where ink is drawn. Pure; tests/ink-box.test.ts.
export type Box = [number, number, number, number];

/** `box` narrowed top and bottom to `lineHeight` px, centred, when the element is inline and its line is shorter than its content area; otherwise `box` as it is. */
export function inkBox(box: Box, lineHeight: number, display: string): Box {
  const h = box[3] - box[1];
  const plainInline = display === 'inline';
  if (!(lineHeight > 0) || !plainInline || lineHeight >= h) return box;
  const m = (h - lineHeight) / 2;
  return [box[0], box[1] + m, box[2], box[3] - m];
}
