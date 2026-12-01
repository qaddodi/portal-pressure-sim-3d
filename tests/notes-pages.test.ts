// The full notes as sheets of two columns (src/ui/deck/notes-pages.ts). Safari prints CSS columns as one column (WebKit bugs 122214, 156300, 187610), so the two columns the owner
// picked (1 Dec 2026, "Two columns, recs 2 to 6"; docs/approved/notes-pdf-layout.md) were one column on his Mac ("i don't think it worked 2 columns"). The notes tab now fills two
// fixed columns a sheet itself and prints one sheet a page. pack() is the filling rule; it is held here over columns whose units have known heights.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pack, paginate, paginateRun, SHEET, RUN_SHEET, type Columns } from '../src/ui/deck/notes-pages.ts';
import { CSS, handoutHTML } from '../src/ui/deck/handout.ts';
import { AUTHOR, CREDIT } from '../src/ui/shell/words.ts';
import { builtinDecks } from '../src/decks/registry.ts';

interface U { id: string; h: number; breaks?: number[] }

/** Columns of a given height (the first `short` of them under a band), each a list of [unit id, height]. */
function columns(H: number, opts: { short?: { n: number; h: number }; split?: boolean } = {}) {
  const cols: [string, number][][] = [[]];
  const cap = () => (opts.short && cols.length <= opts.short.n ? opts.short.h : H);
  const sum = () => cols.at(-1)!.reduce((a, [, h]) => a + h, 0);
  const c: Columns<U> = {
    put: (u) => { cols.at(-1)!.push([u.id, u.h]); },
    undo: () => { cols.at(-1)!.pop(); },
    over: () => sum() > cap(),
    empty: () => cols.at(-1)!.length === 0,
    next: () => { cols.push([]); },
    whole: () => !(opts.short && cols.length <= opts.short.n),
  };
  if (opts.split) c.split = (u) => {
    // (a paragraph breaks only between its sentences: the longest run of whole sentences that fits stays)
    const parts = u.breaks ?? [];
    let k = parts.length - 1;
    while (k > 0 && sum() + parts.slice(0, k).reduce((a, b) => a + b, 0) > cap()) k--;
    if (k <= 0) return null;
    c.put({ id: `${u.id}a`, h: parts.slice(0, k).reduce((a, b) => a + b, 0) });
    const rest = parts.slice(k);
    return { id: `${u.id}b`, h: rest.reduce((a, b) => a + b, 0), breaks: rest };
  };
  return { c, cols };
}

test('units fill each column in order and a unit that does not fit starts the next column whole', () => {
  const { c, cols } = columns(100);
  pack([{ id: 'a', h: 60 }, { id: 'b', h: 30 }, { id: 'c', h: 20 }, { id: 'd', h: 70 }, { id: 'e', h: 40 }], c);
  assert.deepEqual(cols.map((k) => k.map(([id]) => id)), [['a', 'b'], ['c', 'd'], ['e']]);
  for (const k of cols) assert.ok(k.reduce((a, [, h]) => a + h, 0) <= 100, 'no column runs over');
});

test('a paragraph of background breaks between sentences: its head ends the column, the rest starts the next', () => {
  const { c, cols } = columns(100, { split: true });
  pack([{ id: 'top', h: 70 }, { id: 'bg', h: 60, breaks: [12, 12, 12, 12, 12] }, { id: 'ask', h: 10 }], c);
  assert.deepEqual(cols.map((k) => k.map(([id]) => id)), [['top', 'bga'], ['bgb', 'ask']]);
  assert.equal(cols[0]!.reduce((a, [, h]) => a + h, 0), 94, 'two sentences fit, the third does not');
});

test('a unit too tall for a column under the cover band tries a whole column, and one taller than a whole column stands alone without looping', () => {
  const { c, cols } = columns(100, { short: { n: 2, h: 40 } });
  pack([{ id: 'top1', h: 60 }, { id: 'p', h: 10 }], c);
  assert.deepEqual(cols.map((k) => k.map(([id]) => id)), [[], [], ['top1', 'p']], 'never clipped under the band: it waits for a whole column');
  const t = columns(100);
  pack([{ id: 'x', h: 30 }, { id: 'giant', h: 140 }, { id: 'y', h: 10 }], t.c);
  assert.deepEqual(t.cols.map((k) => k.map(([id]) => id)), [['x'], ['giant'], ['y']]);
});

test('a block top taller than a whole column breaks between its parts (its words, then its chart in the next column); one part too tall stands alone', () => {
  const cols: [string, number][][] = [[]];
  const sum = () => cols.at(-1)!.reduce((a, [, h]) => a + h, 0);
  type T = { id: string; h: number; parts?: number[] };
  const c: Columns<T> = {
    put: (u) => { cols.at(-1)!.push([u.id, u.h]); }, undo: () => { cols.at(-1)!.pop(); }, over: () => sum() > 100,
    empty: () => cols.at(-1)!.length === 0, next: () => { cols.push([]); }, whole: () => true,
    split: (u, alone) => {
      if (!alone || !u.parts || u.parts.length < 2) return null;
      for (let k = u.parts.length - 1; k > 0; k--) {
        const h = u.parts.slice(0, k).reduce((a, b) => a + b, 0);
        if (sum() + h <= 100) { c.put({ id: `${u.id}a`, h }); const rest = u.parts.slice(k); return { id: `${u.id}b`, h: rest.reduce((a, b) => a + b, 0), parts: rest }; }
      }
      return null;
    },
  };
  pack<T>([{ id: 'x', h: 50 }, { id: 'top', h: 140, parts: [10, 20, 30, 80] }, { id: 'say', h: 10 }, { id: 'tall', h: 130, parts: [130] }], c);
  assert.deepEqual(cols.filter((k) => k.length).map((k) => k.map(([id]) => id)), [['x'], ['topa'], ['topb', 'say'], ['tall']]);
  for (const k of cols.slice(0, 3)) assert.ok(k.reduce((a, [, h]) => a + h, 0) <= 100);
});

/** The rules of an at-rule block that starts at `head` (its braces matched). */
function block(css: string, head: string): string {
  const at = css.indexOf(head);
  assert.ok(at >= 0, `the page has ${head}`);
  let depth = 0;
  for (let i = css.indexOf('{', at); i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return css.slice(at, i + 1);
  }
  throw new Error(`${head} is not closed`);
}

// Safari, with its headers and footers on (its default), keeps about 18 mm above and below the page's own margins for them: on the owner's print preview of 1 Dec (Safari,
// Letter, @page margin 13 mm) every page's text began 31 mm down and a 250 mm sheet ran onto a second page, so The portal circulation printed 12 pages for 6 sheets.
const SAFARI_BAND = 18;
const PAPERS = [['Letter', 215.9, 279.4], ['A4', 210, 297]] as const;

test('every sheet is one page box: it fits Letter and A4 inside the page margins and Safari\'s header and footer, with 2 mm to spare', () => {
  const m = CSS.match(/@page \{ margin: ([\d.]+)mm ([\d.]+)mm ([\d.]+)mm; \}/);
  const r = CSS.match(/@page run \{ margin: ([\d.]+)mm ([\d.]+)mm ([\d.]+)mm;/);
  assert.ok(m && r, 'the full notes and the run sheet set their page margins');
  for (const [what, [top, side, foot], sheet] of [['full notes', m!.slice(1).map(Number), SHEET], ['run sheet', r!.slice(1).map(Number), RUN_SHEET]] as const) {
    for (const [paper, w, h] of PAPERS) {
      const across = w - 2 * side!, down = h - top! - foot! - 2 * SAFARI_BAND;
      assert.ok(sheet.w <= across, `${what} on ${paper}: the sheet is ${sheet.w} mm wide, the page box ${across.toFixed(1)}`);
      assert.ok(sheet.h <= down - 2, `${what} on ${paper}: the sheet is ${sheet.h} mm tall, Safari's page box ${down.toFixed(1)} (2 mm spare)`);
    }
  }
  assert.ok((SHEET.w - SHEET.gap) / 2 >= 82, 'a column is at least as wide as a printed chart (82 mm)');
  assert.doesNotMatch(CSS, /@page \{[^}]*size:/, 'the paper is the reader\'s (Letter or A4)');
});

test('on paper a sheet starts at the top of its page box and is printed as the tab measured it: no offset, no padding, no scaling, one sheet a page', () => {
  const print = block(CSS, '@media print {');
  assert.doesNotMatch(print, /(?<![-\w])(transform|zoom)\b|scale\(/, 'nothing in print is scaled or moved');
  assert.match(print, /body\[data-show\] main, body\[data-show\] \.layout \{ margin: 0; padding: 0; \}/, 'no space above the first sheet (the screen keeps 56 px between the two layouts)');
  assert.match(print, /body \{ padding: 0;/);
  const sheet = print.match(/\.paged \.sheet \{([^}]*)\}/)?.[1] ?? '';
  for (const rule of ['break-after: page', 'break-inside: avoid', 'overflow: hidden']) assert.ok(sheet.includes(rule), `a printed sheet has ${rule}`);
  assert.match(print, /\.paged \.sheet:last-child \{ break-after: auto;/, 'no blank page after the last sheet');
  assert.match(print, /body\.sheets\[data-show="run"\] #run \{ display: none; \} body\.sheets\[data-show="run"\] #run-pages \{ display: block; \}/, 'the run sheet prints as its sheets');
  // (the sheet's own box is its content on screen too, where it is measured: padding outside it, so a column measured in the tab is the column printed)
  const screen = block(CSS, '@media screen {\n  body.sheets');
  assert.match(CSS, /\.paged \.sheet \{ box-sizing: content-box;/);
  assert.match(screen, /\.full\.paged \.sheet \{ padding: 13mm 13mm 14mm;/);
  const outside = CSS.replace(screen, '');
  assert.doesNotMatch(outside, /(?<![-\w])(zoom|transform):/, 'the scale that fits a sheet to a phone is for the screen only');
  // (the sheets ask the browser for no columns: Safari prints CSS columns as one)
  assert.doesNotMatch(CSS.slice(CSS.indexOf('.paged .sheet {')), /columns: 2/);
  assert.match(CSS, /\.paged \.cols \{[^}]*grid-template-rows: minmax\(0, 1fr\)/, 'a column is the sheet\'s height, so running over is seen');
  assert.match(CSS, /\.paged \.col \{[^}]*overflow: hidden/);
});

test('every talk names its author under the title, on the run sheet and on the full notes, from the one source the menu credits', () => {
  for (const d of builtinDecks()) {
    const html = handoutHTML(d);
    const by = html.match(/<h1>[^<]*<\/h1><p class="by">([^<]*)<\/p><p class="meta">/g) ?? [];
    assert.equal(by.length, 2, `${d.id}: an author line under both titles`);
    for (const b of by) assert.ok(b.includes(`<p class="by">${AUTHOR}</p>`), d.id);
  }
  assert.equal(CREDIT, `© 2026 ${AUTHOR}`);
});

// A small stand-in for the notes tab's document: an element's height is its own `h` (or, for a paragraph, 10 a sentence) plus its children's; a column holds 100, less the
// cover band on the first sheet.
class El {
  className = ''; children: El[] = []; parentElement: El | null = null; text = ''; h = 0; attrs: Record<string, string> = {}; style = { cssText: '' };
  readonly tagName: string; readonly ownerDocument: Doc;
  constructor(tagName: string, ownerDocument: Doc) { this.tagName = tagName; this.ownerDocument = ownerDocument; }
  get classList() {
    const set = () => new Set(this.className.split(' ').filter(Boolean)), put = (k: Set<string>) => { this.className = [...k].join(' '); };
    return { contains: (c: string) => set().has(c), add: (c: string) => { const k = set(); k.add(c); put(k); },
      toggle: (c: string, on: boolean) => { const k = set(); if (on) k.add(c); else k.delete(c); put(k); } };
  }
  append(...xs: El[]) { for (const x of xs) { x.remove(); x.parentElement = this; this.children.push(x); } }
  replaceChildren(...xs: El[]) { for (const c of this.children) c.parentElement = null; this.children = []; this.append(...xs); }
  remove() { const p = this.parentElement; if (p) p.children.splice(p.children.indexOf(this), 1); this.parentElement = null; }
  cloneNode(deep: boolean): El {
    const e = new El(this.tagName, this.ownerDocument);
    Object.assign(e, { className: this.className, text: this.text, h: this.h, attrs: { ...this.attrs } });
    if (deep) e.append(...this.children.map((c) => c.cloneNode(true)));
    return e;
  }
  get firstElementChild(): El | null { return this.children[0] ?? null; }
  get lastElementChild(): El | null { return this.children.at(-1) ?? null; }
  get nextElementSibling(): El | null { const p = this.parentElement; return p ? p.children[p.children.indexOf(this) + 1] ?? null : null; }
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(''); }
  set textContent(t: string) { this.children = []; this.text = t; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  matches(sel: string) { const [tag, ...cls] = sel.split('.'); return (!tag || tag === this.tagName) && cls.every((c) => this.classList.contains(c)); }
  closest(sel: string): El | null { let e: El | null = this; while (e && !e.matches(sel)) e = e.parentElement; return e; }
  querySelector(tag: string): El | null { for (const c of this.children) { if (c.tagName === tag) return c; const f = c.querySelector(tag); if (f) return f; } return null; }
  get height(): number {
    const own = this.tagName === 'p' && !this.children.length ? this.text.split(/(?<=[.?!])\s+/).filter(Boolean).length * 10 : this.h;
    return own + this.children.reduce((a, c) => a + c.height, 0);
  }
  get scrollHeight() { return this.height; }
  get clientHeight() { return this.classList.contains('col') ? 100 - (this.closest('.sheet')?.children.some((c) => c.className === 'band') ? 30 : 0) : 1e9; }
}
class Doc {
  body = new El('body', this);
  createElement(tag: string) { return new El(tag, this); }
}
const el = (doc: Doc, tag: string, cls: string, h = 0, ...kids: El[]) => { const e = doc.createElement(tag); e.className = cls; e.h = h; e.append(...kids); return e; };
const para = (doc: Doc, text: string) => { const p = doc.createElement('p'); p.text = text; return p; };

test('every sheet the notes tab lays out, full notes and run sheet, ends with the copyright line, and no column runs over', () => {
  const doc = new Doc();
  const full = el(doc, 'section', 'layout full', 0, el(doc, 'header', 'cover', 30),
    ...Array.from({ length: 6 }, () => el(doc, 'section', 'slide', 0, el(doc, 'div', 'top', 40),
      el(doc, 'div', 'say', 0, para(doc, 'One. Two. Three. Four. Five.')))));
  const run = el(doc, 'section', 'layout run', 0, el(doc, 'header', 'r-head', 20), ...Array.from({ length: 12 }, () => el(doc, 'div', 'r-row', 18)));
  doc.body.append(el(doc, 'main', '', 0, run, full));
  const n = paginate(doc as unknown as Document, full as unknown as HTMLElement);
  const copy = paginateRun(doc as unknown as Document, run as unknown as HTMLElement) as unknown as El;
  const sheets = [...full.children[0]!.children, ...copy.children[0]!.children];
  assert.ok(n >= 3 && copy.children[0]!.children.length >= 3, 'both run to several sheets');
  for (const s of sheets) {
    const foot = s.lastElementChild!;
    assert.equal(foot.className, 'sheet-foot');
    assert.equal(foot.textContent, CREDIT);
    for (const c of s.children.find((k) => k.className === 'cols')!.children) assert.ok(c.scrollHeight <= c.clientHeight, `a column holds ${c.scrollHeight} of ${c.clientHeight}`);
  }
  assert.equal((copy as unknown as { id: string }).id, 'run-pages');
  assert.ok(copy.classList.contains('paged') && copy.classList.contains('run'));
  assert.equal(run.children.length, 13, 'the run sheet on screen keeps flowing, untouched');
  assert.equal(doc.body.children.length, 1, 'the off-screen copies used to measure are gone');
});
