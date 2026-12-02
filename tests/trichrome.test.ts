// The Trichrome lens (docs/approved/trichrome.md): the palette is the mock D1's, one source for the cells, the plate shader and the tissue painter; the switch is a Layers row; it is off by default and
// the plate's key and the tissue's painter colours change only when it is on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { triPalette, triPlateRgb, liftL, TRI_HEX, TRI_REF_LUMA } from '../src/scene/lobule/trichrome.ts';
import { cellColours, CELLS_FS } from '../src/scene/lobule/hepatocytes.ts';
import { LOBULE_PLATE_FS, plateInput, plateShape } from '../src/scene/lobule/plate.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { LAYER_SWITCHES } from '../src/ui/shell/figure-switch.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { layersWant, LAYER_KEYS } from '../src/ui/deck/procs-plan.ts';

const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const near = (a: readonly number[], b: readonly number[], e = 1e-6) => a.every((v, i) => Math.abs(v - b[i]!) < e);

test('the light look wears the mock\'s hexes as they are; the dark look sits 0.07 of OKLab lightness deeper', () => {
  const l = triPalette(false), d = triPalette(true);
  assert.ok(near(l.collagen, liftL(hex(TRI_HEX.collagen), 0)) && near(l.cyto3, hex(TRI_HEX.cyto3), 0.003) && near(l.disse, hex(TRI_HEX.disse), 0.003));
  assert.ok(near(d.dense, liftL(hex(TRI_HEX.dense), -0.07)) && near(d.loose, liftL(hex(TRI_HEX.loose), -0.07)));
  assert.equal(l.inkDL, -0.24); assert.equal(d.inkDL, -0.2);
  assert.ok(d.refS > 0 && d.refT > 0 && TRI_REF_LUMA.dark[0]! > TRI_REF_LUMA.light[0]!);
});

test('the cells take the stain\'s cytoplasm, nuclei and Disse only when asked', () => {
  for (const look of ['dark', 'light'] as const) {
    const on = cellColours(look, true), off = cellColours(look), T = triPalette(on.dark);
    assert.deepEqual([on.z3, on.z1, on.nucFill, on.disse], [T.cyto3, T.cyto1, T.nucFill, T.disse]);
    assert.notDeepEqual(on.z3, off.z3);
    assert.deepEqual(cellColours(look), cellColours(look, false));
  }
});

test('the tissue painter\'s collagen, Disse lining and gap are the stain\'s with it on, untouched with it off', () => {
  const G = { ...plateShape(buildLobule()), cells: [] }, s = { congU: 0, septU: 0, fibSin: 0.5, act: 0, fibPre: 0, fibPost: 0 };
  const off = plateInput(G, [], 0.1, s, 'dark'), on = plateInput(G, [], 0.1, s, 'dark', true);
  assert.deepEqual(on.rgb, { ...off.rgb, ...triPlateRgb(true) });
  assert.deepEqual(plateInput(G, [], 0.1, s, 'dark', false).rgb, off.rgb);
});

test('both shaders carry the lens uniforms, declared, and the plate keeps the collagen under the cells\' cover and the vessels', () => {
  for (const u of ['uTri', 'uTriLoose', 'uTriBase', 'uTriDense', 'uTriRef', 'uTriCyto3', 'uTriCyto1']) assert.match(LOBULE_PLATE_FS, new RegExp(`uniform \\w+ ${u};`), u);
  for (const u of ['uTriK', 'uDisse', 'uInkDL']) assert.match(CELLS_FS, new RegExp(`uniform \\w+ ${u};`), u);
});

test('the switch: a Layers row, off by default, a layer a slide owns (off on a slide that does not name it)', () => {
  assert.equal(FIGURE_DEFAULTS.trichrome, false);
  assert.ok((LAYER_SWITCHES as readonly string[]).includes('trichrome') && (LAYER_KEYS as readonly string[]).includes('trichrome'));
  assert.ok(UI.menus.stain.some((r) => r.label === 'Trichrome'));
  assert.equal(layersWant({ lymph: true, zones: false, bile: true, trichrome: true, reticulin: false, hne: false }, {}).trichrome, false);
  assert.equal(layersWant({ lymph: true, zones: false, bile: true, trichrome: false, reticulin: false, hne: false }, { layers: ['trichrome'] }).trichrome, true);
  assert.equal(layersWant({ lymph: true, zones: false, bile: true, trichrome: false, reticulin: false, hne: false }, {}).trichrome, false);
});

// ---- the neighbouring lobules, blurred behind the one in focus, wear the same stain (Mohammad, 30 Nov 2026, 9:33 PM ET) ----
import { fieldKey, paintFieldTile, LOBULE_FIELD_FS } from '../src/scene/lobule/field.ts';
import { hexOf } from '../src/scene/lobule/lz-colours.ts';

function colourLog(): { ctx: unknown; seen: Set<string> } {
  const seen = new Set<string>();
  const grad = () => ({ addColorStop: (_o: number, c: string) => { seen.add(String(c).toUpperCase()); } });
  const store: Record<string, unknown> = { canvas: { width: 64, height: 64 }, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) };
  const ctx = new Proxy(store, {
    get: (t, p: string) => (p in t ? t[p] : p.startsWith('create') ? grad : () => undefined),
    set: (t, p: string, v) => { if ((p === 'fillStyle' || p === 'strokeStyle') && typeof v === 'string') seen.add(v.toUpperCase()); t[p] = v; return true; },
  });
  return { ctx, seen };
}

test('the neighbours\' tile is painted in the stain only with the lens on, and has a key of its own', () => {
  const fs = { su: 0.5, pre: 0.5, post: 0.5, sin: 0.5, cong: 0 };
  assert.notEqual(fieldKey(fs, 'dark', true), fieldKey(fs, 'dark')); assert.equal(fieldKey(fs, 'dark', false), fieldKey(fs, 'dark'));
  for (const look of ['dark', 'light'] as const) {
    const T = triPalette(look === 'dark');
    const on = colourLog(); paintFieldTile(look, fs, (w, h) => ({ width: w, height: h, getContext: () => on.ctx }) as unknown as HTMLCanvasElement, undefined, true);
    const off = colourLog(); paintFieldTile(look, fs, (w, h) => ({ width: w, height: h, getContext: () => off.ctx }) as unknown as HTMLCanvasElement);
    assert.ok(on.seen.has(hexOf(T.cyto1)) && on.seen.has(hexOf(T.disse)), 'its plates pink, its gaps and borders Disse pale pink');
    assert.ok(!on.seen.has(hexOf(T.loose)), 'the loose-collagen blue is never the ground');
    assert.ok(!off.seen.has(hexOf(T.cyto1)), 'untouched with the lens off');
  }
  for (const u of ['uTri', 'uXf', 'tileB']) assert.match(LOBULE_FIELD_FS, new RegExp(`uniform \\w+ ${u};`), u);
});

// ---- Mohammad 2 Dec: Trichrome, Healthy, "the background lobules' interportal venules and central veins are highlighting blue. They shouldn't." ----
// The rule, for every stain and look: with no scar (all five state values at their healthy rest) the neighbours' tile paints no collagen colour. Blue is the collagen's colour under the Trichrome and
// belongs to the fibrous bands, tracts and cuffs only, which are drawn only with scar; the ground (plate centres, sinusoid strokes, border bands) was the loose-collagen blue and lit every central vein and border.
test('a healthy tile paints no blue under any stain: collagen blue is only for scar', () => {
  const healthy = { su: 0, pre: 0, post: 0, sin: 0, cong: 0 };
  for (const look of ['dark', 'light'] as const) for (const kind of [true, 'trichrome', 'hne', 'reticulin'] as const) {
    const log = colourLog();
    paintFieldTile(look, healthy, (w, h) => ({ width: w, height: h, getContext: () => log.ctx }) as unknown as HTMLCanvasElement, undefined, kind);
    assert.ok(log.seen.size > 0, `${look} ${kind}: something was painted`);
    for (const c of log.seen) {
      const m = /^#([0-9A-F]{2})([0-9A-F]{2})([0-9A-F]{2})$/.exec(c);
      if (!m) continue;
      const [r, , b] = [parseInt(m[1]!, 16), 0, parseInt(m[3]!, 16)];
      assert.ok(b <= r, `${look} ${kind}: ${c} is bluer than it is red in a tile with no scar`);
    }
  }
});

// ---- Mohammad 30 Nov 9:44 PM ET: "the one we're looking at just SNAPS into trichrome; make everything fade at same rate into and out of trichrome" ----
import { TRI_EASE_MS, triEase } from '../src/scene/lobule/trichrome.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';

test('every part the stain touches eases on the one clock, in and out, at the neighbours\' rate', () => {
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.setVisible(true); l3.buildForTest('dark');
  const marks = (l3 as unknown as { marksMat: { uniforms: Record<string, { value: number }> } }).marksMat.uniforms;
  const cells = (l3.hep as unknown as { mat: { uniforms: Record<string, { value: number }> } }).mat.uniforms;
  const field = (flat.field as unknown as { mat: { uniforms: Record<string, { value: number }> } }).mat.uniforms;
  const real = performance.now.bind(performance); let fake = real(), t = 1000;
  // (the page clock reads performance.now: it stands still inside a frame and moves 50 ms between frames)
  const frame = () => { t += 50; fake += 50; flat.update(t); l3.update(true, 0, t, 1, false); };
  performance.now = () => fake;
  try {
    frame();
    const run = (on: boolean) => {
      flat.setLayers({ trichrome: on });
      const seen: number[][] = [];
      for (let i = 0; i < 20; i++) { frame(); seen.push([marks.uTri!.value, cells.uTriK!.value, field.uTri!.value]); }
      return seen;
    };
    for (const on of [true, false]) {
      const seen = run(on), end = on ? 1 : 0;
      for (const [i, row] of seen.entries()) assert.ok(row.every((v) => v === row[0]), `frame ${i}: the plate, the cells and the neighbours read one value ${row}`);
      const mid = seen.map((r) => r[0]!).filter((v) => v > 0.02 && v < 0.98);
      assert.ok(mid.length >= Math.floor(TRI_EASE_MS / 50) - 2, `${on ? 'in' : 'out'}: eased over frames, not a snap (${mid.length} frames between)`);
      assert.equal(seen[seen.length - 1]![0], end);
      // the rate: the value is triEase of a linear ramp over TRI_EASE_MS (the pill highlight's 240 ms: about 5 frames of 50 ms)
      // (the first frame that has moved is one frame's step in: three frames after it is 150 ms of the ramp)
      const k = on ? seen.findIndex((r) => r[0]! > 0) : seen.findIndex((r) => r[0]! < 1);
      assert.ok(Math.abs(seen[k + 2]![0]! - triEase(on ? (3 * 50) / TRI_EASE_MS : 1 - (3 * 50) / TRI_EASE_MS)) < 0.12, `${on ? 'in' : 'out'}: at the rate of TRI_EASE_MS`);
    }
  } finally { performance.now = real; }
});
