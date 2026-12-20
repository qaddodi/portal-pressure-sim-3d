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

/** Forward flow through the shunts (mL/s) and through the sinusoids, and the share, written into `out`. `Q` is the flow array to read (the
 *  settled Q or the shown Qf), indexed by `ei`. `stentQ` is the stents' part of `shunted`. */
export function shuntShareOf(Q, ei, params, out) {
  let shunted = 0, stentQ = 0;
  for (let i = 0; i < PORTOSYSTEMIC_EDGES.length; i++) {
    const id = PORTOSYSTEMIC_EDGES[i], k = ei[id];
    if (k == null) continue;
    const v = Math.max(0, Q[k]);
    if (STENTS.has(id)) stentQ += v;
    shunted += v;
  }
  for (let i = 0; i < CUSTOM.length; i++) if (params.customShunts?.[CUSTOM[i]]) shunted += Math.max(0, Q[ei[CUSTOM[i]]]);
  const sin = Math.max(0, Q[ei.SIN_RR]) + Math.max(0, Q[ei.SIN_LL]);
  out.shunted = shunted; out.stentQ = stentQ; out.sinusoid = sin;
  out.share = Math.min(1, Math.max(0, shunted / Math.max(1e-6, shunted + sin)));
  return out;
}
