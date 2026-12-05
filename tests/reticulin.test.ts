// The Reticulin (silver) stain (docs/approved/reticulin.md, Mohammad picked mock 2 "Light pink", 1 Dec 2026): its hexes, one stain at a time, off by default and slide owned,
// the cells' borders gone under it, the shaders declare what they read, and a switch from one stain to the other passes through none on the one clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RET_HEX, retPalette, retPlateRgb } from '../src/scene/lobule/trichrome.ts';
import { stepStainState, stainGoal, stainSuffix, stainWeights, stainVessels, STAIN_KINDS, HNE_HEX, hnePalette, triEase, TRI_EASE_MS, type StainKind } from '../src/scene/lobule/trichrome.ts';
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
  assert.equal(stainGoal({ trichrome: true, reticulin: true, hne: false }), 'reticulin');
  assert.equal(stainGoal({ trichrome: true }), 'trichrome');
  assert.equal(stainGoal({ trichrome: false, reticulin: false, hne: false }), null);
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
  assert.deepEqual(stainWeights('trichrome', 'reticulin', 0.25), { hne: 0, trichrome: 0.75, reticulin: 0.25 });
  assert.deepEqual(stainWeights('hne', 'hne', 0.5), { hne: 1, trichrome: 0, reticulin: 0 });
});

test('the neighbouring lobules\' vessels wear what the lobule in focus wears under each stain: the live colours in Gross, the pale lumen under every stain (never the blue vein)', () => {
  const live = { cv: '#3366CC', pv: '#7744AA', art: '#CC3333', duct: '#33AA55' };
  assert.deepEqual(stainVessels(null, live), live);
  for (const k of STAIN_KINDS) assert.deepEqual(Object.values(stainVessels(k, live)), [RET_HEX.lumen, RET_HEX.lumen, RET_HEX.lumen, RET_HEX.lumen], k);
  // the tile itself: under any stain none of the look's live vessel colours is painted
  for (const look of ['dark', 'light'] as const) for (const kind of STAIN_KINDS) {
    const L = lookColours(look), fs = { su: 0.5, pre: 0.5, post: 0.5, sin: 0.5, cong: 0 };
    const seen = new Set<string>();
    const store: Record<string, unknown> = { canvas: { width: 64, height: 64 }, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) };
    const grad = () => ({ addColorStop: (_o: number, c: string) => { seen.add(String(c).toUpperCase()); } });
    const ctx = new Proxy(store, {
      get: (t, p: string) => (p in t ? t[p] : p.startsWith('create') ? grad : () => undefined),
      set: (t, p: string, v) => { if ((p === 'fillStyle' || p === 'strokeStyle') && typeof v === 'string') seen.add(v.toUpperCase()); t[p] = v; return true; },
    });
    paintFieldTile(look, fs, (w, h) => ({ width: w, height: h, getContext: () => ctx }) as unknown as HTMLCanvasElement, undefined, kind);
    for (const n of ['--vein-systemic', '--vein-portal']) assert.ok(!seen.has(L.text(n).toUpperCase()), `${look} ${kind}: ${n} ${L.text(n)} painted under the stain`);
  }
});

test('the stain is one pick, Gross, H&E, Trichrome or Reticulin, kept in the three switches (one on at most)', () => {
  assert.equal(stainOfFigure({ trichrome: false, reticulin: false, hne: false }), 'gross');
  assert.equal(stainOfFigure({ trichrome: false, reticulin: false, hne: true }), 'hne');
  assert.deepEqual(UI.menus.stain.map((r) => r.label), ['Gross', 'H&E', 'Trichrome', 'Reticulin']);
  assert.equal(FIGURE_DEFAULTS.hne, false);
  assert.ok(SLIDE_OWNED_LAYERS.includes('hne'));
  assert.equal(stainOfFigure({ trichrome: true, reticulin: false, hne: false }), 'trichrome');
  assert.equal(stainOfFigure({ trichrome: false, reticulin: true, hne: false }), 'reticulin');
});

test('the nodule rim: under silver only, a black line along both edges of each main septum, laid with the septum\'s last strand', () => {
  assert.ok(NOD_RIM_U > 0.8 && NOD_RIM_U < 1 && NOD_RIM_ALPHA >= 0.85);
  for (const stain of ['trichrome', 'reticulin'] as const) {
    const seen = new Set<string>(), ctx = new Proxy({} as Record<string, unknown>, {
      get: (t, p: string) => (p in t ? t[p] : () => undefined),
      set: (t, p: string, v) => { if (p === 'fillStyle' && typeof v === 'string') seen.add(v); t[p] = v; return true; },
    });
    const B = PLATE_BOX * PLATE_S, n = 512;
    // (the rim's ribbons are the painter's own still, asked for here: the page draws them from their centre lines, strand-lines.ts, and the raster is made without them)
    paintStrands(ctx as never, n, n / (2 * B), B, plateShape(buildLobule()), DISC_R.cv * PLATE_S, true, stain, undefined, true);
    const black = `rgb(${RET_HEX.fibre.slice(1).match(/../g)!.map((h) => parseInt(h, 16)).join(',')})`;
    assert.equal([...seen].some((c) => c.replace(/\s/g, '') === black), stain === 'reticulin', stain);
    const bare = new Set<string>(), ctx2 = new Proxy({} as Record<string, unknown>, {
      get: (t, p: string) => (p in t ? t[p] : () => undefined),
      set: (t, p: string, v) => { if (p === 'fillStyle' && typeof v === 'string') bare.add(v); t[p] = v; return true; },
    });
    paintStrands(ctx2 as never, n, n / (2 * B), B, plateShape(buildLobule()), DISC_R.cv * PLATE_S, true, stain);
    assert.equal([...bare].some((c) => c.replace(/\s/g, '') === black), false, `${stain}: no raster of the thin lines`);
  }
});

test('the switch: a Layers row, off by default, slide owned, and the cells lose their borders and take the pink', () => {
  assert.equal(FIGURE_DEFAULTS.reticulin, false);
  assert.ok((LAYER_SWITCHES as readonly string[]).includes('reticulin') && (LAYER_KEYS as readonly string[]).includes('reticulin'));
  assert.ok(SLIDE_OWNED_LAYERS.includes('reticulin'));
  const base = { lymph: true, zones: false, bile: true, trichrome: false };
  assert.equal(layersWant({ ...base, reticulin: true, hne: false }, {}).reticulin, false);
  assert.equal(layersWant({ ...base, reticulin: false, hne: false }, { layers: ['reticulin'] }).reticulin, true);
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
  for (const u of ['uRet', 'uRetCh', 'uRetLumen', 'uRetCyto', 'uRetFibre', 'uRetW', 'uRetLine']) assert.match(MICRO_FS, new RegExp(`uniform \\w+ ${u};`), u);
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
  const ret = (l3 as unknown as { retU: { uRet: { value: number }; uRetLine: { value: number } } }).retU;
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
      assert.equal(marks.uStainRet!.value, share, to); assert.equal(ret.uRet.value, 1, `${to}: the vessels are pale under every stain`); assert.equal(ret.uRetLine.value, share, `${to}: the black line is the Reticulin's alone`); assert.equal(cells.uMemT!.value, 1 - share, `${to}: the cells`);
    }
  } finally { performance.now = real; }
});

// ---- every pair of stains, Gross included, crosses smoothly in the lobule and its neighbours (Mohammad, 1 Dec 4:11 PM: "going from trichrome to H&E the background lobules are not
//      transitioning gracefully") ----
import { NeighbourField } from '../src/scene/lobule/field.ts';
import { budgets } from './budgets.ts';

const fakeCanvas = (w: number, h: number): HTMLCanvasElement => {
  const store: Record<string, unknown> = { canvas: { width: w, height: h }, getImageData: (_x: number, _y: number, W: number, H: number) => ({ data: new Uint8ClampedArray(W * H * 4), width: W, height: H }) };
  const ctx = new Proxy(store, { get: (o, p: string) => (p in o ? o[p] : p.startsWith('create') ? () => ({ addColorStop: () => undefined }) : () => undefined) });
  return { width: w, height: h, getContext: () => ctx } as unknown as HTMLCanvasElement;
};
const PICKS: readonly (StainKind | null)[] = [null, ...STAIN_KINDS];
const name = (k: StainKind | null) => k ?? 'gross';

test('H&E: eosin pink cells and paler pink collagen, haematoxylin nuclei; the vessels are the pale lumen', () => {
  assert.deepEqual({ ...HNE_HEX }.cyto1, '#EFA3C0');
  const live = { cv: '#3366CC', pv: '#7744AA', art: '#CC3333', duct: '#33AA55' };
  assert.deepEqual(Object.values(stainVessels('hne', live)), [RET_HEX.lumen, RET_HEX.lumen, RET_HEX.lumen, RET_HEX.lumen]);
  for (const look of ['dark', 'light'] as const) assert.deepEqual(cellColours(look, 'hne').z1, hnePalette().cyto1);
  assert.equal(stainSuffix('hne'), 'h');
});

test('the neighbours\' tile crosses smoothly between every pair of picks: never a step of more than an eased frame, and it ends on the new pick\'s tile', () => {
  // (frames of 16 ms, a 60 Hz screen's: the stain crosses over the pill highlight's 240 ms, so a coarser frame is a coarser step, not a rougher curve)
  const dk = 16 / TRI_EASE_MS;
  const TILE_STEP_MAX = budgets(import.meta.url).TILE_STEP_MAX;
  for (const a of PICKS) for (const b of PICKS) {
    if (a === b) continue;
    const f = new NeighbourField(fakeCanvas), u = (f as unknown as { mat: { uniforms: Record<string, { value: unknown }> } }).mat.uniforms;
    const fs = { su: 0.5, pre: 0.5, post: 0.5, sin: 0.5, cong: 0 };
    // (as lobule3d.ts stepStain drives it: the amount by stepStainState, the weights by the plate's fade, which starts once the strands are painted; the tile for the goal at once)
    let s: { shown: StainKind | null; k: number } = { shown: a, k: a ? 1 : 0 }, strands: StainKind = a ?? 'trichrome', p = 0, crossing = false;
    f.want('dark', fs, a); f.setStain(a ? 1 : 0, stainWeights(strands, strands, 0));
    // (what the tile shows: each pick's share of the picture, the tile painted now and the one it crosses from, plus the stain's amount the shader reads)
    let kNow: StainKind | null = a, kPrev: StainKind | null = a, keyNow = f.currentKey;
    const show = () => {
      if (f.currentKey !== keyNow) { keyNow = f.currentKey; kPrev = kNow; kNow = b; }
      const xf = u.uXf!.value as number, v = PICKS.map((k) => (k === kNow ? 1 - xf : 0) + (k === kPrev ? xf : 0));
      return [...v, u.uTri!.value as number];
    };
    let last = show();
    for (let i = 0; i < 60; i++) {
      if (i === 5 && b && b !== strands && s.k === 0) strands = b;   // (from Gross: the strands are laid while nothing is shown)
      if (i === 5 && b && b !== strands && s.k > 0) crossing = true;   // (a stain on screen: the plate with the new strands starts its fade)
      if (crossing) { p = Math.min(1, p + dk); if (p >= 1) { crossing = false; strands = b!; p = 0; } }
      s = stepStainState(s.shown, s.k, b, dk, (k) => k === strands);
      const w = stainWeights(strands, crossing ? b! : strands, crossing ? triEase(p) : 0);
      f.want('dark', fs, b); f.setStain(triEase(s.k), w);
      const now = show();
      assert.ok(now.every((v, j) => Math.abs(v - last[j]!) <= TILE_STEP_MAX), `${name(a)} to ${name(b)}, frame ${i}: the tile jumped ${last} to ${now}`);
      last = now;
    }
    assert.equal(u.uXf!.value, 0, `${name(a)} to ${name(b)}: the old tile has gone`);
    assert.equal(u.uTri!.value, b ? 1 : 0);
    assert.equal(f.currentKey, fieldKey(fs, 'dark', b));
  }
});

test('in the figure, a stain going on or off moves the lobule and its neighbours together, every stain (the neighbours\' tile is the goal\'s from the first frame)', () => {
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.setVisible(true); l3.buildForTest('dark');
  const marks = (l3 as unknown as { marksMat: { uniforms: Record<string, { value: number }> } }).marksMat.uniforms;
  const field = (flat.field as unknown as { mat: { uniforms: Record<string, { value: number }> } }).mat.uniforms;
  const real = performance.now.bind(performance); let fake = real(), t = 1000;
  const frame = () => { t += 16; fake += 16; flat.update(t); l3.update(true, 0, t, 1, false); };
  const set = (k: StainKind | null) => { flat.setLayers({ hne: k === 'hne', trichrome: k === 'trichrome', reticulin: k === 'reticulin' }); };
  performance.now = () => fake;
  try {
    frame();
    for (const k of STAIN_KINDS) {
      for (const [from, to] of [[null, k], [k, null]] as const) {
        set(to);
        const key0 = flat.field.currentKey;
        frame(); frame();
        assert.notEqual(flat.field.currentKey, key0, `${name(from)} to ${name(to)}: the neighbours' tile is painted for the goal at once`);
        if (to) (l3 as unknown as { strandStain: string }).strandStain = to;   // (node has no worker: the strands are laid by hand, as with nothing shown they are laid at once)
        let lastF = field.uXf!.value, lastM = marks.uTri!.value;
        for (let i = 0; i < 40; i++) {
          frame();
          assert.ok(Math.abs(field.uXf!.value - lastF) <= 0.14 && Math.abs(marks.uTri!.value - lastM) <= 0.14, `${name(from)} to ${name(to)}, frame ${i}: a step`);
          assert.equal(field.uTri!.value, marks.uTri!.value, 'the lobule and its neighbours read one amount');
          lastF = field.uXf!.value; lastM = marks.uTri!.value;
        }
        assert.equal(marks.uTri!.value, to ? 1 : 0); assert.equal(field.uXf!.value, 0);
      }
    }
  } finally { performance.now = real; }
});
