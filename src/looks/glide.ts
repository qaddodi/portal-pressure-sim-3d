// A change of look (Settings > Appearance, or the device going light/dark under "System") is never an instant swap: the whole page, the figure's canvas included, cross-fades
// from the old look to the new on one eased curve (owner, 20 Nov: "when changing ANYTHING in the app there should be a transition").
// The page and the scene each register an applier; one change runs them together inside a View Transition (the browser holds the old picture, the appliers paint the new look, the new
// picture is taken once the figure has drawn a frame in it, and the two cross-fade, `::view-transition-*` in shell/global.css). Where there is no View Transition the DOM's own colours
// ease (`html.look-glide`, global.css) and the figure changes at once. Reduce Motion, a hidden page and the first paint apply at once.
import type { LookId } from './looks.ts';
import { clock, type TimerId } from '../clock/frame.ts';

export const GLIDE_MS = 320;
type Applier = (look: LookId) => void;
export interface GlideEnv {
  /** Runs `apply` inside a View Transition and resolves when it ends; undefined where the browser has none. */
  transition?: (apply: () => Promise<void>) => void;
  /** Whether the person asked for less motion, or the page is not shown. */
  still(): boolean;
  /** Resolves once the figure has drawn a frame (or soon, where none comes). */
  drawn(): Promise<void>;
  /** The fallback: the DOM's colours ease. */
  ease?(): void;
}

export function createLookGlide(env: GlideEnv) {
  const appliers = new Set<Applier>();
  const watchers = new Set<() => void>();
  let current: LookId | null = null;
  // The appliers paint the new look (page, figure); only then are the watchers told, so a React component that draws in the look (the labels, the key, the charts, the cards) re-renders INSIDE the
  // same transition as the figure and fades with it. A component reading the settings store directly changed on the store's clock, ahead of the transition (the labels turned first).
  const all = (look: LookId) => { for (const fn of [...appliers]) fn(look); for (const fn of [...watchers]) fn(); };
  return {
    get current() { return current; },
    /** Tells `fn` after every applier has run for a change (inside the transition); for useSyncExternalStore (looks/use-look.ts). Returns its remover. */
    watch(fn: () => void): () => void { watchers.add(fn); return () => { watchers.delete(fn); }; },
    /** Registers an applier; it is run at once with the look in force. Returns its remover. */
    onLook(fn: Applier): () => void { appliers.add(fn); if (current) fn(current); return () => { appliers.delete(fn); }; },
    /** The look is now `next`: at once the first time (or a hidden page), otherwise eased: Reduce Motion too, a palette change being a fade. A change to the look already in force does nothing. */
    change(next: LookId, opts?: { instant?: boolean }): void {
      if (next === current) return;
      const first = current === null;
      current = next;
      if (first || opts?.instant || env.still()) { all(next); return; }
      if (env.transition) { env.transition(async () => { all(next); await env.drawn(); }); return; }
      env.ease?.(); all(next);
    },
  };
}

/** Runs `apply` in a View Transition. A turned screen or a newer change aborts the fade and rejects `ready`; the new look is applied either way, so that is no fault. */
export function viewTransition(doc: { startViewTransition(cb: () => Promise<void>): { ready?: Promise<unknown> } | undefined }, apply: () => Promise<void>): void {
  doc.startViewTransition(apply)?.ready?.catch(() => undefined);
}

/** The browser's: View Transitions, the motion preference, the clock's next frame. */
const browserEnv = (): GlideEnv => {
  const doc = typeof document === 'undefined' ? null : document as Document & { startViewTransition?: (cb: () => Promise<void>) => { ready?: Promise<unknown> } | undefined };
  let timer: TimerId | null = null;
  return {
    transition: doc?.startViewTransition ? (apply) => viewTransition(doc as Parameters<typeof viewTransition>[0], apply) : undefined,
    // (Reduce Motion keeps the cross-fade: a palette change is a fade, not travel, a11y/motion.ts motionFor('fade'); review A8-01)
    still: () => !doc || doc.visibilityState !== 'visible',
    // the new picture is taken once the figure has drawn the new look (a frame that drew only the page does not count: review A8-19); the net lets go only when no figure frame is pending
    drawn: () => new Promise<void>((res) => {
      let t: TimerId | null = null;
      const done = () => { off(); clock.cancel(t); res(); };
      const off = clock.on('tags', () => { if (clock.figureFrame) done(); }, 1e6, { name: 'glide' });
      clock.invalidate('look');
      const net = () => { if (clock.stats().awake && waited < 3) { waited++; t = clock.after(net, 200); } else done(); };
      let waited = 0;
      t = clock.after(net, 200);
    }),
    ease: () => { if (!doc) return; const r = doc.documentElement; r.classList.add('look-glide'); clock.cancel(timer); timer = clock.after(() => r.classList.remove('look-glide'), GLIDE_MS + 60); },
  };
};

export const lookGlide = createLookGlide(browserEnv());
