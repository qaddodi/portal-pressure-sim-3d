// WHEN A VESSEL MEANDERS in the 3D figure (copy-b3-data.mjs: the one place the original courses are made; tests/vessel-wobble.test.ts pins it).
/** WHEN A VESSEL MEANDERS (Mohammad, 21 Nov: "IVC SVC from right atrium still not smooth and zigzagged"). The art bends each vein by a sine of up to 4.5 units, per ENGINE PIECE (stage-paths.js).
 *  At that scale that is a ripple under a pixel. The 3D figure zooms to a vessel's calibre, where a wave a fraction of a calibre deep is a wall that wobbles and steps, and every piece of one vein
 *  (IVC_IS_1, IVC_IS, IVCS_RA; SVC_RA_1, SVC_RA, V_UP) waves out of step. A wave deeper than the vessel is wide stays; a shallower one (MEANDER_MIN_R of the radius) is a wobble: smooth course.
 *  The calibre is the figure's own rule (stage.js vesselPx of the engine diameter, the cava and the superior cava at 0.72: network.ts widthPx), halved. */
import { JUNCTION_PIECES } from '../src/engine/hales/portal/topology.js';
export const MEANDER_MIN_R = 1;
/** The veins that keep their wave: the intrahepatic cava IVC_IS is the HOST of the hepatic veins' junction skin (a side arm at u = 0.77, IVCS), and with its stretch straight the skin planner cannot place the right hepatic vein's seam (its hull rule fails on every ring, 'ring 2 vertex 8
 *  is inside the hull'), so the confluence would fall back to the old joins. Its wave is behind the liver (the veil); the right atrium column above it is calm. Open: make the planner take a straight host (docs in the report of 21 Nov).
 *  MHV_IVC and LHV_IVC, the other two side arms of that skin, keep theirs too: with the host's neighbour IVCS_RA calm AND both calm, the skin's far wall bulges 0.065 R off the trunk (tests/skin-through.test.ts allows 0.04); either one alone keeps it inside. They end behind the liver and are not the vessels seen at the atrium. */
export const MEANDER_KEPT = new Set(['IVC_IS', 'MHV_IVC', 'LHV_IVC']);
// (the pieces of each cava host, read from the engine's junction table, never listed)
const piecesOf = (host) => JUNCTION_PIECES[host] ?? [host];
export const CAVA_PIECES = new Set([...piecesOf('ILI_IVC'), ...piecesOf('IVC_IS'), 'IVCS_RA', ...piecesOf('SVC_RA'), 'V_UP']);
/** A vessel's radius in the original figure's units (stage.js vesselPx of its engine diameter, an artery half of it, a liver bed fixed; the cava and the superior cava at 0.72: network.ts
 *  widthPx), before the meander. */
export function calibreOf(e, TOPO) {
  const d = e.id.startsWith('IVC') || e.id.startsWith('ILI_IVC') ? TOPO.EDGES.find((x) => x.id === 'IVC_IS').d : e.d ?? e.dMax ?? (TOPO.dMinOf(e) || 3);
  const vein = 1.3 * Math.max(2.6, 2.0 * Math.pow(Math.max(0.1, d), 0.72));
  const artery = e.kind === 'artery' || e.kind === 'arteriole';
  const w = e.kind === 'liver' ? (e.zone === 'sin' || e.zone === 'inter' || e.zone === 'post' ? 3.6 : 5.2) : artery ? Math.max(1.8, vein * 0.5) : vein * (CAVA_PIECES.has(e.id) ? 0.72 : 1);
  return w / 2;
}
export function meanderWanted(e, raw, TOPO) {
  if (e.kind === 'collateral' || MEANDER_KEPT.has(e.id)) return true;   // (a collateral is tortuous by nature, and dilates: its wave is the vessel)
  let L = 0;
  for (let i = 1; i < raw.length; i++) L += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
  const amp = Math.min(4.5, L * 0.02);
  const w = 2 * calibreOf(e, TOPO);
  return amp >= MEANDER_MIN_R * (w / 2);
}

/** HOSTS KEEP THE COURSE THEIR COLLATERALS WERE DRAWN AGAINST. A collateral or shunt ends at a fixed point on a vein's wall; straighten the vein and the end stands off it, which the skins take
 *  for no landing (the portocaval shunt and the lumbar collateral lost their skin, the azygos arch the coronary collateral's). So such a vein keeps its wave. `ends`: end points of growing vessels;
 *  `own`: the vein's course as the original bends it; `r`: its radius. */
export const HOST_REACH_R = 2.5;
export function hostsLanding(ends, own, r) {
  for (const q of ends) for (let i = 0; i < own.length; i++) if (Math.hypot(own[i][0] - q[0], own[i][1] - q[1]) <= HOST_REACH_R * r) return true;   // (an end at the vein's own node counts: the approach to a collateral that leaves the node, a catheter's route into it, was drawn against the wave's slope there)
  return false;
}
