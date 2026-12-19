// ?perf's frame figures split by who set the pace: ambient frames (15 a second on a phone) never share a median with frames at the display's rate.
export interface FrameKindStats {
  /** frames of this kind in the window */
  n: number;
  /** the frame's own work, ms: median, p95, worst */
  p50: number; p95: number; max: number;
  /** start to start of two frames in a row of this kind, ms: how many such gaps, their median and p95; fps is 1000 over the median gap (null with fewer than 4 gaps) */
  gaps: number; gapP50: number; gapP95: number; fps: number | null;
}
export interface FrameSplit { moving: FrameKindStats; idle: FrameKindStats }

const MIN_GAPS = 4;
const at = (a: readonly number[], p: number) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))]! : 0);

/** `work`, `gap`, `idle` are the clock's rings (`idle[i]` 1 for a frame the clock paced itself); a gap counts only after a frame of the same kind, and never when it is 0. */
export function splitFrames(work: ArrayLike<number>, gap: ArrayLike<number>, idle: ArrayLike<number>, next: number, drawn: number): FrameSplit {
  const size = work.length, n = Math.min(drawn, size);
  const w: [number[], number[]] = [[], []], g: [number[], number[]] = [[], []];
  let prev = -1;
  for (let k = n; k >= 1; k--) {
    const i = (next - k + size) % size, kind = idle[i] ? 1 : 0;
    w[kind]!.push(work[i]!);
    if (prev === kind && gap[i]! > 0) g[kind]!.push(gap[i]!);
    prev = kind;
  }
  const of = (kind: 0 | 1): FrameKindStats => {
    const ws = w[kind]!.sort((a, b) => a - b), gs = g[kind]!.sort((a, b) => a - b), med = at(gs, 0.5);
    return { n: ws.length, p50: at(ws, 0.5), p95: at(ws, 0.95), max: ws.length ? ws[ws.length - 1]! : 0,
      gaps: gs.length, gapP50: med, gapP95: at(gs, 0.95), fps: gs.length >= MIN_GAPS && med > 0 ? 1000 / med : null };
  };
  return { moving: of(0), idle: of(1) };
}
