// The vector and spline maths the background workers need, with no three.js in them: each method is three's own arithmetic in three's own order,
// so a number made here equals the library's to the last bit (tests/worker-math.test.ts holds them against it).
export type Triple = readonly [number, number, number];

export class Vector3 {
  x: number; y: number; z: number;
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x: number, y: number, z: number = this.z): this { this.x = x; this.y = y; this.z = z; return this; }
  setX(x: number): this { this.x = x; return this; }
  copy(v: { x: number; y: number; z: number }): this { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone(): Vector3 { return new Vector3(this.x, this.y, this.z); }
  add(v: { x: number; y: number; z: number }): this { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  addVectors(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): this { this.x = a.x + b.x; this.y = a.y + b.y; this.z = a.z + b.z; return this; }
  sub(v: { x: number; y: number; z: number }): this { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  subVectors(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): this { this.x = a.x - b.x; this.y = a.y - b.y; this.z = a.z - b.z; return this; }
  lerp(v: { x: number; y: number; z: number }, alpha: number): this { this.x += (v.x - this.x) * alpha; this.y += (v.y - this.y) * alpha; this.z += (v.z - this.z) * alpha; return this; }
  multiplyScalar(s: number): this { this.x *= s; this.y *= s; this.z *= s; return this; }
  divideScalar(s: number): this { return this.multiplyScalar(1 / s); }
  dot(v: { x: number; y: number; z: number }): number { return this.x * v.x + this.y * v.y + this.z * v.z; }
  lengthSq(): number { return this.x * this.x + this.y * this.y + this.z * this.z; }
  length(): number { return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z); }
  normalize(): this { return this.divideScalar(this.length() || 1); }
  crossVectors(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): this {
    const ax = a.x, ay = a.y, az = a.z, bx = b.x, by = b.y, bz = b.z;
    this.x = ay * bz - az * by; this.y = az * bx - ax * bz; this.z = ax * by - ay * bx;
    return this;
  }
  cross(v: { x: number; y: number; z: number }): this { return this.crossVectors(this, v); }
  distanceToSquared(v: { x: number; y: number; z: number }): number { const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z; return dx * dx + dy * dy + dz * dz; }
  distanceTo(v: { x: number; y: number; z: number }): number { return Math.sqrt(this.distanceToSquared(v)); }
}

/** Three's `applyMatrix4` with the matrix of a turn about `axis` by `angle` (`makeRotationAxis`), written out. */
const turnAbout = (v: Vector3, axis: { x: number; y: number; z: number }, angle: number): void => {
  const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c, ax = axis.x, ay = axis.y, az = axis.z, tx = t * ax, ty = t * ay;
  const e0 = tx * ax + c, e4 = tx * ay - s * az, e8 = tx * az + s * ay;
  const e1 = tx * ay + s * az, e5 = ty * ay + c, e9 = ty * az - s * ax;
  const e2 = tx * az - s * ay, e6 = ty * az + s * ax, e10 = t * az * az + c;
  const x = v.x, y = v.y, z = v.z, w = 1 / (0 * x + 0 * y + 0 * z + 1);
  v.x = (e0 * x + e4 * y + e8 * z + 0) * w;
  v.y = (e1 * x + e5 * y + e9 * z + 0) * w;
  v.z = (e2 * x + e6 * y + e10 * z + 0) * w;
};

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** The cubic through two points with given end slopes, in one coordinate (three's CubicPoly). */
class CubicPoly {
  c0 = 0; c1 = 0; c2 = 0; c3 = 0;
  private init(x0: number, x1: number, t0: number, t1: number): void {
    this.c0 = x0; this.c1 = t0; this.c2 = -3 * x0 + 3 * x1 - 2 * t0 - t1; this.c3 = 2 * x0 - 2 * x1 + t0 + t1;
  }
  initNonuniform(x0: number, x1: number, x2: number, x3: number, dt0: number, dt1: number, dt2: number): void {
    let t1 = (x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1;
    let t2 = (x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2;
    t1 *= dt1; t2 *= dt1;
    this.init(x1, x2, t1, t2);
  }
  calc(t: number): number { const t2 = t * t, t3 = t2 * t; return this.c0 + this.c1 * t + this.c2 * t2 + this.c3 * t3; }
}
const tmp = new Vector3(), tmp2 = new Vector3(), px = new CubicPoly(), py = new CubicPoly(), pz = new CubicPoly();

export interface Frames { tangents: Vector3[]; normals: Vector3[]; binormals: Vector3[] }

/** Three's open centripetal CatmullRomCurve3 (the only kind the app builds): points, arc length, the point and tangent by arc share, Frenet frames. */
export class CatmullRomCurve3 {
  arcLengthDivisions = 200;
  cacheArcLengths: number[] | null = null;
  points: Vector3[];
  constructor(points: Vector3[] = []) { this.points = points; }
  getPoint(t: number, target: Vector3 = new Vector3()): Vector3 {
    const points = this.points, l = points.length, p = (l - 1) * t;
    let intPoint = Math.floor(p), weight = p - intPoint;
    if (weight === 0 && intPoint === l - 1) { intPoint = l - 2; weight = 1; }
    let p0: Vector3, p3: Vector3;
    if (intPoint > 0) p0 = points[(intPoint - 1) % l]!;
    else { tmp2.subVectors(points[0]!, points[1]!).add(points[0]!); p0 = tmp2; }
    const p1 = points[intPoint % l]!, p2 = points[(intPoint + 1) % l]!;
    if (intPoint + 2 < l) p3 = points[(intPoint + 2) % l]!;
    else { tmp.subVectors(points[l - 1]!, points[l - 2]!).add(points[l - 1]!); p3 = tmp; }
    let dt0 = Math.pow(p0.distanceToSquared(p1), 0.25), dt1 = Math.pow(p1.distanceToSquared(p2), 0.25), dt2 = Math.pow(p2.distanceToSquared(p3), 0.25);
    if (dt1 < 1e-4) dt1 = 1.0;
    if (dt0 < 1e-4) dt0 = dt1;
    if (dt2 < 1e-4) dt2 = dt1;
    px.initNonuniform(p0.x, p1.x, p2.x, p3.x, dt0, dt1, dt2);
    py.initNonuniform(p0.y, p1.y, p2.y, p3.y, dt0, dt1, dt2);
    pz.initNonuniform(p0.z, p1.z, p2.z, p3.z, dt0, dt1, dt2);
    return target.set(px.calc(weight), py.calc(weight), pz.calc(weight));
  }
  getLengths(divisions = this.arcLengthDivisions): number[] {
    if (this.cacheArcLengths && this.cacheArcLengths.length === divisions + 1) return this.cacheArcLengths;
    const cache: number[] = [0];
    let last = this.getPoint(0), sum = 0;
    for (let p = 1; p <= divisions; p++) { const current = this.getPoint(p / divisions); sum += current.distanceTo(last); cache.push(sum); last = current; }
    return (this.cacheArcLengths = cache);
  }
  getLength(): number { const l = this.getLengths(); return l[l.length - 1]!; }
  getUtoTmapping(u: number): number {
    const arcLengths = this.getLengths(), il = arcLengths.length, targetArcLength = u * arcLengths[il - 1]!;
    let i = 0, low = 0, high = il - 1;
    while (low <= high) {
      i = Math.floor(low + (high - low) / 2);
      const comparison = arcLengths[i]! - targetArcLength;
      if (comparison < 0) low = i + 1;
      else if (comparison > 0) high = i - 1;
      else { high = i; break; }
    }
    i = high;
    if (arcLengths[i] === targetArcLength) return i / (il - 1);
    const lengthBefore = arcLengths[i]!, lengthAfter = arcLengths[i + 1]!, segmentLength = lengthAfter - lengthBefore;
    return (i + (targetArcLength - lengthBefore) / segmentLength) / (il - 1);
  }
  getPointAt(u: number, target?: Vector3): Vector3 { return this.getPoint(this.getUtoTmapping(u), target); }
  getTangent(t: number, target?: Vector3): Vector3 {
    const delta = 0.0001;
    let t1 = t - delta, t2 = t + delta;
    if (t1 < 0) t1 = 0;
    if (t2 > 1) t2 = 1;
    const pt1 = this.getPoint(t1), pt2 = this.getPoint(t2);
    return (target ?? new Vector3()).copy(pt2).sub(pt1).normalize();
  }
  getTangentAt(u: number, target?: Vector3): Vector3 { return this.getTangent(this.getUtoTmapping(u), target); }
  computeFrenetFrames(segments: number): Frames {
    const normal = new Vector3(), tangents: Vector3[] = [], normals: Vector3[] = [], binormals: Vector3[] = [], vec = new Vector3();
    for (let i = 0; i <= segments; i++) tangents[i] = this.getTangentAt(i / segments, new Vector3());
    normals[0] = new Vector3(); binormals[0] = new Vector3();
    let min = Number.MAX_VALUE;
    const tx = Math.abs(tangents[0]!.x), ty = Math.abs(tangents[0]!.y), tz = Math.abs(tangents[0]!.z);
    if (tx <= min) { min = tx; normal.set(1, 0, 0); }
    if (ty <= min) { min = ty; normal.set(0, 1, 0); }
    if (tz <= min) normal.set(0, 0, 1);
    vec.crossVectors(tangents[0]!, normal).normalize();
    normals[0].crossVectors(tangents[0]!, vec);
    binormals[0].crossVectors(tangents[0]!, normals[0]);
    for (let i = 1; i <= segments; i++) {
      normals[i] = normals[i - 1]!.clone(); binormals[i] = binormals[i - 1]!.clone();
      vec.crossVectors(tangents[i - 1]!, tangents[i]!);
      if (vec.length() > Number.EPSILON) {
        vec.normalize();
        turnAbout(normals[i]!, vec, Math.acos(clamp(tangents[i - 1]!.dot(tangents[i]!), -1, 1)));
      }
      binormals[i]!.crossVectors(tangents[i]!, normals[i]!);
    }
    return { tangents, normals, binormals };
  }
}
