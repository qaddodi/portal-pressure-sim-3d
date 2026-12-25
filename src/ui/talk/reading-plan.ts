// The pure parts of the measurement card (tool-reading.js): which script a slide's procedure is drawn with, what the monitor shows for the procedure clocks. No React: node holds them to the decks.
import { scriptOf, phaseOf, takenOf, readingWords, readingTitle } from '../tests/ir/kit/reading-scripts.js';

export interface Script { id: string; kinds: string[]; clock: { now(tk: Record<string, number>): number }; vals(fp: unknown, o: Record<string, number>): Record<string, number>; marks: number[]; keys: string[] }

/** The script a slide's procedure is drawn with (null: no card follows it), and the card's title. Pure. */
export function readingPlan(procedure: unknown, of?: unknown): { script: Script | null; title: string } {
  const script = (scriptOf((procedure ?? of) as never) ?? null) as Script | null;
  return { script, title: readingTitle((procedure ?? of) as never) as string };
}

/** What the monitor shows for the procedure clocks `tk` (kind: ms) at the script's own time. Pure. */
export function readingAt(S: Script, tk: Record<string, number>, v: Record<string, number>): { ph: string; t: number; taken: boolean[]; words: string } {
  const ph = phaseOf(S, tk) as string, t = S.clock.now(tk), taken = takenOf(S, tk) as boolean[];
  return { ph, t: Number.isFinite(t) ? t : 0, taken, words: readingWords(S, v, taken) as string };
}


/** Whether the reading card asks the clock for frames: only while the procedure it follows MOVES.
 *  `driven` is the scene's stepped procedure (null for a Play run, which always moves). A step that has landed on its stop stays
 *  `playing` until Next or Back but draws nothing more, so the card must not keep the page awake there (HVPG 9, the EUS-guided gradient). Pure. */
export const readingMoving = (mine: boolean, driven: { moving: boolean } | null): boolean => mine && (driven ? driven.moving : true);

/** Where the slide's procedure stands for its reading card: 'unstarted', played to its 'done' end, or '' (running, between steps, or another slide's). Pure. */
export const standOf = (p: { key: string; phase: string; at: number }, slideKey: string): 'unstarted' | 'done' | '' =>
  p.key !== slideKey ? '' : p.phase === 'done' ? 'done' : p.phase === 'wait' && p.at < 0 ? 'unstarted' : '';

/** Sets the card's clocks for that standing: none before the start, every kind past its end when done. Whether it changed them. */
export function standClocks(tk: Record<string, number>, kinds: readonly string[], stand: ReturnType<typeof standOf>, pastEnd: number): boolean {
  if (stand === 'unstarted') { const had = Object.keys(tk); for (const k of had) delete tk[k]; return had.length > 0; }
  if (stand !== 'done') return false;
  for (const k of kinds) tk[k] = pastEnd;
  return true;
}
