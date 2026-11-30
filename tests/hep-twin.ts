// A JS twin of CELLS_FS's coverage (hepatocytes.ts): where a cell is drawn, read from the same id map, seed table and byte distance field. Tests only.
import { GAP, ID_N, PX, SD_N, type CellData } from '../src/scene/lobule/hepatocytes.ts';
import { PLATE_BOX, PLATE_S } from '../src/scene/lobule/plate.ts';
const B = PLATE_BOX * PLATE_S, SC = PX / (2 * B);
export const RPX = PLATE_S * SC;
/** The byte distance field read bilinear, as the GPU does: px to the nearest wall, that wall's congestion radius and its share. */
export function sdTex(D: CellData, x: number, y: number): { sd: number; gr: number; sh: number } {
  const fx = Math.min(SD_N - 1.001, Math.max(0, x / 2 - 0.5)), fy = Math.min(SD_N - 1.001, Math.max(0, y / 2 - 0.5)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
  const g = (a: number, b: number, k: number, s: number) => D.sd[4 * (b * SD_N + a) + k]! / s;
  const bl = (k: number, s: number) => (g(i, j, k, s) * (1 - u) + g(i + 1, j, k, s) * u) * (1 - v) + (g(i, j + 1, k, s) * (1 - u) + g(i + 1, j + 1, k, s) * u) * v;
  return { sd: bl(0, 4), gr: bl(1, 8), sh: bl(2, 255) };
}
/** True where a cell of this layout is drawn at (x, y) plate px, with the sinusoids widened (whole, share) and the central vein at (cx, cy) with radius cvR. */
export function cellCover(D: CellData, layout: 'healthy' | 'cirrhosis', x: number, y: number, swell = { whole: 0, share: 0 }, cv?: { x: number; y: number; r: number }, gap = GAP): boolean {
  const L = D[layout], t = sdTex(D, x, y);
  let sdNow = t.sd - t.gr * (swell.whole + swell.share * t.sh);
  if (cv) sdNow = Math.min(sdNow, Math.hypot(x - cv.x, y - cv.y) - cv.r);
  const it = (Math.floor(y / 4) * ID_N + Math.floor(x / 4)) * 4, r = L.ids;
  const i0 = r[it]! + (r[it + 1]! & 3) * 256, i1 = (r[it + 1]! >> 2) + (r[it + 2]! & 15) * 64, i2 = (r[it + 2]! >> 4) + r[it + 3]! * 16;
  if (i0 > 1022) return false;
  let best = 1e18, next = 1e18, bp = [0, 0], np = [0, 0];
  for (const id of [i0, i1, i2]) {
    if (id > 1022) continue;
    const s = L.seeds[id]!, d = (x - s.x) ** 2 + (y - s.y) ** 2 - s.w;
    if (d < best) { next = best; np = bp; best = d; bp = [s.x, s.y]; } else if (d < next) { next = d; np = [s.x, s.y]; }
  }
  const e = next > 1e17 ? 99 : (next - best) / (2 * Math.max(Math.hypot(np[0]! - bp[0]!, np[1]! - bp[1]!), 1e-3));
  return Math.min(e, sdNow - gap) >= 0;
}
export const hexFrac = (x: number, y: number): number => {
  const lx = (x - PX / 2) / RPX, ly = (y - PX / 2) / RPX; let m = 0;
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; m = Math.max(m, (lx * Math.cos(a) + ly * Math.sin(a)) / 0.8660254); }
  return m;
};
