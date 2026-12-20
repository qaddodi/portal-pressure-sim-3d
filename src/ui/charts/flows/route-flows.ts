// Forward flow by route, the sinusoid flow and the one total they share, a stent counted in full as the engine's shunt-share.js does (H2, 20 Dec audit).
// @ts-ignore the pinned engine copy is plain JS
import { EDGES, PORTOSYSTEMIC_EDGES } from '../../../engine/hales/portal/topology.js';

type Edge = { id: string; shunt?: string; portal?: boolean };
const EDGE_LIST = EDGES as Edge[];
const EI: Record<string, number> = Object.fromEntries(EDGE_LIST.map((e, i) => [e.id, i]));

/** Gross forward flow (mL/s, never below 0) of each portosystemic edge by vessel id, the learner's own shunts (`custom`), the sinusoids and what they add to. */
export interface GrossFlows { byEdge: Record<string, number>; custom: number; sinusoid: number; shunted: number; total: number; share: number }

/** The one place that maps the model's numbers to flows by name; a flow the engine exposes by itself later is read here and nowhere else. */
const readFlow = (Q: ArrayLike<number>) => (id: string) => Math.max(0, Q[EI[id]!] || 0);

export function grossFlows(Q: ArrayLike<number>, customShunts: Record<string, unknown> | null = null): GrossFlows {
  const q = readFlow(Q), byEdge: Record<string, number> = {};
  let shunted = 0, custom = 0;
  for (const id of PORTOSYSTEMIC_EDGES as string[]) { byEdge[id] = q(id); shunted += byEdge[id]; }
  for (const e of EDGE_LIST) if (e.shunt === 'custom' && !e.portal && customShunts?.[e.id]) custom += q(e.id);
  shunted += custom;
  const sinusoid = q('SIN_RR') + q('SIN_LL'), total = shunted + sinusoid;
  return { byEdge, custom, sinusoid, shunted, total, share: total > 0 ? shunted / total : 0 };
}
