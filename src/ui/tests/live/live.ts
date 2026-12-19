// The live Tests panes' one number writer (owner, 10 Dec: a live card builds its layout once and only its numbers change; review 19 Dec D-4).
// One store a pane reads its view into; a slot writes an element's text, attributes or style in place (live.tsx), a selection re-renders React only when the layout changes.
import { useEngine } from '../../../engine/index.ts';

type Cb = () => void;
export type Feed = (cb: Cb) => Cb;
export interface Live<V> {
  /** the view now: the last change's while watched, a fresh one (kept to the end of the task) while nothing watches, so a render sees one view in every slot */
  get(): V | null;
  /** watch changes; the first watcher connects the feeds, the last one lets them go */
  sub(cb: Cb): Cb;
  /** read again and tell the watchers (for a change no feed says, a pane's own push) */
  refresh(): void;
}

/** The engine's store changed (a frame, a patient): the feed every engine-reading pane names. */
export const engineFeed: Feed = (cb) => useEngine.subscribe(() => cb());

export function createLive<V>(read: () => V | null, feeds: Feed[] = [engineFeed]): Live<V> {
  const subs = new Set<Cb>();
  let view: V | null = null, offs: Cb[] = [], memo: { v: V | null } | null = null;
  const run = () => { view = read(); for (const cb of [...subs]) cb(); };
  return {
    get() {
      if (subs.size) return view;
      if (!memo) { memo = { v: read() }; queueMicrotask(() => { memo = null; }); }
      return memo.v;
    },
    sub(cb) {
      subs.add(cb);
      if (subs.size === 1) { view = read(); offs = feeds.map((f) => f(run)); }
      return () => { subs.delete(cb); if (!subs.size) { for (const o of offs) o(); offs = []; } };
    },
    refresh() { if (subs.size) run(); },
  };
}

/** An attribute is a word or a number, or undefined for none (a mark with no value is ''). `true` is for `inert` alone: React prints any other boolean as a word. */
export type Attrs = Record<string, string | number | true | undefined>;
export type Styles = Record<string, string | undefined>;
/** What one element prints: its text (when it holds only a number or a word), attributes and style. */
export interface SlotSpec<V> { text?: (v: V) => string | number; attrs?: (v: V) => Attrs; style?: (v: V) => Styles }
/** What was last written, so a frame that prints the same writes nothing. */
export interface SlotMemo { text?: string; attrs?: Attrs; style?: Styles }
/** The parts of an element a slot writes (a DOM element has them all). */
export interface SlotEl {
  textContent: string | null; setAttribute(k: string, v: string): void; removeAttribute(k: string): void
  style: Record<string, unknown>
}

const sameRec = (a: Record<string, unknown> | undefined, b: Record<string, unknown> | undefined): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};

/** Write what the slot prints for `v` into `el`, only the parts that differ from `memo` (updated). Returns how many writes it made. */
export function writeSlot<V>(el: SlotEl, spec: SlotSpec<V>, v: V, memo: SlotMemo): number {
  let n = 0;
  if (spec.text) {
    const t = String(spec.text(v));
    if (t !== memo.text) { memo.text = t; el.textContent = t; n++; }
  }
  if (spec.attrs) {
    const a = spec.attrs(v);
    if (!sameRec(a, memo.attrs)) {
      for (const k of Object.keys({ ...memo.attrs, ...a })) {
        if (memo.attrs?.[k] === a[k]) continue;
        const x = a[k];
        if (x === undefined) el.removeAttribute(k); else el.setAttribute(k, x === true ? '' : String(x));
        n++;
      }
      memo.attrs = a;
    }
  }
  if (spec.style) {
    const s = spec.style(v);
    if (!sameRec(s, memo.style)) {
      for (const k of Object.keys({ ...memo.style, ...s })) {
        if (memo.style?.[k] === s[k]) continue;
        el.style[k] = s[k] ?? '';
        n++;
      }
      memo.style = s;
    }
  }
  return n;
}

/** Watch a selection of the view: `onChange` is called when `sel` of the newest view no longer equals what `held` was last given. Pure of React so a node test steps it by hand. */
export function watchSel<V, T>(live: Live<V>, sel: (v: V | null) => T, eq: (a: T, b: T) => boolean, held: () => T, onChange: Cb): Cb {
  const check = () => { if (!eq(held(), sel(live.get()))) onChange(); };
  const off = live.sub(check);
  check();   // (a change between the render and this subscription)
  return off;
}

/** Two plain objects whose fields are all the same (a selection that returns a few numbers and words). */
export const shallow = <T extends object>(a: T, b: T): boolean => {
  if (Object.is(a, b)) return true;
  const ka = Object.keys(a) as (keyof T)[];
  return ka.length === Object.keys(b).length && ka.every((k) => Object.is(a[k], b[k]));
};
