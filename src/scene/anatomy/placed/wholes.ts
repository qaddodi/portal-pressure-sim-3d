// THE WHOLE VESSELS AND THE ENGINE'S PIECES OF THEM: which whole an engine edge is a stretch of, what meets at a node, and the few choices several stages of the placed network share.
import { PLACED_VESSELS } from '../placement.generated.ts';
import { DRAWN_CHAINS } from '../../drawn-junctions.ts';
import { FIGURE_EDGES } from '../source.ts';
import { WHOLE_HOSTS, WHOLE_PIECES, firstPieceOf, lastPieceOf } from '../whole-pieces.ts';
import type { V3 } from './curve.ts';

/** Every whole vessel's course by the placement's key (a collateral's or a shunt's by its own id), in flow order. The stages rewrite it in turn. */
export type Courses = Record<string, V3[]>;
export type End = 0 | 1;

interface Edge { id: string; from: string; to: string; kind: string; shunt?: string; share?: number }
export const edges = FIGURE_EDGES as Edge[];
export const edgeById = new Map(edges.map((e) => [e.id, e]));

/** The collaterals and shunts: their own ids are the placement's keys. */
export const OWN = ['C1a', 'C1b', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'EPI_SVC', 'EPI_ILI', 'TIPS', 'DIPS', 'S_PC', 'S_MC', 'S_DSR', 'REX'] as const;
/** The draw-only branches on a host's end (no engine edge): the host's last (portal, `out`) or first (hepatic, `in`) piece, and which of the two runs on as the through branch
 *  (the straighter one; the HVPG wedges in the right hepatic vein's main trunk, short of the fork: Mohammad 24 Nov). */
export const PLACED_BRANCHES: Readonly<Record<string, { whole: string; out: boolean; through: string; side: string }>> = {
  [lastPieceOf('PVH_R')]: { whole: 'rpv', out: true, through: 'rpvp', side: 'rpva' },
  [firstPieceOf('RHV_IVC')]: { whole: 'rhv', out: false, through: 'rhvb', side: 'rhva' },
};
/** TWO OSTIA ON THE CAVA (Mohammad, 25 Nov: "RHV alone, MHV+LHV shared trunk"): the cava is cut at the common trunk's ostium (`mouth`, on its left wall), the right hepatic vein
 *  (`own`) lands lower on the cava's wall as an arm of the same node, and the middle one (`joiner`) lands on the left one's course, which is the trunk. */
export const HV_OSTIA = { node: 'IVCS', host: 'ivc', mouth: 'lhv', joiner: 'mhv', own: 'rhv' } as const;
/** The surgical shunts, whose ends are sewn end to side onto their hosts (vessels/seams.ts SEWN_IDS). The stents (TIPS, DIPS) are tracts through the liver, not anastomoses:
 *  their courses are Mohammad's own. */
export const SEWN_ENDS = ['S_PC', 'S_MC', 'S_DSR', 'REX'] as const;

const PIECE_WHOLE = new Map<string, string>();
for (const [w, ps] of Object.entries(WHOLE_PIECES)) for (const p of ps) PIECE_WHOLE.set(p, w);
for (const id of OWN) PIECE_WHOLE.set(id, id);
/** The whole placed vessel an engine edge is a piece of (its own id for a collateral or a shunt), or undefined (a liver bed). */
export const wholeOf = (id: string): string | undefined => PIECE_WHOLE.get(id);
/** The engine's junction nodes (topology.js JUNCTION_ROWS: where a collateral, a shunt or a tributary meets a host part-way along it): node -> its host edge, its share `at` along the
 *  host's drawn course, the whole vessel it is on. */
export const JNODE = new Map<string, { node: string; host: string; at: number; whole: string }>();
for (const c of DRAWN_CHAINS) {
  const whole = Object.keys(WHOLE_HOSTS).find((w) => WHOLE_HOSTS[w]!.includes(c.host));
  if (!whole) throw new Error(`junction host ${c.host} is on no placed whole vessel`);
  c.nodes.forEach((node, i) => JNODE.set(node, { node, host: c.host, at: c.at[i]!, whole }));
}

/** A whole vessel's radius (the placement's). */
export const rOf = (k: string): number => PLACED_VESSELS[k]?.r ?? 0.01;
/** A main vessel: neither a collateral nor a shunt. */
export const isMain = (w: string): boolean => w in WHOLE_PIECES;
/** The engine node a whole vessel (or a collateral) starts or ends at. */
export function nodeOfWholeEnd(w: string, end: End): string | undefined {
  const ps = WHOLE_PIECES[w] ?? (edgeById.has(w) ? [w] : undefined);
  if (!ps) return undefined;
  return end ? edgeById.get(ps[ps.length - 1]!)!.to : edgeById.get(ps[0]!)!.from;
}
/** The whole vessels (and collaterals) that have a piece at `node`, but `self`. */
export function atNode(node: string, self: string): { whole: string; piece: string; end: End }[] {
  const out: { whole: string; piece: string; end: End }[] = [];
  for (const e of edges) {
    const w = PIECE_WHOLE.get(e.id);
    if (!w || w === self) continue;
    if (e.from === node) out.push({ whole: w, piece: e.id, end: 0 });
    if (e.to === node) out.push({ whole: w, piece: e.id, end: 1 });
  }
  return out;
}
