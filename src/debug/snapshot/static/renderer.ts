// The StaticSlideRenderer (docs/snapshot.md, "Static method"): a slide is compiled into an immutable state (compile.ts) and the state is applied and drawn once. This is the pure loop:
// states in, rows out, with the cold start (the first state of each talk, which pays for the talk's own load) timed apart from the warm ones, so the 150 ms median and 300 ms p95 targets
// are stated on warm states only. A state the compiler refused never touches the page. The page's side (apply the state, draw it once, composite and capture) is `deps`; the snapshot
// host's prepare, verify and release are the way a state is applied until a direct apply replaces them, so the check after each picture is the same one the other methods make.
import { runFast, type FastApi, type FastDeps, type FastItem, type FastRow } from '../../../ui/debug/audit/capture-fast-plan.ts';
import type { SlideState } from './compile.ts';

/** The FastItem the shared loop takes for a state (the folder and number the files carry come from the plan: `names`). */
export const itemOf = (st: SlideState, names: ReadonlyMap<string, FastItem>): FastItem | null => names.get(st.key) ?? null;

export interface StaticRun<S> { rows: FastRow[]; stopped: boolean; refused: number; coldKeys: ReadonlySet<string> }

/** Takes every compiled state: refused ones become `skipped` rows without a request, the rest go through the host in order. */
export async function renderStatic<S>(states: readonly SlideState[], names: ReadonlyMap<string, FastItem>, d: FastDeps<S>): Promise<StaticRun<S>> {
  const rows: FastRow[] = [], cold = new Set<string>();
  const live: FastItem[] = [], pre: FastRow[] = [];
  for (const st of states) {
    const it = itemOf(st, names);
    if (!it) continue;
    if (st.refusal) {
      pre.push({
        file: it.base, deck: it.deck, stop: it.stop, beat: it.beat, id: it.id, status: 'skipped', code: st.refusal.code, note: st.refusal.note,
        prepareMs: 0, drawMs: 0, verifyMs: 0, totalMs: 0, draws: 0, phases: {}, tries: 0, frames: {}, shot: {}, log: ['refused by the compiler: no request was made'],
      });
      continue;
    }
    if (st.first) cold.add(it.id);
    live.push(it);
  }
  const res = await runFast(live, d);
  rows.push(...pre, ...res.rows);
  return { rows, stopped: res.stopped, refused: pre.length, coldKeys: cold };
}

export interface WarmCold { n: number; medianMs: number; p95Ms: number; meanMs: number }
const q = (v: number[], p: number): number => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]!; };
const med = (v: number[]): number => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };

/** The timed numbers of the run, warm and cold apart: warm = every taken slide picture (a choice's picture is not one) that is not the first of its talk. Real ms. */
export function warmCold(rows: readonly FastRow[], coldIds: ReadonlySet<string>): { warm: WarmCold; cold: WarmCold } {
  // (a choice picture is taken inside the held request of its slide, with no talk or slide to reach: its time is not the slide's, and the 150 ms target is a slide's)
  const taken = rows.filter((r) => r.status === 'taken' && !r.choice);
  const of = (v: FastRow[]): WarmCold => {
    const t = v.map((r) => r.totalMs);
    return { n: v.length, medianMs: Math.round(med(t) * 10) / 10, p95Ms: Math.round(q(t, 0.95) * 10) / 10, meanMs: v.length ? Math.round((t.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : 0 };
  };
  return { warm: of(taken.filter((r) => !coldIds.has(r.id))), cold: of(taken.filter((r) => coldIds.has(r.id))) };
}

/** The lines the timing summary and the README print: the targets, and what the run measured against them. Nothing is guessed: a count of 0 says there was nothing to measure. */
export function warmColdText(w: { warm: WarmCold; cold: WarmCold }): string[] {
  const f = (x: WarmCold): string => (x.n ? `${x.n} pictures, median ${x.medianMs} ms, p95 ${x.p95Ms} ms, mean ${x.meanMs} ms` : 'none');
  return [
    `Static method, warm (every picture but the first of each talk): ${f(w.warm)}`,
    `Static method, cold (the first picture of each talk, which pays for the talk's load): ${f(w.cold)}`,
    'Targets: warm median under 150 ms and p95 under 300 ms on the phone.',
  ];
}
export type { FastApi };
