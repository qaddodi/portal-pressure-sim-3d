import { Component, createContext, useContext, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { useEngine } from '../../engine/index.ts';
import { noteFault } from '../../boot/crash-net.ts';

/** A card that fails to render must never blank the app (the Back crash, 20 Nov: one card threw and React emptied the whole root).
 *  The cards go; the figure, the controls and the talk stay, and the next slide's cards try again (`resetKey`). */
export class CardBoundary extends Component<{ children: ReactNode; resetKey?: string }, { failed: string | null }> {
  state = { failed: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { failed: e instanceof Error ? e.message : String(e) }; }
  componentDidCatch(e: unknown) { noteFault('react:card', e); console.error('[cards] a card failed to render; the deck goes on without it', e); }
  componentDidUpdate(prev: { resetKey?: string }) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: null }); }
  render() { return this.state.failed ? null : this.props.children; }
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
