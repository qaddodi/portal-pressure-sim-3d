// A small stand-in for the notes tab's document, with heights in px as a browser would give them, for the tests of the wrap layout (tests/notes-wrap.test.ts). There is no layout in node, so each
// element's height is its own `h` plus its children's; the few rules a plate needs are written out: a plate's body is as tall as its figure's room or its words (the figure stands out of the
// flow), the floats that wrap the words take no height, a column holds what its sheet leaves, and a sheet is a box of a given height whose bands take theirs.
export const SENTENCE_PX = 40;
/** A line of a paragraph, px, where the document measures its paragraphs by their lines (`lineChars`). */
export const LINE_PX = 15;

export class El {
  children: El[] = []; parentElement: El | null = null; attrs: Record<string, string> = {};
  // (a height stands until something under the element changes: the page maker reads heights millions of times a talk, and each read walked the whole subtree)
  #stale = true; #epoch = -1; #was = 0;
  /** a change to this element: the document's version moves, and its height and every height above it are read again (`kids`: its children's too, whose size reads its style) */
  touch(kids = false): void {
    this.ownerDocument.version++;
    // (from the parent up: an element whose height a test stands in for never clears its own mark, and its parents must still hear it)
    this.#stale = true;
    for (let e = this.parentElement; e && !e.#stale; e = e.parentElement) e.#stale = true;
    if (kids) for (const c of this.children) c.#stale = true;
  }
  #h = 0;
  get h(): number { return this.#h; }
  set h(v: number) { this.#h = v; this.touch(); }
  vars: Record<string, string> = {};
  // (every change bumps the document's version, so a model may keep what it measured while nothing changes)
  #cls = ''; #text = '';
  get className(): string { return this.#cls; }
  set className(v: string) { this.#cls = v; this.#tokens = null; this.touch(); }
  get text(): string { return this.#text; }
  set text(v: string) { this.#text = v; this.touch(); }
  style = ((el: El) => ({
    // (written whole, as a browser takes it: the declarations it holds, and no other)
    get cssText(): string { return Object.entries(el.vars).map(([k, v]) => `${k}: ${v}`).join('; '); },
    set cssText(v: string) { el.vars = {}; for (const d of v.split(';')) { const i = d.indexOf(':'); if (i > 0) el.vars[d.slice(0, i).trim()] = d.slice(i + 1).trim(); } el.touch(true); },
    setProperty: (k: string, v: string) => { el.vars[k] = v; el.touch(true); },
    removeProperty: (k: string) => { delete el.vars[k]; el.touch(true); }, getPropertyValue: (k: string): string => el.vars[k] ?? '',
  }))(this);

  readonly tagName: string; readonly ownerDocument: Doc;
  constructor(tagName: string, ownerDocument: Doc) { this.tagName = tagName; this.ownerDocument = ownerDocument; }
  #tokens: string[] | null = null;
  /** Whether the element wears a class (classList.contains without making the list). */
  hasClass(c: string): boolean { return (this.#tokens ??= this.#cls.split(' ').filter(Boolean)).includes(c); }
  get classList() {
    const set = () => new Set(this.className.split(' ').filter(Boolean)), put = (k: Set<string>) => { this.className = [...k].join(' '); };
    const tokens = (): string[] => (this.#tokens ??= this.#cls.split(' ').filter(Boolean));
    return { contains: (c: string) => tokens().includes(c), add: (c: string) => { const k = set(); k.add(c); put(k); },
      remove: (...cs: string[]) => { const k = set(); for (const c of cs) k.delete(c); put(k); },
      toggle: (c: string, on: boolean) => { const k = set(); if (on) k.add(c); else k.delete(c); put(k); } };
  }
  append(...xs: El[]) { this.touch(); for (const x of xs) { x.remove(); x.parentElement = this; this.children.push(x); } }
  insertBefore(x: El, ref: El | null) {
    this.touch(); x.remove(); x.parentElement = this;
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i < 0) this.children.push(x); else this.children.splice(i, 0, x);
  }
  replaceChildren(...xs: El[]) { this.touch(); for (const c of this.children) c.parentElement = null; this.children = []; this.append(...xs); }
  replaceWith(...xs: El[]) {
    const p = this.parentElement; if (!p) return;
    p.touch();
    const i = p.children.indexOf(this); this.remove();
    for (const [j, x] of xs.entries()) { x.remove(); x.parentElement = p; p.children.splice(i + j, 0, x); }
  }
  remove() { const p = this.parentElement; if (p) p.touch(); else this.ownerDocument.version++; if (p) p.children.splice(p.children.indexOf(this), 1); this.parentElement = null; }
  cloneNode(deep: boolean): El {
    const e = new El(this.tagName, this.ownerDocument);
    Object.assign(e, { className: this.className, text: this.text, h: this.h, attrs: { ...this.attrs }, vars: { ...this.vars } });
    if (deep) e.append(...this.children.map((c) => c.cloneNode(true)));
    return e;
  }
  /** Markup set as the element's children, read by the document's `parseInto` (the model of a real talk, notes-model-dom.ts); without one the setter keeps nothing. */
  set innerHTML(v: string) { this.ownerDocument.parseInto?.(this, v); }
  get firstElementChild(): El | null { return this.children[0] ?? null; }
  get lastElementChild(): El | null { return this.children.at(-1) ?? null; }
  get nextElementSibling(): El | null { const p = this.parentElement; return p ? p.children[p.children.indexOf(this) + 1] ?? null : null; }
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(''); }
  set textContent(t: string) { for (const c of this.children) c.parentElement = null; this.children = []; this.text = t; }
  // (`class` and `style` read and write as a browser reflects them: the page maker puts both back between trial layings)
  setAttribute(k: string, v: string) { if (k === 'class') this.className = v; else if (k === 'style') this.style.cssText = v; else { this.attrs[k] = v; this.touch(); } }
  getAttribute(k: string): string | null { return k === 'class' ? this.className || null : k === 'style' ? this.style.cssText || null : this.attrs[k] ?? null; }
  getAttributeNames(): string[] { return Object.keys(this.attrs); }
  removeAttribute(k: string) { if (k === 'class') this.className = ''; else if (k === 'style') this.style.cssText = ''; else { delete this.attrs[k]; this.touch(); } }
  matches(sel: string) { const [tag, ...cls] = sel.split('.'); return (!tag || tag === this.tagName) && cls.every((c) => this.classList.contains(c)); }
  querySelector(sel: string): El | null { for (const c of this.children) { if (c.matches(sel)) return c; const f = c.querySelector(sel); if (f) return f; } return null; }
  contains(x: El | null): boolean { for (let e = x; e; e = e.parentElement) if (e === this) return true; return false; }
  closest(sel: string): El | null { let e: El | null = this; while (e && !e.matches(sel)) e = e.parentElement; return e; }
  get height(): number {
    // (the model of a real talk's page (notes-model-dom.ts): heights from the words' letters at the width an element is set at)
    if (this.ownerDocument.model) return this.ownerDocument.model.height(this);
    // (a region of columns grows to what its sheet leaves it, which other parts of the sheet decide: read every time)
    const d = this.ownerDocument;
    if (this.hasClass('cols')) return this.measured();
    if (this.#stale || this.#epoch !== d.epoch) { this.#was = this.measured(); this.#stale = false; this.#epoch = d.epoch; }
    return this.#was;
  }
  private measured(): number {
    const kids = this.children.reduce((a, c) => a + c.height, 0);
    if (this.classList.contains('plate-sp')) return 0;
    if (this.classList.contains('fig')) return this.figHeight();
    if (this.classList.contains('plate-body')) {
      const fh = Number.parseFloat(this.vars['--fh'] ?? '0') * 96 / 25.4;
      // (`bodyOver`: what a browser lays beyond the estimate, px, for the test of a plate that comes out taller than its room was worked out to be)
      return Math.max(fh, this.children.filter((c) => !c.classList.contains('fig')).reduce((a, c) => a + c.height, 0)) + this.ownerDocument.bodyOver;
    }
    // (a region's columns stand side by side and it grows to what the sheet leaves it (flex 1 1 auto, handout.ts) or to the height it is set to, as a browser lays it: never the sum
    // of its columns, which made a region of two full columns read as twice its room, and the sheet's judge took a block set in the columns for half empty paper)
    if (this.classList.contains('cols') && this.parentElement) return Math.max(this.clientHeight, ...this.children.map((c) => c.height));
    // (a chart set narrower is as much shorter, where the document says how wide its figures print (`figPx`): the tests of a figure set smaller to fit)
    const narrow = this.classList.contains('pic') && this.ownerDocument.figPx && Number.parseFloat(this.vars.width ?? '') > 0
      ? Number.parseFloat(this.vars.width!) / this.ownerDocument.figAtMm : 1;
    // (`lineChars`: a paragraph is as tall as its lines, LINE_PX each, so it can break between words; else a sentence is SENTENCE_PX)
    const lc = this.ownerDocument.lineChars, lines = (t: string): number => Math.ceil(t.length / lc) * LINE_PX;
    const own = this.tagName === 'p' && !this.children.length ? (lc ? lines(this.text) : this.text.split(/(?<=[.?!])\s+/).filter(Boolean).length * SENTENCE_PX) : this.h * narrow;
    return own + kids;
  }
  /** A figure's height as printed: none, unless the document says how tall its figures print (`figPx` at `figAtMm` wide, then in step with the width it is set at: a column figure's own
   *  width, or its plate's --fw), for the tests of a figure that prints taller than its plan. */
  figHeight(): number {
    const d = this.ownerDocument;
    if (!d.figPx) return 0;
    const body = this.parentElement?.classList.contains('plate-body') ? this.parentElement : null, w = Number.parseFloat((body ? body.vars['--fw'] : this.vars.width) ?? '');
    return d.figPx * (w > 0 ? w / d.figAtMm : 1);
  }
  /** A box's width, px: the model's (notes-model-dom.ts), else none (NaN, as a node without layout reads it). */
  get clientWidth(): number { return this.ownerDocument.model ? this.ownerDocument.model.width(this) : Number.NaN; }
  /** Where a box starts in its parent, px: the model's (the boxes before it, floats taking none), else none. */
  get offsetTop(): number { return this.ownerDocument.model ? this.ownerDocument.model.top(this) : Number.NaN; }
  get offsetWidth(): number { return this.clientWidth; }
  get scrollHeight() { return this.height; }
  get offsetHeight() { return this.height; }
  /** A region of columns set to a height (a balanced one) is that tall; the last one holds what the bands and the set regions leave of the sheet's inner height; a column is as tall as its region. */
  get clientHeight(): number {
    if (this.ownerDocument.model && (this.classList.contains('sheet') || (this.classList.contains('cols') && !this.vars.height))) return this.ownerDocument.model.room(this);
    if (this.classList.contains('col')) return this.parentElement ? this.parentElement.clientHeight : 0;
    if (this.classList.contains('cols')) {
      const set = (e: El): number | null => (e.vars.height ? Number.parseFloat(e.vars.height) * 96 / 25.4 : null);
      if (set(this) != null) return set(this)!;
      const sheet = this.closest('.sheet');
      const taken = sheet ? sheet.children.reduce((a, c) => a + (c.classList.contains('band') ? c.height : c !== this && c.classList.contains('cols') ? set(c) ?? 0 : 0), 0) : 0;
      return Math.max(0, (sheet?.attrs['data-inner'] ? Number(sheet.attrs['data-inner']) : INNER_PX) - taken);
    }
    return 1e9;
  }
}
/** The height a sheet gives its bands and columns together, px: Letter's 279.4 mm less the margins, the head and the foot. */
export const INNER_PX = 900;
export class Doc {
  /** bumped by every change to any element of the document */
  version = 0;
  body = new El('body', this);
  /** moves with each setting below, which every height reads */
  epoch = 0;
  #bodyOver = 0; #figPx = 0; #figAtMm = 1; #lineChars = 0;
  get bodyOver(): number { return this.#bodyOver; }
  set bodyOver(v: number) { this.#bodyOver = v; this.epoch++; this.version++; }
  /** how tall each figure prints, px, at `figAtMm` wide (0: figures take no height, as before) */
  get figPx(): number { return this.#figPx; }
  set figPx(v: number) { this.#figPx = v; this.epoch++; this.version++; }
  get figAtMm(): number { return this.#figAtMm; }
  set figAtMm(v: number) { this.#figAtMm = v; this.epoch++; this.version++; }
  /** characters a line (0: paragraphs measured by their sentences) */
  get lineChars(): number { return this.#lineChars; }
  set lineChars(v: number) { this.#lineChars = v; this.epoch++; this.version++; }
  /** the model of a real talk's page, where heights come from the words (notes-model-dom.ts); null: the stand-in heights above */
  model: { height(e: El): number; width(e: El): number; top(e: El): number; room(e: El): number } | null = null;
  /** reads markup into an element's children (set by notes-model-dom.ts) */
  parseInto: ((e: El, html: string) => void) | null = null;
  createElement(tag: string) { return new El(tag, this); }
  createElementNS(_ns: string, tag: string) { return new El(tag, this); }
}
export const el = (doc: Doc, tag: string, cls: string, h = 0, ...kids: El[]) => { const e = doc.createElement(tag); e.className = cls; e.h = h; e.append(...kids); return e; };
export const para = (doc: Doc, text: string) => { const p = doc.createElement('p'); p.text = text; return p; };
export const all = (e: El): El[] => [e, ...e.children.flatMap(all)];
export const sentences = (n: number): string => Array.from({ length: n }, (_, i) => `Sentence number ${i + 1} says one thing.`).join(' ');

/** A block of the notes as handout.ts writes it: the top (kick, title, line, figure, what is on screen, chart), the background, the question, the sources. `fig` is the figure's svg attributes
 *  (a viewBox and the outline) or none; `kick`, the block opens a part of the talk. */
export function block(doc: Doc, o: { fig?: { aspect?: number; rows?: string; wide?: boolean } | null; say?: number; pics?: number; picH?: number; kick?: boolean; group?: number } = {}): El {
  const svg = doc.createElement('svg');
  // (`group`: a figure group of panels its shape (handout.ts groupHTML), its legend sized from its letters and keys)
  if (o.group) {
    const g = el(doc, 'figure', 'fig group', 0, el(doc, 'div', 'gp-grid', 0), el(doc, 'p', 'fig-key gp-cap', 14));
    Object.assign(g.attrs, { 'data-aspect': String(o.group), 'data-cap-chars': '120', 'data-cap-keys': '2' });
    const top = el(doc, 'div', 'top', 0, ...(o.kick ? [el(doc, 'p', 'kick', 14)] : []), el(doc, 'h2', '', 26), el(doc, 'div', 'line-say', 56), g);
    const sec = el(doc, 'section', 'slide', 0, top, el(doc, 'div', 'say', 0, para(doc, sentences(o.say ?? 4))));
    return sec;
  }
  if (o.fig) { const a = o.fig.aspect ?? 1.25; svg.setAttribute('viewBox', `0 0 ${Math.round(a * 700)} 700`); if (o.fig.wide) svg.setAttribute('data-wide', ''); svg.setAttribute('data-wrap', o.fig.rows ?? Array.from({ length: 48 }, (_, i) => (i === 0 ? 0.2 : 0.9)).join(',')); }
  const fig = o.fig ? el(doc, 'figure', 'fig', 250, el(doc, 'div', 'fig-pic', 0, svg), el(doc, 'p', 'fig-key', 14)) : null;
  const pics = o.pics ?? 1;
  // (a kicker only where the talk's part changes, as handout.ts writes it: a block that opens a part with a figure is a hero, notes-wrap.ts HERO_W_SHARE)
  const top = el(doc, 'div', 'top', 0, ...(o.kick ? [el(doc, 'p', 'kick', 14)] : []), el(doc, 'h2', '', 26), el(doc, 'div', 'line-say', 56), ...(fig ? [fig] : []),
    el(doc, 'div', 'screen', 70), ...(pics <= 2 ? [el(doc, 'figure', 'pic', o.picH ?? 190)] : []));
  const sec = el(doc, 'section', 'slide', 0, top);
  if (pics > 2) sec.append(el(doc, 'figure', 'pic many', 0, ...Array.from({ length: pics }, () => el(doc, 'svg', '', 100))));
  const ask = el(doc, 'div', 'ask', 0, el(doc, 'p', 'lbl', 14), el(doc, 'p', 'q', 26), el(doc, 'p', 'a', 20));
  sec.append(el(doc, 'div', 'say', 0, para(doc, sentences(o.say ?? 4))), ask, para(doc, 'Source: Baveno VIII.'));
  sec.children.at(-1)!.className = 'src';
  return sec;
}
