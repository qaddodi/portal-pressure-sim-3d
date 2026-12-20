// The share of the liver-bound blood that bypasses the liver: the one definition the shunt fraction tile (metrics.js) and the hyperdynamic
// circulation's drive (engine.js slowStep) read, so the two cannot differ.
//
// Shunted: the forward flow through every portosystemic collateral and made shunt (topology.js PORTOSYSTEMIC_EDGES), a stent (TIPS, DIPS)
// in full (28 Nov 2026, his ruling: part of it is arterial blood that recirculated through the sinusoids, but it skipped the liver's work all
// the same, so a wider stent always reads higher), and the learner's own stents into a systemic vein. Over that plus the flow through the
// sinusoids. Pure; allocates nothing.
import { PORTOSYSTEMIC_EDGES, EDGES } from './topology.js';

const STENTS = new Set(['TIPS', 'DIPS']);   // alloc-rare: made once
const CUSTOM = EDGES.filter((e) => e.shunt === 'custom' && !e.portal).map((e) => e.id);   // alloc-rare: made once

/** The one selector of where the liver-bound blood goes (audit H2, 20 Dec 2026): the GROSS forward flow (mL/s, never below 0, so a reversed route reads 0 and takes no one else's share) through each
 *  route, the sinusoids, and the one total every share is taken against. Written into `out` (and `out.routes`, made on the first call and reused: nothing is allocated after it). `Q` is the flow
 *  array to read (the settled Q or the shown Qf), indexed by `ei`; `params.customShunts` says which stent-tool shunts are in.
 *   routes     id → flow for every named route, in PORTOSYSTEMIC_EDGES order: the collaterals C1b (gastroesophageal), C3 (paraumbilical), C4 (rectal), C5 (gastrorenal), C6 (splenorenal), C7
 *              (retroperitoneal), the stents TIPS and DIPS, and the surgical shunts S_PC, S_DSR, S_MC; and each stent-tool shunt that is in, under its edge id
 *   custom     the stent-tool shunts' flow together (the sum of those routes' entries, which are not in PORTOSYSTEMIC_EDGES)
 *   stentQ     the TIPS and DIPS together
 *   sinusoid   the flow through the two lobes' sinusoids
 *   shunted    every route's flow together (the named routes and the stent-tool shunts)
 *   total      shunted + sinusoid, the denominator: the TIPS share the chart prints is routes.TIPS / total, so 35.46 mL/s of 46.72 is 75.9 % (tips-complete:1)
 *   share      shunted / total, 0 to 1 (0 with no flow at all): the shunt fraction tile and the hyperdynamic drive's input
 *  A route's part of the whole is routes[id] / total; the parts and the sinusoid add up to total, so a chart that groups routes into "Other" compares each against this one denominator. */
export function shuntRoutesOf(Q, ei, params, out) {
  const routes = out.routes || (out.routes = {});   // alloc-rare: made on the first call, reused after
  let shunted = 0, stentQ = 0;
  for (let i = 0; i < PORTOSYSTEMIC_EDGES.length; i++) {
    const id = PORTOSYSTEMIC_EDGES[i], k = ei[id];
    if (k == null) { routes[id] = 0; continue; }
    const v = Math.max(0, Q[k]);
    routes[id] = v;
    if (STENTS.has(id)) stentQ += v;
    shunted += v;
  }
  let custom = 0;
  for (let i = 0; i < CUSTOM.length; i++) {
    const id = CUSTOM[i], v = params.customShunts?.[id] ? Math.max(0, Q[ei[id]]) : 0;
    routes[id] = v; custom += v; shunted += v;
  }
  const sin = Math.max(0, Q[ei.SIN_RR]) + Math.max(0, Q[ei.SIN_LL]);
  out.custom = custom; out.stentQ = stentQ; out.sinusoid = sin; out.shunted = shunted; out.total = shunted + sin;
  out.share = Math.min(1, Math.max(0, shunted / Math.max(1e-6, shunted + sin)));
  return out;
}

/** Forward flow through the shunts (mL/s) and through the sinusoids, and the share, written into `out` (shuntRoutesOf, the per-route form of the same sum). `Q` is the flow array to read (the
 *  settled Q or the shown Qf), indexed by `ei`. `stentQ` is the stents' part of `shunted`. */
export function shuntShareOf(Q, ei, params, out) {
  return shuntRoutesOf(Q, ei, params, out);
}
