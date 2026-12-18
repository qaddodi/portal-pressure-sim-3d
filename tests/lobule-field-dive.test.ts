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
  assert.equal(fieldWide(rest, rest), 0, 'at the lobule\'s framing: 2D\'s own fade into the page');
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
import { fieldLattice, canon, nrhShareAt, paintNrhField, nrhPaintOf } from '../src/scene/lobule/field-nrh.ts';

const whole = { septU: 0, fibPre: 0, fibPost: 0, fibSin: 0, congU: 0 };
test('NRH field: the state carries nodules only without septa, the key tells them apart, and every other state keeps its key', () => {
  const q = fieldQuantizer();
  assert.equal(q({ ...whole, nrhU: 1 }).nrh, 1);
  assert.equal(fieldQuantizer()({ ...whole, nrhU: 0.5, septU: 0.5 }).nrh, undefined, 'a patient with both is the cirrhosis picture');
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

test('NRH field: broad pale plates stand round the open tracts and dark compressed ones between, the same bytes every time, nothing but the tract carries collagen', () => {
  const R = 40, tw = 6 * R, th = Math.round(2 * Math.sqrt(3) * R), { open, shut, centres } = fieldLattice(R);
  assert.ok(open.length > 0 && shut.length > 0 && centres.length >= 8);
  assert.equal(nrhShareAt(open, R, open[0]![0], open[0]![1]), 1, 'a nodule at an open tract');
  assert.equal(nrhShareAt(open, R, shut[0]![0], shut[0]![1]) < 0.5, true, 'compressed plates at a shut one');
  const paint = nrhPaintOf('light', 'reticulin'), a = fakeCtx(tw, th), b = fakeCtx(tw, th);
  paintNrhField(a.ctx, tw, th, R, paint, 1); paintNrhField(b.ctx, tw, th, R, paint, 1);
  assert.deepEqual(Array.from(a.pixels()), Array.from(b.pixels()), 'a fixed seed: the same picture every time');
  let nodule = 0, between = 0, n = 0, m = 0;
  for (let y = 0; y < th; y += 3) for (let x = 0; x < tw; x += 3) {
    const sh = nrhShareAt(open, R, x, y), o = (y * tw + x) * 4, v = a.pixels()[o]! + a.pixels()[o + 1]! + a.pixels()[o + 2]!;
    if (sh > 0.95) { nodule += v; n++; } else if (sh < 0.05) { between += v; m++; }
  }
  assert.ok(n > 0 && m > 0, 'both kinds of place were read');
  assert.ok(nodule / n > between / m, 'a nodule is paler than the band between nodules');
  assert.ok(Array.from(a.pixels()).every((v) => Number.isFinite(v)));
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
  const R = 40, { open, nodes } = fieldLattice(R), TH = 2 * Math.sqrt(3) * R;
  assert.ok(new Set(nodes.map((n) => n.rr.toFixed(2))).size > 2, 'nodules of different sizes');
  for (const [x, y] of open) assert.equal(canon(R, x + 6 * R, y), canon(R, x, y)), assert.equal(canon(R, x, y + TH), canon(R, x, y));
});
