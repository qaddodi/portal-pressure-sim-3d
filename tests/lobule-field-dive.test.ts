// The Anatomy to Lobule dive (Mohammad, 20 Nov 2026): inside the liver, hex lobules tile the whole screen from afar; the blurred neighbours resolve; then the lobule in focus fades in until the
// landing, and the reverse on the way out. The field's breadth is a function of the camera's distance against the lobule's framing, so the way in and out are one picture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIELD_HALF, LOBULE_FIELD_FS, fieldWide } from '../src/scene/lobule/field.ts';
import { DIVE_OUT } from '../src/scene/scene.ts';
import { LOBULE_SCALE } from '../src/scene/lobule/frames.ts';
import { LOBULE_R } from '../src/scene/lobule/shots.ts';
import { sceneSource } from './helpers/scene-source.ts';

test('the field reaches every edge from afar and narrows onto the lobule as the camera lands, monotonically, the same both ways', () => {
  const rest = 0.01;
  assert.equal(fieldWide(rest, rest), 0, 'at the lobule\'s framing: the original\'s own fade into the page');
  assert.equal(fieldWide(rest * 0.5, rest), 0, 'zoomed in: the same');
  assert.equal(fieldWide(rest * 10, rest), 1, 'from afar: lobules to every edge');
  assert.equal(fieldWide(Infinity, rest), 0, 'outside a dive: nothing');
  let prev = -1;
  for (let k = 1; k <= 4; k += 0.05) { const w = fieldWide(rest * k, rest); assert.ok(w >= prev - 1e-12, 'never jumps back'); prev = w; }
  assert.ok(fieldWide(rest * 1.2, rest) < 0.05 && fieldWide(rest * 1.2, rest) > 0, 'eases in, no step at the start');
});

test('the field is big enough to cover the screen from where the body begins to dissolve, and covers it whole (no fade, no small-lobule cut) while wide', () => {
  // the visible half height at DIVE_OUT (a 45 degree lens at most): the field's half side must reach past it, with the widest screen's aspect
  const halfH = DIVE_OUT * Math.tan((45 / 2) * Math.PI / 180), worldHalf = FIELD_HALF * LOBULE_R * LOBULE_SCALE;
  assert.ok(worldHalf > halfH * 2.2, `field ${worldHalf.toFixed(3)} against the screen's ${(halfH * 2.2).toFixed(3)}`);
  assert.match(LOBULE_FIELD_FS, /float a = mix\(\(1\.0 - fadeAt\(d, r0, r1\)\) \* smoothstep\(0\.05, 0\.25, rd\), 1\.0, wide\) \* ready;/);
});

test('the scene drives the field\'s breadth from the camera\'s distance, and the 3D lobule\'s detail comes in as the field narrows onto it', () => {
  const scene = sceneSource();
  assert.match(scene, /this\.lobule\.field\.setWide\(Math\.max\(fieldWide\(d, this\.lobuleRest\(\)\), lock\)\)/);
  const l3 = readFileSync(new URL('../src/scene/micro3d/lobule3d.ts', import.meta.url), 'utf8');
  assert.match(l3, /const come = lobuleStays\(f\.field\.wideNow, body, f\.field\.sharpShown\);/);
});

// ---- the wide field of NRH (docs/approved/nrh-field.md): nodules round the open tracts, no septa, a fixed seed; sharp where the camera locks on the frame ----
import { fieldKey, fieldQuantizer, paintFieldTile, FIELD_SHARP_R } from '../src/scene/lobule/field.ts';
import { fieldLattice, canon, noduleCells, paintNrhField, nrhPaintOf } from '../src/scene/lobule/field-nrh.ts';

const whole = { septU: 0, fibPre: 0, fibPost: 0, fibSin: 0, congU: 0 };
test('NRH field: the state carries nodules only without septa, the key tells them apart, and every other state keeps its key', () => {
  const q = fieldQuantizer();
  assert.equal(q({ ...whole, nrhU: 1 }).nrh, 1);
  const both = fieldQuantizer()({ ...whole, nrhU: 0.5, septU: 0.5 });
  assert.ok(both.nrh && both.su > 0, 'a patient with both keeps the nodules and the scar: the same nodules, scar in the band');
  const a = fieldKey(fieldQuantizer()(whole), 'light'), b = fieldKey(fieldQuantizer()({ ...whole, nrhU: 1 }), 'light');
  assert.notEqual(a, b);
  assert.equal(a, 'light|0,0,0,0,0', 'the keys of the states that existed are unchanged');
});

function fakeCtx(w: number, h: number): { ctx: CanvasRenderingContext2D; pixels: () => Uint8ClampedArray } {
  let out: Uint8ClampedArray = new Uint8ClampedArray(0);
  const store: Record<string, unknown> = {
    createImageData: (cw: number, ch: number) => ({ data: new Uint8ClampedArray(cw * ch * 4), width: cw, height: ch }),
    putImageData: (img: { data: Uint8ClampedArray }) => { out = img.data; },
    createRadialGradient: () => ({ addColorStop: () => undefined }), createLinearGradient: () => ({ addColorStop: () => undefined }), canvas: { width: w, height: h },
  };
  const ctx = new Proxy(store, { get: (t, p: string) => (p in t ? t[p] : () => undefined), set: () => true }) as unknown as CanvasRenderingContext2D;
  return { ctx, pixels: () => out };
}

// (a recording context: every call and every colour set, as one line each)
function recCtx(): { ctx: CanvasRenderingContext2D; log: string[] } {
  const log: string[] = [], store: Record<string, unknown> = { createRadialGradient: () => ({ addColorStop: () => undefined }), createLinearGradient: () => ({ addColorStop: () => undefined }) };
  const ctx = new Proxy(store, {
    get: (t, p: string) => (p in t ? t[p] : (...a: unknown[]) => { log.push(`${p}(${a.map((v) => (typeof v === 'number' ? v.toFixed(2) : String(v))).join(',')})`); }),
    set: (t, p: string, v) => { t[p] = v; log.push(`${p}=${String(v)}`); return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, log };
}

test('NRH field: pale nodules stand in a darker band, the same picture every time, and the scar grows in the band while the nodules stay where they are', () => {
  const R = 40, tw = 6 * R, th = Math.round(2 * Math.sqrt(3) * R), { open, shut, centres } = fieldLattice(R), cells = noduleCells(R);
  assert.ok(open.length > 0 && shut.length > 0 && centres.length >= 8 && cells.length === open.length);
  const paint = nrhPaintOf('light', 'trichrome'), a = recCtx(), b = recCtx(), s = recCtx();
  paintNrhField(a.ctx, tw, th, R, paint, 1); paintNrhField(b.ctx, tw, th, R, paint, 1); paintNrhField(s.ctx, tw, th, R, paint, 1, 1);
  assert.ok(a.log.length > 100, 'it draws');
  assert.deepEqual(a.log, b.log, 'a fixed seed: the same picture every time');
  assert.notDeepEqual(a.log, s.log, 'scar changes the picture');
  const outlines = (log: string[]) => new Set(log.filter((l) => l.startsWith('quadraticCurveTo')));
  const without = outlines(a.log), withScar = outlines(s.log);
  assert.ok(without.size > 20 && [...without].every((l) => withScar.has(l)), 'every nodule outline is where it was when the scar grows');
});

test('NRH field: the tile is painted for a stain and look, and the sharp tile is not blurred and is twice the quiet one', () => {
  assert.equal(FIELD_SHARP_R, 2 * 160);
  for (const kind of [null, 'hne', 'trichrome', 'reticulin'] as const) for (const look of ['light', 'dark'] as const) {
    const p = nrhPaintOf(look, kind);
    for (const c of [p.cellPale, p.cellDark, p.gap, p.line, p.nucleus, p.collagen, p.cv, p.pv, p.art, p.duct]) assert.ok(c.every((v) => v >= 0 && v <= 1), `${look} ${kind}`);
    assert.equal(p.silver, kind === 'reticulin');
  }
  // (the page's tile for a state with nodules: painted whole at the sharp radius, and not blurred when sharp)
  const sizes: number[] = [];
  const mk = (w: number, h: number) => {
    sizes.push(w);
    const f = fakeCtx(w, h), ctx = new Proxy(f.ctx as unknown as Record<string, unknown>, { get: (t, p: string) => (p === 'getImageData' ? () => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : t[p]) });
    return { width: w, height: h, getContext: () => ctx } as unknown as HTMLCanvasElement;
  };
  const st = { su: 0, pre: 0, post: 0, sin: 0, cong: 0, nrh: 1 };
  assert.ok(paintFieldTile('light', st, mk, 40, 'reticulin', true).pixels, 'sharp tile read back');
  assert.equal(sizes[0], 240, 'six radii wide');
});

test('NRH field: nodules differ in size from a fixed seed and the seed repeats with the tile, so no seam shows at its edge', () => {
  const R = 40, { open } = fieldLattice(R), TH = 2 * Math.sqrt(3) * R, cells = noduleCells(R);
  const area = (p: readonly (readonly [number, number])[]) => Math.abs(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]!; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  assert.ok(new Set(cells.filter((c) => c.body.length > 2).map((c) => Math.round(area(c.body) / 20))).size > 2, 'nodules of different sizes');
  for (const [x, y] of open) assert.equal(canon(R, x + 6 * R, y), canon(R, x, y)), assert.equal(canon(R, x, y + TH), canon(R, x, y));
});

test('under the wide field frame the dissolved lobule is neither drawn nor stepped, and a drifting patient keeps no frame awake (19 Dec: 550k invisible triangles at 15 to 30 frames a second)', async () => {
  const { createShared } = await import('../src/scene/materials/cel.ts');
  const { LobuleView } = await import('../src/scene/lobule/view.ts');
  const { Lobule3D } = await import('../src/scene/micro3d/lobule3d.ts');
  const model = (o: object = {}) => ({
    zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85, 0.85, 0.75], P1: 11, P2: 8, P3: 5, P4: 4, flow: 1, portal: 1, art: 1,
    rev: { pre: false, sin: false, post: false }, lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0,
    septU: 0, act: 0, ...o,
  }) as never;
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.snapModel(model()); flat.setVisible(true);
  l3.buildForTest('light');
  while (!l3.primeCells());
  flat.update(1000); l3.update(true, 0, 1000, 1, true);
  const a = l3 as unknown as { plates: unknown; group: { visible: boolean } };
  a.plates = { available: false, ask: () => undefined, dispose() {} };
  const realNow = performance.now.bind(performance); let fake = realNow();
  performance.now = () => fake;
  let t = 1000;
  const run = (n: number) => { let moved = false; for (let i = 0; i < n; i++) { t += 16; fake += 16; moved = flat.update(t); moved = l3.update(true, 0, t, 1, false); } return moved; };
  try {
    run(20);
    assert.equal(a.group.visible, true, 'the lobule is drawn when it is the view');
    // (the camera's lock on the wide frame with its sharp tile in: the field's own uniform, as laySharp and step leave it)
    const field = flat.field as unknown as { sharpReady: number; setSharp(k: number): void };
    field.sharpReady = 1; field.setSharp(1);
    run(3);
    assert.equal(a.group.visible, false, 'the dissolved lobule is not drawn: none of its triangles reach the GPU');
    flat.setModel(model({ flow: 1.05, weep: 0.3 } as object));   // (an engine frame moves the patient a hair: one frame, and the eases land with it)
    run(2);
    assert.equal(run(30), false, 'the patient\'s drift has landed and the flow marks ask for no frame');
    // (a stain asked while the lobule is dissolved still reaches the field: a Next from Reticulin to Trichrome left the tile on Reticulin, 19 Dec)
    flat.setLayers({ trichrome: true });
    run(5);
    assert.equal((flat as unknown as { stainShown: string | null }).stainShown, 'trichrome', 'the field is told the stain');
    field.setSharp(0);
    run(2);
    assert.equal(a.group.visible, true, 'leaving the frame, the lobule is drawn again');
  } finally { performance.now = realNow; }
});
