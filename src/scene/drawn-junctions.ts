// Where the DRAWING cuts each vein (8 Dec 2026, Mohammad: "Just revert to how it was before all this stupid re weld").
// The engine's junction table says where the TIPS drains for the PRESSURES: RHV_T at 0.95 of the right hepatic vein since hales-engine PR 68 (the stent ends at the
// cava). The DRAWING does not follow that one number: the picture keeps the right hepatic vein's cut where it stood before the pin moved (0.529), which is the
// course and junction the owner approved (the cava, the three hepatic veins' mouths and the TIPS's end as drawn up to 58146e8d0). Every place that draws a vein's cut
// (the Anatomy's placed network, its pieces, the Circuit's map cuts) reads THIS table, never the engine's `at` directly (tests/drawn-junctions.test.ts).
// Pieces, nodes, hosts and ends are the engine's own; only a share named in DRAWN_AT is changed.
import { JUNCTION_ROWS, JUNCTION_CHAINS } from '../engine/hales/portal/topology.js';
import type { JunctionRow } from '../engine/hales/portal/junctions.js';

/** The shares the drawing keeps where the engine has since moved on (node -> the share of its host the drawing cuts at). */
export const DRAWN_AT: Readonly<Record<string, number>> = Object.freeze({ RHV_T: 0.529 });

/** The engine's junction rows, with the drawing's own share where DRAWN_AT names the node. */
export const DRAWN_ROWS: readonly JunctionRow[] = JUNCTION_ROWS.map((r) => (DRAWN_AT[r.node] === undefined ? r : { ...r, at: DRAWN_AT[r.node]! }));

type Chain = { host: string; nodes: string[]; at: number[]; taps: [string, number][][] };
/** The engine's chains (a host's junctions in order), with the drawing's share where DRAWN_AT names the node. The order of a host's nodes is the engine's: a DRAWN_AT share must keep it. */
export const DRAWN_CHAINS: readonly Chain[] = (JUNCTION_CHAINS as Chain[]).map((c) => {
  const at = c.nodes.map((n, i) => DRAWN_AT[n] ?? c.at[i]!);
  for (let i = 1; i < at.length; i++) if (!(at[i]! > at[i - 1]!)) throw new Error(`the drawn cut of ${c.host} is out of the table's order at ${c.nodes[i]}`);
  return { ...c, at };
});

/** Where the engine ends a shunt in its host vein, and where the drawing cuts the same node; null when the shunt has no such row.
 *  A stent DEVICE follows the engine's share (tips-course.ts): it is not a cut of the drawing. */
export function shuntEndOf(shunt: string): { node: string; host: string; engineAt: number; drawnAt: number } | null {
  const row = JUNCTION_ROWS.find((r) => r.ends.some(([id, end]) => id === shunt && end === 'to'));
  return row ? { node: row.node, host: row.host, engineAt: row.at, drawnAt: DRAWN_AT[row.node] ?? row.at } : null;
}
