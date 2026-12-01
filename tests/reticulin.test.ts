// The Reticulin (silver) stain (docs/approved/reticulin.md, Mohammad picked mock 2 "Light pink", 1 Dec 2026): its hexes, one stain at a time, off by default and slide owned,
// the cells' borders gone under it, the shaders declare what they read, and a switch from one stain to the other passes through none on the one clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RET_HEX, retPalette, retPlateRgb } from '../src/scene/lobule/trichrome.ts';
import { stepStainState, stainGoal, stainSuffix, type StainKind } from '../src/scene/lobule/trichrome.ts';
import { cellColours, CELLS_FS } from '../src/scene/lobule/hepatocytes.ts';
import { LOBULE_PLATE_FS, plateInput, plateShape } from '../src/scene/lobule/plate.ts';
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
    collY: '#D8BC86', collM: '#B08A52', collD: '#7A5A34', collFloor: '#C2A578', fieldGap: '#7A5C66',
  });
  assert.equal(hexOf(retPalette().cyto1), RET_HEX.cyto1);
});

test('one stain at a time: the goal, the plate suffix, and the step from one to the other through none, waiting for its strands', () => {
  assert.equal(stainGoal({ trichrome: true, reticulin: true }), 'reticulin');
  assert.equal(stainGoal({ trichrome: true }), 'trichrome');
  assert.equal(stainGoal({ trichrome: false, reticulin: false }), null);
  assert.deepEqual([stainSuffix('trichrome'), stainSuffix('reticulin'), stainSuffix(null)], ['t', 'r', '']);
  let s: { shown: StainKind | null; k: number } = { shown: 'trichrome', k: 1 };
  const seen: Array<StainKind | null> = [];
  let ready = false;
  for (let i = 0; i < 40; i++) { s = stepStainState(s.shown, s.k, 'reticulin', 0.1, () => ready); seen.push(s.shown); if (i === 20) ready = true; }
  assert.ok(seen.includes(null), 'passes through none');
  assert.equal(seen.lastIndexOf('trichrome') < seen.indexOf('reticulin'), true, 'never both');
  assert.equal(s.shown, 'reticulin'); assert.equal(s.k, 1);
  // it waits at 0 while its strands are not painted
  const w = stepStainState('reticulin', 0, 'reticulin', 0.1, () => false);
  assert.equal(w.k, 0);
});

test('the switch: a Layers row, off by default, slide owned, and the cells lose their borders and take the pink', () => {
  assert.equal(FIGURE_DEFAULTS.reticulin, false);
  assert.ok((LAYER_SWITCHES as readonly string[]).includes('reticulin') && (LAYER_KEYS as readonly string[]).includes('reticulin'));
  assert.ok(SLIDE_OWNED_LAYERS.includes('reticulin'));
  assert.ok(UI.menus.lobule.some((r) => r.label === 'Reticulin stain (silver)'));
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
