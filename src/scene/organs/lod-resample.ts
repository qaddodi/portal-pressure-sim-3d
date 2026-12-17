// The second level of an organ takes its baked fields from the first (organs/lod.ts, prepare.ts prepareLevelOne). The smoothed shade normal, the outline's normal and the depth term are
// each made by passes over the MESH
// (normal-smooth.ts, organ-depth.ts: "a pass moves a value one edge"), so the same passes over a coarser mesh smooth over a wider stretch of the organ and every cel band moves
// (measured: the smoothed normal's z differs by
// more than 0.03 over a quarter of a kidney). What the picture is made of is the FIELD, not its sampling: so level 1 reads the first level's field at its own vertices, the surface's
// nearest point, and the two levels
// differ only by the coarser triangles' linear interpolation of a smooth field. Pure arithmetic on typed arrays.

/** The closest point of triangle (a, b, c) to p, as barycentric weights (Ericson, Real-Time Collision Detection 5.1.5) and the squared distance. */
function closest(p: readonly number[], a: readonly number[], b: readonly number[], c: readonly number[], out: number[]): number {
  const ab = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], ac = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!], ap = [p[0]! - a[0]!, p[1]! - a[1]!, p[2]! - a[2]!];
  const dot = (u: number[], v: number[]) => u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  let u = 0, v = 0, w = 0;
  if (d1 <= 0 && d2 <= 0) { u = 1; }
  else {
    const bp = [p[0]! - b[0]!, p[1]! - b[1]!, p[2]! - b[2]!], d3 = dot(ab, bp), d4 = dot(ac, bp);
    if (d3 >= 0 && d4 <= d3) { v = 1; }
    else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { v = d1 / (d1 - d3); u = 1 - v; }
      else {
        const cp = [p[0]! - c[0]!, p[1]! - c[1]!, p[2]! - c[2]!], d5 = dot(ab, cp), d6 = dot(ac, cp);
        if (d6 >= 0 && d5 <= d6) { w = 1; }
        else {
          const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) { w = d2 / (d2 - d6); u = 1 - w; }
          else {
            const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + (d5 - d6)); v = 1 - w; }
            else { const den = 1 / (va + vb + vc); v = vb * den; w = vc * den; u = 1 - v - w; }
          }
        }
      }
    }
  }
  out[0] = u; out[1] = v; out[2] = w;
  const q = [a[0]! * u + b[0]! * v + c[0]! * w, a[1]! * u + b[1]! * v + c[1]! * w, a[2]! * u + b[2]! * v + c[2]! * w];
  return (p[0]! - q[0]!) ** 2 + (p[1]! - q[1]!) ** 2 + (p[2]! - q[2]!) ** 2;
}

export interface Field { name: string; width: 1 | 3; /** a unit vector field: the result is made unit length again */ unit?: boolean; src: ArrayLike<number> }
/** Where each point sits on the source surface: the triangle's three vertices and weights. */
export interface Hit { a: number; b: number; c: number; wa: number; wb: number; wc: number }

/** For each of `pts` (3 a point), the nearest point of the source surface (`pos`, `idx`), by a grid of the source's triangles. */
export function nearestOnSurface(pos: ArrayLike<number>, idx: ArrayLike<number>, pts: ArrayLike<number>, cell = 0.01): Hit[] {
  const grid = new Map<number, number[]>(), key = (x: number, y: number, z: number) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512), cc = (v: number) => Math.floor(v / cell);
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t]! * 3, idx[t + 1]! * 3, idx[t + 2]! * 3];
    const lo = [0, 1, 2].map((k) => cc(Math.min(pos[v[0]! + k]!, pos[v[1]! + k]!, pos[v[2]! + k]!))), hi = [0, 1, 2].map((k) => cc(Math.max(pos[v[0]! + k]!, pos[v[1]! + k]!, pos[v[2]! + k]!)));
    for (let x = lo[0]!; x <= hi[0]!; x++) for (let y = lo[1]!; y <= hi[1]!; y++) for (let z = lo[2]!; z <= hi[2]!; z++) { const k = key(x, y, z); (grid.get(k) ?? grid.set(k, []).get(k)!).push(t); }
  }
  const out: Hit[] = [], w = [0, 0, 0], at = (i: number) => [pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!];
  for (let i = 0; i < pts.length; i += 3) {
    const p = [pts[i]!, pts[i + 1]!, pts[i + 2]!];
    let best = Infinity, hit: Hit | null = null;
    // (rings of cells outward until a triangle is found and no nearer one can be: a point on the surface has its triangle in its own cell or the next)
    for (let r = 0; r <= 4 && !(hit && best <= ((r - 1) * cell) ** 2); r++) {
      const cx = cc(p[0]!), cy = cc(p[1]!), cz = cc(p[2]!);
      for (let x = cx - r; x <= cx + r; x++) for (let y = cy - r; y <= cy + r; y++) for (let z = cz - r; z <= cz + r; z++) {
        if (r > 0 && Math.max(Math.abs(x - cx), Math.abs(y - cy), Math.abs(z - cz)) !== r) continue;
        for (const t of grid.get(key(x, y, z)) ?? []) {
          const a = idx[t]!, b = idx[t + 1]!, c = idx[t + 2]!, d = closest(p, at(a), at(b), at(c), w);
          if (d < best) { best = d; hit = { a, b, c, wa: w[0]!, wb: w[1]!, wc: w[2]! }; }
        }
      }
    }
    if (!hit) throw new Error('lod: a point of level 1 has no surface of level 0 within four cells');
    out.push(hit);
  }
  return out;
}

/** The fields at the hits: each a weighted sum of the source triangle's three values (a unit field turned unit length again). */
export function sampleFields(hits: readonly Hit[], fields: readonly Field[]): Record<string, Float32Array> {
  const res: Record<string, Float32Array> = {};
  for (const f of fields) {
    const o = new Float32Array(hits.length * f.width);
    hits.forEach((h, i) => {
      for (let k = 0; k < f.width; k++) o[i * f.width + k] = h.wa * f.src[h.a * f.width + k]! + h.wb * f.src[h.b * f.width + k]! + h.wc * f.src[h.c * f.width + k]!;
      if (f.unit && f.width === 3) { const l = Math.hypot(o[i * 3]!, o[i * 3 + 1]!, o[i * 3 + 2]!) || 1; o[i * 3] /= l; o[i * 3 + 1] /= l; o[i * 3 + 2] /= l; }
    });
    res[f.name] = o;
  }
  return res;
}
