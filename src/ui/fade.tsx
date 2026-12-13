// The one primitive for something that comes and goes (Plan 39, finding 4): never `hidden={…}`, `style.display` or a removed node, which are a display swap in one frame.
// The node stays; its opacity eases over --d-small (fade.css), then it is `visibility: hidden`, and `inert` the moment it is asked off. Where its room must go too (a list row,
// a note, a button in a row of buttons) it is a grid and its one track eases between 1fr and 0fr; the content sits in `.fade-in`. tests/no-pop.test.ts keeps the rest of the app off the swap.
import { createElement, useMemo, useRef, type ElementType, type HTMLAttributes, type ReactNode } from 'react';
import './fade.css';

import { fadeAttrs, type FadeAxis, type FadeAttrs } from './fade-dom.ts';

export { fadeAttrs, fadeAway, type FadeAxis, type FadeAttrs } from './fade-dom.ts';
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
