// What a tap on the figure selects, as the original pick does (stage.js pick): a vessel opens its card, an organ (liver with its lobe, heart, spleen) opens its card, the belly's
// fluid opens the Ascites instrument, and a tap on nothing puts the selection away. A second tap on what is already selected puts it away (a phone's way to close a card).
// A double tap on a named structure frames it (structureShot, below).
import type { FigureHit } from '../../scene/organs/pick.ts';
import { passScenePick, scenePicksHeld, selectStructure, useSelection } from './selection.ts';
import type { Shot } from '../../scene/camera/shots.ts';
import { boxOfNames, growBox3, type Box3 } from '../../scene/anatomy/source.ts';
import { NETWORK } from '../../scene/vessels/network.ts';
import { STATIONS } from '../../scene/labels/stations.ts';
import { box3ToShot, withStations } from '../../decks/hp/cams.ts';

/** `pick` lights or clears a vessel in the scene (sceneApi.pick: it also selects the vessel); `picked` is the vessel lit now; `body` is whether the figure is the body (its taps mean something only there). */
export function tapSelect(hit: FigureHit | null, io: { picked: string | null; pick(id: string | null): void; body: boolean }, toggle = true): void {
  // the shunt waiting for its target takes the tap, straight from the figure: a vessel is its target (or not: the targets stay lit), nothing calls it off; an organ is no target and changes nothing
  if (scenePicksHeld()) { if (hit?.type !== 'organ') passScenePick(hit?.type === 'edge' ? hit.id : null); return; }
  const cur = useSelection.getState().sel;
  if (hit?.type === 'edge') { io.pick(toggle && hit.id === io.picked ? null : hit.id); return; }
  if (hit?.type === 'organ') {
    if (cur?.type === 'edge') io.pick(null);
    if (toggle && cur?.type === 'organ' && cur.id === hit.id && (cur.lobe ?? null) === (hit.lobe ?? null)) { selectStructure(null); return; }
    selectStructure(hit.id === 'abdomen' ? { type: 'organ', id: 'abdomen' } : { type: 'organ', id: hit.id, ...(hit.lobe ? { lobe: hit.lobe } : {}) });
    return;
  }
  io.pick(null);
  if (io.body && cur?.type === 'organ') selectStructure(null);
}

// A double tap (or a double click) on a named vessel or organ frames it (camera audit F4, owner 3 Dec: "tap a name to frame it", free play only).
// The frame is a slide's, by the slides' own rules, never a rule of its own: the subject's placed box with the room the original camera leaves round named
// things (anatomy growBox3, what a slide's `{ on: [name] }` camera frames), as a body shot at the slides' nearest distance (decks/hp/cams.ts box3ToShot),
// grown to hold the dots of the stations that name it (withStations: their labels keep KEEP_PX inside the room); the room solver then fits it at
// FILL (92%) of the room the cards leave (camera/room.ts effectiveDistance). Nothing here is new anatomy: the boxes are the placement's, or for a vessel the
// placement keys otherwise, the vessel network's own course.

/** The stations whose labels name this structure: a vessel's (or one piece of a stretch it names), or an organ's own name. */
export function namingStations(hit: FigureHit): string[] {
  if (hit.type === 'organ') return STATIONS.filter((s) => s.id === `organ:${hit.id}`).map((s) => s.id);
  return STATIONS.filter((s) => s.vessel === hit.id || !!s.pieces?.includes(hit.id)).map((s) => s.id);
}

/** A drawn vessel's box from the network's own course, its radius round it: the vessels the placement names by another key (a stretch's piece such as V_SPL_1, a feeder). */
function courseBox(id: string): Box3 | null {
  const v = NETWORK.find((n) => n.id === id);
  if (!v?.pts.length) return null;
  const r = v.radius, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of v.pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i]!, p[i]!); hi[i] = Math.max(hi[i]!, p[i]!); }
  return [lo[0]! - r, lo[1]! - r, lo[2]! - r, hi[0]! + r, hi[1]! + r, hi[2]! + r];
}

/** The shot that frames `hit` as a slide would, or null when the placement has no box for it (the belly's fluid, a learner's own shunt): the caller keeps the ×2 zoom. */
export function structureShot(hit: FigureHit | null): Shot | null {
  if (!hit || (hit.type === 'organ' && hit.id === 'abdomen')) return null;
  const box = boxOfNames([hit.id]).box ?? (hit.type === 'edge' ? courseBox(hit.id) : null);
  if (!box) return null;
  return withStations(box3ToShot(growBox3(box)), namingStations(hit));
}
