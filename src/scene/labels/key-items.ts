// Which keys are on show while a slide's key changes (Mohammad, 3 Dec: the pill "never spills", "no empty lens legend"): the key the slide has, and each key it replaces while that one fades out.
// A key is one item with one id for its whole life, so its fade, when a new slide interrupts it, turns round from
// where it is (labels.css). Pure; LabelLayer renders it, tests/key-glide.test.ts walks it.
export type KeyItem<M> = { id: number; model: M; leaving: boolean };
export type KeyItems<M> = { items: KeyItem<M>[]; n: number };

export const startItems = <M>(model: M | null): KeyItems<M> => ({ items: model ? [{ id: 1, model, leaving: false }] : [], n: 1 });

/** The items after the slide's key is `model` (null: none). The same lens on another look is the same key, replaced where it stands; another lens, or none, sends the live key out and brings the
 *  new one in beside it; with reduced motion the old one is simply gone. Returns the same object when nothing changed. */
export function nextItems<M extends { lens: string }>(st: KeyItems<M>, model: M | null, reducedMotion: boolean): KeyItems<M> {
  const live = st.items.find((i) => !i.leaving) ?? null;
  if ((live?.model ?? null) === model) return st;
  const same = !!live && !!model && live.model.lens === model.lens;
  const items = st.items
    .map((i) => (i !== live ? i : same ? { ...i, model: model! } : reducedMotion ? null : { ...i, leaving: true }))
    .filter((i): i is KeyItem<M> => i !== null);
  if (!model || same) return { items, n: st.n };
  const n = st.n + 1;
  return { items: [...items, { id: n, model, leaving: false }], n };
}

/** The items once the ones that were leaving have finished fading. */
export const settleItems = <M>(st: KeyItems<M>): KeyItems<M> => (st.items.some((i) => i.leaving) ? { ...st, items: st.items.filter((i) => !i.leaving) } : st);
