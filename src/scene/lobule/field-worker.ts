// The neighbours' tile in a worker (field.ts FieldClient): the original's tile painter (field-tile.generated.js) draws one state of the quiet copy into an OffscreenCanvas, the canvas is read back and
// blurred (wrapping round the repeat), and the bytes go to the page moved, not copied. Pure: it reads no page; the look's colours are a table (lz-colours.ts).
import { FIELD_SHARP_R, FIELD_TILE_R, paintFieldTile, type FieldAsk } from './field-tile.ts';

self.onmessage = (e: MessageEvent<FieldAsk>) => {
  const { id, look, fs, stain, sharp, nod } = e.data;
  const post = (m: unknown, t: Transferable[] = []) => (self as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage(m, t);
  try {
    const { pixels } = paintFieldTile(look, fs, (w, h) => new OffscreenCanvas(w, h), sharp ? FIELD_SHARP_R : FIELD_TILE_R, stain, sharp === true, nod);
    if (!pixels) throw new Error('no canvas context');
    post({ id, w: pixels.width, h: pixels.height, data: pixels.data }, [pixels.data.buffer]);
  } catch (err) { post({ id, error: String(err) }); }
};
