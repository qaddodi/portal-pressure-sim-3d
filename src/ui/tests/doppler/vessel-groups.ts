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
/** The button's words for `id` in `room` px of text (the button's room less its chevron): the full name when it is set whole in that room at `size` px and `weight`, else the abbreviation. */
export function vesselLabel(id: string, room: number, size: number, weight: number): { text: string; short: boolean } {
  const full = vesselName(id);
  return measure(full, size, weight) <= room + 0.5 ? { text: full, short: false } : { text: vesselShort(id), short: true };
}
