// The printed notes' air round the lobule and the sinusoid (14 Dec 2026, the notes art-direction review item 10, "Hard crops"; the design lead's ruling: the rounded tile stays (Mohammad, 13 Dec),
// the fault was the SUBJECT cut by the tile). The app frames the whole lobule to fill 96% of the free room, its hexagon's corners and glow 2% from the edge (shots.ts LOBULE_SHARE, "4 % air": right
// for the screen, where the room's edge is the figure's edge). On paper the picture is cropped to that same room and then faded or clipped at its own frame, so the hexagon's corners stood in the
// fade (Sites Fig. 10) and a station's cuff ran into it (Fig. 6). While the notes take their pictures the walks set `inset`; the camera then frames a lobule or sinusoid shot in the room less that
// inset on every side, about its middle, so the subject lies whole inside the tile with the fade's width of paper round it. The crop is not changed: the tile is the room as before. Nothing else
// reads or writes it, so the app is as it was (`inset` is null there).
import type { Room } from './room.ts';

export const notesFrame: {
  /** The air to keep inside the figure's frame, px, for a room w by h px; null off the notes. */
  inset: ((w: number, h: number) => number) | null;
} = { inset: null };

/** The room a micro shot (the lobule, a unit, the sinusoid: `Shot.micro`) is framed in: `room` less the notes' inset on every side, about its middle; `room` itself for any other shot or off the
 *  notes. Never smaller than a quarter of the room, so a degenerate stage cannot collapse the frame. */
export function airRoom(room: Room, micro: boolean | undefined): Room {
  const air = notesFrame.inset;
  if (!air || !micro || !(room.w > 1) || !(room.h > 1)) return room;
  const k = air(room.w, room.h), w = Math.max(room.w / 4, room.w - 2 * k), h = Math.max(room.h / 4, room.h - 2 * k);
  return { ...room, x: room.x + (room.w - w) / 2, y: room.y + (room.h - h) / 2, w, h };
}
