// The distances, search limits and room the printed names are placed by (names-clear.ts, names-joint.ts, names-settle.ts). Pure: no element is read here.
// Each value's ruling is in docs/decisions.md or the owner's audits of 14 to 17 Dec 2026.
import type { NameBox, Pt } from './grow.ts';

/** A name further than this from the point it names (in its own heights) with no leader of its own takes one to it on paper. */
export const LEAD_NEED = 0.6;
/** A leader shorter than this, in its name's heights, once its name is set on paper, is a stub: the name stands at its point and the leader is left off. */
export const STUB = 0.3;
/** The furthest a name is slid along its leader to clear another, in its lines. */
export const CLEAR_LINES = 2;
/** How far, in lines of a name, two names the page mentions are looked for a clear place before they are left met (CLEAR_LINES is the first reach). */
export const FAR_LINES = 8;
/** Names placed together: the most at once, the directions each is tried in, the tries before the search lets go,
 *  and how much dearer moving a name that was not in the way is than one that was. */
export const JOINT_MAX = 8, JOINT_DIRS = 24, JOINT_NODES = 32000, JOINT_BYSTANDER = 3;
/** How far, in a name's lines, its leader and its words keep from the point another name names (design lead's N3, 15 Dec). */
export const POINT_CLEAR = 0.6;
/** How far (in a name's lines) and in how many directions a name still met is looked for a clear place (names-settle.ts). */
export const SETTLE_LINES = 12, SETTLE_DIRS = 24;
/** A name over this many cells of the strong-ink grid sits on a vessel stroke (the notes proof's rule 4), and is looked for a spot within INK_LINES of its lines that covers fewer. */
export const STROKE_CELLS = 3, INK_LINES = 3;
/** A name still on a vessel at the end looks LEAVE_LINES, never into a panel letter's PANEL_LETTER_MM (docs/decisions.md). */
export const LEAVE_LINES = 12, PANEL_LETTER_MM = 10;
/** A name AWAY_LINES or more from its point with no calm place near looks as far as FAR_INK_LINES of where the app set it,
 *  then for the quietest spot: at most RELIEF of its strokes. */
export const FAR_INK_LINES = 4, AWAY_LINES = 5, RELIEF = [0.25, 0.5, 0.75] as const;
/** A stroke the app drew that is smaller than this share of the figure's width, and no leader, is a mark names keep off (MARK_AIR: how close). */
export const MARK_SHARE = 0.12, MARK_AIR = 1;
/** How near a bracket, in a name's lines, a name is its reading. */
export const BESIDE_LINES = 0.5;
/** A name nearer another name's point than its own is set again within OWN_LINES of its lines of its own point, where no point is nearer than OWN_RATIO of its own's distance.
 *  OWN_INK: a stroke cell's cost in lines; TWO_COST: how much dearer one line may be before two are taken. */
export const OWN_LINES = 5, OWN_RATIO = 1, OWN_INK = 0.01, TWO_COST = 0.5;
/** How close (in strong-ink cells) a name's words may come to a vessel, and how far (in its lines) it is moved from one. */
export const TOUCH_CELLS = 2, TOUCH_LINES = 1;
/** A one-line name over this many cells of strong ink, with no calm place in one line, is set in two lines where none lies under it. */
export const ACROSS_CELLS = 20, ACROSS_SLACK = 0.25;
/** A name HOME_FAR_LINES from its point, crowded or crossed, is looked for a place nearer it: at most HOME_SHARE of the way it stood;
 *  HOME_MET how close to another name is crowded; HOME_INK a stroke cell's cost in lines. */
export const HOME_FAR_LINES = 4, HOME_SHARE = 0.6, HOME_MET = 0.6, HOME_INK = 0.15;
/** The share of POINT_CLEAR a name's words keep from another name's point (lobule Fig. 1a, design lead's N3 remainder). */
export const WORDS_CLEAR = 0.5;

/** How far a figure's drawing runs past the type area at each side, mm (a bled figure, notes-wrap.ts bleedOf): its names are kept inside the type area, only the drawing bleeds. */
export interface Cut { l: number; r: number }
export const NO_CUT: Cut = { l: 0, r: 0 };
/** The names' room with the bled strip at each side taken off: no name stands in the margin or off the paper (owner, 15 Dec). */
export function cutRoom(room: Room, cut: Cut, unit: number): Room {
  if (!(unit > 0)) return room;
  return { ...room, x0: room.x0 + Math.max(0, cut.l) / unit, x1: room.x1 - Math.max(0, cut.r) / unit };
}
/** The box every printed name lies wholly inside: the figure's box as printed (its view, which the notes may have cut down: notes-wrap.ts trimEmpty) within its picture. */
export interface Room { x0: number; y0: number; x1: number; y1: number }
/** The air a name keeps from the figure's box, mm: the tile's rounded corner and the print's own setting of the letters never cut a letter off. */
export const EDGE_MM = 1;
/** A share of a name's estimated width that its printed letters may run past the estimate (grow.ts emOf), at its right: kept inside the figure's box too. */
export const WIDTH_SLACK = 0.06;
/** The room the names of a figure printed `unit` mm a unit stand in: its view within its picture, EDGE_MM inside. */
export function roomOf(vb: { x: number; y: number; w: number; h: number }, pic: { w: number; h: number }, unit: number): Room {
  const air = unit > 0 ? EDGE_MM / unit : 0;
  return { x0: Math.max(0, vb.x) + air, y0: Math.max(0, vb.y) + air, x1: Math.min(pic.w, vb.x + vb.w) - air, y1: Math.min(pic.h, vb.y + vb.h) - air };
}
/** Whether a name's box, its slack at its right, lies wholly inside the room. */
export const within = (r: NameBox, room: Room): boolean =>
  r.x >= room.x0 - 0.1 && r.y >= room.y0 - 0.1 && r.x + r.w * (1 + WIDTH_SLACK) <= room.x1 + 0.1 && r.y + r.h <= room.y1 + 0.1;
/** The move that brings a name wholly inside the room, or null where it is inside: along its leader where it has one and that line runs inward, else straight in.
 *  A name wider or taller than the room stands at its left or top. */
export function inward(b: NameBox, room: Room, a: Pt | null): { dx: number; dy: number } | null {
  const w = b.w * (1 + WIDTH_SLACK);
  const need = (lo: number, hi: number, x: number, size: number): number => (x < lo || size > hi - lo ? lo - x : x + size > hi ? hi - x - size : 0);
  const nx = need(room.x0, room.x1, b.x, w), ny = need(room.y0, room.y1, b.y, b.h);
  if (Math.abs(nx) < 0.01 && Math.abs(ny) < 0.01) return null;
  if (a) {
    // (the step t on the line from the name's middle toward the point it names that brings each side in, when the line runs that way)
    const ux = a.x - (b.x + b.w / 2), uy = a.y - (b.y + b.h / 2);
    const step = (n: number, u: number): number => (n ? (Math.sign(u) === Math.sign(n) && Math.abs(u) > 0.01 ? n / u : -1) : 0);
    const tx = step(nx, ux), ty = step(ny, uy), t = Math.max(tx, ty);
    if (tx >= 0 && ty >= 0 && t <= 1) {
      const m = { ...b, x: b.x + ux * t, y: b.y + uy * t };
      if (within(m, room)) return { dx: ux * t, dy: uy * t };
    }
  }
  return { dx: nx, dy: ny };
}
