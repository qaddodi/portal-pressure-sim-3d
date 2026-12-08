// Wedge routes (Mohammad, 8 Dec 2026: "I like B"; mock B in docs/approved/wedge-routes.md): why the wedged pressure nears the portal pressure in cirrhosis, drawn on the Lobule.
// In a normal liver the wedged territory's pressure is shared out: the lobules round it still drain, so amber thins into each neighbour from the edge it shares. In cirrhosis the septa
// seal the nodule: amber stays inside, a rope band rings it and the neighbours, and only a few links inside the nodule remain (dashes). One switch (Show > Wedge routes, or a slide that asks);
// the sealing follows the model's septa (smooth(SEAL_FROM, SEAL_TO, septU)), so a patient between normal and cirrhosis shows it between.
// The shapes are pure (lobule radii, y down) so the tests build them in node; the meshes are the only part that needs three. Everything eases, nothing pops.
import { ORDER } from '../compositor.ts';
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from 'three';
import type { LobuleNet, P2 } from './geometry.ts';
import { lobuleToScene } from './shots.ts';
import { septumTones } from './strands.ts';
import { tokensOfLook } from '../../ui/charts/looks2d/theme-tokens.js';
import type { LookId } from '../../looks/looks.ts';

/** The septa seal the nodule between these two septa amounts (model.ts septU: 0.64 is the 45 % picture, where thin septa close the nodules, docs/approved: fibrosis staging). */
export const SEAL_FROM = 0.3, SEAL_TO = 0.65;
export const sealOf = (septU: number): number => { const x = Math.min(1, Math.max(0, (septU - SEAL_FROM) / (SEAL_TO - SEAL_FROM))); return x * x * (3 - 2 * x); };
/** How long the layer takes to come in or go (ms): a fade, the same with Reduce Motion (it is a change of look, never a jump). */
export const WEDGE_FADE_MS = 420;
/** The amber's strength at the edge a neighbour shares with the wedged lobule, at the neighbour's next corners, and the wedged lobule's own tint. */
export const EDGE_A = 0.46, NEXT_A = 0.2, HOME_A = 0.16;

export interface Buf { pos: number[]; col: number[]; idx: number[] }
const buf = (): Buf => ({ pos: [], col: [], idx: [] });
// Where the layer lies: on the marks' plane (lobule3d.ts LZ.marks).
// The 3D lobule's cells write depth up to 0.026 and its nodes to 0.040.
// It stood at the flat plate's plane (PLATE_Z, -0.1) first, behind every depth-writing cell.
// So the switch drew nothing on screen (8 Dec, "wedge routes button does nothing?"; tests/wedge-routes.test.ts).
export const WEDGE_Z = 0.046;
const zAt = (k: number): number => WEDGE_Z + k * 0.0004;
const put = (b: Buf, x: number, y: number, z: number, c: readonly number[]): number => {
  const q = lobuleToScene(x, y, z);
  b.pos.push(q[0], q[1], q[2]); b.col.push(c[0]!, c[1]!, c[2]!, c[3]!);
  return b.pos.length / 3 - 1;
};

/**
 * One triangle, wound to face the camera (+z), whatever order it is given. lobuleToScene flips y, so a fan wound counter-clockwise in the lobule's plane
 * faces away from the camera and is never drawn (a back face is culled): the layer drew nothing, 8 Dec.
 */
const tri = (b: Buf, i: number, j: number, k: number): void => {
  const P = b.pos, cross = (P[j * 3]! - P[i * 3]!) * (P[k * 3 + 1]! - P[i * 3 + 1]!) - (P[j * 3 + 1]! - P[i * 3 + 1]!) * (P[k * 3]! - P[i * 3]!);
  if (cross >= 0) b.idx.push(i, j, k); else b.idx.push(i, k, j);
};

/** The six neighbours' centres (lobule radii): across each of the home hexagon's edges, twice the edge's midpoint. */
export function neighbourCentres(net: Pick<LobuleNet, 'corners'>): P2[] {
  const C = net.corners;
  return C.map((a, i) => { const b = C[(i + 1) % C.length]!; return [a[0] + b[0], a[1] + b[1]] as P2; });
}

/** One hexagon as a fan from its centre with an alpha at each vertex. */
function fan(b: Buf, c: P2, corners: readonly P2[], alphaAt: (k: number, p: P2) => number, rgb: readonly number[], z: number): void {
  const o = put(b, c[0], c[1], z, [rgb[0]!, rgb[1]!, rgb[2]!, 0]);
  const ids = corners.map((p, k) => put(b, c[0] + p[0], c[1] + p[1], z, [rgb[0]!, rgb[1]!, rgb[2]!, alphaAt(k, p)]));
  for (let k = 0; k < ids.length; k++) tri(b, o, ids[k]!, ids[(k + 1) % ids.length]!);
}

/** Amber thinning into each neighbour from the edge it shares with the home lobule (its two nearest corners at EDGE_A, the next two at NEXT_A, the far two and its centre at nothing). */
export function neighbourWash(net: Pick<LobuleNet, 'corners'>, rgb: readonly number[]): Buf {
  const b = buf();
  for (const n of neighbourCentres(net)) {
    const d = net.corners.map((p) => Math.hypot(n[0] + p[0], n[1] + p[1]));
    const order = d.map((v, k) => [v, k] as const).sort((p, q) => p[0] - q[0]).map((e) => e[1]);
    fan(b, n, net.corners, (k) => { const r = order.indexOf(k); return r < 2 ? EDGE_A : r < 4 ? NEXT_A : 0; }, rgb, zAt(1));
  }
  return b;
}
/** The wedged lobule's own tint: the amber wash's territory, even over its hexagon. */
export function homeTint(net: Pick<LobuleNet, 'corners'>, rgb: readonly number[]): Buf {
  const b = buf();
  const o = put(b, 0, 0, zAt(1), [rgb[0]!, rgb[1]!, rgb[2]!, HOME_A]);
  const ids = net.corners.map((p) => put(b, p[0], p[1], zAt(1), [rgb[0]!, rgb[1]!, rgb[2]!, HOME_A]));
  for (let k = 0; k < ids.length; k++) tri(b, o, ids[k]!, ids[(k + 1) % ids.length]!);
  return b;
}

/** The rope bands round the home lobule and its six neighbours: three layers per hexagon (deep edge, middle, a pale lit strip), each a closed ring of the given half width across the shared edge. */
export const BAND_HALF = [0.0375, 0.029, 0.0135] as const;
export function septumBands(net: Pick<LobuleNet, 'corners'>, tones: { y: readonly number[]; m: readonly number[]; d: readonly number[] }): Buf {
  const b = buf(), C = net.corners, apothem = Math.hypot((C[0]![0] + C[1]![0]) / 2, (C[0]![1] + C[1]![1]) / 2);
  const cols = [tones.d, tones.m, tones.y];
  const centres: P2[] = [[0, 0], ...neighbourCentres(net)];
  for (const c of centres) BAND_HALF.forEach((h, layer) => {
    const outer = (apothem + h) / apothem, inner = (apothem - h) / apothem, rgb = cols[layer]!.map((v) => v / 255), z = zAt(2 + layer);
    const o = C.map((p) => put(b, c[0] + p[0] * outer, c[1] + p[1] * outer, z, [rgb[0]!, rgb[1]!, rgb[2]!, 1]));
    const i = C.map((p) => put(b, c[0] + p[0] * inner, c[1] + p[1] * inner, z, [rgb[0]!, rgb[1]!, rgb[2]!, 1]));
    for (let k = 0; k < C.length; k++) { const n = (k + 1) % C.length; { tri(b, o[k]!, o[n]!, i[k]!); tri(b, o[n]!, i[n]!, i[k]!); } }
  });
  return b;
}

/** The links that stay inside a sealed nodule: three short dashed arcs between neighbouring sinusoid bundles, curving round the central vein. */
export const DASH_LEN = 0.034, DASH_GAP = 0.034, DASH_W = 0.011;
export function nodulLinks(net: Pick<LobuleNet, 'corners'>, rgb: readonly number[]): Buf {
  const b = buf(), C = net.corners, mid = (i: number): P2 => [(C[i]![0] + C[(i + 1) % 6]![0]) / 2, (C[i]![1] + C[(i + 1) % 6]![1]) / 2];
  const pt = (a: P2, c: P2, e: P2, t: number): P2 => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * e[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * e[1]];
  for (let i = 0; i < 6; i += 2) {
    const A = mid(i), E = mid((i + 1) % 6), a: P2 = [A[0] * 0.38, A[1] * 0.38], e: P2 = [E[0] * 0.38, E[1] * 0.38];
    const steps = 80; let run = 0, prev = pt(a, [0, 0], e, 0);
    for (let s = 1; s <= steps; s++) {
      const q = pt(a, [0, 0], e, s / steps), seg = Math.hypot(q[0] - prev[0], q[1] - prev[1]), phase = run % (DASH_LEN + DASH_GAP);
      if (phase < DASH_LEN) {
        const dx = (q[0] - prev[0]) / (seg || 1), dy = (q[1] - prev[1]) / (seg || 1), h = DASH_W / 2, z = zAt(6);
        const v = [put(b, prev[0] - dy * h, prev[1] + dx * h, z, [rgb[0]!, rgb[1]!, rgb[2]!, 1]), put(b, prev[0] + dy * h, prev[1] - dx * h, z, [rgb[0]!, rgb[1]!, rgb[2]!, 1]),
          put(b, q[0] - dy * h, q[1] + dx * h, z, [rgb[0]!, rgb[1]!, rgb[2]!, 1]), put(b, q[0] + dy * h, q[1] - dx * h, z, [rgb[0]!, rgb[1]!, rgb[2]!, 1])];
        { tri(b, v[0]!, v[1]!, v[2]!); tri(b, v[1]!, v[3]!, v[2]!); }
      }
      run += seg; prev = q;
    }
  }
  return b;
}

function geometryOf(r: Buf): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(r.pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(r.col, 4));
  g.setIndex(r.idx);
  return g;
}
const hexRgb = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/** The layer in the lobule's group: four meshes (neighbour wash, home tint, bands, links) whose opacities follow the switch and the sealing. */
export class WedgeRoutes {
  private readonly meshes: { wash: Mesh; home: Mesh; bands: Mesh; links: Mesh };
  private on = 0;
  private seal = 0;
  private look: LookId | null = null;
  private readonly parent: Group;
  private readonly net: Pick<LobuleNet, 'corners'>;
  constructor(parent: Group, net: Pick<LobuleNet, 'corners'>) {
    this.parent = parent; this.net = net;
    const mk = (name: string, order: number): Mesh => {
      // (empty, but with the layout it is filled with: position of three, colour of four, so no late program links: as mark.ts)
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(new Float32Array(0), 3));
      g.setAttribute('color', new Float32BufferAttribute(new Float32Array(0), 4));
      const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
      m.frustumCulled = false; m.visible = false; m.name = `lobule/wedge-${name}`; m.renderOrder = order; parent.add(m); return m;
    };
    this.meshes = { wash: mk('wash', ORDER.lobuleMarks), home: mk('home', ORDER.lobuleMarks), bands: mk('bands', ORDER.lobuleLines), links: mk('links', ORDER.lobuleLines) };
  }
  /** Lays the shapes in the look's colours (the amber is the look's own wedge colour, the bands the strands' own tones). */
  setLook(look: LookId): void {
    if (this.look === look) return;
    this.look = look;
    const T = tokensOfLook(look) as Record<string, string>, amber = hexRgb(T['tr-wedge']!), dark = look === 'dark' || look === 'navy' || look === 'black', tones = septumTones(dark);
    const set = (m: Mesh, r: Buf): void => { m.geometry.dispose(); m.geometry = geometryOf(r); };
    set(this.meshes.wash, neighbourWash(this.net, amber)); set(this.meshes.home, homeTint(this.net, amber));
    set(this.meshes.bands, septumBands(this.net, tones)); set(this.meshes.links, nodulLinks(this.net, hexRgb(T['tr-wedge']!).map((v) => v * 0.62)));
  }
  /** Steps the fades toward the switch and the septa; true while it moves. */
  step(dtMs: number, want: boolean, septU: number): boolean {
    const k = Math.min(1, dtMs / WEDGE_FADE_MS), goal = want ? 1 : 0, sealGoal = sealOf(septU);
    const ease = (v: number, g: number): number => (Math.abs(g - v) <= k ? g : v + Math.sign(g - v) * k);
    const moved = this.on !== goal || this.seal !== sealGoal;
    this.on = ease(this.on, goal); this.seal = ease(this.seal, sealGoal);
    const o = this.opacities(); const M = this.meshes;
    for (const [m, a] of [[M.wash, o.wash], [M.home, o.home], [M.bands, o.bands], [M.links, o.links]] as const) { (m.material as MeshBasicMaterial).opacity = a; m.visible = a > 0.001; }
    return moved;
  }
  /** What each mesh shows now: the wash and the tint with the switch (the wash giving way as the nodule seals), the bands and the links with the switch and the seal. */
  opacities(): { wash: number; home: number; bands: number; links: number } {
    return { wash: this.on * (1 - this.seal), home: this.on, bands: this.on * this.seal, links: this.on * this.seal };
  }
  get state(): { on: number; seal: number } { return { on: this.on, seal: this.seal }; }
  dispose(): void { for (const m of Object.values(this.meshes)) { m.geometry.dispose(); (m.material as MeshBasicMaterial).dispose(); this.parent.remove(m); } }
}
