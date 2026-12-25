// @ts-check
import { clamp } from '../../kit/num.js';
export const WAVE_T0 = 8; // ms: the shear wave reaches the top of the measurement window about 8 ms after the push
// The depth the map shows (mm under the skin) and the M probe's measurement window inside it, 25 to 65 mm (Echosens; the XL probe reads
// 35 to 75 mm). The fitted line runs the window's 40 mm; fibroscan-gl.js carries the same numbers.
export const DEPTH0 = 20, DEPTH_SPAN = 50, WIN0 = 25, WIN1 = 65;
export const DASH = [2, 4];
export const DEPTH_TXT = ['30', '45 mm', '60'], TIME_TXT = ['0 ms', '20', '40', '60', '80'];
const rnd = (/** @type {number} */ seed) => { let x = seed >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };

/** Shear wave speed (m/s) from stiffness E (kPa): E = 3 ρ c², ρ about 1000 kg/m³. */
export const shearSpeed = (/** @type {number} */ kpa) => Math.sqrt((kpa * 1000) / 3000);

/** Smooth value noise on a coarse grid, bilinearly sampled. */
function noiseField(/** @type {number} */ w, /** @type {number} */ hh, /** @type {number} */ cell, /** @type {number} */ seed) {
  const r = rnd(seed), gw = Math.ceil(w / cell), gh = Math.ceil(hh / cell); // periodic: any coordinate wraps seamlessly
  // alloc-rare: made once, in fields()
  const g = Array.from({ length: gw * gh }, r);
  // alloc-rare: made once, in fields()
  return Object.assign((/** @type {number} */ x, /** @type {number} */ y) => {
    const fx = x / cell, fy = y / cell, fix = Math.floor(fx), fiy = Math.floor(fy);
    const tx = fx - fix, ty = fy - fiy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const ix = ((fix % gw) + gw) % gw, iy = ((fiy % gh) + gh) % gh, jx = (ix + 1) % gw, jy = (iy + 1) % gh;
    const a = g[iy * gw + ix], b = g[iy * gw + jx], c = g[jy * gw + ix], d = g[jy * gw + jx];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  // alloc-rare: made once, in fields()
  }, { grid: g, gw, gh, cell });   // (the grid itself, for the GPU's copy of this field: fibroscan-gl.js)
}

const NB = 104; // the noise fields are laid out on this grid; the map is sampled at any resolution from it
// (REDUCED_MQ: the pane reads Reduce Motion itself)
/** @typedef {ReturnType<typeof noiseField>} NoiseField */
/** @type {{ built: boolean, a1?: NoiseField, a2?: NoiseField, b1?: NoiseField, b2?: NoiseField, p1?: NoiseField, p2?: NoiseField }} */
const FIELDS = { built: false };
function fields() {
  if (FIELDS.built) return /** @type {Required<typeof FIELDS>} */ (FIELDS);
  const W = NB * 4, H = NB * 3;
  // alloc-rare: made once (FIELDS.built is set by this very call)
  Object.assign(FIELDS, { built: true,
    a1: noiseField(W, H, NB / 10, 11), a2: noiseField(W, H, NB / 10, 12),
    b1: noiseField(W, H, NB / 6, 23), b2: noiseField(W, H, NB / 6, 24),
    p1: noiseField(W, H, NB / 3, 37), p2: noiseField(W, H, NB / 3, 38) });
  return /** @type {Required<typeof FIELDS>} */ (FIELDS);
}

/** The elastogram for shear speed c (m/s) at time t (s), N × N RGBA pixels, worked out here: the GPU's map (fibroscan-gl.js, which
 *  draws it) is checked against it (tests/e2e/idle-steady.mjs). The speckle streams along the wave front and is mixed between fixed
 *  fields as it goes, so it evolves coherently: opaque every frame, no fades. Time 0-80 ms across, depth 20-70 mm down (the M
 *  probe's window, 25-65 mm, between the two dotted lines); the bands lie along the wave front, with one dominant dark band whose
 *  edge the fitted line follows. */
export function elastogramPixels(/** @type {number} */ N, /** @type {number} */ c, /** @type {number} */ t) {
  const d = new Uint8ClampedArray(N * N * 4);
  const F = fields(), th1 = t * 1.3, th2 = t * 1.9 + 1, th3 = t * 2.3 + 2;
  const c1 = Math.cos(th1), s1 = Math.sin(th1), c2 = Math.cos(th2), s2 = Math.sin(th2), c3 = Math.cos(th3), s3 = Math.sin(th3);
  const sc = NB / N, flowY = t * 22, flowX = t * 9; // the speckle streams along the front, so it reads as motion, not a dissolve
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const tMs = (x / N) * 80, depth = DEPTH0 + (y / N) * DEPTH_SPAN;
    const s = tMs - WAVE_T0 - (depth - WIN0) / c;
    const across = (s / 80) * NB * 1.6 + NB * 1.7 + flowX, along = y * sc * 0.65 + NB * 0.6 + flowY;
    const a = 0.5 + (F.a1(across, along) - 0.5) * c1 + (F.a2(across, along) - 0.5) * s1;
    const b = 0.5 + (F.b1(across * 1.4, along) - 0.5) * c2 + (F.b2(across * 1.4, along) - 0.5) * s2;
    const noise = a * 0.6 + b * 0.4;
    const u = clamp((s + 9) / 6, 0, 1), arrive = u * u * (3 - 2 * u); // smooth arrival of the wave: no hard step at the front
    // Look G (fibroscan-gl.js, line for line): one dark ragged band with the fitted line on its leading edge, and a faint echo behind it.
    const wob = 0.5 + (F.p1(NB * 0.3 + flowX, along) - 0.5) * c3 + (F.p2(NB * 0.3 + flowX, along) - 0.5) * s3;
    const hw = 4.6 * (0.8 + 0.4 * wob), dv = Math.abs(s - (0.3 + hw * 0.8) - (wob - 0.5) * 1.0 - (a - 0.5) * 1.8);
    const e = clamp((dv - hw * 0.45) / (hw * 0.55), 0, 1), vein = 1 - e * e * (3 - 2 * e);
    const d2 = (s - 19 - (a - 0.5) * 3) / 4.5, echo = Math.exp(-(d2 * d2)) * 0.4;
    const k = clamp(0.8 + (noise - 0.5) * (0.45 + 0.45 * arrive), 0, 1) ** 1.4 * (1 - 0.78 * vein) * (1 - 0.55 * echo);
    const i = (y * N + x) * 4;
    d[i] = 20 + 220 * k; d[i + 1] = 10 + 126 * k; d[i + 2] = 8 + 64 * k; d[i + 3] = 255;
  }
  return d;
}

/** For the checks: what the GPU's map is drawn from (its noise fields, their grid and the wave's start). */
export const elastogramInputs = () => ({ F: fields(), NB, t0: WAVE_T0 });
export const ORGAN = {
  liver: { key: 'lsm', aria: 'Simulated FibroScan elastography panel, liver, live', name: 'LIVER · 50 Hz', widest: '88.8', lo: [20, 10, 8], hi: [220, 126, 64],
    rows: [] },   // (the liver's cut-offs are the stiffness bar's, stiff-bar.js: Baveno VIII's rule of five and the platelet 150 line, from lsm-cuts.js)
  spleen: { key: 'ssm', aria: 'Simulated FibroScan elastography panel, spleen, live', name: 'SPLEEN · 100 Hz', widest: '100.0', lo: [16, 8, 26], hi: [168, 104, 220],
    rows: [] },   // (the spleen's two guideline lines, <40 and >55, are the stiffness bar's, stiff-bar.js; no row stands in the key, so a switch of organ shows or hides nothing)
};
export const ORGAN_WORDS = [['liver', 'Liver'], ['spleen', 'Spleen']];
