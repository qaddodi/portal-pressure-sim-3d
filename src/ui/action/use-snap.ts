// The one hook that keeps a card's printed state live, for every surface that draws a card (the tap-anything card, the figure's right-click menu): it re-reads the card when the engine
// has a frame, the parameters change, the lens changes, or the figure goes to another view (a button that goes to the view the figure is in is not drawn: snap.ts opensHere). One list of what
// it listens to, so a surface cannot forget one (tests/view-buttons-hide-here.test.ts).
import { useEffect, useState } from 'react';
import { useEngine } from '../../engine/store.ts';
import { useLens } from '../../scene/lenses/store.ts';
import { useShell } from '../shell/store.ts';
import { useParamsTick } from './params.ts';
import { envNow } from './env.ts';
import { sameSnap, snapOf, type Snap } from './snap.ts';
import type { Card } from './cards.ts';
import { useRecipient } from '../graft/recipient.ts';

/** Calls `run` whenever something a card reads changes; returns the way to stop listening. */
export function snapSources(run: () => void): () => void {
  const off = [useEngine.subscribe(run), useParamsTick.subscribe(run), useLens.subscribe(run), useRecipient.subscribe(run), useShell.subscribe((s, p) => { if (s.view !== p.view) run(); })];
  return () => off.forEach((f) => f());
}

/** The card's printed state, kept live; null while there is no card or the model has not run. */
export function useSnap(card: Card | null): Snap | null {
  const [s, setS] = useState<Snap | null>(() => { const e = envNow(); return e && card ? snapOf(card, e) : null; });
  useEffect(() => {
    if (!card) { setS(null); return; }
    const run = () => { const e = envNow(); if (!e) return; const n = snapOf(card, e); setS((p) => (p && sameSnap(p, n) ? p : n)); };
    run();
    return snapSources(run);
  }, [card]);
  return s;
}
