// @ts-check

// The engine's stent readers that write into a list the caller brings: their `out = null` default types the list as null only (and the result as `{}`).
// Typed here, once, until the engine repo says `@param {number[]} [out]`; the functions are the engine's own, not copies.
import * as geom from './hales/portal/stent-geom.js';
import * as topology from './hales/portal/topology.js';

/** @typedef {'stenosis' | 'reduction' | null} GateKind */
/**
 * @typedef {{ stentBand(d: number | undefined, ref: number[], out?: number[] | null): number[],
 *   gateKindsOf(end: number, red: number, site: string | undefined, out?: GateKind[] | null): GateKind[],
 *   gateKindsFromParams(params: object, id: string, kind: string | null, out?: GateKind[] | null): GateKind[] }} StentGeomApi
 */
/** @typedef {{ stentReadsOf(params: object, id: string, v: number, out?: number[] | null): number[] | null }} StentTopologyApi */
/** @type {StentGeomApi} */
const g = geom;
/** @type {StentTopologyApi} */
const t = topology;

/** @type {(d: number | undefined, ref: number[], out?: number[]) => number[]} */
export const stentBand = (d, ref, out) => g.stentBand(d, ref, out);
/** @type {(end: number, red: number, site: string | undefined, out?: GateKind[]) => GateKind[]} */
export const gateKindsOf = (end, red, site, out) => g.gateKindsOf(end, red, site, out);
/** @type {(params: object, id: string, kind: string | null, out?: GateKind[]) => GateKind[]} */
export const gateKindsFromParams = (params, id, kind, out) => g.gateKindsFromParams(params, id, kind, out);
/** @type {(params: object, id: string, v: number, out?: number[]) => number[]} */
export const stentReadsOf = (params, id, v, out) => /** @type {number[]} */ (t.stentReadsOf(params, id, v, out));
