// A tube's frames along a path: plain numbers, so a worker reads them without cel3d.ts (and three).

/** A tube's frames along its path: the unit tangent and the two unit vectors square to it (`N`, `Bn`) a ring is laid out on (parallel transport). */
export function tubeFrames(path: readonly (readonly [number, number, number])[]): { T: [number, number, number][]; N: [number, number, number][]; Bn: [number, number, number][] } {
  const m = path.length;
  const T: [number, number, number][] = [], N: [number, number, number][] = [], Bn: [number, number, number][] = [];
  for (let i = 0; i < m; i++) {
    const a = path[Math.max(0, i - 1)]!, c = path[Math.min(m - 1, i + 1)]!;
    let tx = c[0] - a[0], ty = c[1] - a[1], tz = c[2] - a[2];
    const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    T.push([tx, ty, tz]);
  }
  const cross = (u: readonly number[], v: readonly number[]): [number, number, number] => [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  const norm = (u: [number, number, number]): [number, number, number] => { const l = Math.hypot(u[0], u[1], u[2]) || 1; return [u[0] / l, u[1] / l, u[2] / l]; };
  let up: [number, number, number] = Math.abs(T[0]![2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  for (let i = 0; i < m; i++) {
    const t = T[i]!;
    const bn = norm(cross(t, up)), nn = norm(cross(bn, t));
    N.push(nn); Bn.push(bn); up = nn;
  }
  return { T, N, Bn };
}
