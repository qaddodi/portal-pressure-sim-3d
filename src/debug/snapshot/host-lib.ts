// Helpers the snapshot host's steps share (host.ts for the body, host-slide.ts for a talk's slide, host-micro.ts for the lobule and the sinusoid).
import { clock } from '../../clock/frame.ts';
import { engine, latest, live } from '../../engine/index.ts';
import { play } from '../../ui/shell/transport.ts';
import { cel } from '../../scene/api.ts';
import { chromeClaims } from '../../scene/labels/chrome-claims.ts';
import { readUiWalls } from '../../scene/circuit/ui-walls.ts';
import { readStyle, readRect } from '../../ui/layout-snap.ts';
import { SnapshotError } from './types.ts';
import type { Req } from './coordinator.ts';

export const afterReal = (ms: number, fn: () => void): (() => void) => { const id = clock.afterReal(fn, ms, 'snapshot-deadline'); return () => { clock.cancel(id); }; };
/** The longest the clock may keep asking for frames after the draw before the state is called not still, ms of real time. */
export const QUIET_MS = 40000;
/** How long the loop must stay asleep, with no draw, before the state is taken as still (a late font or label pass starts within this). */
// (700 before 12 Dec: the settle pass now waits for the loop to sleep with the figure not drawn, so a late start shows there; the ticket's check after the picture catches any draw or move)
export const QUIET_HOLD_MS = 250;
export const q = (n: number, k = 4): string => (Number.isFinite(n) ? n.toFixed(k) : 'nan');
export const boxKey = (b: { x0: number; y0: number; x1: number; y1: number }): string => `${Math.round(b.x0)},${Math.round(b.y0)},${Math.round(b.x1)},${Math.round(b.y1)}`;
/** The chips painted now that the figure's words are not keeping off (the claims are read 260 ms after a change and can be of a chip still gliding), and the names still fading in or out. */
export const staleWalls = (): string[] => { const have = new Set(chromeClaims.boxes.map(boxKey)); return readUiWalls().map(boxKey).filter((k) => !have.has(k)); };
/** The names, callouts and figure cards as they stand now, by element: opacity, place and size (half a pixel), and the words. A name that is still sliding to its spot, still
 *  growing to its wider form or still fading is a picture that is not still: opacity alone missed a name that had moved (the owner's run of 3ebae30d3, 12 Dec: the first and the
 *  repeated slide differed by 9,588 pixels, all of them round the names). A level of its own is fine (a dimmed secondary name stands at 0.65 for good): only a CHANGE counts. */
const half = (v: number): number => Math.round(v * 2) / 2;
export const labelLevels = (): Map<Element, string> =>
  new Map([...document.querySelectorAll<HTMLElement>('.lb-layer [data-on]')].map((e) => {
    const r = readRect(e);
    return [e, `${Math.round(Number(readStyle(e).opacity) * 100) / 100}@${half(r.x)},${half(r.y)},${half(r.width)}x${half(r.height)}:${(e.textContent ?? '').trim()}`];
  }));
/** How many of the names differ from an earlier reading, in opacity, place, size or words (an element that came or went counts). */
export const labelsMoved = (before: Map<Element, string>, now: Map<Element, string>): number => {
  let n = 0;
  for (const [e, v] of now) if (before.get(e) !== v) n++;
  for (const e of before.keys()) if (!now.has(e)) n++;
  return n;
};
/** The same reading as one string, in a fixed order: the ticket's layout key carries it, so a name that moves between the picture and its check fails the check. */
export const labelsKey = (): string => [...labelLevels().values()].sort().join(';');
export const canvasOf = (): HTMLCanvasElement | null => document.querySelector<HTMLCanvasElement>('.stage-root canvas');

/** Resolves once `test()` holds, checked in the clock's tags phase (after each frame) and once at the start; never resolves for a request that has ended. */
export function whenTags(r: Req, test: () => boolean, ask: () => void): Promise<void> {
  return new Promise((ok) => {
    if (test()) { ok(); return; }
    const off = clock.on('tags', () => { if (!r.live()) { off(); return; } if (test()) { off(); ok(); } }, 99, { name: 'snapshot-wait' });
    r.onEnd(off);
    ask();
  });
}

/** Waits (on the engine's own protocol) until the model is paused and the worker has said so: `run: false` is a request, the worker's `perfStats` answer comes after it in the
 *  same ordered stream, and the frame the pause made has been taken in by the clock's engine phase (the shown frame is the live one, unless Compare holds another). */
export async function pausedForSure(r: Req, waitMs = 0): Promise<void> {
  play(false);
  const t0 = clock.nowReal();
  let a = await engine().request<{ type: 'perfStats'; reqId: number; running: boolean; morph: boolean; lapse: string }>({ type: 'perfStats' });
  // (a slide's procedure or morph ends in the worker's own time: asked again until it has, within `waitMs`)
  while (r.live() && (a.running || a.morph || a.lapse) && clock.nowReal() - t0 < waitMs) {
    await new Promise<void>((ok) => { r.onEnd(afterReal(400, ok)); });
    play(false);
    a = await engine().request<{ type: 'perfStats'; reqId: number; running: boolean; morph: boolean; lapse: string }>({ type: 'perfStats' });
  }
  if (!r.live()) return;
  if (a.running || a.morph || a.lapse) throw new SnapshotError('model-not-paused', 'model', `the worker says running=${a.running} morph=${a.morph} lapse=${a.lapse || 'none'}`);
  await whenTags(r, () => !!live.frame && latest.frame === live.frame && live.frame.running === false, () => { clock.invalidate('snapshot-model'); });
}


/** The request's own log, newest request only: what the page did and saw, with the page's time (ms since the request began).
 *  The runner reads it with the failure, so a wait that never ended says what it was on. */
const trace: string[] = [];
let traceT0 = 0;
export const traceStart = (): void => { trace.length = 0; traceT0 = clock.nowReal(); };
export const note = (msg: string): void => { if (trace.length < 400) trace.push(`${Math.round(clock.nowReal() - traceT0)} ms  ${msg}`); };
export const traceLines = (): string[] => [...trace];

/** What keeps the clock's loop going, named: the holds, the one-frame asks, the scene systems that moved at the last frame and the timers. */
export const awakeWhy = (): string => {
  const st = clock.stats(), list = (a: readonly unknown[]): string => a.map(String).join(', ') || 'none';
  return `the clock is awake (holds: ${list(st.holds)}; asked: ${list(st.asked)}; scene systems moving: ${list(cel.movingSystems)}; timers: ${list(st.timers)})`;
};

/** The figure's drawing context: lost for good (a GPU reset, the tab's budget, a driver) means nothing more will be drawn, and a picture of the page would be of a figure that is not there. */
let lost = false;
export const watchContext = (): void => {
  document.addEventListener('webglcontextlost', () => { lost = true; note('the WebGL context was lost'); }, true);
};
export const contextLost = (): boolean => lost || !!document.querySelector<HTMLCanvasElement>('.stage-root canvas')?.getContext('webgl2')?.isContextLost();
export const needContext = (phase: 'ui' | 'commit'): void => { if (contextLost()) throw new SnapshotError('context-lost', phase, 'the figure\'s WebGL context was lost: nothing more is drawn'); };
