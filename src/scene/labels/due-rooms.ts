// The devices about to stand on the figure whose place is not chosen yet: the Doppler probe on a new slide, the endoscope view that opens by itself. The names and the callouts wait for them
// (LabelController, FigureCards), so a name is placed once, round the device, and never lands and then changes sides (owner, 25 Dec, motion review fault 7). Pure: node judges it.

/** The longest a device keeps the names waiting, from when it was first due, ms: past a camera glide and the probe's own search. A device that finds no place never keeps a slide without its names. */
export const DUE_MAX_MS = 1500;

export type DueRoom = 'doppler' | 'scope';
const since = new Map<DueRoom, number>();

export const dueRooms = {
  /** A device says, every time it looks, whether its place is still to come. */
  set(id: DueRoom, on: boolean, now: number): void { if (!on) since.delete(id); else if (!since.has(id)) since.set(id, now); },
  /** Whether a placement waits: a device is due, and has not been for too long. */
  waits(now: number): boolean { for (const t of since.values()) if (now - t < DUE_MAX_MS) return true; return false; },
};
