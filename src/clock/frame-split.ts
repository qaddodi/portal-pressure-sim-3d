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
  /** the gaps again by what the frame before them drew: the figure, or cards alone (labels, menus, charts) */
  after: { figure: GapStats; cards: GapStats };
}
export interface GapStats { n: number; p50: number }
export interface FrameSplit { moving: FrameKindStats; idle: FrameKindStats }

const MIN_GAPS = 4;
const at = (a: readonly number[], p: number) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))]! : 0);

/** The clock's rings (`idle[i]` bits: 1 ambient only, 2 asked after a pause, 4 cards only): a gap counts only within one kind, never 0, never after a pause. */
export function splitFrames(work: ArrayLike<number>, gap: ArrayLike<number>, idle: ArrayLike<number>, next: number, drawn: number): FrameSplit {
  const size = work.length, n = Math.min(drawn, size);
  const w: [number[], number[]] = [[], []], g: [number[], number[]] = [[], []];
  const a: [number[], number[], number[], number[]] = [[], [], [], []];
  let prev = -1, prevCards = 0, paused = 0;
  for (let k = n; k >= 1; k--) {
    const i = (next - k + size) % size, bits = idle[i]!, kind = bits & 1;
    w[kind]!.push(work[i]!);
    if (prev === kind && gap[i]! > 0 && !(bits & 2)) { g[kind]!.push(gap[i]!); a[kind * 2 + prevCards]!.push(gap[i]!); }
    if (bits & 2) paused++;
    prev = kind; prevCards = bits & 4 ? 1 : 0;
  }
  const gapStats = (xs: number[]): GapStats => ({ n: xs.length, p50: at(xs.sort((x, y) => x - y), 0.5) });
  const of = (kind: 0 | 1): FrameKindStats => {
    const ws = w[kind]!.sort((a, b) => a - b), gs = g[kind]!.sort((a, b) => a - b), med = at(gs, 0.5);
    return { n: ws.length, p50: at(ws, 0.5), p95: at(ws, 0.95), max: ws.length ? ws[ws.length - 1]! : 0,
      gaps: gs.length, gapP50: med, gapP95: at(gs, 0.95), fps: gs.length >= MIN_GAPS && med > 0 ? 1000 / med : null, paused: kind ? 0 : paused,
      after: { figure: gapStats(a[kind * 2]!), cards: gapStats(a[kind * 2 + 1]!) } };
  };
  return { moving: of(0), idle: of(1) };
}

// Did the device slow down, or was it always slow? (his ninth report, 22 Dec: figure frames 4x slower than the build before, with the same work a frame)
const DRIFT_SPAN_MS = 10_000, DRIFT_KEEP = 9, DRIFT_CAP_MS = 500;
export interface DriftRow { fromS: number; n: number; ms: number }
/** The waits from one figure frame to the next, averaged over each ten seconds of page time; only the last spans are kept. */
export function createDrift() {
  let rows: { i: number; n: number; sum: number }[] = [];
  return {
    add(at: number, gap: number): void {
      const i = Math.floor(at / DRIFT_SPAN_MS);
      let r = rows[rows.length - 1];
      if (!r || r.i !== i) { rows.push(r = { i, n: 0, sum: 0 }); if (rows.length > DRIFT_KEEP) rows.shift(); }
      r.n++; r.sum += Math.min(gap, DRIFT_CAP_MS);
    },
    clear(): void { rows = []; },
    read(): DriftRow[] { return rows.map((r) => ({ fromS: r.i * DRIFT_SPAN_MS / 1000, n: r.n, ms: r.sum / r.n })); },
  };
}
