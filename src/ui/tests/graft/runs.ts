// The Graft pane's worked-out states: this patient on the sweep engines (charts/curve/side-run.ts), once a change has stopped, kept by patient so a view
// opened again reads at once. The live model never pauses for them.
import { useEffect, useState } from 'react';
import { clock } from '../../../clock/frame.ts';
import { engine, latest, useEngine } from '../../../engine/index.ts';
import { paramsNow } from '../frame.ts';
import { sideRun } from '../../charts/curve/side-run.ts';
import { paramsId } from '../ir/curves-model.ts';
import { graftMl } from '../../graft/transplant.ts';
import { optionSteps, rowOf, sweepSteps, SWEEP_ML, type OptionRow, type Pt } from './options.ts';

const SETTLE_MS = 450, KEEP = 6;
export interface Sweep { none: Pt[]; sal: Pt[] }
const kept = new Map<string, unknown>();
const keep = (k: string, v: unknown): void => { kept.set(k, v); if (kept.size > KEEP) kept.delete(kept.keys().next().value!); };

/** The patient's settings less the ones a run sets itself, named once per change of them (asked at every frame). */
let named: { p: unknown; id: string } | null = null;
function patientId(p: object): string {
  if (named?.p !== p) { const { splenicRx: _rx, dips: _dips, liverSize: _size, ...rest } = p as Record<string, unknown>; named = { p, id: paramsId(rest) }; }
  return named.id;
}
/** The patient a run stands on, and the day. */
function keyNow(what: 'options' | 'sweep'): string | null {
  const p = paramsNow(), f = latest.frame;
  if (!p || !f) return null;
  const day = Number.isFinite(f.day) ? Math.floor(f.day as number) : 0;
  return `${what}|${day}|${what === 'options' ? p.liverSize : ''}|${patientId(p)}`;
}

/** The answer for the patient now, or null while it is worked out. `on`: the view is the one shown. */
function useRun<T>(what: 'options' | 'sweep', on: boolean, work: (states: { fp: unknown }[], ml: number) => T | null): { got: T | null; failed: boolean } {
  const key = useEngine((s) => { void s.frames; return keyNow(what); });
  const [, landed] = useState(0), [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (!on || !key || kept.has(key)) return;
    let live = true;
    const t = clock.after(async () => {
      try {
        const snap = ((await engine().request({ type: 'snapshot' })) as { snap?: unknown }).snap;
        if (!live || !snap) return;
        const states = await sideRun(what === 'options' ? optionSteps() : sweepSteps(), snap);
        const r = states && work(states, graftMl(paramsNow()));
        if (r) keep(key, r);
        if (live) { if (r) landed((n) => n + 1); else setFailed(key); }
      } catch { if (live) setFailed(key); }
    }, SETTLE_MS, 'graft-run');
    return () => { live = false; clock.cancel(t); };
  }, [key, on, what]);
  return { got: key ? (kept.get(key) as T | undefined) ?? null : null, failed: !!key && failed === key };
}

const all = <T,>(xs: (T | null)[]): T[] | null => (xs.every((x) => x != null) ? (xs as T[]) : null);
export const useOptions = (on: boolean) => useRun<OptionRow[]>('options', on, (states, ml) => all(states.map((s) => rowOf(s.fp, ml))));
export const useSweep = (on: boolean) => useRun<Sweep>('sweep', on, (states) => {
  const pts = all(states.map((s, i) => { const ml = SWEEP_ML[i % SWEEP_ML.length]!, r = rowOf(s.fp, ml); return r && { ml, flow: r.flow }; }));
  return pts && { none: pts.slice(0, SWEEP_ML.length), sal: pts.slice(SWEEP_ML.length) };
});
