// The one owner of Esc for everything that opens over the page (review 16 Dec, INT-01 and INT-02). Before it, Esc was decided by about nine listeners (the dialog shell, the talk's keys, the
// right-click menu, the Doppler vessel list, a slider's − and +, the TIPS menu, the shunt, the page's keys), each added when its thing opened, so the answer depended on the order they were
// registered in: a slider's open − and + lost Esc to the card or sheet under them and, in a talk, Esc ended the talk.
// Now a thing that opens over the page (a dialog, a popup menu, a slider's − and +, an open row, the shunt's pick) registers here with `openLayer`, and
// ONE capture listener on the window, made when this
// file loads (so it runs before the talk's own, which is added later), gives Esc to the layer that opened last. That layer closes; nothing else hears
// the key (no other layer, not the talk, not the page's
// Esc chain). With no layer up the key passes on: the page's own steps (useKeys' escStep: sheet, Tests, Treat, selection) and the talk's
// (deck/useDeckInput.ts: black screen, enlarged card, end) decide, as before.
// A layer says only how it closes; the order is the order they opened in. `keeps` is for the other keys: a popup that is up keeps them all (a talk's arrows wait), a slider's − and + keep Esc only.
import type { CancelBy } from './dialog-fit.ts';
import { keyTarget } from './gesture.ts';

export interface Layer {
  /** a name for the tests and the audit */
  id: string;
  /** this layer was given Esc (or a press outside, for a dialog): close it. Only the layer on top is ever asked. */
  close(by: CancelBy): void;
  /** the keys this layer keeps while it is up (default: every key). Esc is routed by the stack itself; this is for the others (a talk's arrows, Home and End). */
  keeps?(key: string): boolean;
  /** For a thing that is Esc's only while the focus is in it (an open row of an editor): its box. Without it the layer is Esc's whatever has the focus, as a menu or a dialog is. */
  within?(): Element | null;
}

const stack: Layer[] = [];
const listeners = new Set<() => void>();
const changed = () => { for (const f of [...listeners]) f(); };
/** Tell `f` whenever a layer opens or goes (the history entry that holds Back for them, shell/talk-history.ts). Returns the remover. */
export function onLayersChange(f: () => void): () => void { listeners.add(f); return () => { listeners.delete(f); }; }

/** `keeps` for a layer that holds Esc and no other key (a slider's − and +, the shunt's wait, a menu's open row). */
export const escOnly = (key: string): boolean => key === 'Escape';   // lint-ok escape-outside-layers: the stack's own

/** Esc pressed in a text field that nothing took first (a field of its own that handles Esc says so with preventDefault): the menu or sheet the field stands in closes, as Esc closes it from any other
 *  place. The page's keys leave a field every key (keys/keymap.ts), so a plain field had no Esc at all (From readings, 19 Dec review F-2). */
export const escapeInField = (e: { key: string; isComposing?: boolean; defaultPrevented?: boolean; target: unknown }): boolean =>
  escOnly(e.key) && !e.isComposing && !e.defaultPrevented && keyTarget(e.target as Parameters<typeof keyTarget>[0]) === 'text';

/** A thing came up over the page: it is the top layer until it goes (or another opens over it). Returns its remover. */
export function openLayer(l: Layer): () => void {
  stack.push(l);
  changed();
  return () => { const i = stack.indexOf(l); if (i >= 0) { stack.splice(i, 1); changed(); } };
}

type Doc = { activeElement: Element | null };
const here = (): Doc | null => (typeof document === 'undefined' ? null : document);
/** The layer on top that is Esc's now (one that is only Esc's while the focus is in it is passed over when it is not), or null. */
export function topLayer(doc: Doc | null = here()): Layer | null {
  for (let i = stack.length - 1; i >= 0; i--) {
    const l = stack[i]!, box = l.within?.();
    if (!l.within || (box && doc?.activeElement && box.contains(doc.activeElement))) return l;
  }
  return null;
}
/** The open layers' ids, bottom first. */
export const layerIds = (): string[] => stack.map((l) => l.id);
/** Whether any layer is up. */
export const layerOpen = (): boolean => stack.length > 0;
/** Back (the browser's, an edge swipe) closes the layer that opened last, as Esc would, with no regard to where the focus is (a finger has none); false when none is up. */
export function closeTopLayer(): boolean {
  const top = stack[stack.length - 1];
  if (!top) return false;
  top.close('esc');
  return true;
}
/** Whether an open layer keeps this key: the one question the talk asks before it takes a key (deck/useDeckInput.ts). */
export const layerKeeps = (key: string): boolean => (key === 'Escape' ? topLayer() !== null : stack.some((l) => (l.keeps ? l.keeps(key) : true)));

interface Ev { key?: string; isComposing?: boolean; repeat?: boolean; preventDefault(): void; stopImmediatePropagation(): void }

/** Esc for the layer on top; true when a layer took it (the key then goes no further). Exported for node tests. */
export function layerEscape(e: Ev, doc: Doc | null = here()): boolean {
  if (e.key !== 'Escape' || e.isComposing) return false;
  // A held Esc must never reach the next popup, the card under it or the talk.
  if (e.repeat) { e.stopImmediatePropagation(); return true; }
  const top = topLayer(doc);
  if (!top) return false;
  e.preventDefault(); e.stopImmediatePropagation();
  top.close('esc');
  return true;
}

if (typeof window !== 'undefined') window.addEventListener('keydown', (e) => { layerEscape(e); }, true);
