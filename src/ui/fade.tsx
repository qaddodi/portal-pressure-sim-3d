// The one primitive for something that comes and goes (Plan 39, finding 4): never `hidden={…}`, `style.display` or a removed node, which are a display swap in one frame.
// The node stays; its opacity eases over --d-small (fade.css), then it is `visibility: hidden`, and `inert` the moment it is asked off. Where its room must go too (a list row,
// a note, a button in a row of buttons) it is a grid and its one track eases between 1fr and 0fr; the content sits in `.fade-in`. tests/no-pop.test.ts keeps the rest of the app off the swap.
import { createElement, useMemo, useRef, type ElementType, type HTMLAttributes, type ReactNode } from 'react';
import './fade.css';

export type FadeAxis = 'x' | 'y';
export interface FadeAttrs { 'data-fade': 'on' | 'off'; 'data-fade-axis'?: FadeAxis; inert?: true }

/** The attributes of an element that is shown (`on`) or on its way out; spread them onto it. `axis` makes it give its room back too (then its content goes in `<span className="fade-in">`). */
export function fadeAttrs(on: boolean, axis?: FadeAxis): FadeAttrs {
  const a: FadeAttrs = { 'data-fade': on ? 'on' : 'off' };
  if (axis) a['data-fade-axis'] = axis;
  if (!on) a.inert = true;
  return a;
}
/** A node that only stands for something already gone (a ghost: the last picture of a view that was swapped away, surface/ViewSwap.tsx) fades out where it stands and is then
 *  taken away, the one place such a node goes (tests/no-pop.test.ts). `ms` on `easing`; it goes at the latest a little after, if its animation never ends. Returns a cancel that takes it now. */
export function fadeAway(el: HTMLElement, ms: number, easing: string, after: (fn: () => void, ms: number) => unknown): () => void {
  let gone = false;
  const go = () => { if (gone) return; gone = true; el.remove(); };
  if (typeof el.animate !== 'function') { go(); return go; }
  const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing, fill: 'forwards' });
  a.onfinish = go; a.oncancel = go;
  after(go, ms + 240);
  return go;
}
/** The last value that was there: what a `<Fade>` keeps showing while it fades out after its value has gone (a mount written `{v && <X v={v} />}` would vanish in one frame). */
export function useLast<T>(v: T | null | undefined): T | null {
  const r = useRef<T | null>(null);
  if (v != null) r.current = v;
  return r.current;
}
/** The same, memoised, for a component that owns one thing that comes and goes. */
export function useFadePresence(on: boolean, axis?: FadeAxis): FadeAttrs { return useMemo(() => fadeAttrs(on, axis), [on, axis]); }

interface FadeProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> { on: boolean; as?: ElementType; axis?: FadeAxis; children?: ReactNode; [attr: string]: unknown }
/** `<Fade on={x} as="p" axis="y" className="…">` is the element, with its content inside `.fade-in` when it gives its room back. */
export function Fade({ on, as = 'span', axis, children, ...rest }: FadeProps) {
  return createElement(as, { ...rest, ...fadeAttrs(on, axis) }, axis ? createElement('span', { className: 'fade-in' }, children) : children);
}
