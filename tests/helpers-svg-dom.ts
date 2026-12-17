// A minimal DOM for the printed figures' name layout in node: just enough of `Element` for names-dom.ts (the tests that lay a captured figure parse its SVG text into this).
export class E {
  children: E[] = [];
  attrs: Record<string, string> = {};
  className = '';
  readonly tagName: string;
  readonly ownerDocument: D;
  textContent: string | null = null;
  parent: E | null = null;
  constructor(tagName: string, ownerDocument: D) { this.tagName = tagName; this.ownerDocument = ownerDocument; }
  getAttribute(k: string): string | null { return this.attrs[k] ?? null; }
  getAttributeNames(): string[] { return Object.keys(this.attrs); }
  setAttribute(k: string, v: string): void { this.attrs[k] = v; }
  removeAttribute(k: string): void { delete this.attrs[k]; }
  get parentElement(): E | null { return this.parent; }
  append(...xs: E[]): void { for (const x of xs) { x.parent = this; this.children.push(x); } }
  replaceChildren(...xs: E[]): void { this.children = [...xs]; for (const x of xs) x.parent = this; }
}
export class D { createElementNS(_ns: string, t: string): E { return new E(t, this); } }
const unesc = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
/** An SVG text parsed into the mini DOM (its root element). */
export function parse(svg: string): E {
  const d = new D(), root = new E('root', d), stack: E[] = [root];
  const tok = /<(\/?)([\w:-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g;
  for (let m = tok.exec(svg); m; m = tok.exec(svg)) {
    const top = stack.at(-1)!;
    if (m[5] != null) { top.textContent = (top.textContent ?? '') + unesc(m[5]); continue; }
    if (m[1]) { stack.pop(); continue; }
    const e = new E(m[2]!, d);
    for (const a of m[3]!.matchAll(/([\w:-]+)="([^"]*)"/g)) e.setAttribute(a[1]!, unesc(a[2]!));
    top.append(e);
    if (!m[4]) stack.push(e);
  }
  return root.children[0]!;
}
