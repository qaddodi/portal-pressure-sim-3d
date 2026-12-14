// The printed notes' air round the subject of every figure that is not a whole-figure frame (14 Dec 2026, the notes art-direction review item 10, "Hard crops"; the design lead's ruling: the rounded
// tile stays (Mohammad, 13 Dec), the fault is the SUBJECT cut by the tile; then, on the next render, "extend the framing rule to every close-up kind"). The app frames a shot to fill 92 to 96% of the
// free room (the lobule's corners 2% from the edge: shots.ts LOBULE_SHARE, "4 % air"): right on the screen, where the room's edge is the figure's edge. On paper the picture is cropped to that same
// room and then faded or clipped at its own frame, so a hexagon's corners, a station's cuff, the catheter's tip and vein or an organ of a close view stood in the fade or were cut by the tile.
// While the notes take their pictures the walks set `inset`; the camera then frames a shot in the room less that inset on every side, about its middle, so the subject (what the shot keeps: its half
// extents and its kept stations) lies whole inside the tile with the fade's width of paper round it. The catheter's chase camera is fitted by the same smaller room (`airSize`, scene-link.ts).
// A whole-figure frame (`Shot.fill`: the Fit frame, a talk's overview) is left as it is: its ends fade by design. The crop is not changed: the tile is the room as before. Nothing else reads or
// writes `inset`, so the app is as it was (it is null there).
import type { Room } from './room.ts';

export const notesFrame: {
  /** The air to keep inside the figure's frame, px, for a room w by h px; null off the notes. */
  inset: ((w: number, h: number) => number) | null;
} = { inset: null };

/** A room w by h less the notes' air on every side (never under a quarter of it, so a degenerate stage cannot collapse the frame); the size itself off the notes. */
export function airSize<T extends { w: number; h: number }>(room: T): { w: number; h: number } {
  const air = notesFrame.inset;
  if (!air || !(room.w > 1) || !(room.h > 1)) return room;
  const k = air(room.w, room.h);
  return { w: Math.max(room.w / 4, room.w - 2 * k), h: Math.max(room.h / 4, room.h - 2 * k) };
}

/** The room a shot is framed in: `room` less the notes' air on every side, about its middle; `room` itself for a whole-figure frame (the shot has a `fill`) or off the notes. */
export function airRoom(room: Room, shot: { fill?: number } | null | undefined): Room {
  if (!notesFrame.inset || shot?.fill) return room;
  const a = airSize(room);
  return a.w === room.w && a.h === room.h ? room : { ...room, x: room.x + (room.w - a.w) / 2, y: room.y + (room.h - a.h) / 2, w: a.w, h: a.h };
}
