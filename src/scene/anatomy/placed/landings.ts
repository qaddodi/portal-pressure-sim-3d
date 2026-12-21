// STAGE 2, WHERE THE COLLATERALS AND SHUNTS OPEN: each end lands on the vessel its engine node belongs to, and each whole vessel's nodes and junctions are placed along it.
// An end opens where the placement draws it (Mohammad, 24 Nov), but for the cases at forceRealNodes, nodeStops, spreadWallEnds and siblings.ts, each so that a skin takes it as an arm.
import { DRAWN_CHAINS } from '../../drawn-junctions.ts';
import { settleRounds } from '../../settle.ts';
import { PLACED_VESSELS } from '../placement.generated.ts';
import { WHOLE_HOSTS, WHOLE_PIECES, firstPieceOf, lastPieceOf } from '../whole-pieces.ts';
import { endOf, len, lengthOf, nearestOn, pointAtS, sampleAtS, sub, type V3 } from './curve.ts';
import { branch } from './joins.ts';
import { bowSiblings, runBeside, type Sibling } from './siblings.ts';
import { layCourse, JOINS } from './trunks.ts';
import { HV_OSTIA, JNODE, OWN, PLACED_BRANCHES, atNode, edgeById, isMain, nodeOfWholeEnd, rOf, wholeOf, type Courses, type End } from './wholes.ts';

/** The DIPS's course as Mohammad drew it (25 Nov, picked as #2 on dips-his-course.png): its centreline in the front view (scene x, y) after the portal fork, ending on the cava's
 *  centreline at the last point's height (the cava's x is the cava's own). */
export const DIPS_DRAWN: readonly (readonly [number, number])[] = [
  [-0.322, 0.48], [-0.326, 0.53], [-0.312, 0.572], [-0.282, 0.616], [-0.25, 0.646], [-0.215, 0.658], [-0.197, 0.665],
];
/** How near an end must be to a host to land on it (a collateral whose end is drawn away from its node, the rectal varices down the rectum, is left as placed). */
const LAND_REACH = 0.06;
/** The ends that are run-ons (trunks.ts): one curve with their neighbour, so they land on nothing. */
const RUN_ON_ENDS: ReadonlySet<string> = new Set(['C1a|0', 'C1a|1', 'C1b|0', 'C2|1', 'C5|0', 'EPI_ILI|0', 'EPI_SVC|0']);
/** The courses that keep the rule they were drawn with at a real node: the host's own end, else the wall where a fading end is, else the main vessel's mouth. */
const KEEP_RULE: ReadonlySet<string> = new Set(['DIPS', 'C1a', 'C1b']);
/** The shunts that divide the vein whose start is their node (skin/divide.ts DIVIDED): each opens at that node. */
const DIVIDERS: ReadonlySet<string> = new Set(['S_DSR|0', 'S_DSR|1']);
/** THE ONE PENDING CASE (27 Nov): SVD is drawn at the short gastric veins' take-off, though the engine joins them at SV, 11 radii away. Engine brief A moves that end to SVD;
 *  tests/junction-ends.test.ts then turns the general rule on for C2 by itself and this line goes. */
const NODE_AT_END: Readonly<Record<string, string>> = { SVD: 'C2|0' };
/** In the host's radii: within SNAP_R of its node an end opens exactly there; two nodes on one vein stand NODE_GAP_R apart at least, two ends on one wall PAIR_GAP_R. */
const SNAP_R = 6, NODE_GAP_R = 10, PAIR_GAP_R = 5;
/** The most rounds the node spacing may take, and the move (in radii) under which it is settled. */
const NODE_SPACING_ROUNDS = 20, SPACING_EPS_R = 1e-4;
/** How far, in the vessel's radii, a branch that lands at the cut between a collateral piece and a drawn one lands past it, on the drawn piece (the varices on the azygos arch). */
const AZY_LEAD_R = 4;

/** One end of a collateral or a shunt on its host whole `w`: the arc length it was first drawn at, its placed point `p`, and where it must open instead (`force`).
 *  `off`: drawn away from its own node; `keep`: it keeps its own rule (KEEP_RULE). */
export interface Land { id: string; end: End; node: string; w: string; s: number; p: V3; force?: V3; off?: boolean; keep?: boolean }
/** A node on a whole vessel, at arc length `s`: the end that owns it, the others that open there. `jn`: a junction of the engine's table. */
export interface Stop { s: number; fixed: boolean; node: string; land?: Land; others: Land[]; beside: Land[]; jn?: true }
/** A junction node placed along its whole, with the engine edges that tap it. */
interface JunctionPlace { node: string; s: number; taps: [string, number][] }

/** What the landings hand on: each whole's cuts at its real nodes (shares), each junction node's arc length, and the pairs `a|b` of ends that open side by side at one node. */
export interface Landings { realCuts: Map<string, number[]>; junctionS: Map<string, number>; beside: Set<string> }
/** The stage's own state, filled as the wholes are gone through. */
interface Work extends Landings {
  C: Courses;
  /** `whole|node` -> where the first main vessel's end lands there. */
  mouth: ReadonlyMap<string, V3>;
  lands: Land[];
  /** `whole|node` -> the arc length of a node only collaterals and shunts join. */
  nodeS: Map<string, number>;
  siblings: Sibling[];
}

/** Lands every collateral's and shunt's end on its host (`C` is rewritten), and says where each whole vessel is to be cut. */
export function landEnds(C: Courses): Landings {
  const mouth = mainMouths(C);
  C.DIPS = dipsCourse(C);
  const W: Work = { C, mouth, lands: firstLandings(C), nodeS: new Map(), siblings: [], realCuts: new Map(), junctionS: new Map(), beside: new Set() };
  forceRealNodes(W);
  for (const w of Object.keys(WHOLE_PIECES)) placeNodes(W, w);
  spreadWallEnds(W);
  // (then each end that must open elsewhere lands again, exactly there)
  for (const l of W.lands) if (l.force && len(sub(l.force, endOf(C[l.id]!, l.end))) > 1e-6) branch(C, l.id, l.end, l.w, C[l.w]!, l.force);
  bowSiblings(C, W.siblings);
  return { realCuts: W.realCuts, junctionS: W.junctionS, beside: W.beside };
}

/** Where the main vessels open on one another. The cava's node at the hepatic veins is the common trunk's ostium (TWO OSTIA). */
function mainMouths(C: Courses): Map<string, V3> {
  const mouth = new Map<string, V3>();
  for (const jn of JOINS) {
    if (jn.runon || jn.end == null || !WHOLE_PIECES[jn.v] || !WHOLE_PIECES[jn.to]) continue;
    const n = nodeOfWholeEnd(jn.v, jn.end);
    if (n && !mouth.has(`${jn.to}|${n}`)) mouth.set(`${jn.to}|${n}`, endOf(C[jn.v]!, jn.end));
  }
  return mouth.set(`${HV_OSTIA.host}|${HV_OSTIA.node}`, endOf(C[HV_OSTIA.mouth]!, 1));
}

/** THE DIPS (Mohammad, 24 and 25 Nov; docs/approved/dips.md): from the portal bifurcation along the course he drew into the cava's centreline at the caudate lobe's lower third. Its depth goes
 *  evenly from the fork's to the cava's: held level first, its rim inked the fork or its weld was dropped (tests/skin-weld-shade.test.ts, tests/skin-shunts.test.ts). */
function dipsCourse(C: Courses): V3[] {
  const iv = C.ivc!, P0 = endOf(C.pv!, 1), yE = DIPS_DRAWN[DIPS_DRAWN.length - 1]![1];
  let E = iv[0]!;
  for (const q of iv) if (Math.abs(q[1] - yE) < Math.abs(E[1] - yE)) E = q;
  const ctl: V3[] = [P0, ...DIPS_DRAWN.slice(0, -1).map(([x, y]): V3 => [x, y, 0]), E], cum = [0];
  for (let i = 1; i < ctl.length; i++) cum.push(cum[i - 1]! + Math.hypot(ctl[i]![0] - ctl[i - 1]![0], ctl[i]![1] - ctl[i - 1]![1]));
  const tot = cum[cum.length - 1]!;
  for (let i = 1; i < ctl.length - 1; i++) ctl[i]![2] = P0[2] + (E[2] - P0[2]) * (cum[i]! / tot);
  return layCourse(ctl);
}

/** Every end first lands as drawn, on the nearest vessel at its node (a main one before a collateral), along the host's flow sense there. */
function firstLandings(C: Courses): Land[] {
  const lands: Land[] = [];
  for (const id of OWN) {
    const e = edgeById.get(id)!;
    for (const end of [0, 1] as const) {
      if (RUN_ON_ENDS.has(`${id}|${end}`)) continue;
      const node = end ? e.to : e.from, p = endOf(C[id]!, end);
      let best: { w: string; d: number } | null = null;
      for (const { whole } of atNode(node, id)) {
        if (whole === id) continue;
        const d = nearestOn(C[whole]!, p).d;
        if (!best || (isMain(whole) && !isMain(best.w)) || (isMain(whole) === isMain(best.w) && d < best.d)) best = { w: whole, d };
      }
      if (!best || best.d > LAND_REACH + rOf(best.w)) continue;
      branch(C, id, end, best.w, C[best.w]!);
      lands.push({ id, end, node, w: best.w, s: nearestOn(C[best.w]!, endOf(C[id]!, end)).s, p });
    }
  }
  return lands;
}

/** The end of whole `w` that is the engine's `node`, if either is. */
const endAtNode = (w: string, node: string): End | undefined => (nodeOfWholeEnd(w, 0) === node ? 0 : nodeOfWholeEnd(w, 1) === node ? 1 : undefined);
/** A FADING END IS NO MOUTH (Mohammad, 24 Nov: "Umbilical vein should grow from more proximal LPV"): the left portal vein's far end fades into its lobe, so nothing can open there. */
const fadesAt = (w: string, end: End): boolean => !!PLACED_VESSELS[w]?.fade[end];
/** The host's own end at `node`, unless it fades. */
function hostEndAt(C: Courses, w: string, node: string): V3 | undefined {
  const end = endAtNode(w, node);
  return end === undefined || fadesAt(w, end) ? undefined : endOf(C[w]!, end);
}
/** Where the placement draws an end (`p`) that lands on a host's fading end: the host's nearest point to it. */
function wallAt(C: Courses, w: string, node: string, p: V3): V3 | undefined {
  const fades = ([0, 1] as const).some((end) => nodeOfWholeEnd(w, end) === node && fadesAt(w, end));
  return fades ? nearestOn(C[w]!, p).at : undefined;
}

/** SNAP: an end within SNAP_R of the point its real engine node is drawn at opens exactly there (the paraumbilical vein, a hair off the epigastric run-on). An end at a junction of the
 *  engine's table (JNODE) has no rule of its own: it opens where the table puts it (landOnJunctions). */
function forceRealNodes({ C, mouth, lands }: Work): void {
  for (const l of lands) {
    if (JNODE.has(l.node)) continue;
    const at = hostEndAt(C, l.w, l.node);
    if (KEEP_RULE.has(l.id)) { l.force = at ?? wallAt(C, l.w, l.node, l.p) ?? mouth.get(`${l.w}|${l.node}`); l.keep = true; continue; }
    const P = at ?? mouth.get(`${l.w}|${l.node}`);
    if (!P) continue;
    if (Math.abs(nearestOn(C[l.w]!, P).s - l.s) <= SNAP_R * rOf(l.w)) l.force = P; else l.off = true;
  }
}

/** One whole vessel: its real nodes, then the engine's junctions between them, and the ends that must open at each. */
function placeNodes(W: Work, w: string): void {
  const D = W.C[w]!, stops = nodeStops(W, w);
  spaceStops(stops, NODE_GAP_R * rOf(w), lengthOf(D) - 2 * rOf(w));
  for (const x of stops) if (!x.fixed && x.node) W.nodeS.set(`${w}|${x.node}`, x.s);
  landOnJunctions(W, w, stops, settleJunctions(W, w, stops));
  runBeside(W.C, stops, W.siblings, W.beside);
  for (const x of stops) {
    if (x.jn) { for (const l of [x.land!, ...x.others]) l.force = pointAtS(D, x.s); continue; }
    if (x.land && Math.abs(x.s - x.land.s) > 1e-6) x.land.force = sampleAtS(D, x.s);
    for (const o of x.beside) o.force = sampleAtS(D, x.s);
  }
}

/** The end that owns a node: the shunt that divides the vein starting there (the distal splenorenal shunt at SVD), else the widest (the first of equals). */
const ownerOf = (at: readonly Land[]): Land | undefined =>
  at.find((l) => DIVIDERS.has(`${l.id}|${l.end}`)) ?? at.reduce<Land | undefined>((a, l) => (!a || rOf(l.id) > rOf(a.id) ? l : a), undefined);

/** The nodes between `w`'s hosts, in order along it: a main vessel's mouth stands; a node only collaterals and shunts join is drawn at its owner's landing, or at an end drawn off its own
 *  node within SNAP_R of one of them (the short gastric veins beside SVD), so its skin takes that one too. */
function nodeStops({ C, mouth, lands }: Work, w: string): Stop[] {
  const D = C[w]!, R = rOf(w), hosts = WHOLE_HOSTS[w]!, stops: Stop[] = [];
  for (let hi = 0; hi < hosts.length - 1; hi++) {
    const lastE = edgeById.get(lastPieceOf(hosts[hi]!))!, n = lastE.to;
    // (the azygos's start: a collateral piece run on by a drawn one keeps its own rule, cutAtNode's)
    if ((lastE.kind === 'collateral') !== (edgeById.get(firstPieceOf(hosts[hi + 1]!))!.kind === 'collateral')) continue;
    const M = mouth.get(`${w}|${n}`);
    if (M) { stops.push({ s: nearestOn(D, M).s, fixed: true, node: n, others: [], beside: [] }); continue; }
    const at = lands.filter((l) => l.w === w && l.node === n && !l.force && !l.keep), owner = ownerOf(at);
    if (!owner) continue;
    const near = lands.find((l) => l.w === w && (NODE_AT_END[n] === `${l.id}|${l.end}` || (l.off && at.some((m) => Math.abs(l.s - m.s) <= SNAP_R * R))));
    stops.push({ s: near ? near.s : owner.s, fixed: false, node: n, land: owner, others: at.filter((l) => l !== owner), beside: [] });
  }
  return stops.sort((x, y) => x.s - y.s);
}
/** Two free nodes closer than `gap` are moved apart downstream, never past a main vessel's mouth or `most` (LRV_S and LRV were 4 radii apart: one skin for both had two permanent
 *  arms and failed). */
function spaceStops(stops: readonly Stop[], gap: number, most: number): void {
  for (let i = 1; i < stops.length; i++) {
    const x = stops[i]!, before = stops[i - 1]!, after = stops[i + 1];
    if (!x.fixed && !before.fixed && x.s - before.s < gap) x.s = Math.min(before.s + gap, most, after?.fixed ? after.s - gap : Infinity);
  }
}

/** The length a host's drawn course has past its real end nodes: the draw-only through branch hung on the last (right portal vein) or the first (right hepatic vein) piece of its host,
 *  which the table's `at` counts. */
function branchExt(C: Courses, w: string): { pre: number; post: number } {
  let pre = 0, post = 0;
  for (const b of Object.values(PLACED_BRANCHES)) if (b.whole === w) { const l = lengthOf(C[b.through]!); if (b.out) post = l; else pre = l; }
  return { pre, post };
}
/** THE JUNCTIONS (27 Nov: "the flow lens, pressure, flow direction and everything else must know where vessel junctions really are"): every take-off along a host is where the engine's table
 *  puts it, `at` of the way along the host's drawn course between its two real end nodes. Sets the whole's real cuts too. */
function junctionPlaces(W: Work, w: string): JunctionPlace[] {
  const L = lengthOf(W.C[w]!), ext = branchExt(W.C, w), hosts = WHOLE_HOSTS[w]!, real = realCutsOf(W, w), places: JunctionPlace[] = [];
  W.realCuts.set(w, real);
  hosts.forEach((host, hi) => {
    const chain = DRAWN_CHAINS.find((c) => c.host === host);
    if (!chain) return;
    const x0 = hi === 0 ? -ext.pre : real[hi - 1]! * L, x1 = hi === hosts.length - 1 ? L + ext.post : real[hi]! * L;
    chain.nodes.forEach((node, i) => {
      const s = x0 + chain.at[i]! * (x1 - x0);
      if (s < 1e-6 || s > L - 1e-6) throw new Error(`junction ${node} (${host} at ${chain.at[i]}) falls on the draw-only branch past ${w}'s real course: it needs a cut there`);
      places.push({ node, s, taps: chain.taps[i] ?? [] });
    });
  });
  return places;
}
/** The junctions of `w`, with every free node kept NODE_GAP_R downstream of the junction before it (the renal vein's LRV past LRV_S). Each junction is a share of the host between two nodes,
 *  so moving a node moves it: the rounds are a contraction, settled when the last one moved a node less than SPACING_EPS_R, and one that is not throws, naming the vessel. */
function settleJunctions(W: Work, w: string, stops: readonly Stop[]): JunctionPlace[] {
  const L = lengthOf(W.C[w]!), R = rOf(w);
  let places = junctionPlaces(W, w), lastMove = 0;
  settleRounds(NODE_SPACING_ROUNDS, () => {
    let moved = false;
    lastMove = 0;
    for (const x of stops) {
      if (x.fixed) continue;
      const before = places.filter((q) => q.s < x.s).reduce<number>((m, q) => Math.max(m, q.s), -Infinity);
      if (!Number.isFinite(before) || !(x.s - before < NODE_GAP_R * R - 1e-9)) continue;
      const to = Math.min(before + NODE_GAP_R * R, L - 2 * R);
      lastMove = Math.max(lastMove, Math.abs(to - x.s));
      x.s = to;
      W.nodeS.set(`${w}|${x.node}`, x.s);
      moved = true;
    }
    if (moved) places = junctionPlaces(W, w);
    return moved;
  });
  if (lastMove > SPACING_EPS_R * R) {
    const still = (lastMove / R).toFixed(4);
    throw new Error(`placed network: the node spacing on ${w} did not settle in ${NODE_SPACING_ROUNDS} rounds (the last one moved a stop ${still} radii)`);
  }
  return places;
}
/** Each junction becomes a stop of its own for the ends the table lists there, and a main vessel that ends there (the coronary vein on the portal trunk) lands on it. */
function landOnJunctions(W: Work, w: string, stops: Stop[], places: readonly JunctionPlace[]): void {
  const D = W.C[w]!;
  for (const q of places) {
    W.junctionS.set(q.node, q.s);
    const here = W.lands.filter((l) => l.node === q.node), owner = ownerOf(here);
    if (owner) stops.push({ s: q.s, fixed: true, node: q.node, jn: true, land: owner, others: here.filter((l) => l !== owner), beside: [] });
    for (const [sid, sign] of q.taps) {
      const mw = wholeOf(sid);
      if (mw && mw !== w && isMain(mw)) branch(W.C, mw, sign > 0 ? 1 : 0, w, D, pointAtS(D, q.s));
    }
  }
}

/** The whole's real cuts as shares of its length, one per node between two of its hosts (the engine nodes the vessel is really cut at; the junctions inside a host come from the table). */
function realCutsOf(W: Work, w: string): number[] {
  const hosts = WHOLE_HOSTS[w]!, cuts: number[] = [], free: boolean[] = [];
  for (let hi = 0; hi < hosts.length - 1; hi++) {
    const at = cutAtNode(W, w, lastPieceOf(hosts[hi]!), firstPieceOf(hosts[hi + 1]!));
    cuts.push(at ?? (hi + 1) / hosts.length);
    free.push(at === undefined);
  }
  // (a node nothing drawn lands at: its cut is midway between the cuts either side, so both pieces are as long as they can be for their skins)
  for (let i = 0; i < cuts.length; i++) {
    if (!free[i]) continue;
    let j = i;
    while (j < cuts.length && free[j]) j++;
    const lo = i ? cuts[i - 1]! : 0, hi = j < cuts.length ? cuts[j]! : 1;
    for (let m = i; m < j; m++) cuts[m] = lo + ((hi - lo) * (m - i + 1)) / (j - i + 1);
    i = j;
  }
  return cuts;
}
/** The share of `w` the node between its pieces `lastId` and `nextId` is cut at: where the widest main vessel lands (the mouth), else the node's own place (nodeS), else where the widest
 *  collateral or shunt lands; undefined when nothing drawn does. */
function cutAtNode({ C, mouth, nodeS }: Work, w: string, lastId: string, nextId: string): number | undefined {
  const D = C[w]!, L = lengthOf(D), node = edgeById.get(lastId)!.to, first = widestJoiner(C, w, node), ns = nodeS.get(`${w}|${node}`);
  // (TWO OSTIA: the cava is cut at the common trunk's ostium, not at the widest vein's, the right one's, lower down)
  if (w === HV_OSTIA.host && node === HV_OSTIA.node) return nearestOn(D, mouth.get(`${w}|${node}`)!).s / L;
  if (ns !== undefined) return ns / L;
  if (!first) return undefined;
  const at = first.s / L, kc = (id: string): boolean => edgeById.get(id)!.kind === 'collateral';
  if (first.main || kc(lastId) === kc(nextId)) return at;
  // A collateral piece run on by a drawn one (the lumbar vein into the azygos arch): a branch at that very cut would sit on the arch's faded start when the lumbar vein is hidden, and leave
  // the arch too short for the SVC's skin, so it lands AZY_LEAD_R past the cut on the drawn piece (tests/azygos-origin.test.ts; named in tests/junction-ends.test.ts).
  return at + ((kc(lastId) ? -1 : 1) * AZY_LEAD_R * rOf(w)) / L;
}
/** Of the vessels whose ends (as they now stand) land on `w` at `node`, a main one first, then the widest: where it lands along `w`. */
function widestJoiner(C: Courses, w: string, node: string): { main: boolean; s: number } | undefined {
  const pieces = WHOLE_PIECES[w]!, D = C[w]!, js: { main: boolean; r: number; s: number }[] = [];
  for (const c of atNode(node, w)) {
    if (pieces.includes(c.piece)) continue;
    // (a collateral's own end; a main vessel's whole end, when its piece there is the whole's first or last)
    const ps = WHOLE_PIECES[c.whole];
    if (ps && ps[c.end ? ps.length - 1 : 0] !== c.piece) continue;
    const hit = nearestOn(D, endOf(C[c.whole]!, c.end)), k = edgeById.get(c.piece)!.kind;
    if (hit.d < LAND_REACH + rOf(w)) js.push({ main: k !== 'collateral' && k !== 'shunt', r: rOf(c.whole), s: hit.s });
  }
  return js.sort((a, b) => (a.main !== b.main ? (a.main ? -1 : 1) : b.r - a.r))[0];
}

/** TWO ENDS ON ONE WALL (no node's skin takes them) closer than PAIR_GAP_R crowd one skin: the ridge between the Meso-Rex bypass and the paraumbilical vein, 0.9 radii apart, was too thin
 *  to shade smoothly (tests/skin-exact-normal.test.ts). The one nearer the host's root moves up it; other splits of the gap folded the ridge again or cost the DIPS its weld. */
function spreadWallEnds({ C, mouth, lands, nodeS }: Work): void {
  for (const w of new Set(lands.map((l) => l.w))) {
    const D = C[w]!, R = rOf(w);
    const onWall = lands.filter((l) => l.w === w && l.id !== 'TIPS' && !JNODE.has(l.node) && !hostEndAt(C, w, l.node) && !mouth.has(`${w}|${l.node}`) && !nodeS.has(`${w}|${l.node}`))
      .map((l) => ({ l, s: nearestOn(D, l.force ?? endOf(C[l.id]!, l.end)).s }));
    for (let i = 0; i < onWall.length; i++) for (let j = i + 1; j < onWall.length; j++) {
      const a = onWall[i]!, b = onWall[j]!;
      if (Math.abs(a.s - b.s) >= PAIR_GAP_R * R) continue;
      const [lo, hi] = a.s <= b.s ? [a, b] : [b, a];
      lo.s = Math.max(2 * R, hi.s - PAIR_GAP_R * R);
      lo.l.force = sampleAtS(D, lo.s);
    }
  }
}
