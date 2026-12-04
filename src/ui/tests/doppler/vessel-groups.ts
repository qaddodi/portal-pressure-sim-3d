// The vessels the Doppler probe can sample, grouped, with their full names (the Tests Doppler's vessel menu: VesselMenu.tsx), and the one label rule for its button: the full name when it has
// room, else the vessel's standard abbreviation from the probe table (CHA, RPV, RHV…), never an ellipsis (Mohammad, 4 Dec: "When there is no space for the name of the vessel in the drop down
// selector it should use abbreviated name"; tests/vessel-label-fits.test.ts).
import { PROBES, EI } from './copied/doppler-tables.copied.js';
import { EDGES } from '../../../engine/hales/portal/topology.js';
import { measure } from '../../charts/measure.ts';

type Probe = { id: string; kind: string; short: string };
const GROUPS: readonly (readonly [string, readonly string[]])[] = [
  ['Portal', ['portal']], ['Hepatic veins and IVC', ['hepatic', 'ivc']], ['Arteries', ['artery']], ['Shunts and collaterals', ['tips', 'collateral']],
];
export const vesselName = (id: string): string => EDGES[EI[id]!]?.label ?? id;
/** The vessel's standard abbreviation: the probe table's `short`, the one the Doppler's strip and foot name it by. */
export const vesselShort = (id: string): string => (PROBES as Probe[]).find((p) => p.id === id)?.short ?? vesselName(id);
/** The vessels the Doppler probe can sample, in groups, each with its full name. */
export const VESSEL_GROUPS = GROUPS.map(([g, kinds]) => ({ group: g, vessels: (PROBES as Probe[]).filter((p) => kinds.includes(p.kind)).map((p) => ({ id: p.id, name: vesselName(p.id) })) }));
/** The button's words for `id`: the full name when it is set whole in `beside` px (the row's room beside the display and the two tools, less the chevron) at `size` px and `weight`, else
 *  the abbreviation there. When even that has no room (a sideways phone's card dragged to its narrowest), the row wraps (doppler-card.css) and the vessel takes a line of its own, `alone` px:
 *  the full name there when it fits, else the abbreviation. Never an ellipsis, never cut. */
export function vesselLabel(id: string, beside: number, size: number, weight: number, alone = beside): { text: string; short: boolean; wrap: boolean } {
  const full = vesselName(id), short = vesselShort(id), fits = (t: string, room: number) => measure(t, size, weight) <= room + 0.5;
  if (fits(full, beside)) return { text: full, short: false, wrap: false };
  if (fits(short, beside)) return { text: short, short: true, wrap: false };
  return fits(full, alone) ? { text: full, short: false, wrap: true } : { text: short, short: true, wrap: true };
}
