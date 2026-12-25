// @ts-check
// A vein split in pieces where a shunt or collateral joins it part-way along (topology.js JUNCTIONS) is one vein to a reader: its name, its note and its
// short label are the host's on every piece. `withPieces(table)` gives each piece the host's entry of a table keyed by vessel id (an entry already
// there stays), and returns the table.
import { JUNCTION_PIECES } from '../../../engine/hales/portal/topology.js';
/** Every piece of the vein a vessel id belongs to (the id alone for a vein that is whole), in order along the vein. */
export function piecesOf(/** @type {string} */ id) {
  for (const ids of Object.values(JUNCTION_PIECES)) if (ids.includes(id)) return ids;
  return [id];
}
/** The vessel at the start of a vein (its first piece when the vein is cut where a shunt joins it, the vein itself when whole). */
export const firstPiece = (/** @type {string} */ id) => piecesOf(id)[0];
/** Every piece of every vein named in a list of vessel ids (a list of ids written for whole veins), in order, each once. */
export const expandPieces = (/** @type {string[]} */ ids) => [...new Set(ids.flatMap(piecesOf))];
