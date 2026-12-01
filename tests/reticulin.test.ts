// The Reticulin (silver) stain (docs/approved/reticulin.md, Mohammad picked mock 2 "Light pink", 1 Dec 2026): its hexes, one stain at a time, off by default and slide owned,
// the cells' borders gone under it, the shaders declare what they read, and a switch from one stain to the other passes through none on the one clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RET_HEX, retPalette, retPlateRgb } from '../src/scene/lobule/trichrome.ts';
import { stepStainState, stainGoal, stainSuffix, retShare, stainVessels, type StainKind } from '../src/scene/lobule/trichrome.ts';
import { paintStrands, NOD_RIM_U, NOD_RIM_ALPHA } from '../src/scene/lobule/strands.ts';
import { lookColours } from '../src/scene/lobule/lz-colours.ts';
import { stainOfFigure } from '../src/ui/shell/figure-switch.ts';
import { cellColours, CELLS_FS } from '../src/scene/lobule/hepatocytes.ts';
import { LOBULE_PLATE_FS, plateInput, plateShape, PLATE_BOX, PLATE_S } from '../src/scene/lobule/plate.ts';
import { DISC_R } from '../src/scene/lobule/widths.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { LAYER_SWITCHES } from '../src/ui/shell/figure-switch.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { layersWant, LAYER_KEYS, SLIDE_OWNED_LAYERS } from '../src/ui/deck/procs-plan.ts';
import { fieldKey, paintFieldTile } from '../src/scene/lobule/field.ts';
import { hexOf } from '../src/scene/lobule/lz-colours.ts';
import { MICRO_FS } from '../src/scene/micro3d/cel3d.ts';

test('the hexes are mock 2\'s (Light pink), pinned', () => {
  assert.deepEqual({ ...RET_HEX }, {
    cyto1: '#EBB4C8', cyto3: '#E5A5BD', nucleus: '#DE9BB4', disse: '#F4D9E3', lumen: '#FAF0F3', fibre: '#14110F',
    collY: '#E2D5D4', collM: '#CBBAB8', collD: '#A69290', collFloor: '#D8CACA', fieldGap: '#7A5C66',
  });
  assert.equal(hexOf(retPalette().cyto1), RET_HEX.cyto1);
});

test('one stain at a time, and from one straight to the other: the amount stays, only the kind changes; it never passes through none', () => {
  assert.equal(stainGoal({ trichrome: true, reticulin: true }), 'reticulin');
  assert.equal(stainGoal({ trichrome: true }), 'trichrome');
  assert.equal(stainGoal({ trichrome: false, reticulin: false }), null);
  assert.deepEqual([stainSuffix('trichrome'), stainSuffix('reticulin'), stainSuffix(null)], ['t', 'r', '']);
  let s: { shown: StainKind | null; k: number } = { shown: 'trichrome', k: 1 };
  let ready = false;
  for (let i = 0; i < 40; i++) {
    s = stepStainState(s.shown, s.k, 'reticulin', 0.1, () => ready);
    assert.notEqual(s.shown, null, 'never back to H&E on the way'); assert.equal(s.k, 1, 'the stain stays on while the other comes in');
    if (i === 20) ready = true;
  }
  assert.equal(s.shown, 'reticulin');
  // from none, a stain waits at 0 until its strands are painted, then eases in; off eases out
  assert.equal(stepStainState(null, 0, 'reticulin', 0.1, () => false).k, 0);
  assert.equal(stepStainState('reticulin', 0, 'reticulin', 0.1, () => true).k, 0.1);
  assert.deepEqual(stepStainState('reticulin', 0.5, null, 0.1, () => true), { shown: 'reticulin', k: 0.4 });
  // what the screen shows crosses with the plate that brings the other stain's strands
  assert.deepEqual([retShare('trichrome', 'reticulin', 0), retShare('trichrome', 'reticulin', 0.25), retShare('reticulin', 'trichrome', 0.25), retShare('reticulin', 'reticulin', 0.5)], [0, 0.25, 0.75, 1]);
});

test('the neighbouring lobules\' vessels wear what the lobule in focus wears under each stain: live colours, or under silver the pale lumen (never the blue vein)', () => {
  const live = { cv: '#3366CC', pv: '#7744AA', art: '#CC3333', duct: '#33AA55' };
  assert.deepEqual(stainVessels(null, live), live);
  assert.deepEqual(stainVessels('trichrome', live), live);
  assert.deepEqual(Object.values(stainVessels('reticulin', live)), [RET_HEX.lumen, RET_HEX.lumen, RET_HEX.lumen, RET_HEX.lumen]);
  // the tile itself: under silver none of the look's live vessel colours is painted
  for (const look of ['dark', 'light'] as const) {
    const L = lookColours(look), fs = { su: 0.5, pre: 0.5, post: 0.5, sin: 0.5, cong: 0 };
    const seen = new Set<string>();
    const store: Record<string, unknown> = { canvas: { width: 64, height: 64 }, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) };
    const grad = () => ({ addColorStop: (_o: number, c: string) => { seen.add(String(c).toUpperCase()); } });
    const ctx = new Proxy(store, {
      get: (t, p: string) => (p in t ? t[p] : p.startsWith('create') ? grad : () => undefined),
      set: (t, p: string, v) => { if ((p === 'fillStyle' || p === 'strokeStyle') && typeof v === 'string') seen.add(v.toUpperCase()); t[p] = v; return true; },
    });
    paintFieldTile(look, fs, (w, h) => ({ width: w, height: h, getContext: () => ctx }) as unknown as HTMLCanvasElement, undefined, 'reticulin');
    for (const n of ['--vein-systemic', '--vein-portal']) assert.ok(!seen.has(L.text(n).toUpperCase()), `${look}: ${n} ${L.text(n)} painted under silver`);
  }
});

test('the stain is one pick, H&E, Trichrome or Reticulin, kept in the two switches (one on at most)', () => {
  assert.equal(stainOfFigure({ trichrome: false, reticulin: false }), 'he');
  assert.equal(stainOfFigure({ trichrome: true, reticulin: false }), 'trichrome');
  assert.equal(stainOfFigure({ trichrome: false, reticulin: true }), 'reticulin');
});

test('the nodule rim: under silver only, a black line along both edges of each main septum, laid with the septum\'s last strand', () => {
  assert.ok(NOD_RIM_U > 0.8 && NOD_RIM_U < 1 && NOD_RIM_ALPHA >= 0.85);
  for (const stain of ['trichrome', 'reticulin'] as const) {
    const seen = new Set<string>(), ctx = new Proxy({} as Record<string, unknown>, {
      get: (t, p: string) => (p in t ? t[p] : () => undefined),
      set: (t, p: string, v) => { if (p === 'fillStyle' && typeof v === 'string') seen.add(v); t[p] = v; return true; },
    });
    const B = PLATE_BOX * PLATE_S, n = 512;
    paintStrands(ctx as never, n, n / (2 * B), B, plateShape(buildLobule()), DISC_R.cv * PLATE_S, true, stain);
    const black = `rgb(${RET_HEX.fibre.slice(1).match(/../g)!.map((h) => parseInt(h, 16)).join(',')})`;
    assert.equal([...seen].some((c) => c.replace(/\s/g, '') === black), stain === 'reticulin', stain);
  }
});

test('the switch: a Layers row, off by default, slide owned, and the cells lose their borders and take the pink', () => {
  assert.equal(FIGURE_DEFAULTS.reticulin, false);
  assert.ok((LAYER_SWITCHES as readonly string[]).includes('reticulin') && (LAYER_KEYS as readonly string[]).includes('reticulin'));
  assert.ok(SLIDE_OWNED_LAYERS.includes('reticulin'));
  assert.deepEqual(UI.menus.stain.map((r) => r.label), ['H&E', 'Trichrome', 'Reticulin']);
  const base = { lymph: true, zones: false, bile: true, trichrome: false };
  assert.equal(layersWant({ ...base, reticulin: true }, {}).reticulin, false);
  assert.equal(layersWant({ ...base, reticulin: false }, { layers: ['reticulin'] }).reticulin, true);
  const R = retPalette();
  for (const look of ['dark', 'light'] as const) {
    const on = cellColours(look, 'reticulin');
    assert.deepEqual([on.z3, on.z1, on.disse], [R.cyto3, R.cyto1, R.disse]);
  }
  assert.match(CELLS_FS, /uniform float uMemT;/);
});

test('the tissue plate and the neighbours wear the silver only with it on, each with a key of its own', () => {
  const G = { ...plateShape(buildLobule()), cells: [] }, s = { congU: 0, septU: 0, fibSin: 0.5, act: 0, fibPre: 0, fibPost: 0 };
  const off = plateInput(G, [], 0.1, s, 'dark'), on = plateInput(G, [], 0.1, s, 'dark', 'reticulin');
  assert.deepEqual(on.rgb, { ...off.rgb, ...retPlateRgb() });
  assert.match(LOBULE_PLATE_FS, /uniform float uStainRet;/);
  const fs = { su: 0.5, pre: 0.5, post: 0.5, sin: 0.5, cong: 0 };
  assert.notEqual(fieldKey(fs, 'dark', 'reticulin'), fieldKey(fs, 'dark', 'trichrome'));
  assert.notEqual(fieldKey(fs, 'dark', 'reticulin'), fieldKey(fs, 'dark'));
  const seen = new Set<string>();
  const store: Record<string, unknown> = { canvas: { width: 64, height: 64 }, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) };
  const grad = () => ({ addColorStop: (_o: number, c: string) => { seen.add(String(c).toUpperCase()); } });
  const ctx = new Proxy(store, {
    get: (t, p: string) => (p in t ? t[p] : p.startsWith('create') ? grad : () => undefined),
    set: (t, p: string, v) => { if ((p === 'fillStyle' || p === 'strokeStyle') && typeof v === 'string') seen.add(v.toUpperCase()); t[p] = v; return true; },
  });
  paintFieldTile('dark', fs, (w, h) => ({ width: w, height: h, getContext: () => ctx }) as unknown as HTMLCanvasElement, undefined, 'reticulin');
  assert.ok(seen.has(RET_HEX.cyto1) && seen.has(RET_HEX.fieldGap), 'pink cords, dark sinusoid strokes');
});

test('the vessels\' shader declares the stain\'s uniforms', () => {
  for (const u of ['uRet', 'uRetCh', 'uRetLumen', 'uRetCyto', 'uRetFibre', 'uRetW']) assert.match(MICRO_FS, new RegExp(`uniform \\w+ ${u};`), u);
});

// ---- the figure itself: from the Trichrome straight to the Reticulin and back, the stain never leaves the screen (Mohammad, 1 Dec 3:55 PM) ----
import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';

test('a straight switch keeps the stain on every frame, and every part lands on the new stain', () => {
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.setVisible(true); l3.buildForTest('dark');
  const marks = (l3 as unknown as { marksMat: { uniforms: Record<string, { value: number }> } }).marksMat.uniforms;
  const cells = (l3.hep as unknown as { mat: { uniforms: Record<string, { value: number }> } }).mat.uniforms;
  const field = (flat.field as unknown as { mat: { uniforms: Record<string, { value: number }> } }).mat.uniforms;
  const ret = (l3 as unknown as { retU: { uRet: { value: number } } }).retU;
  const real = performance.now.bind(performance); let fake = real(), t = 1000;
  const frame = () => { t += 50; fake += 50; flat.update(t); l3.update(true, 0, t, 1, false); };
  performance.now = () => fake;
  try {
    frame();
    flat.setLayers({ trichrome: true });
    for (let i = 0; i < 30; i++) frame();
    assert.equal(marks.uTri!.value, 1); assert.equal(marks.uStainRet!.value, 0);
    for (const [to, share] of [['reticulin', 1], ['trichrome', 0]] as const) {
      flat.setLayers({ trichrome: to === 'trichrome', reticulin: to === 'reticulin' });
      // (node has no canvas and no worker: the strands in the new stain's colours are laid by hand where the plate would bring them; until then the old stain holds, fully on)
      for (let i = 0; i < 10; i++) { frame(); assert.equal(marks.uTri!.value, 1, `frame ${i} to ${to}: the stain stays on`); assert.equal(marks.uStainRet!.value, 1 - share, 'the old stain holds'); }
      (l3 as unknown as { strandStain: string }).strandStain = to;
      for (let i = 0; i < 20; i++) { frame(); assert.equal(marks.uTri!.value, 1, `frame ${i} to ${to}: the stain stays on`); assert.equal(field.uTri!.value, 1); assert.equal(cells.uTriK!.value, 1); }
      assert.equal(marks.uStainRet!.value, share, to); assert.equal(ret.uRet.value, share, `${to}: the vessels`); assert.equal(cells.uMemT!.value, 1 - share, `${to}: the cells`);
    }
  } finally { performance.now = real; }
});
