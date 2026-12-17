// The figure's own ground on paper (owner, 14 Dec 2026: "nothing should bleed background like that", and the black veins of his Fig. 1). wrap.ts islandAlpha cuts a drawing that stands
// as one island on the stage's ground to its own shape; groundFaults names a figure that bleeds its ground, whose frame does not fade to paper, or that prints near-black areas.
// Judged on synthetic pictures the size the page reads them at (ISLAND_W).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLL_TRACT_EASE, COLL_TRACT_REACH, collagenKeep } from '../src/scene/lobule/collagen-edge.ts';
import { PLATE_BOX } from '../src/scene/lobule/plate.ts';
import { CUT_PX, ISLAND_W, bakedAlpha, collagenKeep as collarWeight, groundFaults, islandAlpha, islandSoft, onPaper, paperAlpha, stainCut, upsample, type Rgb } from '../src/ui/deck/figures/wrap.ts';

const GROUND: Rgb = [244, 240, 232];
type Px = { data: Uint8ClampedArray; w: number; h: number };
function picture(w: number, h: number, paint: (x: number, y: number) => Rgb | null): Px {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = paint(x, y) ?? GROUND, i = (y * w + x) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  return { data, w, h };
}
const W = ISLAND_W, H = 300, cx = W / 2, cy = H / 2;
/** a filled disc of strong colour with a pale pink glow round it, the lobule's look */
const island = picture(W, H, (x, y) => {
  const d = Math.hypot(x - cx, y - cy);
  if (d < 100) return (Math.floor(x / 12) + Math.floor(y / 12)) % 2 ? [90, 120, 220] : [230, 150, 140];
  if (d < 112) return [236, 222, 216];
  return null;
});
/** pale organs to the frame with thin strong vessels, the anatomy scenes' look */
const scene = picture(W, H, (x, y) => {
  if (Math.abs(x - 0.4 * W - 30 * Math.sin(y / 40)) < 4 || Math.abs(y - 0.6 * H) < 3) return [199, 115, 0];
  return [222, 218, 212];
});

test('an island drawing is cut to its own shape: its glow and ground go to paper, the drawing stays whole', () => {
  const cut = islandAlpha(island, GROUND);
  assert.ok(cut, 'the disc on its glow is an island');
  assert.ok(cut![Math.round(cy) * W + Math.round(cx)]! > 0.99, 'the middle of the drawing is kept');
  assert.ok(cut![Math.round(cy) * W + Math.round(cx + 95)]! > 0.9, 'its edge is kept');
  assert.ok(cut![Math.round(cy) * W + Math.round(cx + 109)]! < 0.02, 'the glow round it is paper');
  assert.equal(groundFaults({ data: onPaper(island, cut!), w: W, h: H }, { island: true }).length, 0, 'the cut figure prints clean');
});

test('the same island printed under the frame fade alone bleeds its glow, and the check names it', () => {
  const faults = groundFaults({ data: onPaper(island, paperAlpha(W, H)), w: W, h: H }, { island: true });
  assert.ok(faults.some((f) => /bleeds/.test(f)), faults.join('; '));
});

test('a scene is not cut (its fade at the frame is the design) and prints clean under that fade', () => {
  assert.equal(islandAlpha(scene, GROUND), null);
  assert.deepEqual(groundFaults({ data: onPaper(scene, paperAlpha(W, H)), w: W, h: H }, { island: false }), []);
});

test('a scene with tan organs and an ascites pool in the collar\'s hue is still no island: its pale organs are never cut away', () => {
  const wet = picture(W, H, (x, y) => {
    if (Math.abs(x - 0.4 * W - 30 * Math.sin(y / 40)) < 4 || Math.abs(y - 0.6 * H) < 3) return [120, 40, 90];
    return y > 0.3 * H ? [232, 214, 170] : [236, 214, 200];
  });
  assert.ok(islandSoft(wet, GROUND) === null && islandSoft(wet, GROUND, true) === null, 'no island');
});

test('a scene whose ground runs to the frame edge, and a figure with black vessels, are named', () => {
  const flat = new Float32Array(W * H).fill(1);
  assert.ok(groundFaults({ data: onPaper(scene, flat), w: W, h: H }, { island: false }).some((f) => /frame/.test(f)));
  const black = picture(W, H, (x, y) => (Math.abs(x - cx) < 14 ? [8, 8, 8] : [222, 218, 212]));
  assert.ok(groundFaults({ data: onPaper(black, paperAlpha(W, H)), w: W, h: H }, { island: false }).some((f) => /near-black/.test(f)));
});

test('a plate (a picture that fills its frame) is judged only for near-black areas', () => {
  const flat = new Float32Array(W * H).fill(1);
  assert.deepEqual(groundFaults({ data: onPaper(scene, flat), w: W, h: H }, { island: false, plate: true }), []);
});

// The cut is baked into the picture's pixels at their full size (owner, 14 Dec 2026, "crisp at print resolution ... cut cleanly"): no mask rides on the picture, so no page that prints to PDF
// can spread the edge over the few pixels of a small mask image.
test('an island is cut at the full size of the picture with an edge about CUT_PX wide, where the coarse copy ramps over several of its own cells', () => {
  const soft = islandSoft(island, GROUND)!;
  assert.ok(soft);
  const scale = 4, w = W * scale, h = H * scale, a = bakedAlpha({ data: soft, w: W, h: H }, w, h);
  const row = Math.round(h / 2) * w;
  // (across the disc's edge at about 100 + 1 cells out: from kept to paper in a few device pixels)
  let first = -1, last = -1;
  for (let x = Math.round(w / 2); x < w; x++) { const v = a[row + x]!; if (first < 0 && v < 0.98) first = x; if (last < 0 && v < 0.02) { last = x; break; } }
  assert.ok(first > 0 && last > first, 'an edge is found');
  assert.ok(last - first <= Math.ceil(CUT_PX * 2) + 1, `the edge spans ${last - first} px at 4x the copy, the coarse ramp was ${3 * scale}`);
  assert.ok(a[row + Math.round(w / 2)]! > 0.999, 'the middle is kept');
  assert.ok(a[row + Math.round(w / 2 + 109 * scale)]! < 0.001, 'the glow round it is paper');
  assert.ok(a[0]! < 0.001 && a[w * h - 1]! < 0.001, 'the corners of the frame are paper');
});

// A tract's pale collar lies partly outside the strong ink's shape: the cut kept only what crossed CORE_INK, so its fibre ends were chopped in a ragged edge (owner, 17 Dec, Treatment Fig. 16: "the fibrosis looks like shit (the cropping").
test('a tract collar past the island keeps its whole weave and its faded fibre ends, while a grey-brown streak goes to paper', () => {
  const x0 = cx - 100, tan = (a: number): Rgb => [0, 1, 2].map((c) => Math.round(GROUND[c]! + ([210, 184, 140][c]! - GROUND[c]!) * a)) as unknown as Rgb;
  const pic = picture(W, H, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d < 100) return (Math.floor(x / 12) + Math.floor(y / 12)) % 2 ? [90, 120, 220] : [230, 150, 140];
    const e = Math.hypot(x - (x0 - 20), y - cy);
    if (e < 22) return tan(0.55);
    if (e < 34) return tan(0.55 * (34 - e) / 12);
    if (y > cy + 60 && y < cy + 80 && x < x0 - 60) return [216, 198, 188];
    if (y < 20) return [0, 1, 2].map((c) => Math.round(GROUND[c]! * 0.88)) as unknown as Rgb;
    return null;
  });
  const soft = islandSoft(pic, GROUND)!, keep = collarWeight(pic, GROUND);
  const a = bakedAlpha({ data: soft, w: W, h: H }, W, H, 0, keep), at = (x: number, y: number): number => a[Math.round(y) * W + Math.round(x)]!;
  assert.ok(at(x0 - 20, cy) > 0.99 && at(x0 - 38, cy) > 0.99, 'the collar body is kept');
  assert.ok(at(x0 - 20 - 30, cy) > 0.9, 'a faded fibre end is kept, not cut at the island line');
  assert.ok(at(x0 - 90, cy + 70) < 0.05 && at(60, 10) < 0.05, 'the stage\'s grey-brown streak and its darker shading are paper');
});

// His 17 Dec Budd-Chiari panel: the neighbour tissue round the hexagon is a pale wash wider than the drawing, so the island test failed and the wash printed as brown haze.
test('a lobule drawing on a wide pale neighbour wash is cut to its shape when asked, and the wash goes to paper', () => {
  const wash = picture(W, H, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d < 100) return (Math.floor(x / 12) + Math.floor(y / 12)) % 2 ? [90, 120, 220] : [230, 150, 140];
    return (x + y) % 7 < 5 ? [225, 205, 200] : [214, 192, 186];
  });
  assert.ok(islandSoft(wash, GROUND) === null, 'the wash outweighs the drawing in the plain test');
  const soft = islandSoft(wash, GROUND, false, true);
  assert.ok(soft, 'with only wash outside it the drawing is an island');
  const a = bakedAlpha({ data: soft, w: W, h: H }, W, H, 0), at = (x: number, y: number): number => a[Math.round(y) * W + Math.round(x)]!;
  assert.ok(at(cx, cy) > 0.99 && at(cx + 150, cy) < 0.02 && at(30, 30) < 0.02, 'the drawing stays and the wash is paper');
  const streaks = picture(W, H, (x, y) => (Math.hypot(x - cx, y - cy) < 100 ? [90, 120, 220] : y > cy + 110 && y < cy + 135 ? [172, 168, 166] : [225, 205, 200]));
  assert.ok(islandSoft(streaks, GROUND, false, true) === null, 'firm ink outside the drawing is not wash');
});

test('a figure with no island wears the fade at its own frame alone, and upsample holds a flat field flat', () => {
  const a = bakedAlpha(null, 120, 90), p = paperAlpha(120, 90);
  assert.equal(a.length, p.length);
  for (let i = 0; i < a.length; i += 37) assert.equal(a[i], p[i]);
  const flat = upsample(new Float32Array(12).fill(0.5), 4, 3, 17, 13);
  assert.ok(flat.every((v) => Math.abs(v - 0.5) < 1e-6));
});

// The checks named every microscope figure "a vessel drawn without its colour" (the lobule's dark outlines and nuclei) and "ground bleeds" (the soft fade where a drawing runs off its frame, which is the design).
test('thin dark outlines are not a black vessel, a wide black vein still is, and the fade at the frame is not a bleed', () => {
  const lines = picture(W, H, (x, y) => ((x % 20 < 2 || y % 20 < 2) ? [10, 12, 20] : [222, 218, 212]));
  assert.deepEqual(groundFaults({ data: onPaper(lines, paperAlpha(W, H)), w: W, h: H }, { island: false }), [], 'a grid of 2-cell dark lines is a drawing\'s outline');
  const dots = picture(W, H, (x, y) => (((x % 24) - 12) ** 2 + ((y % 24) - 12) ** 2 < 6 ? [10, 12, 20] : [222, 218, 212]));
  assert.deepEqual(groundFaults({ data: onPaper(dots, paperAlpha(W, H)), w: W, h: H }, { island: false }), [], 'nuclei are small dark dots');
  const vein = picture(W, H, (x) => (Math.abs(x - cx) < 14 ? [8, 8, 8] : [222, 218, 212]));
  assert.ok(groundFaults({ data: onPaper(vein, paperAlpha(W, H)), w: W, h: H }, { island: false }).some((f) => /near-black/.test(f)));
  // an island that runs off the right edge: its tissue fades there, and that band is not judged
  const runs = picture(W, H, (x, y) => (Math.hypot(x - cx, y - cy) < 100 || x > W - 30 ? ((Math.floor(x / 12) + Math.floor(y / 12)) % 2 ? [90, 120, 220] : [230, 150, 140]) : null));
  const soft = islandAlpha(runs, GROUND);
  assert.ok(soft);
  assert.equal(groundFaults({ data: onPaper(runs, soft!), w: W, h: H }, { island: true }).filter((f) => /bleeds/.test(f)).length, 0);
});

const PINK: Rgb = [229, 194, 194];
/** a hexagon-ish drawing of strong colour on one flat pink field, as the trichrome stain's lobule */
const stain = (r: number, ox = 0) => picture(W, H, (x, y) => {
  const d = Math.hypot(x - cx - ox, y - cy);
  if (d < r) return (Math.floor(x / 10) + Math.floor(y / 10)) % 2 ? [60, 90, 200] : [150, 40, 70];
  return PINK;
});
test('a drawing on a flat stained field is cut to its own shape, a drawing that runs into the frame or fills a third is not', () => {
  const cut = stainCut(stain(145));
  assert.ok(cut, 'the lobule on its pink is a drawing on a field');
  assert.deepEqual(cut!.field, PINK);
  assert.ok(cut!.soft[Math.round(cy) * W + Math.round(cx)]! > 0.99, 'the drawing is kept');
  assert.ok(cut!.soft[2 * W + 2]! < 0.02, 'the field is cut away');
  assert.equal(stainCut(stain(145, 250)), null, 'a drawing that runs into the frame stays a plate');
  assert.equal(stainCut(stain(100)), null, 'a small drawing (a third of the picture or less) stays a plate');
  assert.ok(stainCut(stain(133)), 'the whole lobule of Sites 5 (38% of the picture, off the frame) is cut like the close-up');
});
test('tissue to its frame has no one-colour band, so it stays a plate', () => {
  const tissue = picture(W, H, (x, y) => ((Math.floor(x / 7) * 31 + Math.floor(y / 5) * 17) % 5 < 2 ? [120, 60, 70] : [235, 200, 190]));
  assert.equal(stainCut(tissue), null);
});

test('the lobule plate fades its collagen out past the hexagon (owner, 14 Dec: "just fade into the lobule")', async () => {
  const { COLL_HEX_FADE, LOBULE_PLATE_FS } = await import('../src/scene/lobule/plate.ts') as { COLL_HEX_FADE: number; LOBULE_PLATE_FS?: string };
  assert.ok(COLL_HEX_FADE > 0.05 && COLL_HEX_FADE < 0.4, 'a soft fade, neither a cut nor a wide apron');
  if (LOBULE_PLATE_FS) assert.ok(LOBULE_PLATE_FS.includes('hexOut'), 'the shader lays the fade over the collagen');
});

// a tract's own collar is whole past the hexagon (owner, 17 Dec: "why hiding half the portal truss and fibrosis")
test('every corner keeps its whole collar, past the hexagon too, and the keep eases away beyond the collar', () => {
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3, cx = Math.cos(a), cy = Math.sin(a);
    assert.equal(collagenKeep(cx, cy), 1, 'the tract itself');
    // outward from the lobule's centre: the part that used to fade (past the hexagon edge)
    for (const f of [0.5, 0.9, 1]) assert.equal(collagenKeep(cx * (1 + f * COLL_TRACT_REACH), cy * (1 + f * COLL_TRACT_REACH)), f === 1 ? collagenKeep(cx * (1 + COLL_TRACT_REACH), cy * (1 + COLL_TRACT_REACH)) : 1, `collar ${f}`);
    assert.ok(collagenKeep(cx * (1 + COLL_TRACT_REACH), cy * (1 + COLL_TRACT_REACH)) > 0.99, 'the collar edge itself');
    assert.equal(collagenKeep(cx * (1 + COLL_TRACT_REACH * COLL_TRACT_EASE), cy * (1 + COLL_TRACT_REACH * COLL_TRACT_EASE)), 0, 'gone past the ease');
  }
  assert.equal(collagenKeep(0, 0), 0, 'the rule keeps nothing in the lobule (the hexagon rule does)');
  assert.equal(collagenKeep(1.0, 0.5), collagenKeep(1.0, -0.5), 'symmetric');
});

test('the collar lies inside the plate, and a bundle that is not a tract\'s still fades past the hexagon', async () => {
  const { COLL_HEX_FADE, LOBULE_PLATE_FS } = await import('../src/scene/lobule/plate.ts') as { COLL_HEX_FADE: number; LOBULE_PLATE_FS?: string };
  assert.ok(1 + COLL_TRACT_REACH <= PLATE_BOX + 0.03, 'the collar\'s reach is within the canvas');
  assert.ok(COLL_HEX_FADE > 0.05);
  // half way along a hexagon side, past the edge: no corner near, so the tract rule keeps nothing
  const mid = (Math.cos(0) + Math.cos(Math.PI / 3)) / 2, midY = (Math.sin(0) + Math.sin(Math.PI / 3)) / 2;
  assert.equal(collagenKeep(mid * 1.1, midY * 1.1), 0);
  if (LOBULE_PLATE_FS) assert.ok(LOBULE_PLATE_FS.includes('tractKeep(uvC)'), 'the shader reads the same rule');
});
