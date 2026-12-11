// What scripts/gen-shunt-courses.mjs lays for each added shunt (Add shunt: CUSTOM_EDGES), and what it lays it among: read from the figure, never typed.
// Each end's vein is the one its engine station names (custom-course.ts customHost); the end lands on the stretch of that vein the figure draws solid, or, where that piece
// has none, on the nearest piece of the same whole vein that does (Mohammad, 11 Dec: "Can't have the shunt join the faded portion of the vessel"). A vein drawn receded along all
// of its length (the cava, the renal vein: fades.ts CAVA_LIKE, RECEDE) is solid at its own level, and the shunt fades into it there (11 Dec, the fade hand-off).
// Pure data on NETWORK: the generator and tests/shunt-courses.test.ts both read it, so the table's signature changes whenever what it was laid from does.
import { CUSTOM_EDGES } from '../../src/scene/circuit/data.copied.ts';
import { NODES } from '../../src/engine/hales/portal/topology.js';
import { NETWORK, NETWORK_BY_ID, radiusOf, widthPx, type NetVessel } from '../../src/scene/vessels/network.ts';
import { vesselAlphaAt } from '../../src/scene/vessels/fade-alpha.ts';
import { CAVA_LIKE, CAVA_RECEDE, RECEDE } from '../../src/scene/vessels/fades.ts';
import { WHOLE_OF, WHOLE_PIECES } from '../../src/scene/anatomy/whole-pieces.ts';
import { customHost } from '../../src/scene/circuit/custom-course.ts';
import { solidSpan, type RouteVessel, type V } from './shunt-router.ts';

/** The diameter (mm) every added shunt is laid at: the Add shunt's own. */
export const LAY_MM = 10;

/** The vessels a shunt keeps clear of: every vessel the figure draws on the body (not the liver's own tree, not a map-only stretch). */
export function routeVessels(): RouteVessel[] {
  return NETWORK.filter((v) => v.pts.length > 1 && v.kind !== 'liver' && !v.id.includes('~'))
    .map((v) => ({ id: v.id, pts: v.pts as V[], radius: v.radius, ...(WHOLE_OF[v.id] ? { whole: WHOLE_OF[v.id] } : {}) }));
}

/** The opacity a piece is drawn at where it is solid: a receded vein's own level, else the most its whole vein is ever drawn. */
function solidLevel(piece: string): number {
  if (CAVA_LIKE.has(piece)) return CAVA_RECEDE;
  const k = RECEDE[piece];
  if (k != null) return k;
  const whole = WHOLE_OF[piece], ps = whole ? WHOLE_PIECES[whole]! : [piece];
  let m = 0;
  for (const p of ps) {
    const c = NETWORK_BY_ID.get(p)?.pts;
    if (!c || c.length < 2) continue;
    for (let i = 0; i <= 60; i++) { const q = c[Math.round((i / 60) * (c.length - 1))]!; m = Math.max(m, vesselAlphaAt(p, i / 60, q[0], q[1])); }
  }
  return m;
}
/** A piece's solid stretch, as shares of its length. */
export function solidOf(piece: string): [number, number] | null {
  const v = NETWORK_BY_ID.get(piece);
  if (!v || v.pts.length < 2) return null;
  return solidSpan(v.pts as V[], (u, x, y) => vesselAlphaAt(piece, u, x, y), solidLevel(piece));
}

/** Where one end may land: the piece and its solid stretch. */
export interface EndJob { readonly piece: string; readonly span: readonly [number, number] }
/** `a`, `b`: where each end lands first; `as`, `bs`: every place it may land, best first (its own piece, then the other pieces of its whole vein nearest its station). */
export interface ShuntJob { readonly id: string; readonly r: number; readonly a: EndJob | null; readonly b: EndJob | null; readonly as: readonly EndJob[]; readonly bs: readonly EndJob[] }

const stationName = (n: string): string | undefined => (NODES as { id: string; label?: string }[]).find((q) => q.id === n)?.label;
const nearest = (v: NetVessel, p: readonly number[]): number => Math.min(...v.pts.map((q) => Math.hypot(q[0] - p[0]!, q[1] - p[1]!, q[2] - p[2]!)));
function endJobs(host: NetVessel, station: readonly number[]): EndJob[] {
  const own = solidOf(host.id), whole = WHOLE_OF[host.id], rest: (EndJob & { d: number })[] = [];
  for (const p of whole ? WHOLE_PIECES[whole]! : []) {
    const sp = p === host.id ? null : solidOf(p), v = NETWORK_BY_ID.get(p);
    if (sp && v) rest.push({ piece: p, span: sp, d: nearest(v, station) });
  }
  rest.sort((x, y) => x.d - y.d);
  return [...(own ? [{ piece: host.id, span: own }] : []), ...rest.map(({ piece, span }) => ({ piece, span }))];
}

/** Every added shunt's job, in CUSTOM_EDGES order. */
export function shuntJobs(): ShuntJob[] {
  return CUSTOM_EDGES.map(([id, p, q]) => {
    const r = radiusOf(widthPx({ id, from: p, to: q, kind: 'shunt', shunt: 'custom' } as Parameters<typeof widthPx>[0], LAY_MM));
    const ha = customHost(p, stationName(p)), hb = customHost(q, stationName(q));
    const at = (h: { v: NetVessel; atStart: boolean }): readonly number[] => (h.atStart ? h.v.pts[0]! : h.v.pts[h.v.pts.length - 1]!);
    const as = ha ? endJobs(ha.v, at(ha)) : [], bs = hb ? endJobs(hb.v, at(hb)) : [];
    return { id, r, a: as[0] ?? null, b: bs[0] ?? null, as, bs };
  });
}
