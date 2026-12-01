// The patient on screen, as the cards read it: the live model's fingerprint (decks/hp/figure-engine.ts liveFp, the same function a slide's state is built with) and the healthy
// patient's. One reader for every widget card. The fingerprint is handed out again only when a number a card prints (one decimal) has changed, so a card whose inputs are the
// same object never redraws for a beat-to-beat wobble, and it is worked out at most four times a second, never per frame.
import { CMP } from '../compare/words.ts';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useResting } from '../cards/CardBoundary.tsx';
import { frameFp, liveFp } from '../../decks/hp/figure-engine.ts';
import { useCompare } from '../compare/store.ts';
import { onFrame, useEngine } from '../../engine/index.ts';
import { healthyFp, healthyNow } from '../charts/profile/data.ts';
import { clock } from '../../clock/frame.ts';
import { useParamsTick } from '../../engine/store.ts';

import type { LumenParams } from '../charts/lumen/model.ts';
import type { FluidParams } from '../charts/fluid/data.ts';

export type Fp = Record<string, number | null | undefined>;
/** The same fingerprint as the profile, the ladder and the flows read it: the readings and the model's pressures and flows (`at`). */
export type ChartFp = Record<string, unknown> & { at?: { P: ArrayLike<number>; Q?: ArrayLike<number> } | null; shunt?: number | null };

/** A fingerprint seen as the charts read it (liveFp's object carries `at` beside the readings). */
export function isChartFp(x: unknown): x is ChartFp { return !!x && typeof x === 'object'; }
/** The live patient's parameters as the lumen and Starling cards read them. */
export function isParams(x: unknown): x is LumenParams & FluidParams { return !!x && typeof x === 'object'; }

/** What a card prints of a fingerprint, as one string: every top-level number to one decimal, and the flows' shares to a whole percent. */
export function printedKey(fp: Fp | null): string {
  if (!fp) return '';
  let s = '';
  for (const k of Object.keys(fp).sort()) { const v = fp[k]; if (typeof v === 'number' && Number.isFinite(v)) s += `${k}:${Math.round(v * 10)},`; }
  const q = (fp as { at?: { Q?: ArrayLike<number> } }).at?.Q;
  if (q) for (let i = 0; i < q.length; i++) s += `${Math.round((q[i] ?? 0) * 100)},`;
  return s;
}

const MIN_MS = 250;
let shown: Fp | null = null, key = '', last = -Infinity, wanted = 0;
const subs = new Set<() => void>();
function read(force = false): void {
  const now = clock.now();
  if (!force && now - last < MIN_MS) return;
  last = now;
  const fp = liveFp(), k = printedKey(fp);
  if (k === key) return;
  shown = fp; key = k;
  for (const s of subs) s();
}
let off: (() => void) | null = null;
function subscribe(cb: () => void): () => void {
  subs.add(cb);
  if (!wanted++) { off = onFrame(() => read()); read(true); }
  return () => { subs.delete(cb); if (!--wanted) { off?.(); off = null; } };
}

// (a card's first render, before its subscription, reads the model now: a card lands with its numbers, never empty first)
const snap = (): Fp | null => { if (!wanted) read(); return shown; };

const still = (): (() => void) => () => undefined;
/** The live patient's fingerprint: a new object only when a printed number changed. Null before the first frame. While its card rests (cards/CardBoundary.tsx) it is the one it last
 *  read and nothing is read for it; on waking, the model's as it stands. */
export function useLiveFp(): Fp | null {
  useEngine((s) => s.presetId);
  const resting = useResting();
  const held = useRef<{ fp: Fp | null } | null>(null);
  const kept = (): Fp | null => (held.current ??= { fp: snap() }).fp;
  const fp = useSyncExternalStore(resting ? still : subscribe, resting ? kept : snap, resting ? kept : snap);
  if (!resting) held.current = { fp };
  return fp;
}

/** The healthy patient's fingerprint (baked at build time, else worked out once by the engine). */
export function useHealthyFp(): ChartFp | null {
  const [h, setH] = useState<unknown>(() => healthyNow());
  useEffect(() => {
    if (h) return;
    let on = true;
    void healthyFp().then((x) => { if (on) setH(x); }, () => undefined);
    return () => { on = false; };
  }, [h]);
  return isChartFp(h) ? h : null;
}

/** The moment Compare has pinned, as the cards read a patient (its frame and settings through the same fingerprint as the live one), or null with none pinned. The Pressure chart draws it as its
 *  dotted earlier line, named as the Tests legend names it (owner's pick P1, 1 Dec 2026). */
/** The pinned moment's name, the one Compare gives it (its banner and its first card): the talk's own name for it, else "Then". */
export function usePinnedName(): string {
  return useCompare((s) => s.snap?.names?.[0] ?? CMP.then);
}
/** The name Compare gives the patient now (a talk's own, else "Now"). */
export function useNowName(): string {
  return useCompare((s) => s.snap?.names?.[1] ?? CMP.now);
}
export function usePinnedFp(): ChartFp | null {
  const snap = useCompare((s) => s.snap);
  return useMemo(() => {
    const fp: unknown = snap ? frameFp(snap.frame, snap.params) : null;
    return isChartFp(fp) ? fp : null;
  }, [snap]);
}

/** Which patient the cards draw for, as one string (the preset and the settings' tick): a new patient is the moment a card or a tile that failed tries again by itself (Fable rec 60). */
export function usePatientKey(): string {
  const preset = useEngine((s) => s.presetId), tick = useParamsTick((s) => s.tick);
  return `${preset ?? ''}|${tick}`;
}
