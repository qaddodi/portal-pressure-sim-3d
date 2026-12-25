// @ts-check
// The beam-to-flow angle (the spectral header's θ, the figure probe's angle), degrees.
export const THETA = 50;
export const DOPPLER_MODES = [
  { id: 'spectrum', label: 'Spectrum', short: 'Spectrum' },
  { id: 'velocity', label: 'Color', short: 'Color' },
  { id: 'variance', label: 'Variance', short: 'Variance' },
];
// The maps' colours, 0 to 255 (tokens.css --dop-*; the same in every look).
export const MAP = { TOWARD: [224,90,48], AWAY: [80,114,224], VAR_TOWARD: [[240,138,40], [255,232,48]], VAR_AWAY: [[107,88,168], [46,154,92]], WHITE: [236,240,250] };
export const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const SOFT = 0.28;                       // how far the map colour is pulled toward its own grey
import { clamp01 } from '../../kit/num.js';
/** Colour for one instant, written into out ([r, g, b, a]; a of 0: nothing to draw). invert swaps toward and away. */
const OUT4 = [0, 0, 0, 0], OUT3 = [0, 0, 0];   // (the colour written when a caller gives no `out`: read at once)
export function dopplerColor(/** @type {string} */ mode, /** @type {{ u?: number, s?: number }} */ { u = 0, s = 0 }, invert = false, out = OUT4) {
  if (mode !== 'velocity' && mode !== 'variance') { out[0] = out[1] = out[2] = out[3] = 0; return out; }
  const toward = (invert ? -u : u) >= 0;
  let c;
  if (mode === 'velocity') c = toward ? MAP.TOWARD : MAP.AWAY;
  else {
    const pair = toward ? MAP.VAR_TOWARD : MAP.VAR_AWAY, a = pair[0], b = pair[1], f = clamp01(s);
    out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f;
  }
  if (c) { out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; }
  out[3] = smooth(0.03, 0.12, Math.abs(u));
  return out;
}

/** Softened, brightness-modulated colour: c is a map colour, t the pixel's signal brightness 0..1, cover how much of it to show. */
export function shadeColor(/** @type {ArrayLike<number>} */ c, /** @type {number} */ t, /** @type {number} */ cover, out = OUT3) {
  const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const b = (0.3 + 0.7 * t) * cover, hl = 0.2 * t * t * Math.sqrt(t) * cover, W = MAP.WHITE;
  for (let k = 0; k < 3; k++) { const v = (c[k] * (1 - SOFT) + l * SOFT) * b + W[k] * hl; out[k] = v > 255 ? 255 : v; }
  return out;
}

