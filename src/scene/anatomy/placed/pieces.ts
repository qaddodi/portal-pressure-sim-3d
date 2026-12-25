// STAGE 3, THE ENGINE'S PIECES: each whole vessel cut where the landings say, the draw-only branches hung on their hosts, and the liver beds (no placed course) laid between them.
import { WHOLE_HOSTS, WHOLE_PIECES, firstPieceOf, lastPieceOf, pieceEndingAt, piecesOf } from '../whole-pieces.ts';
import { STEP, add, arc, cutAt, endOf, fair, hermite, lengthOf, nearestOn, norm, resample, rev, sub, tangentAt, type V3 } from './curve.ts';
import { branch } from './joins.ts';
import type { Landings } from './landings.ts';
import { HV_OSTIA, OWN, PLACED_BRANCHES, edgeById, edges, rOf, type Courses } from './wholes.ts';

export interface PlacedSplit {
  /** where the split is along the drawn vein, 0 to 1 by length from its root (the portal veins' start, the hepatic veins' IVC end), liver-branches.ts Tree.q */
  q: number;
  /** the side branch, flow order */
  side: V3[];
}
/** The network as drawn: each engine edge's course and node's place, the split of each branching host, and the caudate veins (flow order: out of the lobe into the cava) with their radii. */
export interface Drawn {
  edge: Record<string, V3[]>;
  node: Record<string, V3>;
  split: Record<string, PlacedSplit>;
  caudate: V3[][];
  caudateR: number[];
}
/** Where along the whole left portal vein (by length from the bifurcation) its lobe's bed leaves it: where it starts to fade into the lobe. */
const LPV_BED = 0.6;
const CAUDATE = ['cv1', 'cv2', 'cv3'] as const;

/** The whole courses cut into what the figure draws (the caudate veins and the lobar arteries land here, so `C` is rewritten for them). */
export function drawPieces(C: Courses, cuts: Landings): Drawn {
  const veins = CAUDATE.filter((k) => C[k]);
  for (const k of veins) branch(C, k, 1, 'ivc');   // (on the whole cava, before it is cut)
  const edge = cutWholes(C, cuts);
  for (const id of OWN) edge[id] = C[id]!;
  const node = nodePlaces(edge);   // (before the through branches are hung on: a branching host's far node is its split)
  const split = hangBranches(C, edge);
  layLiverBeds(C, edge, node, split);
  return { edge, node, split, caudate: veins.map((k) => C[k]!), caudateR: veins.map(rOf) };
}

/** Each whole vessel cut at the real nodes between its hosts, and each host at its junction nodes. */
function cutWholes(C: Courses, { realCuts, junctionS }: Landings): Record<string, V3[]> {
  const edge: Record<string, V3[]> = {};
  for (const [w, pieces] of Object.entries(WHOLE_PIECES)) {
    const D = C[w]!, L = lengthOf(D), hosts = WHOLE_HOSTS[w]!, real = realCuts.get(w)!, cuts: number[] = [];
    hosts.forEach((host, hi) => {
      for (const id of piecesOf(host).slice(0, -1)) cuts.push(junctionS.get(edgeById.get(id)!.to)! / L);
      if (hi < hosts.length - 1) cuts.push(real[hi]!);
    });
    // (in flow order, each piece at least a hundredth of the course)
    for (let i = 0; i < cuts.length; i++) cuts[i] = Math.min(1 - 0.01 * (cuts.length - i), Math.max(cuts[i]!, (i ? cuts[i - 1]! : 0) + 0.01));
    cutAt(D, cuts).forEach((c, i) => { edge[pieces[i]!] = c; });
  }
  return edge;
}
/** Each engine node stands at the end of the first drawn edge that has it; the hepatic veins' node is the cava's cut, whichever vein's edge came first. */
function nodePlaces(edge: Record<string, V3[]>): Record<string, V3> {
  const node: Record<string, V3> = {};
  for (const e of edges) {
    const c = edge[e.id];
    if (!c) continue;
    if (!node[e.from]) node[e.from] = endOf(c, 0);
    if (!node[e.to]) node[e.to] = endOf(c, 1);
  }
  node[HV_OSTIA.node] = endOf(edge[pieceEndingAt('IVC_IS', HV_OSTIA.node)]!, 1);
  return node;
}
/** The draw-only branches: the through branch carried on in the host's piece (one tube to the tip), the side branch on its own. */
function hangBranches(C: Courses, edge: Record<string, V3[]>): Record<string, PlacedSplit> {
  const split: Record<string, PlacedSplit> = {};
  for (const [host, b] of Object.entries(PLACED_BRANCHES)) {
    const own = edge[host]!, th = C[b.through]!, whole = b.out ? [...own, ...th.slice(1)] : [...rev(th), ...own.slice(1)];
    edge[host] = whole;
    split[host] = { q: lengthOf(own) / lengthOf(whole), side: b.out ? C[b.side]! : rev(C[b.side]!) };
  }
  return split;
}

/** THE LIVER BEDS (drawn only on the Circuit): one smooth curve from the portal branch's split on through the lobe to where its hepatic vein begins, cut in three (the inflow bed, the sinusoids,
 *  the outflow bed), so they run on into one another; it leaves the portal vein along its heading and arrives along the hepatic vein's. */
function layLiverBeds(C: Courses, edge: Record<string, V3[]>, node: Record<string, V3>, split: Record<string, PlacedSplit>): void {
  /** The point and heading of a host's course at its split, or `share` of the way along one that has none. */
  const leave = (host: string, q: number | undefined, share: number, most = Infinity): { at: V3; t: V3 } => {
    const c = edge[host]!, s = arc(c), L = s[s.length - 1]!, k = Math.min(most, Math.max(0, s.findIndex((x) => x >= (q ?? share) * L - 1e-9)));
    return { at: c[k]!, t: tangentAt(c, k) };
  };
  const portal = (host: string, share: number): { at: V3; t: V3 } => leave(host, split[host]?.q, share, edge[host]!.length - 1);
  const hepatic = (host: string, share: number): { at: V3; t: V3 } => leave(host, split[host] && 1 - split[host].q, share);
  /** One lobe's beds [inflow, sinusoids, outflow]. The lobe's artery ends at the sinusoids' node, so the bed is cut at the point nearest the artery's placed end and it lands there
   *  (0.1 away it was an arm off its junction, and the skin's surface folded). */
  const lay = ([pre, sin, post]: readonly [string, string, string], P: { at: V3; t: V3 }, H: { at: V3; t: V3 }, art: string): void => {
    const D = hermite(P.at, P.t, H.at, H.t, 1.2);
    const c1 = Math.min(0.55, Math.max(0.25, nearestOn(D, endOf(C[art]!, 1)).s / lengthOf(D)));
    const [a, b, c] = cutAt(D, [c1, c1 + (1 - c1) / 2]);
    edge[pre] = a!; edge[sin] = b!; edge[post] = c!;   // (the Hermite is fair already: one cubic)
    branch(C, art, 1, pre, D, endOf(a!, 1));
    edge[WHOLE_PIECES[art]![0]!] = resample(C[art]!, STEP);
  };
  lay(['PRE_R', 'SIN_RR', 'POST_R_RHV'], portal(lastPieceOf('PVH_R'), 1), hepatic(firstPieceOf('RHV_IVC'), 0), 'rha');
  // (the left portal vein runs on past its lobe's outflow: its bed leaves it LPV_BED of the whole vein from the bifurcation, wherever its pieces are cut)
  const lp = piecesOf('PVH_L'), lens = lp.map((id) => lengthOf(edge[id]!)), want = LPV_BED * lens.reduce((x, y) => x + y, 0);
  let k = 0, before = 0;
  while (k < lp.length - 1 && before + lens[k]! < want) { before += lens[k]!; k++; }
  lay(['PRE_L', 'SIN_LL', 'POST_L_LHV'], portal(lp[k]!, Math.min(0.9, Math.max(0.05, (want - before) / lens[k]!))), hepatic('LHV_IVC', 0.45), 'lha');
  // The right lobe's second outflow bed: from the central vein on to the middle hepatic vein, which starts in front of the lobe's centre, so the bed joins it where it is back at the veins' depth.
  const sinR = edge.SIN_RR!, A = endOf(sinR, 1), H = hepatic('MHV_IVC', 0.3);
  edge.POST_R_MHV = fair(hermite(A, norm(add(tangentAt(sinR, sinR.length - 1), norm(sub(H.at, A)))), H.at, H.t, 1));
  // (the beds' own nodes, the sinusoids' and the central veins', are where the beds meet; the lobar arteries' ends are not them)
  for (const [n, id] of [['SIN_R', 'PRE_R'], ['SIN_L', 'PRE_L'], ['CV_R', 'SIN_RR'], ['CV_L', 'SIN_LL']] as const) node[n] = endOf(edge[id]!, 1);
}
