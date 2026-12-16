// What the procedure player is doing right now (the scene's procedure layer writes it, the page's cards read it).
// The page must not import the scene to learn this. A card that asks for page-only frames (clock DOM) and reaches the scene
// could move the figure with no frame to draw it (tests/figure-dirty.test.ts: no file that asks for page-only frames reaches the scene).
// So the fact lives here, in neutral ground: one writer, many readers.
// The writer publishes at every change (play, drive, aim, stop, end) and after every frame the layer advanced,
// so a reader on the clock's tween phase sees what the last frame left, exactly as the scene's own getters did.

/** A run (Play) or a driven step on the figure: its kind and its own time, ms. */
export type ProcedurePlaying = { kind: string; t: number };
/** The driven (stepped) procedure: its time, the stop it runs to, and whether it is still moving to it. A Play run is not driven (null here). */
export type ProcedureDriven = { kind: string; t: number; goal: number; moving: boolean };

let playingNow: ProcedurePlaying | null = null;
let drivenNow: ProcedureDriven | null = null;

/** The scene's procedure layer says what is on the figure now (nulls when nothing is). */
export function publishProcedure(playing: ProcedurePlaying | null, driven: ProcedureDriven | null): void { playingNow = playing; drivenNow = driven; }
/** The procedure on the figure (a run or a driven step), or null. */
export const procedurePlaying = (): ProcedurePlaying | null => playingNow;
/** The driven procedure (a presentation's step), or null for a Play run or none. */
export const procedureDriven = (): ProcedureDriven | null => drivenNow;
