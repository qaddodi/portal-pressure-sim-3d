// The React side of live.ts: a pane makes its store once (`useLiveStore`), wraps its layout in `LiveRoot`, prints each changing number through a `Live` slot and
// asks React for a new layout only through `useLiveSel`, which re-renders when the selection it returns changes and for no other frame.
import { createContext, createElement, useContext, useEffect, useReducer, useRef, useState, type ElementType, type ReactNode } from 'react';
import { clock } from '../../clock/frame.ts';
import { useStanding } from './standing.ts';
import { createLive, watchSel, writeSlot, type Attrs, type Feed, type Live as Store, type SlotEl, type SlotMemo, type SlotSpec, type Styles } from './live.ts';

// lint-ok any: one context for every pane's view type; each pane types its own slots by `V`
type AnyStore = Store<any>;
const Ctx = createContext<AnyStore | null>(null);

/** The pane's store, made once. `read` is the pane's view (it may close over the pane's props: it is called through a ref, never stale).
 *  A pane in a card that is leaving keeps the view it had (standing.ts), and reads afresh if the card comes back. */
export function useLiveStore<V>(read: () => V | null, feeds?: Feed[]): Store<V> {
  const readRef = useRef(read);
  readRef.current = read;
  const on = useStanding(), up = useRef(on), kept = useRef<{ v: V | null } | null>(null), was = useRef(on);
  up.current = on;
  const [store] = useState(() => createLive<V>(() => {
    if (up.current || !kept.current) kept.current = { v: readRef.current() };
    return kept.current.v;
  }, feeds));
  useEffect(() => { if (on && !was.current) store.refresh(); was.current = on; }, [on, store]);
  return store;
}

export function LiveRoot<V>({ store, children }: { store: Store<V>; children?: ReactNode }) {
  return createElement(Ctx.Provider, { value: store }, children);
}

/** The pane's store, for a pane's own effects (a clock's draw reading the newest view, a watcher that marks the picture dirty). */
export function useLiveStoreOf<V>(): Store<V> { return useStore<V>(); }

function useStore<V>(): Store<V> {
  const s = useContext(Ctx);
  if (!s) throw new Error('a live slot stands outside its pane (LiveRoot)');
  return s;
}

/** The pane's view now, for a slot's or a selection's function (null before the model has one). */
export function useLiveGet<V>(): () => V | null {
  const s = useStore<V>();
  return () => s.get();
}

/** Re-render only when `sel` of the view changes (compared with `eq`: Object.is for a number, a word or a joined key). Everything the layout is made of goes through here; a number printed by
 *  a slot never does. `everyMs`: the change is taken in at most that often (the newest value, on the clock), for what only a screen reader reads (a chart's label and hidden table, review D-16). */
export function useLiveSel<V, T>(sel: (v: V | null) => T, eq: (a: T, b: T) => boolean = Object.is, everyMs = 0): T {
  return useLiveSelOf(useStore<V>(), sel, eq, everyMs);
}

/** The same for a pane that stands outside its own LiveRoot (the one that makes the store). */
export function useLiveSelOf<V, T>(store: Store<V>, sel: (v: V | null) => T, eq: (a: T, b: T) => boolean = Object.is, everyMs = 0): T {
  const held = useRef<{ v: T } | null>(null);
  const cur = sel(store.get());
  if (!held.current || !eq(held.current.v, cur)) held.current = { v: cur };
  const selRef = useRef(sel), eqRef = useRef(eq);
  selRef.current = sel; eqRef.current = eq;
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let timer: ReturnType<typeof clock.after> | null = null;
    const onChange = everyMs > 0 ? () => { timer ??= clock.after(() => { timer = null; again(); }, everyMs); } : again;
    const off = watchSel(store, (v) => selRef.current(v), (a, b) => eqRef.current(a, b), () => held.current!.v, onChange);
    return () => { off(); if (timer != null) clock.cancel(timer); };
  }, [store, everyMs]);
  return held.current.v;
}

type SlotProps<V> = SlotSpec<V> & { as?: ElementType; children?: ReactNode; [k: string]: unknown };

/** One element whose text, attributes or style follow the view, written in place when what it prints changes. The element is the one the layout would have had; it renders its first print
 *  as ordinary markup (a card drawn in node, the first paint) and from then on React leaves it alone. */
export function Live<V>({ as = 'span', text, attrs, style, children, ...rest }: SlotProps<V>) {
  const store = useStore<V>();
  const ref = useRef<SlotEl | null>(null);
  const v = store.get();
  const spec: SlotSpec<V> = { text, attrs, style };
  const specRef = useRef(spec);
  specRef.current = spec;
  const a: Attrs = v && attrs ? attrs(v) : {}, s: Styles = v && style ? style(v) : {};
  const memo = useRef<SlotMemo>({});
  // what React just printed is what the memo holds (a render writes the current view; the slot's later writes compare to it)
  memo.current = { text: v && text ? String(text(v)) : undefined, attrs: attrs ? a : undefined, style: style ? s : undefined };
  useEffect(() => {
    const put = () => { const el = ref.current, now = store.get(); if (el && now) writeSlot(el, specRef.current, now, memo.current); };
    const off = store.sub(put);
    put();
    return off;
  }, [store]);
  const props: Record<string, unknown> = { ...rest, ...a, ref };
  // (a `class` slot owns the element's whole class, written in place as the attribute)
  if ('class' in a) { props.className = a.class; delete props.class; }
  if (style) props.style = { ...(rest.style as object | undefined), ...s };
  return createElement(as, props, text ? (v ? String(text(v)) : '') : children);
}
