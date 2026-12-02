// Where each Sarin type's gastric varices lie on the retroflexed picture (units of the lumen's radius, y down, the cardia near the centre): the shader draws them (gastric-shader.ts) and the bleed's
// tear and the glue's cast are placed on them. The approved mocks' own layout (mocks/gastric-endoscopy/src/gastric3.py render()). Pure, and imports nothing: the shader's module reads it.

/** The Sarin types the gastric view draws. GOV1 (esophageal varices running on down the lesser curve) is not one: the model's esophageal varix is the distal esophagus's and says nothing of the
 *  lesser curve, so the cardia stays clean (owner's ruling on a card, 2 Dec 2026: "Clean cardia, no GOV1"). */
export type SarinType = 'GOV2' | 'IGV1';
export const SARIN_TYPES: readonly SarinType[] = ['GOV2', 'IGV1'];

/** One lobe of a polypoid cluster: centre, radius. */
export interface Lobe { x: number; y: number; r: number }
/** One piece of a tortuous column: from (ax, ay) to (bx, by), radius ra to rb. */
export interface Cap { ax: number; ay: number; bx: number; by: number; ra: number; rb: number }
export interface Cluster { x: number; y: number; size: number; lobes: Lobe[] }
export interface Layout {
  clusters: Cluster[]; caps: Cap[];
  /** where it bleeds from (the nipple on the largest lobe) */
  tear: { x: number; y: number };
  /** where glue's white cast sits */
  cast: { x: number; y: number; r: number };
}

/** The cardia's centre: where the shaft goes in. */
export const CARDIA = { x: 0.04, y: -0.1 } as const;

// a small fixed generator, so the layout is the same on every device and in every test
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The Catmull-Rom point t of the way from p1 to p2 (the mock's `catmull`). */
export function catmull(p0: readonly number[], p1: readonly number[], p2: readonly number[], p3: readonly number[], t: number): [number, number] {
  const t2 = t * t, t3 = t2 * t;
  const at = (j: number) => 0.5 * (2 * p1[j]! + (-p0[j]! + p2[j]!) * t + (2 * p0[j]! - 5 * p1[j]! + 4 * p2[j]! - p3[j]!) * t2 + (-p0[j]! + 3 * p1[j]! - 3 * p2[j]! + p3[j]!) * t3);
  return [at(0), at(1)];
}
/** A grape cluster: one centre lobe and k round it, soft-unioned in the shader. */
function cluster(x: number, y: number, size: number, k: number, seed: number): Cluster {
  const r = rng(seed), lobes: Lobe[] = [{ x, y, r: size * 0.55 }];
  for (let i = 0; i < k; i++) {
    const a = r() * Math.PI * 2, d = size * (0.38 + 0.42 * r());
    lobes.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.9, r: size * (0.26 + 0.24 * r()) });
  }
  return { x, y, size, lobes };
}
/** A tortuous, beaded column through its points, as capsules (Catmull-Rom through the points, `per` pieces between each two). */
function column(pts: [number, number][], base: number, beadAmp: number, seed: number, taper = 0.25, per = 4): Cap[] {
  const r = rng(seed), a = r() * 6.28, b = r() * 6.28;
  const P = [pts[0]!, ...pts, pts[pts.length - 1]!], out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [P[i]!, P[i + 1]!, P[i + 2]!, P[i + 3]!];
    for (let k = 0; k < per; k++) {
      out.push(catmull(p0, p1, p2, p3, k / per));
    }
  }
  out.push(pts[pts.length - 1]!);
  const rad = (t: number) => {
    const s = Math.min(1, Math.max(0, (t - 0.6) / 0.4)), sm = s * s * (3 - 2 * s);
    return base * (1 + beadAmp * (0.6 * Math.sin(t * 11 + a) + 0.4 * Math.sin(t * 23 + b))) * (1 - taper * sm);
  };
  const caps: Cap[] = [];
  for (let i = 0; i < out.length - 1; i++) {
    const t0 = i / (out.length - 1), t1 = (i + 1) / (out.length - 1);
    caps.push({ ax: out[i]![0], ay: out[i]![1], bx: out[i + 1]![0], by: out[i + 1]![1], ra: rad(t0), rb: rad(t1) });
  }
  return caps;
}

/** Each type's varices on the picture (the approved mocks: mocks/gastric-endoscopy/src/gastric3.py render()). */
export const GASTRIC_LAYOUT: Readonly<Record<SarinType, Layout>> = {
  // tortuous columns from the cardia onto the greater curve, swelling into polypoid lobules in the fundus
  GOV2: {
    clusters: [cluster(-0.60, -0.04, 0.25, 9, 3), cluster(-0.56, 0.30, 0.12, 5, 5)],
    caps: [
      ...column([[-0.10, -0.10], [-0.26, -0.04], [-0.36, -0.16], [-0.50, -0.10]], 0.070, 0.3, 21, 0),
      ...column([[-0.08, 0.02], [-0.20, 0.14], [-0.34, 0.10], [-0.46, 0.22]], 0.066, 0.3, 22, 0),
      ...column([[-0.08, -0.22], [-0.18, -0.36], [-0.30, -0.44]], 0.055, 0.25, 23, 0.1),
    ],
    tear: { x: -0.56, y: -0.08 }, cast: { x: -0.58, y: -0.06, r: 0.1 },
  },
  // an isolated polypoid grape cluster in the fundus beside a clean cardia
  IGV1: {
    clusters: [cluster(-0.40, 0.12, 0.38, 13, 8)],
    caps: [],
    tear: { x: -0.30, y: 0.08 }, cast: { x: -0.33, y: 0.06, r: 0.12 },
  },
};

/** How many lobes and capsules the shader holds (every type's, each with its own weight). */
export const LOBES = SARIN_TYPES.reduce((n, t) => n + GASTRIC_LAYOUT[t].clusters.reduce((k, c) => k + c.lobes.length, 0), 0);
export const CLUSTERS = SARIN_TYPES.reduce((n, t) => n + GASTRIC_LAYOUT[t].clusters.length, 0);
export const CAPS = SARIN_TYPES.reduce((n, t) => n + GASTRIC_LAYOUT[t].caps.length, 0);

/** Where the tear and the cast are for a blend of the types (weights by type): the heaviest type's. */
export function layoutOf(lay: Readonly<Record<SarinType, number>>): Layout | null {
  let best: SarinType | null = null;
  for (const t of SARIN_TYPES) if ((lay[t] ?? 0) > 0.001 && (!best || lay[t] > lay[best])) best = t;
  return best ? GASTRIC_LAYOUT[best] : null;
}
