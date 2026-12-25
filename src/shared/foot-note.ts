// Where the foot note stands (the toast: a preset's note, a change's word), measured by the Toast and published for the figure's labels: a note stands
// above the dock (toast-foot.js) and a name under it is unreadable, so the lobule's and the sinusoid's names keep out of its rectangle while it shows and come back, as the layer settles, when it goes.
// Set when the note shows, hides or changes size; never per frame.
import { create } from 'zustand';
import { useLayoutEffect, type RefObject } from 'react';

export interface FootRect { x0: number; y0: number; x1: number; y1: number }
export const useFootNote = create<{ rect: FootRect | null }>(() => ({ rect: null }));

/** The note's rect (CSS px, the screen's), or null when it is not showing. A rect that has not changed leaves the store alone. */
export function setFootNote(rect: FootRect | null): void {
  const r = useFootNote.getState().rect;
  if (r === rect || (r && rect && r.x0 === rect.x0 && r.y0 === rect.y0 && r.x1 === rect.x1 && r.y1 === rect.y1)) return;
  useFootNote.setState({ rect });
}

/** What a label keeps out of: the note's rect with a little air (4 px, the solver's AIR_BLOCKER less its own). */
export const FOOT_AIR = 4;
export function footBlocker(rect: FootRect | null): FootRect | null {
  return rect ? { x0: rect.x0 - FOOT_AIR, y0: rect.y0 - FOOT_AIR, x1: rect.x1 + FOOT_AIR, y1: rect.y1 + FOOT_AIR } : null;
}

// ── Custom properties that follow CONTENT go on the elements that read them, never on <html> ──
// (a docked card's height, the stain pill's slot, the case bar, a talk's note room.) A custom property is inherited: one written on the root changes the computed style of every element under it,
// about 1,500 on a slide (13 Dec 2026, audit: each whole-page restyle was 97 to 143 ms on SwiftShader; the snapshot thread's rule: never write or animate an inherited custom property on the root).
// Here the shell publishes the value once, and each reader (the zoom pill, the note, the view pill, the case's own line) writes it on its own box, where the restyle is that box and its children.
// Lint rule `root-custom-property` keeps it so.
/** Every reader var: what the shell and the card layer publish, and the one place their names are written. */
export type ReaderVar = '--card-occ' | '--stain-lift' | '--case-lift' | '--note-dx' | '--note-dy' | '--note-lift' | '--note-w';

const held = new Map<ReaderVar, string>();
const readers = new Set<(name: ReaderVar) => void>();

/** Publish a value (or null to take it away). A value that has not changed wakes nobody. */
export function publishReaderVar(name: ReaderVar, value: string | null): void {
  if ((held.get(name) ?? null) === value) return;
  if (value === null) held.delete(name); else held.set(name, value);
  for (const r of readers) r(name);
}

/** What is published now (a test reads it; a reader takes it on mount). */
export const readerVar = (name: ReaderVar): string | null => held.get(name) ?? null;

/** Write `names` on `el` now and again on every change; returns the stop, which takes them off again. (The hook below is this in an effect; a test drives it with a plain element.)
 *  `keep` leaves them as they are for a note on its way out: it fades where it stood (25 Dec, motion review fault 10, docs/decisions.md). */
export function bindReaderVars(el: Pick<HTMLElement, 'style'>, names: readonly ReaderVar[]): (keep?: boolean) => void {
  const put = (k: ReaderVar): void => {
    if (!names.includes(k)) return;
    const v = held.get(k);
    if (v === undefined) el.style.removeProperty(k); else el.style.setProperty(k, v);
  };
  for (const k of names) put(k);
  readers.add(put);
  return (keep = false) => { readers.delete(put); if (!keep) for (const k of names) el.style.removeProperty(k); };
}

/** Keep `names` written on the element in `ref` while it is `up`; one that is leaving keeps the values it had. `names` is a module constant (the same array every render). */
export function useReaderVars(ref: RefObject<HTMLElement | null>, names: readonly ReaderVar[], up = true): void {
  useLayoutEffect(() => {
    if (!up || !ref.current) return;
    const stop = bindReaderVars(ref.current, names);
    return () => stop(true);
  }, [ref, names, up]);
}

/** Who reads what (the stylesheets that do: shell.css .sh-toast, base-overrides.css and case/guard.css .zoom-pill, case/case.css .nb-views, case/guard.css .cs-own). */
export const TOAST_VARS = ['--card-occ', '--stain-lift', '--note-dx', '--note-lift', '--note-w'] as const satisfies readonly ReaderVar[];
export const ZOOM_PILL_VARS = ['--card-occ', '--stain-lift', '--case-lift'] as const satisfies readonly ReaderVar[];
export const VIEW_PILL_VARS = ['--case-lift'] as const satisfies readonly ReaderVar[];
export const CASE_LINE_VARS = ['--card-occ'] as const satisfies readonly ReaderVar[];
/** (wait-cue.ts: in a talk the "Preparing…" pill stands in the middle of the figure's free room, not over a card's title) */
export const CUE_VARS = ['--note-dx', '--note-dy'] as const satisfies readonly ReaderVar[];
export const NOTE_VARS = ['--note-dx', '--note-lift', '--note-w'] as const satisfies readonly ReaderVar[];
