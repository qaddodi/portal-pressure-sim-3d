// The one press-and-drag of a track (controls review C3, 2 Dec 2026): the Chart's plot and its strip, the case bar and the Tests divider. Before it each wrote its own
// capture and its own end, and they drifted: the plot read a cancelled touch (iOS taking the gesture back) as a tap and pinned a day or zoomed; the strip and the
// plot followed any finger, so a second finger's let-go ended the first one's drag; none but the divider heard a lost capture, so a drag could stay held. Here a
// track holds the pointers it took (one, or two where it pinches), captures each, hears only them, and ends each exactly once: `done` is true for a let-go and false
// for a cancel or a lost capture, which never counts as a tap or a commit. The keys are the gesture table's track keys (surface/gesture.ts trackKey).
// A JSX track (`role="slider"` or `role="separator"`) takes its press and its keys from here and from nowhere else (lint rule `track-through-scrub`).
import { useCallback, useRef } from 'react';
import { trackKey, type TrackKey } from './gesture.ts';

export interface ScrubHands {
  /** A press on the track (a mouse's main button, a finger, a pen). Return false to leave it alone (it is not this track's). */
  down(e: PointerEvent): boolean | void;
  /** A held pointer moved. */
  move?(e: PointerEvent): void;
  /** A held pointer is let go: `done` is false when the browser cancelled it or the capture was lost (never a tap, never a commit). */
  up?(e: PointerEvent, done: boolean): void;
  /** A pointer over the track with nothing held (a mouse's hover). */
  hover?(e: PointerEvent): void;
  /** A key on the focused track, with its track key (null for any other key). Return true when the track used it: the page's own use of it is held back. */
  key?(e: KeyboardEvent, k: TrackKey): boolean | void;
}
export interface ScrubOpts {
  /** How many pointers the track holds at once: 1, or 2 where two fingers pinch (the Chart's plot). */
  fingers?: 1 | 2;
}

/** Wires a track; returns the remover. `hands` is read at each event, so a component's latest handlers answer. */
export function scrub(el: HTMLElement, hands: () => ScrubHands, opts: ScrubOpts = {}): () => void {
  const held = new Set<number>(), most = opts.fingers ?? 1;
  const down = (e: PointerEvent) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || held.has(e.pointerId) || held.size >= most) return;
    if (hands().down(e) === false) return;
    held.add(e.pointerId);
    try { el.setPointerCapture(e.pointerId); } catch { /* (the pointer is gone already: its up or cancel still comes) */ }
  };
  const move = (e: PointerEvent) => { if (held.has(e.pointerId)) hands().move?.(e); else if (!held.size) hands().hover?.(e); };
  const end = (done: boolean) => (e: PointerEvent) => {
    if (!held.delete(e.pointerId)) return;   // (a lost capture after the let-go, or a pointer that was never this track's)
    hands().up?.(e, done);
  };
  const up = end(true), cancel = end(false);
  const key = (e: KeyboardEvent) => { if (hands().key?.(e, trackKey(e.key, e.shiftKey))) e.preventDefault(); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('lostpointercapture', cancel);
  el.addEventListener('keydown', key);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', cancel);
    el.removeEventListener('lostpointercapture', cancel);
    el.removeEventListener('keydown', key);
  };
}

/** The track's ref for a component: wires `scrub` to the element while it is mounted, with the latest handlers. `also` is another ref the element needs (a box measure). */
export function useScrub<T extends HTMLElement>(hands: ScrubHands, opts: ScrubOpts = {}, also?: (el: T | null) => void): (el: T | null) => void {
  const h = useRef(hands), off = useRef<(() => void) | null>(null), fingers = opts.fingers;
  h.current = hands;
  return useCallback((el: T | null) => {
    off.current?.(); off.current = null;
    if (el) off.current = scrub(el, () => h.current, { fingers });
    also?.(el);
  }, [also, fingers]);
}
