import { Component, createContext, useContext, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { useEngine } from '../../engine/index.ts';
import { noteFault } from '../../boot/crash-net.ts';
import { useWidgets } from '../widgets/store.ts';
import type { CardId } from '../widgets/catalogue-list.ts';

/** A card that fails to render must never blank the app (the Back crash, 20 Nov: one card threw and React emptied the whole root).
 *  The cards go; the figure, the controls and the talk stay, and the next slide's cards try again (`resetKey`). */
export class CardBoundary extends Component<{ children: ReactNode; resetKey?: string }, { failed: string | null }> {
  state = { failed: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { failed: e instanceof Error ? e.message : String(e) }; }
  componentDidCatch(e: unknown) { noteFault('react:card', e); console.error('[cards] a card failed to render; the deck goes on without it', e); }
  componentDidUpdate(prev: { resetKey?: string }) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: null }); }
  render() { return this.state.failed ? null : this.props.children; }
}

// ---- A widget card's own boundary (Fable recs 20 and 60) -------------------------------------------------------------------------------------------------------
// Round the whole card (its head, its picture, its back) and round each reading tile, so one part that throws (at the start, for a patient later, for a kept setting) leaves the card
// standing at its size with its own words, and the rest of the cards, the gallery and the app go on. A card that failed for one patient tries again by itself when the patient changes
// (`resetKey`), as a slide's boundary does on the next slide; Try again tries at once. Here beside the slide's boundary, so a back on a slide card (talk/SlideFlip.tsx) has it too.

/** The words of a card that could not draw (rec 20, its own words). */
export const CARD_FAULT = { text: "This card couldn't draw.", again: 'Try again', remove: 'Remove', hint: 'Try again, or remove it.' } as const;

/** One part's boundary: its children, or `fallback` once they threw, until `resetKey` changes or `again` is called. */
interface PartProps { children: ReactNode; fallback(again: () => void): ReactNode; resetKey?: string; tag?: string }
export class PartFault extends Component<PartProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { noteFault('react:widget-card', e); console.error(`[widgets] ${this.props.tag ?? 'a card part'} failed to draw; the other cards go on`, e); }
  componentDidUpdate(prev: { resetKey?: string }) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false }); }
  again = () => { this.setState({ failed: false }); };
  render() { return this.state.failed ? this.props.fallback(this.again) : this.props.children; }
}

/** One widget card's boundary: the card's note in the card's own words and the card's own head buttons (`.wg-act`), Remove beside Try again when it is pinned. */
export class CardFault extends Component<{ id: CardId; children: ReactNode; resetKey?: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { noteFault('react:widget-card', e); console.error(`[widgets] the ${this.props.id} card failed to draw; the other cards go on`, e); }
  componentDidUpdate(prev: { resetKey?: string }) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false }); }
  again = () => { this.setState({ failed: false }); };
  render() {
    if (!this.state.failed) return this.props.children;
    return <CardFaultNote id={this.props.id} onAgain={this.again} />;
  }
}
export function CardFaultNote({ id, onAgain }: { id: CardId; onAgain(): void }): ReactNode {
  const pinned = useWidgets((s) => s.pinned.includes(id)), unpin = useWidgets((s) => s.unpin);
  return (
    <div className="wg-fault" role="alert">
      <p className="wg-fault-words">{pinned ? `${CARD_FAULT.text} ${CARD_FAULT.hint}` : CARD_FAULT.text}</p>
      <div className="wg-fault-acts">
        <button type="button" className="wg-act" onClick={onAgain}>{CARD_FAULT.again}</button>
        {pinned ? <button type="button" className="wg-act" onClick={() => unpin(id)}>{CARD_FAULT.remove}</button> : null}
      </div>
    </div>
  );
}

// ---- A card's rest -------------------------------------------------------------------------------------------------------------------------------------------
// Whether a card's live picture may draw on its own (Fable rec 21, owner's yes 1 Dec 2026: "live cards never rest"). A card draws only while it is seen: a widget card off screen,
// turned to its back, pinned while a talk is on, or a gallery twin of a pinned card rests (the pinned one is the live one). A resting picture is a still: it keeps the last frame it drew,
// draws once more when something it is given changes (a prop, a setting), and takes no model frames and holds no clock. Waking draws at once from the model as it stands.
//
// Every live part reads the gate from its card through context; with no card around it (a Tests pane, a slide's data card) the gate is always awake, so those draw as they always did.
// (here beside the boundary, the card's other guard: the boot entry takes no new file for it)
type EngineState = ReturnType<typeof useEngine.getState>;

export interface Rest {
  /** read at the moment of use (a clock system, an engine frame): never stale */
  readonly resting: boolean;
  /** told on every change; returns its off */
  listen(fn: () => void): () => void;
}

/** The gate of a part with no card round it: never rests. */
export const AWAKE: Rest = { resting: false, listen: () => () => undefined };

/** One card's gate (its picture's owner sets it). */
export class RestGate implements Rest {
  resting = false;
  readonly #subs = new Set<() => void>();
  set(v: boolean): void {
    if (v === this.resting) return;
    this.resting = v;
    for (const s of [...this.#subs]) s();
  }
  listen = (fn: () => void): (() => void) => { this.#subs.add(fn); return () => { this.#subs.delete(fn); }; };
}

/** What makes a widget card rest: a talk is on, it is not on screen, its back is up, or it is the gallery's twin of a pinned card. */
export interface RestWhy { away: boolean; seen: boolean; back: boolean; twin: boolean }
export const restOf = (w: RestWhy): boolean => w.away || !w.seen || w.back || w.twin;

export const RestCtx = createContext<Rest>(AWAKE);

/** The card's gate, for clock systems and frame handlers (read `.resting` when they run; `listen` to wake). */
export const useRest = (): Rest => useContext(RestCtx);

/** The gate as render state: the part renders again when it rests or wakes. */
export function useResting(): boolean {
  const r = useRest();
  return useSyncExternalStore(r.listen, () => r.resting, () => r.resting);
}

/** `useEngine(pick)` that stands still while its card rests: the value it last read, until the card wakes (and then the model's value at once). */
export function useEngineAwake<T>(pick: (s: EngineState) => T): T {
  const resting = useResting();
  const last = useRef<{ v: T } | null>(null);
  return useEngine((s) => {
    if (resting && last.current) return last.current.v;
    const v = pick(s);
    last.current = { v };
    return v;
  });
}

/** A gate for a live part with no widget card round it (the reading tiles, rec 61): it rests while the cards are `away` and while `box` is off screen, and starts resting until the
 *  browser says the box is seen (where there is no IntersectionObserver to say so, it is seen). */
export function useBoxGate(away: boolean, box: RefObject<HTMLElement | null>): RestGate {
  const canSee = typeof IntersectionObserver === 'function';
  const gate = useMemo(() => { const g = new RestGate(); g.set(away || canSee); return g; }, []);  // eslint-disable-line react-hooks/exhaustive-deps
  const [seen, setSeen] = useState(!canSee);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !canSee) return undefined;
    const io = new IntersectionObserver((es) => { const e = es[es.length - 1]; if (e) setSeen(e.isIntersecting); });
    io.observe(el);
    return () => io.disconnect();
  }, [box, canSee]);
  useLayoutEffect(() => { gate.set(away || !seen); }, [gate, away, seen]);
  return gate;
}
