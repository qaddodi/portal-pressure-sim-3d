// The vessels the Doppler probe can sample, grouped, with their full names (the one Vessel row of the card backs: VesselMenu.tsx).
import { PROBES, EI } from '../../tests/doppler/copied/doppler-tables.copied.js';
import { EDGES } from '../../../engine/hales/portal/topology.js';

type Probe = { id: string; kind: string };
const GROUPS: readonly (readonly [string, readonly string[]])[] = [
  ['Portal', ['portal']], ['Hepatic veins and IVC', ['hepatic', 'ivc']], ['Arteries', ['artery']], ['Shunts and collaterals', ['tips', 'collateral']],
];
export const vesselName = (id: string): string => EDGES[EI[id]!]?.label ?? id;
/** The vessels the Doppler probe can sample, in groups, each with its full name. */
export const VESSEL_GROUPS = GROUPS.map(([g, kinds]) => ({ group: g, vessels: (PROBES as Probe[]).filter((p) => kinds.includes(p.kind)).map((p) => ({ id: p.id, name: vesselName(p.id) })) }));

