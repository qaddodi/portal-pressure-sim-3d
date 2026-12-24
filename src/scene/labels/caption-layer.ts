// The one machine under every view's captions (Lobule, Sinusoid, Circuit): the type on the layer, the measure, the ride, the walls and fonts it wakes on, the frame and its hold.
// A view gives only its items and how it places them (19 Dec review R2: four hand copies had drifted in fonts, claims and what woke them).
import { useEffect, useRef, type RefObject } from 'react';
import { clock, DOM, MOTION_HITCH_MS } from '../../clock/frame.ts';
import { useLookId } from '../../looks/use-look.ts';
import { onFontsArrive } from '../../shared/fonts-arrive.ts';
import type { Viewport } from '../../shared/layout/device.ts';
// lint-ok scene-imports-ui: the screen and the shell's label level, read as every label layer read them
import { useUi } from '../../ui/ui-store.ts';
// lint-ok scene-imports-ui: the shell's label level and depth, read only
import { useShell } from '../../ui/shell/store.ts';
import { onFigureWalls } from './figure-walls.ts';
import { HandWatch } from './hand-watch.ts';
import { makeMeasure } from './measure.ts';
import { CaptionGhosts, CaptionRide } from './ride.ts';
import { useLabels } from './store.ts';
import { LS } from './type.ts';

export interface CaptionCore {
  readonly root: HTMLDivElement;
  readonly measure: ReturnType<typeof makeMeasure>;
  readonly gate: CaptionRide;
  readonly ghosts: CaptionGhosts;
  readonly hand: HandWatch;
  /** The look in force now. */
  look(): string;
  /** Asks for a frame: what the words depend on is compared at rest (a store change never forces a new placement: the flashing, 20 Nov). */
  wake(): void;
  /** Keeps a remover, run when the layer goes. */
  own(off: () => void): void;
}

/** What a view adds to the core. */
export interface CaptionAdapter {
  /** One frame of the clock's tags phase; returns whether the words still need frames. */
  tick(now: number, dt: number): boolean;
  /** The type on the layer changed (screen or look): drop what was read with the old one. */
  retype?(): void;
  /** A batch of fonts arrived: drop every size measured in a stand-in face. */
  refont?(): void;
  dispose?(): void;
}

export interface CaptionSpec {
  /** The clock tag its frames and hold go by, and the name ?perf shows. */
  tag: string;
  name: string;
  /** The type and look variables written on the layer. */
  vars(vp: Viewport, look: string): Record<string, string>;
  setup(core: CaptionCore): CaptionAdapter;
}

/** Starts the core on `root`; returns the remover (pure of React: tests drive it with a stub root). */
export function startCaptionLayer(root: HTMLDivElement, spec: CaptionSpec, look: () => string): { stop(): void; retype(): void } {
  const offs: (() => void)[] = [];
  const core: CaptionCore = {
    root, measure: makeMeasure(), gate: new CaptionRide(), ghosts: new CaptionGhosts(root), hand: new HandWatch(),
    look, wake: () => { clock.invalidate(spec.tag, DOM); }, own: (off) => { offs.push(off); },
  };
  const view = spec.setup(core);
  const retype = () => {
    const { vp } = useUi.getState();
    for (const [k, v] of Object.entries(spec.vars(vp, look()))) root.style.setProperty(k, v);
    root.style.setProperty('--cc-ink', (LS.LOOKS as Record<string, Record<string, string>>)[look()]!['text-3']!);
    view.retype?.();
    core.gate.invalidate();
  };
  retype();
  const refont = () => { core.measure.reset(); view.refont?.(); core.gate.invalidate(); core.wake(); };
  let last = -1, hold: { release(): void } | null = null;
  const tick = () => {
    const now = clock.now(), dt = last < 0 ? 16 : Math.min(clock.hitchCap(MOTION_HITCH_MS), now - last);
    last = now;
    const busy = view.tick(now, dt);
    if (busy && !hold) hold = clock.hold(spec.tag, DOM);
    else if (!busy && hold) { hold.release(); hold = null; }
  };
  offs.push(
    clock.on('tags', tick, 1, { name: spec.name }),
    useUi.subscribe((s, p) => { if (s.vp !== p.vp) retype(); }),
    onFigureWalls(core.wake), useShell.subscribe(core.wake),
    useLabels.subscribe((s, p) => { if (s.presenting !== p.presenting || s.key !== p.key || s.named !== p.named) core.wake(); }),
    onFontsArrive(refont),
  );
  return {
    retype,
    stop: () => {
      for (const off of offs.splice(0)) off();
      hold?.release(); hold = null;
      core.ghosts.clear();
      view.dispose?.();
    },
  };
}

/** The React side: the layer's element, its look, and the core for the life of the component. */
export function useCaptionLayer(spec: CaptionSpec): RefObject<HTMLDivElement | null> {
  const layer = useRef<HTMLDivElement>(null);
  const lookId = useLookId();
  const lookRef = useRef(lookId); lookRef.current = lookId;
  const retype = useRef<() => void>(() => {});
  useEffect(() => { retype.current(); }, [lookId]);
  const specRef = useRef(spec);
  useEffect(() => {
    const run = startCaptionLayer(layer.current!, specRef.current, () => lookRef.current);
    retype.current = run.retype;
    return () => { retype.current = () => {}; run.stop(); };
  }, []);
  return layer;
}
