// The tile is cropped to its subject (wrap.ts inkCrop; the design lead's ruling, 14 Dec 2026 night, Mohammad's 0 to 5% waste target): the drawn box, its names and 3% of the box's shorter side, so the
// subject and its names fill at least 85% of the tile; nothing is cut (the box holds every drawn cell, and the narrow fade leaves them whole); a drawing that touches its frame is left as it is.
// Judged on synthetic pictures: the framing math, no render.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { aloneInBlock } from '../src/ui/deck/figures/fit.ts';
import { figureSvg } from '../src/ui/deck/figures/svg.ts';
import { CROP_MARGIN, CROP_TOUCH, CROP_WORTH, FEATHER, NAME_PAD, WHOLE_FEATHER, bakedAlpha, inkBox, inkCrop, paperAlpha, type Rect, type Rgb } from '../src/ui/deck/figures/wrap.ts';

const GROUND: Rgb = [244, 240, 232], INK = [120, 40, 40];
/** A picture w by h of the ground with filled boxes (fractions) of ink. */
function picture(w: number, h: number, boxes: readonly Rect[]): { data: Uint8ClampedArray; w: number; h: number } {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { data[i * 4] = GROUND[0]; data[i * 4 + 1] = GROUND[1]; data[i * 4 + 2] = GROUND[2]; data[i * 4 + 3] = 255; }
  for (const [x0, y0, x1, y1] of boxes) for (let y = Math.round(y0 * h); y < Math.round(y1 * h); y++) for (let x = Math.round(x0 * w); x < Math.round(x1 * w); x++) {
    const i = (y * w + x) * 4; data[i] = INK[0]!; data[i + 1] = INK[1]!; data[i + 2] = INK[2]!;
  }
  return { data, w, h };
}
const area = (r: Rect): number => (r[2] - r[0]) * (r[3] - r[1]);
/** The box of the subject and its padded names, as the crop sees it, in fractions. */
function subject(ink: Rect, names: readonly Rect[], w: number, h: number): Rect {
  let [x0, y0, x1, y1] = ink;
  for (const [a, b, c, d] of names) { const pad = (d - b) * NAME_PAD; x0 = Math.min(x0, a - pad * (h / w)); x1 = Math.max(x1, c + pad * (h / w)); y0 = Math.min(y0, b - pad); y1 = Math.max(y1, d + pad); }
  return [Math.max(0, x0), Math.max(0, y0), Math.min(1, x1), Math.min(1, y1)];
}

test('the drawn box is every drawn cell, rounded outward', () => {
  const p = picture(144, 110, [[0.3, 0.25, 0.6, 0.7]]);
  const b = inkBox(p, GROUND)!;
  // (the box is painted on whole cells: x 43 to 86, y 28 to 77)
  assert.deepEqual([b[0] * 144, b[1] * 110, b[2] * 144, b[3] * 110].map((v) => Math.round(v * 1e6) / 1e6), [43, 28, 86, 77], 'exactly the painted cells');
  assert.equal(inkBox(picture(144, 110, []), GROUND), null, 'nothing drawn, no box');
});

test('over many drawings, aspects and names: the subject fills at least 85% of the crop, and the crop holds it all', () => {
  let n = 0;
  for (const [w, h] of [[144, 110], [144, 60], [144, 200], [144, 144]] as const) for (const ink of [[0.2, 0.2, 0.8, 0.8], [0.1, 0.3, 0.9, 0.6], [0.4, 0.1, 0.6, 0.9], [0.25, 0.2, 0.5, 0.5]] as Rect[]) {
    for (const names of [[], [[0.1, 0.05, 0.35, 0.1]], [[0.6, 0.85, 0.9, 0.92], [0.05, 0.5, 0.2, 0.56]]] as Rect[][]) {
      const p = picture(w, h, [ink]), c = inkCrop(inkBox(p, GROUND), names, w, h);
      if (!c) continue;
      const s = subject(inkBox(p, GROUND)!, names, w, h);
      assert.ok(c[0] <= s[0] + 1e-9 && c[1] <= s[1] + 1e-9 && c[2] >= s[2] - 1e-9 && c[3] >= s[3] - 1e-9, `${w}x${h} ${ink}: the crop holds the subject and its names`);
      assert.ok(area(s) / area(c) >= 0.85, `${w}x${h} ${ink} ${JSON.stringify(names)}: fills ${(100 * area(s) / area(c)).toFixed(1)}% of the tile`);
      assert.ok(area(c) < CROP_WORTH, 'and the crop is worth having');
      n++;
    }
  }
  assert.ok(n >= 15, `${n} crops judged`);
});

test('the margin is 3% of the box\'s shorter side all round (the same paper on every side)', () => {
  const w = 144, h = 144, p = picture(w, h, [[0.3, 0.3, 0.7, 0.6]]), ink = inkBox(p, GROUND)!, c = inkCrop(ink, [], w, h)!;
  const m = CROP_MARGIN * Math.min((ink[2] - ink[0]) * w, (ink[3] - ink[1]) * h);
  for (const [got, want] of [[(ink[0] - c[0]) * w, m], [(c[2] - ink[2]) * w, m], [(ink[1] - c[1]) * h, m], [(c[3] - ink[3]) * h, m]] as const) assert.ok(Math.abs(got - want) < 1e-6, `${got} vs ${want}`);
});

test('a drawing that touches the frame is left as it is (the room cuts it, or it is tissue to the frame)', () => {
  const w = 144, h = 110;
  for (const touch of [[0, 0.2, 0.5, 0.8], [0.2, 0, 0.8, 0.5], [0.5, 0.2, 1, 0.8], [0.2, 0.5, 0.8, 1], [0, 0, 1, 1]] as Rect[]) assert.equal(inkCrop(inkBox(picture(w, h, [touch]), GROUND), [], w, h), null, JSON.stringify(touch));
  const near = CROP_TOUCH / w;
  assert.equal(inkCrop(inkBox(picture(w, h, [[near / 2, 0.3, 0.7, 0.7]]), GROUND), [], w, h), null, 'a cell or two from the frame is still the frame');
  assert.notEqual(inkCrop(inkBox(picture(w, h, [[0.1, 0.3, 0.6, 0.6]]), GROUND), [], w, h), null, 'a drawing well inside is cropped');
});

test('a name off the picture, a drawing that fills most of it, or no drawing: no crop', () => {
  const w = 144, h = 110, p = picture(w, h, [[0.2, 0.2, 0.6, 0.6]]), ink = inkBox(p, GROUND);
  assert.equal(inkCrop(ink, [[1.2, 0.3, 1.5, 0.35]], w, h), null, 'a name off the stage');
  assert.equal(inkCrop(inkBox(picture(w, h, [[0.04, 0.04, 0.96, 0.96]]), GROUND), [], w, h), null, 'the crop would keep more than the worth');
  assert.equal(inkCrop(null, [], w, h), null);
});

test('the fade of a cropped figure leaves its drawing whole, and the default fade is what it was', () => {
  const w = 144, h = 110, p = picture(w, h, [[0.2, 0.2, 0.8, 0.8]]), ink = inkBox(p, GROUND)!, c = inkCrop(ink, [], w, h)!;
  // (the crop as pixels: a picture the crop's size, the drawing at its margin, at a larger scale as the page draws it)
  const cw = 800, ch = Math.round(cw * ((c[3] - c[1]) * h) / ((c[2] - c[0]) * w)), q = picture(cw, ch, [[(ink[0] - c[0]) / (c[2] - c[0]), (ink[1] - c[1]) / (c[3] - c[1]), (ink[2] - c[0]) / (c[2] - c[0]), (ink[3] - c[1]) / (c[3] - c[1])]]);
  const narrow = bakedAlpha(null, cw, ch, WHOLE_FEATHER), wide = bakedAlpha(null, cw, ch);
  let low = 0, lowWide = 0, seen = 0;
  for (let i = 0; i < cw * ch; i++) if (q.data[i * 4] !== GROUND[0]) { seen++; if (narrow[i]! < 0.97) low++; if (wide[i]! < 0.97) lowWide++; }
  assert.ok(seen > 0 && low <= 0.002 * seen, `the narrow fade dims ${low} of ${seen} drawn cells`);
  assert.ok(lowWide > 0.05 * seen, 'the old fade would have eaten the margin (the reason it narrows)');
  assert.deepEqual([...paperAlpha(60, 40)], [...paperAlpha(60, 40, FEATHER)], 'no argument, the fade as before');
  assert.ok(WHOLE_FEATHER < FEATHER);
});

test('a cropped figure says so on its SVG (`data-whole`), so the names keep to its frame and not to a fade it does not have', () => {
  const base = { stage: { x: 0, y: 0, w: 100, h: 60 }, picture: 'data:image/jpeg;base64,AA', items: [], label: 'x' };
  const rows = Array.from({ length: 48 }, () => 0.8);
  assert.match(figureSvg({ ...base, wrap: { id: 'a', mask: '', rows, whole: true } }), /<svg [^>]* data-wrap="[^"]*" data-whole=""/);
  assert.doesNotMatch(figureSvg({ ...base, wrap: { id: 'a', mask: '', rows } }), /data-whole/);
  assert.doesNotMatch(figureSvg(base), /data-whole/);
});

test('over every talk: only a figure alone in its block is cropped to its own subject; a group\'s panels keep one stage', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  let alone = 0, panels = 0;
  for (const id of ids) {
    const d = (await loadBuiltin(id))!, asks = figureAsks(d);
    for (const a of asks) {
      const sole = asks.filter((x) => x.of === a.of).length === 1;
      if (aloneInBlock(asks, a)) { assert.ok(sole && !a.button && !a.label, `${id} ${a.block}: alone`); alone++; } else if (!sole) panels++;
      if (!sole) assert.ok(!aloneInBlock(asks, a), `${id} ${a.block}: a panel of a group is never cropped alone`);
    }
  }
  assert.ok(alone > 20 && panels > 20, `${alone} alone, ${panels} panels`);
});
