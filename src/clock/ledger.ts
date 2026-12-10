// The budget ledger (spike plan, 10 Dec, section E1). ?perf listed the 40 slowest frames and five names on each, so one readout showed the top few offenders; fixed, the next few floated up,
// and the spikes were found one at a time for days. The ledger holds EVERY frame after the lift to the frame budget (clock/budget.ts) and keeps, per part, since Reset: how many frames broke
// its cap, its worst ms, and what that worst frame was doing (who asked for it, where its time went). One readout is then the whole list.
// Pure: the clock hands it each frame's numbers (frame.ts), and the walk in node hands it the same numbers from a scene it drives by hand (tests/frame-cost-walk.ts), so the app and the test
// judge a frame by one table. Nothing is made per frame: a part's entry is made the first time it breaks its cap.
import { OWN_WORK, rowOf, type BudgetRow } from './budget.ts';

export interface LedgerEntry extends BudgetRow {
  /** frames whose cost here was over the cap (cap divided by the ledger's `speedup`) */
  over: number;
  /** the worst cost seen, ms */
  worst: number;
  /** the worst frame: its number, page time, who asked for it, and its costliest parts */
  worstFrame: number;
  worstAt: number;
  worstTags: string[];
  worstTop: [string, number][];
}
export interface Ledger {
  /** One frame: its number, page time, own work (ms), each phase's ms, each system's and part's ms (frame.ts `cost`), and who asked for it. */
  frame(n: number, at: number, ms: number, phases: Readonly<Record<string, number>>, cost: ReadonlyMap<string, number>, tags: readonly string[]): void;
  /** Every part that broke its cap, most frames first. */
  rows(): LedgerEntry[];
  /** Frames held to the budget since Reset (frames before the lift are not counted). */
  readonly counted: number;
  /** Frames over the whole frame's own-work cap. */
  readonly overOwn: number;
  reset(): void;
}

const TOP = 4;

/**
 * `speedup`: the budgets are phone ms; a node walk passes NODE_SPEEDUP so each cap is halved. `from`: page time from which frames count (the lift; undefined, nothing counts yet, so the
 * frames under the splash are never charged).
 */
export function createLedger(o: { speedup?: number; from?: () => number | undefined } = {}): Ledger {
  const k = 1 / (o.speedup ?? 1);
  const entries = new Map<string, LedgerEntry>();
  let counted = 0, overOwn = 0;
  const charge = (row: BudgetRow, v: number, n: number, at: number, cost: ReadonlyMap<string, number>, tags: readonly string[]): void => {
    if (v <= row.cap * k) return;
    let e = entries.get(row.key);
    if (!e) { e = { ...row, over: 0, worst: 0, worstFrame: -1, worstAt: 0, worstTags: [], worstTop: [] }; entries.set(row.key, e); }
    e.over++;
    if (v > e.worst) {
      e.worst = v; e.worstFrame = n; e.worstAt = at; e.worstTags = [...new Set(tags)];
      // (the costliest parts of that frame, the nested names with them: "camera: scene shapes 9.1" says what the camera phase's time went to)
      e.worstTop = [...cost].filter(([key, ms]) => key !== row.key && ms >= 0.5).sort((a, b) => b[1] - a[1]).slice(0, TOP);
    }
  };
  return {
    frame(n, at, ms, phases, cost, tags) {
      const from = o.from ? o.from() : 0;
      if (from === undefined || at < from) return;
      counted++;
      if (ms > OWN_WORK.cap * k) overOwn++;
      charge(OWN_WORK, ms, n, at, cost, tags);
      for (const p in phases) { const r = rowOf(p); if (r) charge(r, phases[p]!, n, at, cost, tags); }
      for (const [key, v] of cost) { if (v <= 0.5 * k) continue; const r = rowOf(key); if (r) charge(r, v, n, at, cost, tags); }
    },
    rows: () => [...entries.values()].sort((a, b) => b.over - a.over || b.worst - a.worst).map((e) => ({ ...e })),
    get counted() { return counted; },
    get overOwn() { return overOwn; },
    reset() { entries.clear(); counted = 0; overOwn = 0; },
  };
}
