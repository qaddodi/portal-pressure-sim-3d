import { EDGES, SHUNT_PORTAL, SHUNT_SYSTEMIC, SHUNT_PORTAL_VEINS, customShuntId } from '../../engine/hales/portal/topology.js';
import { procLabel } from '../../scene/procedures/kit/procedure-names.js';
export const NAMED_RULES: Record<string, ShuntRule> = {
    'RPV>RHV': { key: 'tips', label: procLabel('tips') },
    'PVH>IVCI': { key: 'dips', label: procLabel('dips') },
    'RPV>IVCS': { key: 'dips', label: procLabel('dips') },
    'CONF>IVCI': { key: 'portocaval', label: 'Portocaval shunt' },
    'SV>LRV': { key: 'dsrs', label: 'Distal splenorenal shunt' },
    'SVD>LRV': { key: 'dsrs', label: 'Distal splenorenal shunt' },
    'SMV>IVCI': { key: 'mesocaval', label: 'Mesocaval shunt' },
};
export interface ShuntRule { key: 'tips' | 'dips' | 'custom' | 'portocaval' | 'dsrs' | 'mesocaval'; label: string; id?: string }
/** The rule for a shunt from vessel `a` (its middle at ax, ay) to vessel `b` (bx, by): what it would make, or null. `edgeOf(id)` is the vessel's topology edge, `nodePos(node)` where a station is (the same plane as the points), `EI` the edge index. */
export function makeShuntRule({ edgeOf, nodePos, EI, hostEnds }: { edgeOf(id: string): { from: string; to: string }; nodePos(node: string): [number, number]; EI: Record<string, number | undefined>; hostEnds?(id: string): readonly string[] | null }): (a: string, b: string, ax: number, ay: number, bx: number, by: number) => ShuntRule | null {
  // The stations a vessel can be joined at: its own ends, or, for a piece of a split vein whose own ends are junction nodes (a middle piece of the right portal vein), the ends of the whole vein it is a piece of.
  const stationsOf = (id: string, set: readonly string[]): string[] => {
    const own = [edgeOf(id).from, edgeOf(id).to].filter((n) => set.includes(n));
    return own.length || !hostEnds ? own : (hostEnds(id) ?? []).filter((n) => set.includes(n));
  };
  function shuntRule(a: string, b: string, ax: number, ay: number, bx: number, by: number): ShuntRule | null {
    const ends = (id: string, set: readonly string[], x: number, y: number): string | undefined => stationsOf(id, set)
      .sort((m, n) => Math.hypot(nodePos(m)[0] - x, nodePos(m)[1] - y) - Math.hypot(nodePos(n)[0] - x, nodePos(n)[1] - y))[0];
    const pairs: [string, number, number, string, number, number][] = [[a, ax, ay, b, bx, by], [b, bx, by, a, ax, ay]];
    for (const [pe, px, py, se, sx, sy] of pairs) {
      // Each vessel is joined at its end nearer the other vessel.
      const pn = ends(pe, SHUNT_PORTAL, sx, sy), sn = ends(se, SHUNT_SYSTEMIC, px, py);
      if (!pn || !sn) continue;
      const named = NAMED_RULES[`${pn}>${sn}`];
      if (named) return named;
      const id = customShuntId(pn, sn);
      const ei = EI[id];
      if (ei != null) return { key: 'custom', id, label: EDGES[ei].label ?? '' };
    }
    return portalLinkRule(a, b, ax, ay, bx, by);
  }
  // Two portal-system veins (13 Nov 2026): the shunt joins each at its end nearer the other when a link between those two stations exists; when they are
  // already joined by a vessel (or are one station), the pair of ends with a link that lie nearest the other vessel decide, so the splenic vein dropped
  // on the right portal vein still makes a splenic vein to portal vein shunt.
  function portalLinkRule(a: string, b: string, ax: number, ay: number, bx: number, by: number): ShuntRule | null {
    const ends = (id: string) => stationsOf(id, SHUNT_PORTAL_VEINS);
    const na = ends(a), nb = ends(b);
    if (!na.length || !nb.length) return null;
    const near = (n: string, x: number, y: number) => { const q = nodePos(n); return Math.hypot(q[0] - x, q[1] - y); };
    let pick: { away: number; id: string } | null = null;
    for (const m of na) for (const n of nb) {
      if (m === n) continue;
      const id = EI[customShuntId(m, n)] != null ? customShuntId(m, n) : EI[customShuntId(n, m)] != null ? customShuntId(n, m) : null;
      if (!id) continue;
      const away = near(m, bx, by) + near(n, ax, ay);
      if (!pick || away < pick.away) pick = { away, id };
    }
    const pi = pick ? EI[pick.id] : undefined;
    return pick && pi != null ? { key: 'custom', id: pick.id, label: EDGES[pi].label ?? '' } : null;
  }
  return shuntRule;
}
