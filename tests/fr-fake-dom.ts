// A small stand-in for the browser's DOM, enough to mount the From readings flow in node (src/ui/readings/kit/from-readings.js builds its own markup with
// readings-dom.ts h()): elements, text, attributes, dataset, classList, events that bubble, and querySelector / closest over the selectors the flow uses (tag, .class, [attr],
// [attr="v"], descendant and child combinators, comma lists). No layout and no animation: readings-dom's swaps then fill at once, as they do with no box.

type Listener = (e: FakeEvent) => void;
export interface FakeEvent { type: string; target: FakeNode; key?: string; defaultPrevented: boolean; preventDefault(): void }

export class FakeNode {
  parent: FakeEl | null = null;
  nodes: FakeNode[] = [];
  get textContent(): string { return this.nodes.map((n) => n.textContent).join(''); }
  set textContent(_v: string) { /* (an element's own setter, below) */ }
  get isConnected(): boolean { let n: FakeNode | null = this; while (n?.parent) n = n.parent; return n instanceof FakeEl && n.root; }
}
export class FakeText extends FakeNode {
  data: string;
  constructor(data: string) { super(); this.data = data; }
  override get textContent(): string { return this.data; }
  override set textContent(v: string) { this.data = String(v); }
}

const camel = (s: string) => s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export class FakeEl extends FakeNode {
  attrs = new Map<string, string>();
  listeners = new Map<string, Listener[]>();
  root = false;
  disabled = false; readOnly = false; tabIndex = 0;
  private val: string | null = null;
  style = { setProperty: (_k: string, _v: string) => {} };
  dataset: Record<string, string>;
  classList = {
    contains: (c: string) => this.className.split(/\s+/).includes(c),
    add: (c: string) => { if (!this.classList.contains(c)) this.className = `${this.className} ${c}`.trim(); },
    remove: (c: string) => { this.className = this.className.split(/\s+/).filter((x) => x && x !== c).join(' '); },
    toggle: (c: string, on?: boolean) => { const want = on ?? !this.classList.contains(c); if (want) this.classList.add(c); else this.classList.remove(c); return want; },
  };
  tagName: string;
  constructor(tagName: string) {
    super();
    this.tagName = tagName;
    const me = this;
    this.dataset = new Proxy({} as Record<string, string>, {
      get: (_t, k) => (typeof k === 'string' ? me.attrs.get(`data-${kebab(k)}`) : undefined),
      set: (_t, k, v) => { me.attrs.set(`data-${kebab(String(k))}`, String(v)); return true; },
      deleteProperty: (_t, k) => { me.attrs.delete(`data-${kebab(String(k))}`); return true; },
      has: (_t, k) => me.attrs.has(`data-${kebab(String(k))}`),
      ownKeys: () => [...me.attrs.keys()].filter((a) => a.startsWith('data-')).map((a) => camel(a.slice(5))),
      getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
    });
  }
  override get textContent(): string { return this.nodes.map((n) => n.textContent).join(''); }
  override set textContent(v: string) {
    for (const n of this.nodes) n.parent = null;
    this.nodes = v === '' ? [] : [new FakeText(String(v))];
    for (const n of this.nodes) n.parent = this;
  }
  get className(): string { return this.attrs.get('class') ?? ''; }
  set className(v: string) { this.attrs.set('class', v); }
  get value(): string { return this.val ?? this.attrs.get('value') ?? ''; }
  set value(v: string) { this.val = String(v); }
  setAttribute(k: string, v: string): void { this.attrs.set(k, String(v)); }
  getAttribute(k: string): string | null { return this.attrs.get(k) ?? null; }
  hasAttribute(k: string): boolean { return this.attrs.has(k); }
  removeAttribute(k: string): void { this.attrs.delete(k); }
  get children(): FakeEl[] { return this.nodes.filter((n): n is FakeEl => n instanceof FakeEl); }
  get firstChild(): FakeNode | null { return this.nodes[0] ?? null; }
  get firstElementChild(): FakeEl | null { return this.children[0] ?? null; }
  append(...kids: (FakeNode | string)[]): void {
    for (const k of kids) { const n = typeof k === 'string' ? new FakeText(k) : k; n.parent?.nodes.splice(n.parent.nodes.indexOf(n), 1); n.parent = this; this.nodes.push(n); }
  }
  replaceChildren(...kids: (FakeNode | string)[]): void { for (const n of this.nodes) n.parent = null; this.nodes = []; this.append(...kids); }
  contains(n: FakeNode | null): boolean { while (n) { if (n === this) return true; n = n.parent; } return false; }
  getClientRects(): unknown[] { return []; }
  focus(): void {}
  addEventListener(t: string, fn: Listener): void { this.listeners.set(t, [...(this.listeners.get(t) ?? []), fn]); }
  removeEventListener(t: string, fn: Listener): void { this.listeners.set(t, (this.listeners.get(t) ?? []).filter((x) => x !== fn)); }
  /** Fires an event at this element and bubbles it to the root. */
  fire(type: string, extra: Partial<FakeEvent> = {}): FakeEvent {
    const e: FakeEvent = { type, target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...extra };
    for (let n: FakeEl | null = this; n; n = n.parent) for (const fn of n.listeners.get(type) ?? []) fn(e);
    return e;
  }
  click(): void { this.fire('click'); }
  /** Types `text` as a person would: the value, then an input event. */
  type(text: string): void { this.value = text; this.fire('input'); }
  all(): FakeEl[] { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll(sel: string): FakeEl[] { return this.all().filter((el) => matches(el, sel)); }
  querySelector(sel: string): FakeEl | null { return this.all().find((el) => matches(el, sel)) ?? null; }
  closest(sel: string): FakeEl | null { for (let n: FakeEl | null = this; n; n = n.parent) if (matches(n, sel)) return n; return null; }
  matches(sel: string): boolean { return matches(this, sel); }
  /** The words a person reads in it. */
  get text(): string { return this.textContent.replace(/\s+/g, ' ').trim(); }
}

// ── selectors ──
interface Simple { tag?: string; classes: string[]; attrs: [string, string | null][] }
function simple(s: string): Simple {
  const out: Simple = { classes: [], attrs: [] };
  const re = /([a-zA-Z][\w-]*)|\.([\w-]+)|\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]/g;
  for (const m of s.matchAll(re)) {
    if (m[1] && m.index === 0) out.tag = m[1].toLowerCase();
    else if (m[2]) out.classes.push(m[2]);
    else if (m[3]) out.attrs.push([m[3], m[4] ?? null]);
  }
  return out;
}
const one = (el: FakeEl, s: Simple) => (!s.tag || el.tagName.toLowerCase() === s.tag) && s.classes.every((c) => el.classList.contains(c))
  && s.attrs.every(([k, v]) => (v === null ? el.hasAttribute(k) : el.getAttribute(k) === v));
// (as in a browser, the ancestors a selector names may lie outside the element it is asked of)
function matches(el: FakeEl, sel: string): boolean {
  return sel.split(',').some((alt) => {
    const toks = alt.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/);
    // (read right to left: the last simple selector is the element itself)
    const walk = (node: FakeEl | null, i: number): boolean => {
      if (!node || !one(node, simple(toks[i]!))) return false;
      if (i === 0) return true;
      const child = toks[i - 1] === '>', j = child ? i - 2 : i - 1;
      if (child) return walk(node.parent, j);
      for (let p = node.parent; p; p = p.parent) if (walk(p, j)) return true;
      return false;
    };
    return walk(el, toks.length - 1);
  });
}

/** Puts the stand-in on globalThis.document. Returns a root element (connected) to mount into. */
export function installFakeDom(): FakeEl {
  Object.assign(globalThis, { document: {
    createElement: (t: string) => new FakeEl(t),
    createElementNS: (_ns: string, t: string) => new FakeEl(t),
    createTextNode: (t: string) => new FakeText(t),
  } });
  const root = new FakeEl('div');
  root.root = true;
  return root;
}
