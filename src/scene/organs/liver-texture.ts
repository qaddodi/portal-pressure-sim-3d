// The cirrhotic liver's surface, drawn per pixel instead of per vertex (Mohammad 20 Nov 2026: "the texture of the liver is disgusting for cirrhosis"). The one look is cel15, cartoon nodules
// led by the outline (his pick, 20 Nov, after cel1 to cel14 and c2b, all rejected and deleted 4 Dec 2026 with the `?liver` flag that showed them, UI review F-18). The pattern is a height field of
// round nodules of mixed size, its light baked into one small texture the organ shader samples per pixel, keyed on the vertex's rest place in the 2D figure (so it follows the tissue as the
// liver reshapes). Pure arithmetic: a node test can run it.


/** The texture's frame in 2D figure units (the liver's outline sits well inside it). */
import { clock } from '../../clock/frame.ts';
export const TEX_X0 = 270, TEX_Y0 = 130, TEX_W = 660, TEX_H = 430;
const PX = 1.8;   // texels per 2D unit
export const TEX_PW = Math.round(TEX_W * PX), TEX_PH = Math.round(TEX_H * PX);

const hash = (i: number, j: number, k: number): number => { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sstep = (a: number, b: number, x: number): number => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

interface Cell { edge: number; id: number; dx: number; dy: number }

export interface Surface {
  /** septum 0..1 (the pale fibrous wall) */ sep: number;
  /** dome height 0..1 (1 in the middle of a nodule, 0 on a wall) */ dome: number;
  /** a nodule's own tone, 0..1 */ tone: number;
  /** dome light: -1 crevice / shaded side, +1 lit side */ light: number;
}
const LX = -0.6, LY = -0.8;   // the light's way in the 2D plane (upper left, y down)

/** A round nodule at (x, y): the nearest disc of a lightly jittered grid, every disc its own radius (rLo..rHi of a cell). `edge` is units inside the nodule's rim (negative in the gap between discs), `r` its radius in units.
 *  There is no wall where two discs overlap (the deeper one holds the point, so each nodule is a round dome); `blend`, in cells, joins the deeper disc and the next one by a smooth maximum (a lift of
 *  (k - d)^2 / 4k where they are within k), so where two nodules meet the valley is a rounded groove, never the V-shaped crease a plain maximum makes (Mohammad 20 Nov: "abrupt transitions"). */
function disc(x: number, y: number, s: number, rLo: number, rHi: number, jit: number, seed: number, blend: number): Cell & { r: number } {
  const gx = x / s, gy = y / s, ix = Math.floor(gx), iy = Math.floor(gy);
  let best = -9, second = -9, id = 0, bx = 0, by = 0, br = 1;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i + 0.5 + (hash(ix + i, iy + j, seed) - 0.5) * 2 * jit, cy = iy + j + 0.5 + (hash(ix + i, iy + j, seed + 1) - 0.5) * 2 * jit;
    const r = rLo + (rHi - rLo) * hash(ix + i, iy + j, seed + 2), dx = gx - cx, dy = gy - cy, e = r - Math.hypot(dx, dy);
    if (e > best) { second = best; best = e; id = hash(ix + i, iy + j, seed + 3); bx = dx; by = dy; br = r; } else if (e > second) second = e;
  }
  const k = blend, d = best - second, lift = k > 0 && d < k && second > -8 ? ((k - d) * (k - d)) / (4 * k) : 0;
  return { edge: (best + lift) * s, id, dx: bx, dy: by, r: br * s };
}
/** The cirrhotic liver's look: its colour, the cartoon bands' strength on the wash, the nodule fields (a macro set and a micro set between and over them), the mesh bump, the rim's scallop. */
export interface Cel {
  name: string; /** the liver's colour at full scarring (sRGB hex) */ colour: string; /** share of it taken (0..1) */ a: number;
  /** the line between nodules, 0..1 (none: the outline carries the nodularity) */ ink: number; /** band contrast on the wash */ shade: number;
  /** nodule size in 2D units, disc radius range (of a cell) and grid jitter */ size: number; rLo: number; rHi: number; jit: number;
  /** mesh bump scale and the rim's scallop scale (1 = 0.014) */ bump: number; rim: number;
  /** how much of the mesh's own (bumpy) normal the organ's shade steps follow at full scarring, 0..1 (organ-shader.ts shadeK) */ raw: number;
  /** the nodule field is bent by a smooth warp of this many 2D units (a jittered grid still reads as a grid; a warped one reads as tissue) */ warp: number;
  /** the smooth-maximum blend between overlapping nodules, in cells (rounded valleys, never a creased V) */ blend: number;
  /** the small nodules between and over the big ones, at their share `amp` of the height */ micro: { size: number; rLo: number; rHi: number; jit: number; amp: number };
}
/** cel15, cartoon nodules (Mohammad 20 Nov, on the look before it: "better, but abrupt transitions... a bit more cartoony"): lumps joined by a smooth maximum, the face in three clean bands with narrow eased edges,
 *  a rounder scalloped rim; "the outline should look nodular", the surface only "somehow nodular". */
export const CEL: Cel = {
  name: 'cartoon nodules', colour: '#B07A45', a: 0.4, ink: 0, shade: 0.15, size: 40, rLo: 0.36, rHi: 0.84, jit: 0.45, bump: 0.3, rim: 1.9, raw: 0.5, warp: 9, blend: 0.3,
  micro: { size: 20, rLo: 0.35, rHi: 0.75, jit: 0.4, amp: 0.3 },
};
/** Smooth value noise at (x, y) (one lattice unit = 1): a hash at each lattice point, blended by a quintic ease, 0..1, C2 across the lattice. */
function vnoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const e = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed), u = e(fx), v = e(fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** One lump layer at (x, y): a jittered field of round discs, each a smooth dome (0 in the gap between, 1 at the middle); overlapping discs take the deeper one (no wall). */
function lump(x: number, y: number, size: number, rLo: number, rHi: number, jit: number, seed: number, blend: number): number {
  const c = disc(x, y, size, rLo, rHi, jit, seed, blend);
  // the ramp's width is the set's own (the mean disc), never the WINNING disc's: where two discs of different radii meet their edges are equal, and a ramp as wide as the winner made the height jump there
  // (a cliff along every border between a big and a small nodule: the "abrupt transitions" in the outline and the face, Mohammad 20 Nov). A small nodule is a lower dome, as a real one is.
  return c.edge <= 0 ? 0 : sstep(0, Math.max(2, size * (rLo + rHi) * 0.45), c.edge);
}
/** The height field at (x, y) in 2D units, 0..1: the macro lumps, and the micro ones (at their share `amp`) wherever the macro field leaves room or stands under them. */
export function heightAt(x: number, y: number, cel: Cel, microShare = 1): number {
  { const wl = cel.size * 1.6, wx = (vnoise(x / wl, y / wl, 21) - 0.5) * 2 * cel.warp, wy = (vnoise(x / wl + 5.3, y / wl + 2.1, 22) - 0.5) * 2 * cel.warp; x += wx; y += wy; }
  const m = lump(x, y, cel.size, cel.rLo, cel.rHi, cel.jit, 61, cel.blend), u = cel.micro;
  const v = u.amp * microShare * lump(x, y, u.size, u.rLo, u.rHi, u.jit, 73, cel.blend);
  // the small lumps over the big ones: a plain maximum is a crease where they meet, so they are joined with the same smooth maximum (0.12 of the height)
  const k = 0.12, h = Math.max(k - Math.abs(m - v), 0) / k;
  return Math.max(m, v) + h * h * k * 0.25;
}
/** The dome's light from its slope (hx, hy per 2D unit) and its height: lit on the flank that faces the upper left, shaded on the other, a faint shade in the valleys; continuous, so the shader's mix is a soft gradient. */
const SLOPE_GAIN = 12;
function slopeLight(hx: number, hy: number, h: number): number {
  const l = -(hx * LX + hy * LY) * SLOPE_GAIN - 0.3 * (1 - sstep(0, 0.3, h));
  // three clean tones (the shade, the body, the lit shoulder), each edge a narrow ease along the contour of the slope, so the bands are drawn curves and never patches
  return -0.9 * (1 - sstep(-0.3, -0.12, l)) + 0.9 * sstep(0.22, 0.4, l);
}
const SLOPE_D = 0.56;   // (one texel)
function heightSurface(x: number, y: number, cel: Cel): Surface {
  const h = heightAt(x, y, cel), hx = (heightAt(x + SLOPE_D, y, cel) - heightAt(x - SLOPE_D, y, cel)) / (2 * SLOPE_D), hy = (heightAt(x, y + SLOPE_D, cel) - heightAt(x, y - SLOPE_D, cel)) / (2 * SLOPE_D);
  return { sep: 0, dome: h, tone: 0.5, light: slopeLight(hx, hy, h) };
}
/** The surface at (x, y) in 2D units. */
export const surfaceAt = (x: number, y: number): Surface => heightSurface(x, y, CEL);
/** The look (the liver's colour at full scarring and its line), for the organ layer. */
export const celLook = (): Cel => CEL;
/** The nodule colour's tone spread (none: the colour is the liver's own). */
export const TONE = 0;
/** The shade's strength on the wash. */
export const shadeNow = (): number => CEL.shade;
/** The nodule's bump for the mesh (0..1): the dome, scaled by how much of it the mesh can carry. */
export const noduleBumpAt = (x: number, y: number): number => CEL.bump * surfaceAt(x, y).dome;
/** How much of the mesh's own normal the shade steps keep at full scarring. */
export const rawNormalShare = (): number => CEL.raw;
/** The rim's scallop scale (1: 0.014). */
export const rimScale = (): number => CEL.rim;
/** What the liver's OUTLINE follows (0..1): the broad lumps with only a little of the small ones, so the silhouette reads as a few round nodules (Mohammad 20 Nov: "the outline should look nodular"), not a fuzz. */
export const rimDomeAt = (x: number, y: number): number => heightAt(x, y, CEL, RIM_MICRO);
const RIM_MICRO = 0.4;
/** The dome at a point (0..1). */
export const domeAt = (x: number, y: number): number => surfaceAt(x, y).dome;

/** The texture bytes (ONE channel, TEX_PW x TEX_PH, row 0 at TEX_Y0): the light (128 none). The septum and the nodule's tone are the same at every texel (0 and 128), so the shader
 *  takes them as constants (organ-shader.ts) and the texture is a quarter of the RGBA it was (10 Dec audit 2.3: about 0.9 MB of video memory instead of 3.7, mipmaps a third more).
 *  Made a few rows at a time (`step`), so it can be laid in idle slices: the whole of it is 0.7 s of arithmetic on a laptop
 *  and was done inside the first frame that showed a scarred liver (the 690 ms stall of a patient glide, iPhone audit 21 Nov). */
export class LiverBake {
  readonly out = new Uint8Array(TEX_PW * TEX_PH);
  private readonly W = TEX_PW + 2;
  private readonly H = new Float32Array(this.W * (TEX_PH + 2));
  private phase = 0; private row = -1;
  /** Works for at most `ms` (0: to the end). True when the texture is whole. */
  step(ms = 0): boolean {
    const t0 = clock.nowReal(), out = this.out, W = this.W, H = this.H;
    for (;;) {
      if (this.phase === 0) {
        // the height field once over the texture (and a texel's border), then each texel's slope from its neighbours: a fifth of the work of asking for the slope at every texel
        const j = this.row;
        for (let i = -1; i <= TEX_PW; i++) H[(j + 1) * W + i + 1] = heightAt(TEX_X0 + (i + 0.5) / PX, TEX_Y0 + (j + 0.5) / PX, CEL);
        if (++this.row > TEX_PH) { this.phase = 1; this.row = 0; }
      } else if (this.row < TEX_PH) {
        const j = this.row++;
        for (let i = 0; i < TEX_PW; i++) {
          const c = (j + 1) * W + i + 1, h = H[c]!, hx = (H[c + 1]! - H[c - 1]!) * (PX / 2), hy = (H[c + W]! - H[c - W]!) * (PX / 2);
          out[j * TEX_PW + i] = Math.round((0.5 + 0.5 * slopeLight(hx, hy, h)) * 255);
        }
      } else return true;
      if (ms > 0 && clock.nowReal() - t0 >= ms) return false;
    }
  }
}
/** The whole texture at once (the tests). */
export function bake(): Uint8Array { const b = new LiverBake(); b.step(); return b.out; }
