// The one swap of an instrument's views (review A8-04): Measure and TIPS in IR, List and Forest in Trials, TIPS's curves and compare. The face that goes is kept for its fade as a
// ghost: a copy of its last picture (its canvases copied pixel for pixel), standing where it stood and taking no room, fading out on D_FLIP and the leave curve, while the face
// that comes fades in on D_SMALL and the arrive curve (surface/view-swap.css). Nothing is mounted or taken away in one frame. Reduce Motion keeps it: it is a fade, not travel
// (a11y/motion.ts). Opacity only, written on the change, never in a frame: the compositor plays it. The two wrappers are `display: contents`, so the pane's own layout of its view
// (a flex child, a grid area) is untouched; the ghost stands in the face's offset parent, where it stood.
import { Component, createElement, type ReactNode } from 'react';
import './view-swap.css';
import { D_FLIP, EASE_IN } from '../motion.ts';
import { fadeAway } from '../fade.tsx';
import { readPlace } from '../layout-snap.ts';
import { clock } from '../../clock/frame.ts';

/** `faceClass`: a class of the pane's own on the face wrapper, so the pane's sheet can style its view through it one level down (`.ir-face > *`). */
interface Props { view: string; className?: string; faceClass?: string; children: ReactNode }

/** A copy of `face` to fade out where it stood: its canvases are drawn into the copy's (a node clone carries none of their pixels). Null where there is no DOM. */
export function ghostOf(face: HTMLElement): HTMLElement | null {
  if (typeof face.cloneNode !== 'function') return null;
  const g = face.cloneNode(true) as HTMLElement;
  const from = face.querySelectorAll('canvas'), to = g.querySelectorAll('canvas');
  from.forEach((c, i) => {
    const d = to[i];
    if (!d) return;
    try { d.width = c.width; d.height = c.height; d.getContext('2d')?.drawImage(c, 0, 0); } catch { /* (a tainted or lost canvas: the ghost shows its frame without it) */ }
  });
  g.removeAttribute('data-fade');
  g.setAttribute('aria-hidden', 'true');
  g.setAttribute('inert', '');
  g.classList.add('vs-ghost');
  return g;
}

export class ViewSwap extends Component<Props> {
  private root: HTMLDivElement | null = null;
  private swapped = false;
  private last: (() => void) | null = null;
  getSnapshotBeforeUpdate(prev: Props): { ghost: HTMLElement; host: Element; top: number; left: number; w: number; h: number } | null {
    if (prev.view === this.props.view || !this.root) return null;
    const face = this.root.querySelector<HTMLElement>(':scope > .vs-face > *');
    const at = face ? readPlace(face) : null, host = at?.parent;
    if (!face || !at || !host) return null;
    const ghost = ghostOf(face);
    return ghost ? { ghost, host, top: at.top, left: at.left, w: at.width, h: at.height } : null;
  }
  componentDidUpdate(_p: Props, _s: unknown, snap: ReturnType<ViewSwap['getSnapshotBeforeUpdate']>): void {
    if (!snap) return;
    // (a ghost still fading from a swap before this one goes now: a newer swap's ghost is the old face's own picture)
    this.last?.();
    const g = snap.ghost;
    Object.assign(g.style, { position: 'absolute', top: `${snap.top}px`, left: `${snap.left}px`, width: `${snap.w}px`, height: `${snap.h}px`, margin: '0', pointerEvents: 'none' });
    snap.host.appendChild(g);
    this.last = fadeAway(g, D_FLIP, EASE_IN, (fn, ms) => clock.after(fn, ms, 'view-swap'));
  }
  componentWillUnmount(): void { this.last?.(); this.last = null; }
  render(): ReactNode {
    const { view, className, faceClass, children } = this.props;
    // (the first view comes in with its pane; a swap's new view fades in: data-in)
    if (this.root && this.root.querySelector(':scope > .vs-face')?.getAttribute('data-view') !== view) this.swapped = true;
    return createElement('div', { ref: (e: HTMLDivElement | null) => { this.root = e; }, className: `vs${className ? ` ${className}` : ''}` },
      createElement('div', { key: view, className: `vs-face${faceClass ? ` ${faceClass}` : ''}`, 'data-view': view, 'data-in': this.swapped ? '' : undefined }, children));
  }
}
