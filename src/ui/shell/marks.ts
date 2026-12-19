// A mark is a data attribute a component writes on the layer a sheet selects on, so the sheet never asks the layer `:has(...)` (lint `wide-has`).
// Several components may hold one mark (two dialogs up): it stays while any holds it. React never writes these attributes, so a layer's re-render leaves them be.
import { useLayoutEffect, type RefObject } from 'react';

/** The layers a mark may be written on. */
export type MarkLayer = '.app' | '.sh-root' | '.deck-ui' | '.topbar';

const holds = new WeakMap<Element, Map<string, number>>();

/** Holds `data-<name>` on `layer` until the returned release is called; the attribute goes when the last holder lets go. */
export function holdMark(layer: Element, name: string): () => void {
  const m = holds.get(layer) ?? new Map<string, number>();
  holds.set(layer, m);
  m.set(name, (m.get(name) ?? 0) + 1);
  layer.setAttribute(`data-${name}`, '');
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const n = (m.get(name) ?? 1) - 1;
    if (n > 0) { m.set(name, n); return; }
    m.delete(name);
    layer.removeAttribute(`data-${name}`);
  };
}

/** While `on`, the layer that holds `from` wears `data-<name>`. Written in the commit that shows what it stands for, before the next paint. */
export function useMark(from: RefObject<Element | null>, layer: MarkLayer, name: string, on: boolean): void {
  useLayoutEffect(() => {
    const at = on ? from.current?.closest(layer) : null;
    return at ? holdMark(at, name) : undefined;
  }, [from, layer, name, on]);
}
