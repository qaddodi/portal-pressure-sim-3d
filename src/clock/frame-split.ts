// ?perf's frame figures split by who set the pace: ambient frames (15 a second on a phone) never share a median with frames at the display's rate.
export interface FrameKindStats {
  /** frames of this kind in the window */
  n: number;
  /** the frame's own work, ms: median, p95, worst */
  p50: number; p95: number; max: number;
  /** start to start of two frames in a row of this kind, ms: how many such gaps, their median and p95; fps is 1000 over the median gap (null with fewer than 4 gaps) */
  gaps: number; gapP50: number; gapP95: number; fps: number | null;
  /** moving frames asked after the clock had let a tick go by: their gap is its pause, and is not in the figures above */
  paused: number;
}
export interface FrameSplit { moving: FrameKindStats; idle: FrameKindStats }

const MIN_GAPS = 4;
const at = (a: readonly number[], p: number) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))]! : 0);

/** The clock's rings (`idle[i]` 1 ambient only, 2 asked after a pause): a gap counts only after a frame of the same kind, never when it is 0, never for a 2. */
export function splitFrames(work: ArrayLike<number>, gap: ArrayLike<number>, idle: ArrayLike<number>, next: number, drawn: number): FrameSplit {
  const size = work.length, n = Math.min(drawn, size);
  const w: [number[], number[]] = [[], []], g: [number[], number[]] = [[], []];
  let prev = -1, paused = 0;
  for (let k = n; k >= 1; k--) {
    const i = (next - k + size) % size, kind = idle[i] === 1 ? 1 : 0;
    w[kind]!.push(work[i]!);
    if (prev === kind && gap[i]! > 0 && idle[i] !== 2) g[kind]!.push(gap[i]!);
    if (idle[i] === 2) paused++;
    prev = kind;
  }
  const of = (kind: 0 | 1): FrameKindStats => {
    const ws = w[kind]!.sort((a, b) => a - b), gs = g[kind]!.sort((a, b) => a - b), med = at(gs, 0.5);
    return { n: ws.length, p50: at(ws, 0.5), p95: at(ws, 0.95), max: ws.length ? ws[ws.length - 1]! : 0,
      gaps: gs.length, gapP50: med, gapP95: at(gs, 0.95), fps: gs.length >= MIN_GAPS && med > 0 ? 1000 / med : null, paused: kind ? 0 : paused };
  };
  return { moving: of(0), idle: of(1) };
}
