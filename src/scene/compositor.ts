// THE COMPOSITOR: the one place that says how the figure is put together on screen (GFX-01 and GFX-11 of the 2 Dec graphics review).
//
// The figure is a 2D layer stack drawn on a depth renderer. Two passes over a cleared depth (scene/parts/render.ts): the organs (camera layer 0), then the vessels over them (VESSEL_LAYER),
// so no organ's relief can ever hide a vessel. Everything that decides who is over whom inside a pass was, until now, a number written where it was used: 51 `renderOrder` assignments and five
// stencil bits chosen by comment (bit 4 had two owners). This file owns all three tables, and tests/compositor.test.ts pins them:
//   1. PASSES: the passes, in the order they are drawn, with the camera layer each draws and what is cleared before it.
//   2. STENCIL: every stencil bit, its owner, and the passes it is written or read in. No two owners share a bit (not even in different passes: the stencil is not cleared between them while the
//      depth of field is on, so a shared bit would leak from one pass into the next, GFX-11). The lint rule `stencil-bit-literal` stops a bit being written as a bare number anywhere else.
//   3. ORDER: the draw order inside a pass, as named bands. The lint rule `render-order-literal` stops a bare number being assigned to a `renderOrder` anywhere else.
// What this file does NOT own: the occlusion between vessels and organs (scene/occlusion.ts reads it as data) and the line pass (scene/outline/).
import { CAMERA_LAYERS, VESSEL_LAYER } from './layers.ts';

export { CAMERA_LAYERS };

/** The figure's passes in drawing order. `layer` is the camera layer the pass draws. `clear` says what is cleared before it, `unlessDof` that the depth
 *  of field keeps the first pass's depth for the second. */
export const PASSES = {
  organs: { layer: 0, clear: 'colour, depth and stencil', unlessDof: false },
  vessels: { layer: VESSEL_LAYER, clear: 'depth and stencil', unlessDof: true },
} as const;
export type PassName = keyof typeof PASSES;

/** The stencil bits (the buffer has 8). Each is written by exactly one owner; `passes` are the passes it is written and read in. */
export const STENCIL = {
  /** The micro parts' ink (the strands, the lobule's vessels): a pixel takes the line once, so strands crossing each other and their vein show one outline round the union (micro3d/cel.ts). */
  MICRO_INK: 1,
  /** The gut is one see-through surface: each gut fill marks the pixels it drew and a later gut fill leaves a marked pixel alone (organs/layer.ts GUT_RENDER). */
  GUT_FILL: 2,
  /** The caudate lobe's fill marks its pixels so its ink draws only where the fill is not (organs/layer.ts). */
  CAUDATE: 4,
  /** The focus reveal: the occluder's silhouette, cleared where the hidden organ draws (organs/layer.ts buildFocusReveal). */
  REVEAL: 8,
  /** An opaque vessel surface (tubes, the cava veil, junction skins): the crossing shadow draws only where it is set (vessels/cel-ink.ts). Was bit 4, the caudate's: GFX-11. */
  VESSEL: 16,
} as const;
export type StencilOwner = keyof typeof STENCIL;

/** Who writes each bit and in which pass: the table the test reads. A new use of the stencil adds a row here, with a new bit. */
export const STENCIL_USERS: ReadonlyArray<{ owner: StencilOwner; passes: readonly PassName[]; what: string }> = [
  { owner: 'MICRO_INK', passes: ['organs'], what: 'micro parts: one line per pixel' },
  { owner: 'GUT_FILL', passes: ['organs'], what: 'the gut: one fill per pixel' },
  { owner: 'CAUDATE', passes: ['organs'], what: 'the caudate lobe: ink only outside its fill' },
  { owner: 'REVEAL', passes: ['organs'], what: 'the focus reveal: the occluder\'s silhouette' },
  { owner: 'VESSEL', passes: ['vessels'], what: 'vessel surfaces: where the crossing shadow may fall' },
];

/** The draw order (three.js `renderOrder`, ascending) of everything the figure draws, by band.
 *  Inside the organs' pass: the lobule's own space (before every organ: it is the organ's inside while diving), the flank and the ascites' back shell,
 *  the organs two slots each (fill, then its line), the gut's slots (a depth pass, the fills, the seat, the lines), the ascites pool over every organ,
 *  then the glows and marks. Inside the vessels' pass: the tubes (0), their veil copy (2), the crossing shadow (3), the thread (4), the glow (30),
 *  the devices (1000 and on). */
export const ORDER = {
  // the lobule's own space (micro3d/lobule3d.ts), in the organs' pass before every organ
  lobuleGround: -6, lobuleCells: -5, lobuleField: -3, lobuleCellPlate: -2.5, lobuleMarks: -2, bile: -1.8, lymph: -1.7, lobuleVessels: -1, lobuleScar: 0,
  // the disease layer under the organs
  flank: -1, shellBack: -0.5,
  /** Organs: slot `2 * rank` for the fill and `2 * rank + 1` for the line (organOrder). The gut has its own table below. */
  organStep: 2,
  /** The ascites pool: after every organ and its line (organs run to `2 * 9 + 1`). */
  pool: 19,
  /** The sinusoid's Kupffer cell and its nucleus (blended, writing depth), and its basement membrane / marks. */
  kupffer: 10, kupfferNucleus: 11, sinusoidFocus: 20, lobuleMark: 1,
  // the vessels' pass (vessels/vessel-object.ts, skin-object.ts, suture.ts)
  vesselTube: 0, vesselVeil: 2, crossingShadow: 3, thread: 4,
  /** A pinned or picked thing's highlight and the map's dots. */
  highlight: 20, mapDots: 20,
  /** The vessels' and the resistors' glow draws. */
  glow: 30,
  /** The Circuit's tubes and dots, the embolisation marks and the scope's ring. */
  marks: 60,
  /** The Circuit's plate, under its tubes. */
  mapPlate: -2,
  /** Tests devices (devices/device-object.ts): every device is after every vessel. */
  device: 1000, deviceGlow: 1001, shuntGuide: 1100,
  /** The inspector's markers (parts/inspect.ts): the last slot before the devices. */
  inspector: 999,
} as const;

/** The organ layer's slot for an organ of rank `rank` in the drawing order (back to front): its fill is `organOrder(rank)`, its line `organOrder(rank) +
 *  1`, its seat or shadow half a slot after the fill. */
export const organOrder = (rank: number): number => ORDER.organStep * rank;

/** The gut's slots (organs/layer.ts GUT_RENDER): a depth pass of every part first (`pre`, each pixel keeps only the nearest wall), then the fills (the
 *  tubes first), the stomach's seat, then every line. */
export const GUT_RENDER: Readonly<Record<string, { fill: number; ink: number; pre?: number; seat?: number }>> =
  { duodenum: { pre: 14, fill: 14.4, ink: 15.4 }, bowel: { pre: 14.05, fill: 14.5, ink: 15.5 }, colon: { pre: 14.1, fill: 14.6, ink: 15.6 }, stomach: { pre: 14.15, fill: 14.7, seat: 15, ink: 15.7 } };

/** The skin copies of a junction (vessels/skin/skin-object.ts): the front copy, the one under the organs, and the veil copy; and their camera layers. */
export const SKIN_COPY_ORDER = [ORDER.vesselTube, ORDER.vesselTube, ORDER.vesselVeil] as const;
export const SKIN_COPY_LAYER = [VESSEL_LAYER, 0, VESSEL_LAYER] as const;
