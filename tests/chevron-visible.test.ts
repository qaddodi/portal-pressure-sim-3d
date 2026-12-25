// At the DEFAULT FIT the flow marks are seen (Mohammad, 20 Nov, Dark, normal view: "no chevrons"). The root cause: the heads came in only on a tube from 5.8 CSS px of radius (12 px across); at the default fit the real network is 6 to 10 px across.
// This measures the on-screen size of the heads over the REAL network (its radii and courses) at the default fit of the Anatomy (the 'play' shot, kept whole in the room: iPhone 390 wide, a Mac window), and pins minimums.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPPED, courseOf } from '../src/scene/vessels/network.ts';
import { SHOTS } from '../src/scene/camera/shots.ts';
import { CHEV, CHEVRON_GLSL, chevAlphaJs, chevHalfWidthPx, chevSizeJs } from '../src/scene/blood/chevron-glsl.ts';
import { VESSEL_FS } from '../src/scene/vessels/shaders.ts';
import { LENS_SHARED } from '../src/scene/lenses/tokens.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { PALETTES, contrast } from '../src/scene/palette.ts';
import { celTubeBase } from '../src/scene/vessels/cel-ink.ts';
import { CEL_STYLE } from '../src/scene/cel-style.ts';
import { MICRO_FS } from '../src/scene/micro3d/cel3d.ts';

/** CSS px to a scene unit at the default fit: the shot's half extents kept whole in the window (the room solver's rule at a near-orthographic lens). The smaller rooms are the window less its chrome and cards. */
const fit = (w: number, h: number): number => Math.min(w / (2 * SHOTS.play.half[0]), h / (2 * SHOTS.play.half[1]));
const ROOMS: [string, number, number][] = [['iPhone 390 x 844', 390, 844], ['Mac 800 x 600', 800, 600], ['Mac 1440 x 900', 1440, 900], ['iPhone room 390 x 560', 390, 560], ['Mac pane room 800 x 520', 800, 520]];
/** The head's size in CSS px by the shader's own rule (vessels/shaders.ts chevOne). */
const headHw = chevHalfWidthPx;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const headShown = (R: number): number => smooth(CHEV.MIN_R_PX, CHEV.MIN_R_PX + 0.6, R);
const len = (pts: readonly (readonly number[])[]): number => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i]![0]! - pts[i - 1]![0]!, pts[i]![1]! - pts[i - 1]![1]!); return s; };
const hex = (c: readonly number[]) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v * 255))).toString(16).padStart(2, '0')).join('');
const h2 = (s: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as [number, number, number];
/** The head's tone on a vessel of ONE colour (the latch's first decision, lenses/chevron-ink.ts): near black on a lit tone lighter than 0.26 (linear luminance), cream on a darker one. */
const chevCore = (lit: readonly number[]): [number, number, number] => {
  const L = 0.2126 * lit[0]! ** 2.2 + 0.7152 * lit[1]! ** 2.2 + 0.0722 * lit[2]! ** 2.2;
  const dark = h2(LENS_SHARED.chevron), light = h2(LENS_SHARED.chevronLight);
  void lit; return L < 0.26 ? light : dark.map((v) => v * 0.5) as [number, number, number];
};

test('the heads follow the CHEV table: 85 percent of the lumen wide (8.4 px at least on a thin tube, never over 92 percent; his 22 Dec pick), 1.4 x as long as wide, sharp, centred, from a tube 3 px across', () => {
  assert.ok(CHEV.PITCH_PX === 130 && CHEV.MIN_R_PX <= 1.5, 'the pitch (b3058ef3 CHEV_PITCH = 130)');
  assert.ok(CHEV.SHARE === 0.85 && CHEV.SHARE_MAX === 0.92 && CHEV.MIN_W_PX === 8.4 && CHEV.LEN_OF_W >= 1.3 && CHEV.LEN_OF_W <= 1.5 && CHEV.EDGE_PX <= 0.7 && CHEV.RING_CSS <= 0.5 && CHEV.RING_MIN_DEV >= 1);
  assert.match(VESSEL_FS, new RegExp(`float Pt = ${CHEV.PITCH_PX}\\.0 \\* wpc;`));
  assert.match(VESSEL_FS, /smoothstep\(1\.5 \* wpc, 2\.1 \* wpc, R\)/);
  assert.match(VESSEL_FS, /float hw = chevHw\(R, wpc\) \* chevSize\(kp\), L = uChevHead\.w \* hw;/);
  assert.match(CHEVRON_GLSL, /float chevHw\(float R, float wpc\) \{ return min\(uChevHead\.x \* R, max\(uChevHead\.y \* R, uChevHead\.z \* wpc\)\); \}/);
  assert.match(CHEVRON_GLSL, /float L = uChevHead\.w \* hw, tip = 0\.55 \* L/);
  assert.match(CHEVRON_GLSL, /float c = 1\.0 - smoothstep\(-0\.35 \* px, 0\.35 \* px, d\);/, 'an edge ramp of 0.7 px');
  assert.match(CHEVRON_GLSL, /float rw = ring;/, 'a ring of the width chevRing gives, no halo');
  assert.match(VESSEL_FS, /chevInk\(cream, markDark, markLight\)/, 'the tone is the vessel\'s own latched ink');
  assert.match(VESSEL_FS, /chevCreamSoft\(celTubeBase\(mix\(col, la\.rgb, la\.a\)\)\)/, 'and where there is none it follows the tube as drawn (celTubeBase)');
  assert.match(MICRO_FS, /float hw = chevHw\(R, wpc\) \* chevSize\(kp\);/, 'the lobule\'s and the sinusoid\'s micro tubes take the same head');
  assert.match(MICRO_FS, /smoothstep\(1\.5 \* wpc, 2\.1 \* wpc, R\)/);
  for (const R of [1.6, 2, 2.5, 3, 3.3, 3.64, 4.5, 6, 12, 40]) {
    const w = 2 * headHw(R), lumen = 2 * R;
    assert.ok(w <= CHEV.SHARE_MAX * lumen + 1e-9, `R ${R}: ${w.toFixed(2)} px is ${(100 * w / lumen).toFixed(0)} percent of the lumen`);
    assert.ok(w >= Math.min(CHEV.MIN_W_PX, CHEV.SHARE_MAX * lumen) - 1e-9, `R ${R}: ${w.toFixed(2)} px wide`);
    if (R >= 4.95) assert.ok(Math.abs(w - CHEV.SHARE * lumen) < 1e-9, `R ${R}: 85 percent of the lumen`);
    assert.ok(lumen - w >= 0.08 * lumen - 1e-9, `R ${R}: clear blood both sides (at least 4 percent of the lumen each), never touching the ink`);
    const length = CHEV.LEN_OF_W * w;
    assert.ok(length / w >= 1.3 && length / w <= 1.5);
  }
  // the point: half angle atan(hw / L), L = 2.8 hw: 19.7 degrees, an apex of about 39 degrees
  assert.ok(Math.atan(1 / (2 * CHEV.LEN_OF_W)) * 360 / Math.PI < 45);
  assert.ok(headShown(1.4) === 0 && headShown(2.1) === 1, 'none only under 3 px across');
  // the lattice (chevKeep): the in-between heads are whole until f = 0.42 of an octave and gone from f = 0.58, so the heads on show stand 130 x 2^-f apart (down to 92 px) and twice that once the odd ones have left (up to 184 px): 0.7 to 1.4 pitches
  const lo = CHEV.PITCH_PX * Math.pow(2, -CHEV.LEAVE_AT), hi = CHEV.PITCH_PX * Math.pow(2, CHEV.LEAVE_AT);
  assert.ok(lo >= 0.7 * CHEV.PITCH_PX - 1e-9 && hi <= 1.42 * CHEV.PITCH_PX, `spacing ${lo.toFixed(0)} to ${hi.toFixed(0)} px (the pitch, 130)`);
});

test('at the default fit every labelled vessel 4.2 px across or more shows a head 85 percent of its lumen (8.4 px at least, 92 percent at most), over the real network', () => {
  for (const [name, w, h] of ROOMS) {
    const k = fit(w, h);
    const px = MAPPED.map((v) => ({ id: v.id, label: v.label, R: v.radius * k }));
    const carried = px.filter((x) => x.label && x.R >= 2.1);
    assert.ok(carried.length >= 10, `${name}: ${carried.length} labelled vessels 4.2 px across or more`);
    for (const x of carried) { assert.equal(headShown(x.R), 1, `${name} ${x.id}`); const wd = 2 * headHw(x.R); const max = 2 * CHEV.SHARE_MAX * x.R; assert.ok(wd <= max + 1e-9 && wd >= Math.min(CHEV.MIN_W_PX, max) - 1e-9, `${name} ${x.id}: head ${wd.toFixed(1)} px in ${(2 * x.R).toFixed(1)}`); }
    for (const x of px.filter((y) => headShown(y.R) < 1)) assert.ok(x.R < 2.1, `${name} ${x.id}: none only on tubes under 3 px across (R ${x.R.toFixed(2)})`);
    const thick = Math.max(...px.map((x) => x.R));
    assert.ok(thick <= 16, `${name}: widest R ${thick.toFixed(1)} px`);
  }
});

test('the head is 3:1 or more against the tube on the lit side and 2.5:1 or more on the shade side, in every look (cream below 0.26 of luminance, near black above; the dark ring adds the edge)', () => {
  for (const id of LOOK_IDS) {
    const p = PALETTES[id], dark = id === 'dark' || id === 'navy' || id === 'black';
    const colours = [p.tones.portal, p.tones.sys, ...(LENS_SHARED.origin as readonly string[])];
    for (const hx of colours) {
      const lit = celTubeBase(h2(hx), dark), core = chevCore(lit), shade = lit.map((x) => x * (1 - CEL_STYLE.SHADE));
      const c = contrast(hex(core), hex(lit)), cs = contrast(hex(core), hex(shade));
      assert.ok(c >= 3, `${id} ${hx}: head vs the lit tube ${c.toFixed(2)}:1`);
      assert.ok(cs >= 2.5, `${id} ${hx}: head vs the shade ${cs.toFixed(2)}:1`);
    }
  }
});

test('the chevron lattice\'s second octave is never translucent: a head leaves by shrinking and is fully inked until the last of its keep', () => {
  for (let k = 0; k <= 1.0001; k += 0.01) {
    const a = chevAlphaJs(Math.min(1, k)), sz = chevSizeJs(Math.min(1, k));
    assert.ok(a === 0 || a === 1 || k < CHEV.ALPHA_KEEP + 1e-9, `keep ${k.toFixed(2)}: alpha ${a.toFixed(2)} is a ghost`);
    assert.ok(sz >= CHEV.SIZE_MIN - 1e-9 && sz <= 1 + 1e-9);
  }
  assert.equal(chevAlphaJs(0), 0); assert.equal(chevAlphaJs(1), 1); assert.equal(chevSizeJs(1), 1); assert.equal(chevSizeJs(0), CHEV.SIZE_MIN);
});
