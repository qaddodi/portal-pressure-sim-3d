// The ends of the network's own vessels (collaterals, shunts, stents) that no junction skin of the map welds: they are SUNK and FLARED on the map as 2D draws every end (circuit/map-ends.ts), the same profile the map's own tubes
// have (circuit/tubes.ts). A growing arm's end is ALWAYS sewn, whether or not a skin welds it: the tube is what grows (sunk and flared as the body's are, shunt-ends.ts) and the map's welded skin comes in over
// it from growth 0.9 to 1 (vessels/skin/plain.ts, circuit/skins.ts); a skin's seam ring is a ring of that sewn tube. An end with no skin (a node that is no junction) or whose arm the skin refuses (`MAP_DROPPED`, pinned against what the
// build drops by tests/circuit-skins.test.ts) keeps the tube's own end as well. The one end a skin takes whole is a PERMANENT arm's. Pure: it reads the inventory, never the skins. The profile is the vessel's `rkc` on the map (the radius share
// the vertex shader reads at circT = 1, vessels/shaders.ts), so the body's tube is untouched and nothing is done per frame.
import type { BufferGeometry } from 'three';
import { NETWORK_BY_ID, type NetVessel } from '../vessels/network.ts';
import { permanentEndsByNode } from '../vessels/skin/inventory.ts';
import { NETWORK } from '../vessels/network.ts';
import type { TubeRun } from '../vessels/tubes.ts';
import type { ShuntEnd } from '../vessels/shunt-ends.ts';
import { COURSES } from './course.ts';
import { circuitRadius, findCircuitJunctions } from './skins.ts';
import { indexOf } from '../../engine/vessel-data.ts';
import { ringShare, sunkEnd } from './map-ends.ts';

/** The arms a skin of the map refuses, as `CircuitSkinSet.dropped` names them (`node:vessel`), none now: REX and DIPS are welded (21 Nov, static full-size skins). They would keep a tube end, as every growing arm does. */
export const MAP_DROPPED: readonly string[] = [];

/**
 * What each end carries on into on the map (circuit/mates.ts registers it when it loads: this file is in the first picture's graph and mates.ts is not, and a sunk or capsuled end needs only the mate's id).
 */
let mateIdOf: (id: string, end: 0 | 1) => string | null = () => null;
export const registerMateIds = (f: (id: string, end: 0 | 1) => string | null): void => { mateIdOf = f; };

let welded: ReadonlySet<string> | null = null;
/** The ends (`vessel:end`) that are PERMANENT arms of a skin of the map: nothing grows there, the skin is the whole join. A growing arm's end is never one: its tube is what grows, so it is sunk and flared like every end the skin leaves (the welded skin comes in over it from growth 0.9 to 1, skin/plain.ts), whether or not a skin takes it. */
export function weldedEnds(): ReadonlySet<string> {
  if (welded) return welded;
  const s = new Set<string>();
  for (const j of findCircuitJunctions()) for (const a of j.arms) if (!a.grow) s.add(`${a.vesselId}:${a.end}`);
  return (welded = s);
}

/** The widest permanent vessel at a node, as a radius on the map (scene units); 0 where there is none. */
const trunkAt = (node: string): number => Math.max(0, ...(permanentEndsByNode(NETWORK).get(node) ?? []).map((e) => circuitRadius(e.v)));

/** A vessel's sewn ends on the map (null at an end a skin welds or that nothing meets), and its own radius there; null for a vessel with no sewn end. Collaterals, shunts and stents only: the trunk vessels run into one another. */
export function sewnEnds(def: NetVessel): { ends: readonly [ShuntEnd | null, ShuntEnd | null]; own: number } | null {
  if (!COURSES.has(def.id) || def.feeder || !(def.kind === 'collateral' || def.kind === 'shunt')) return null;
  const own = circuitRadius(def), w = weldedEnds();
  // an end that carries on into a mate of the map (mates.ts: one lane, a run-on) is joined by the taper alone:
  // sunk and narrowed it ended square against the mate's thin tube (the Varices node, Mohammad, 30 Nov)
  const end = (e: 0 | 1): ShuntEnd | null => (w.has(`${def.id}:${e}`) || mateIdOf(def.id, e) ? null : sunkEnd(trunkAt(e === 0 ? def.from : def.to) || own));
  const ends: readonly [ShuntEnd | null, ShuntEnd | null] = [end(0), end(1)];
  return ends[0] || ends[1] ? { ends, own } : null;
}

/** THE MAP DRAWS A VESSEL AS ONE TUBE (2D's map has one lane per vessel). A vessel built of a trunk and its strands (the liver's sinusoid lanes SIN_RR and SIN_LL: five strands; the collaterals' braids) carries every strand on the
 *  vessel's one map course, so on the map each strand is a second tube along the same line, with its own ring spacing, inside the trunk's: the lane drew streaky dark specks along its length (Mohammad, 24 Nov, iPhone, Healthy, Circuit;
 *  with the strands' map radius share `rkc` set to 0 the lane draws clean, with them it does not: headless A/B on the same frame). Where the trunk is drawn, only run 0 has a map radius; every later run and its caps get none (the morph shrinks them
 *  to nothing with the change, as a fan fades). Laid wherever a vessel's tubes are built (scene.ts, shape-track.ts, skins.ts), so a rebuild at a new shape keeps it. A vessel with no map course is left alone. */
export function foldStrandsOnMap(id: string, g: BufferGeometry, runs: readonly TubeRun[]): void {
  const rkc = g.getAttribute('rkc');
  if (!rkc || runs.length < 2 || !COURSES.has(id) || !(rkc.getX(runs[0]!.tubeStart) > 0)) return;   // (a vessel whose trunk is not drawn, a collateral drawn by its strands, keeps them: they ARE its lane)
  for (let r = 1; r < runs.length; r++) {
    const run = runs[r]!;
    for (let v = run.tubeStart; v < run.tubeStart + run.tubeCount + 2 * run.capCount; v++) rkc.setX(v, 0);
  }
  rkc.needsUpdate = true;
}

/**
 * Lays the sewn ends of vessel `id` on the map's radius share (`rkc`) of its built geometry: every ring of every tube and the caps, multiplied by the
 * share at its place along the MAP course. A no-op for a vessel with none.
 */
export function sewOnMap(id: string, g: BufferGeometry, runs: readonly TubeRun[]): void {
  const def = NETWORK_BY_ID.get(id), course = COURSES.get(id), rkc = g.getAttribute('rkc');
  foldStrandsOnMap(id, g, runs);
  if (def && rkc) roundElbowCaps(def, g, runs);
  const s = def && course && rkc ? sewnEnds(def) : null;
  if (!s || !course || !rkc) return;
  for (const run of runs) {
    const W = run.radial + 1;
    for (let i = 0; i <= run.tubular; i++) {
      const k = ringShare(s.ends, s.own, course.lenC, i / run.tubular);
      for (let j = 0; j < W; j++) { const v = run.tubeStart + i * W + j; rkc.setX(v, rkc.getX(v) * k); }
    }
    for (let cap = 0; cap < 2; cap++) {
      const k = ringShare(s.ends, s.own, course.lenC, cap);
      for (let q = 0; q < run.capCount; q++) { const v = run.capStart + cap * run.capCount + q; rkc.setX(v, rkc.getX(v) * k); }
    }
  }
  rkc.needsUpdate = true;
}

// ---- WHERE A SUNK END LIES IN THE VESSEL IT JOINS (the union's host, formerly circuit/map-hosts.ts) ----

/**
 * The host of one sewn end: the map point its end stands at (scene units, the map's own frame) and the width rule of the widest vessel that meets there (its data index, built diameter and width kind:
 * the shader reads its width as it draws it now). The union is a disc of that vessel's radius round the point: it covers the lumen of every piece that meets at the node (a confluence has up to
 * three), and a sunk end never reaches farther than one radius in.
 */
export interface MapHost { x: number; y: number; id: string; mate: { index: number; baseD: number; widthKind: number } }

/** The hosts of a vessel's two sewn ends (null where an end is welded, meets no permanent vessel, or the vessel has no map course). */
export function mapHostsOf(def: NetVessel): readonly [MapHost | null, MapHost | null] {
  const s = sewnEnds(def), c = COURSES.get(def.id);
  if (!s || !c) return [null, null];
  const at = permanentEndsByNode(NETWORK);
  const one = (e: 0 | 1): MapHost | null => {
    if (!s.ends[e]) return null;
    let best: NetVessel | null = null;
    for (const h of at.get(e ? def.to : def.from) ?? []) if (h.v.id !== def.id && COURSES.has(h.v.id) && (!best || circuitRadius(h.v) > circuitRadius(best))) best = h.v;
    if (!best) return null;
    const p = c.curveC.getPointAt(e);
    return { x: p.x, y: p.y, id: best.id, mate: { index: indexOf(best.lensId), baseD: best.baseD, widthKind: best.widthKind } };
  };
  return [one(0), one(1)];
}

/** A sewn end that lands in this vessel, seen from the host: its node point, a second point one step up its own course (the way it leaves), and its own width rule. */
export interface MapGuest { x: number; y: number; x2: number; y2: number; mate: { index: number; baseD: number; widthKind: number } }

/** Most guests one host holds at a time (the shader's arrays). */
export const MAP_GUESTS = 3;

/** The vessels whose sunk ends land in this one on the map: the host's own ink is held back inside each one's mouth (shaders.ts hostGuest). */
export function mapGuestsOf(def: NetVessel): readonly MapGuest[] {
  const out: MapGuest[] = [];
  for (const g of NETWORK) {
    if (g.id === def.id || !COURSES.has(g.id)) continue;
    const hs = mapHostsOf(g), c = COURSES.get(g.id)!;
    for (const e of [0, 1] as const) {
      const h = hs[e];
      if (!h || h.id !== def.id) continue;
      const t = c.curveC.getTangentAt(e), sg = e === 0 ? 1 : -1;
      out.push({ x: h.x, y: h.y, x2: h.x + sg * t.x * 0.01, y2: h.y + sg * t.y * 0.01, mate: { index: indexOf(g.lensId), baseD: g.baseD, widthKind: g.widthKind } });
    }
  }
  return out.slice(0, MAP_GUESTS);
}

/**
 * The lumen a sunk end lies in, as the vessels meeting at its node draw it: each permanent vessel there is a capsule along its own course from the node
 * (a round end at the node, then straight on), not one disc of the widest radius.
 * The disc held the end's ink back across ground no vessel covered where the widest one ENDS at the node (the Iliac node: the cava's cut end, with the
 * rectal curve landing beside it, Mohammad, 30 Nov). At most MAP_CAPSULES a node, widest first.
 */
export const MAP_CAPSULES = 3;
/**
 * A carried-on pair whose two courses meet at more than this (degrees off straight on) is an ELBOW: each end's round cap lies across the other's lumen,
 * so the end holds its ink back inside its mate (the Iliac node, 90 degrees).
 */
export const ELBOW_DEG = 15;
/** How far off straight on the pair `a`'s end `e` and its mate turn at their node, in degrees (0: they run on in one line). */
export function elbowOf(a: NetVessel, e: 0 | 1, m: NetVessel): number {
  const ca = COURSES.get(a.id), cm = COURSES.get(m.id);
  if (!ca || !cm) return 0;
  const node = e ? a.to : a.from, me: 0 | 1 = m.from === node ? 0 : 1, ta = ca.curveC.getTangentAt(e), tm = cm.curveC.getTangentAt(me);
  const da = e === 0 ? 1 : -1, dm = me === 0 ? 1 : -1;
  return Math.acos(Math.max(-1, Math.min(1, -(da * dm) * (ta.x * tm.x + ta.y * tm.y)))) * 180 / Math.PI;
}
export function mapCapsulesOf(def: NetVessel): readonly [readonly MapGuest[], readonly MapGuest[]] {
  const s = sewnEnds(def), at = permanentEndsByNode(NETWORK);
  const capsule = (h: NetVessel, node: string, own: NonNullable<ReturnType<typeof COURSES.get>>, e: 0 | 1): { r: number; g: MapGuest } | null => {
    const c = COURSES.get(h.id);
    if (!c) return null;
    const he: 0 | 1 = h.from === node ? 0 : 1, p = own.curveC.getPointAt(e), t = c.curveC.getTangentAt(he), sg = he === 0 ? 1 : -1;
    return { r: circuitRadius(h), g: { x: p.x, y: p.y, x2: p.x + sg * t.x * 0.01, y2: p.y + sg * t.y * 0.01, mate: { index: indexOf(h.lensId), baseD: h.baseD, widthKind: h.widthKind } } };
  };
  const one = (e: 0 | 1): MapGuest[] => {
    const own = COURSES.get(def.id), node = e ? def.to : def.from;
    if (!own) return [];
    if (s?.ends[e]) {
      const out: { r: number; g: MapGuest }[] = [];
      for (const h of at.get(node) ?? []) { if (h.v.id === def.id) continue; const c = capsule(h.v, node, own, e); if (c) out.push(c); }
      return out.sort((a, b) => b.r - a.r).slice(0, MAP_CAPSULES).map((o) => o.g);
    }
    const mid = mateIdOf(def.id, e), m = mid ? NETWORK_BY_ID.get(mid) : undefined;
    if (!m || weldedEnds().has(`${def.id}:${e}`) || elbowOf(def, e, m) <= ELBOW_DEG) return [];
    // (the round cap an elbow keeps lies across every vessel that meets at the node, the mate first: a collateral landing there too)
    const out: { r: number; g: MapGuest }[] = [];
    for (const h of at.get(node) ?? []) { if (h.v.id === def.id) continue; const c = capsule(h.v, node, own, e); if (c) out.push(c); }
    const cm = capsule(m, node, own, e);
    return [...(cm ? [cm.g] : []), ...out.filter((o) => o.g.mate.index !== cm?.g.mate.index).sort((a, b) => b.r - a.r).map((o) => o.g)].slice(0, MAP_CAPSULES);
  };
  return [one(0), one(1)];
}

/**
 * A ROUND OUTER CORNER at every elbow (Mohammad, 30 Nov, "Round"; docs/approved/circuit-joins.md): where two vessels that carry on into one another turn
 * more than ELBOW_DEG at their node, each end keeps its round cap
 * on the map (the cap of a carried-on end is drawn at the tube's own radius there), so the outer wedge of the bend is the arc of a disc of the tube's
 * radius, not a sharp mitre. A skin's own arm is the join where a skin welds it,
 * and a sunk end closes inside its host: neither is touched. The cap's ink inside the mate is held back by the elbow's capsule (mapCapsulesOf).
 */
export function roundElbowCaps(def: NetVessel, g: BufferGeometry, runs: readonly TubeRun[]): void {
  const rkc = g.getAttribute('rkc');
  if (!rkc || !COURSES.has(def.id)) return;
  const w = weldedEnds(), sewn = sewnEnds(def);
  let changed = false;
  for (const e of [0, 1] as const) {
    const mid = mateIdOf(def.id, e), m = mid ? NETWORK_BY_ID.get(mid) : undefined;
    if (!m || w.has(`${def.id}:${e}`) || sewn?.ends[e] || elbowOf(def, e, m) <= ELBOW_DEG) continue;
    for (const run of runs) {
      const W = run.radial + 1, share = rkc.getX(run.tubeStart + (e ? run.tubular * W : 0));
      if (!(share > 0)) continue;
      for (let q = 0; q < run.capCount; q++) { rkc.setX(run.capStart + e * run.capCount + q, share); changed = true; }
    }
  }
  if (changed) rkc.needsUpdate = true;
}
