// The full notes as sheets of two columns (src/ui/deck/notes-pages.ts). Safari prints CSS columns as one column (WebKit bugs 122214, 156300, 187610), so the two columns the owner
// picked (1 Dec 2026, "Two columns, recs 2 to 6"; docs/approved/notes-pdf-layout.md) were one column on his Mac ("i don't think it worked 2 columns"). The notes tab now fills two
// fixed columns a sheet itself and prints one sheet a page. Then (1 Dec, "they don't really appear exactly like the preview") Safari's own header and footer
// pushed every sheet onto a second page; now the page asks for its paper and no margin, and each sheet is the whole page with its own margins, head and foot. pack() is the filling rule; it is held here over columns whose units have known heights.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pack, paginate, sheetBox, pageCSS, onIOS, PAPER, GAP, type Columns } from '../src/ui/deck/notes-pages.ts';
import type { SheetPlan, SheetsOf, Try } from '../src/ui/deck/notes-lay-base.ts';
import { layTalk } from './notes-model-dom.ts';
import { Doc as PageDoc, type El as PageEl } from './notes-wrap-dom.ts';
import { installSheet } from '../src/ui/deck/notes-lay-sheet.ts';
import { installCore } from '../src/ui/deck/notes-lay-core.ts';
import { installFit } from '../src/ui/deck/notes-lay-fit.ts';
import type { LayCtx } from '../src/ui/deck/notes-lay-ctx.ts';
import { CSS, handoutHTML } from '../src/ui/deck/handout.ts';
import { FIG_STEPS } from '../src/ui/deck/notes-wrap.ts';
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
  // (under the cover band a column is short: a block's top too tall for it breaks there too, rather than leave page 1 the cover alone, as his Carvedilol print did on 1 Dec)
  const under: [string, number][][] = [[]], cap = () => (under.length <= 2 ? 60 : 100), sum2 = () => under.at(-1)!.reduce((a, [, h]) => a + h, 0);
  const b: Columns<T> = { ...c,
    put: (u) => { under.at(-1)!.push([u.id, u.h]); }, undo: () => { under.at(-1)!.pop(); }, over: () => sum2() > cap(),
    empty: () => under.at(-1)!.length === 0, next: () => { under.push([]); }, whole: () => under.length > 2,
    split: (u, alone) => {
      if (!alone || !u.parts || u.parts.length < 2) return null;
      for (let k = u.parts.length - 1; k > 0; k--) {
        const h = u.parts.slice(0, k).reduce((a, x) => a + x, 0);
        if (sum2() + h <= cap()) { b.put({ id: `${u.id}a`, h }); const rest = u.parts.slice(k); return { id: `${u.id}b`, h: rest.reduce((a, x) => a + x, 0), parts: rest }; }
      }
      return null;
    } };
  pack<T>([{ id: 'top1', h: 90, parts: [10, 20, 20, 40] }, { id: 'say', h: 10 }], b);
  assert.deepEqual(under.filter((k) => k.length).map((k) => k.map(([id]) => id)), [['top1a'], ['top1b', 'say']], 'page 1 holds slide 1\'s words under the cover');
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

// On the owner's print preview of 1 Dec (Safari, Letter, @page margin 13 mm), Safari's header and footer took about 18 mm more above and below, so a 250 mm sheet ran onto a
// second page: The portal circulation printed 12 pages for 6 sheets. With no page margin no browser has room for its own header or footer (WebKit draws them in the margin),
// so a sheet can be the whole page.
test('every sheet is one page box: US Letter, the paper with no page margin, and Letter is the only paper', () => {
  const css = pageCSS(), b = sheetBox();
  assert.ok(css.includes(`@page { size: ${PAPER.w}mm ${PAPER.h}mm; margin: 0; }`), 'the page asks for Letter and no margin');
  assert.equal(PAPER.w, 215.9); assert.equal(PAPER.h, 279.4);
  assert.equal(b.w, PAPER.w, 'the sheet is as wide as the paper');
  assert.ok(b.h <= PAPER.h - 0.5 && b.h >= PAPER.h - 1, `the sheet is the paper's height less a hair (${b.h} of ${PAPER.h} mm)`);
  // (the printer's own unprintable edge, about a quarter inch, stays inside the sheet's margins)
  assert.ok(Math.min(...b.pad) >= 6.35 + 6, 'margins clear a printer\'s edge');
  assert.ok((b.w - 2 * b.pad[1] - GAP) / 2 >= 82, 'a column is at least as wide as a printed chart (82 mm)');
  // (one paper: no other sheet is offered, whatever the reader's language or device; iOS only changes how the tab shows the sheet)
  assert.equal(sheetBox.length, 0, 'the sheet takes no paper to choose');
  assert.ok(onIOS({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)' }));
  assert.ok(onIOS({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 }), 'an iPad says it is a Mac');
  assert.ok(!onIOS({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 0 }));
});

test('on paper a sheet starts at the top of its page box and is printed as the tab measured it: no offset, no padding, no scaling, one sheet a page', () => {
  const print = block(CSS, '@media print {');
  assert.doesNotMatch(print, /(?<![-\w])(transform|zoom)\b|scale\(/, 'nothing in print is scaled or moved');
  assert.match(print, /main, \.layout \{ margin: 0; padding: 0; \}/, 'no space above the first sheet');
  assert.match(print, /body \{ padding: 0;/);
  const sheet = print.match(/\.paged \.sheet \{([^}]*)\}/)?.[1] ?? '';
  for (const rule of ['break-after: page', 'break-inside: avoid', 'overflow: hidden']) assert.ok(sheet.includes(rule), `a printed sheet has ${rule}`);
  assert.match(print, /\.paged \.sheet:last-child \{ break-after: auto;/, 'no blank page after the last sheet');
  // (the sheet's box is the same on screen, where it is measured, and on paper: its size and margins from the notes tab, its outline a shadow, never a border)
  const screen = block(CSS, '@media screen {\n  body.sheets');
  assert.match(CSS, /\.paged \.sheet \{ box-sizing: border-box;[^}]*width: var\(--sheet-w\); height: var\(--sheet-h\); padding: var\(--sheet-pad\);/);
  assert.doesNotMatch(screen, /\.sheet \{[^}]*(border|padding|width|height):/, 'the screen adds nothing to a sheet\'s box');
  const outside = CSS.replace(screen, '');
  assert.doesNotMatch(outside, /(?<![-\w])(zoom|transform):/, 'the scale that fits a sheet to a phone is for the screen only');
  // (the sheets ask the browser for no columns: Safari prints CSS columns as one)
  assert.doesNotMatch(CSS.slice(CSS.indexOf('.paged .sheet {')), /columns: 2/);
  assert.match(CSS, /\.paged \.cols \{[^}]*grid-template-rows: minmax\(0, 1fr\)/, 'a column is the sheet\'s height, so running over is seen');
  assert.match(CSS, /\.paged \.col \{[^}]*overflow: hidden/);
});

test('every talk names its author under the title, from the one source the menu credits', () => {
  for (const d of builtinDecks()) {
    const html = handoutHTML(d);
    const by = html.match(/<h1>[^<]*<\/h1><p class="by">([^<]*)<\/p><p class="meta">/g) ?? [];
    assert.equal(by.length, 1, `${d.id}: an author line under the title`);
    for (const b of by) assert.ok(b.includes(`<p class="by">${AUTHOR}</p>`), d.id);
    // (page 1's head says what the lecture is, never how long it takes (his ask, 14 Dec pm: "ABOUT 9 MIN" goes))
    const meta = /<p class="meta">([^<]*)<\/p>/.exec(html)?.[1] ?? '';
    assert.doesNotMatch(meta, /\bmin\b|minute/i, `${d.id}: no duration on page 1 (${meta})`);
  }
  assert.equal(CREDIT, `© 2026 ${AUTHOR}`);
  // (the byline is set under the title, before the standfirst, as a journal sets it, in ink at a caption's size; the running head is the notes' name and the lecture's kind, his name printed once)
  const rule = (sel: string): string => new RegExp(`\\.cover ${sel.replace('.', '\\.')} \\{([^}]*)\\}`).exec(CSS)?.[1] ?? '';
  const row = (sel: string): number => Number(/grid-area: (\d+)/.exec(rule(sel))?.[1] ?? /grid-row: (\d+)/.exec(rule(sel))?.[1] ?? NaN);
  assert.ok(row('h1') < row('.by'), 'the byline is under the title');
  assert.match(CSS, /\.sum \{ grid-area: (\d+)/);
  assert.ok(row('.by') < Number(/\.sum \{ grid-area: (\d+)/.exec(CSS)![1]), 'and over the standfirst');
  assert.doesNotMatch(rule('.by'), /uppercase/, 'set as a byline, not in the running head\'s capitals');
  assert.match(rule('.by'), /color: var\(--ink\)/, 'in ink');
  assert.doesNotMatch(CSS, /\.cover :is\([^)]*\.by/, 'not in the running head');
});

// A small stand-in for the notes tab's document: an element's height is its own `h` (or, for a paragraph, 10 a sentence) plus its children's; a column holds 100, less the
// cover band on the first sheet.
class El {
  className = ''; children: El[] = []; parentElement: El | null = null; text = ''; h = 0; attrs: Record<string, string> = {}; style = {
    cssText: '', setProperty(k: string, v: string) { (this as Record<string, unknown>)[k] = v; }, removeProperty(k: string) { delete (this as Record<string, unknown>)[k]; },
    getPropertyValue(k: string): string { return String((this as Record<string, unknown>)[k] ?? ''); },
  };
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
  getAttribute(k: string): string | null { return this.attrs[k] ?? null; }
  getAttributeNames(): string[] { return Object.keys(this.attrs); }
  insertBefore(x: El, ref: El | null) { x.remove(); x.parentElement = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(x); else this.children.splice(i, 0, x); }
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

test('every sheet the notes tab lays out carries its page number and the copyright line at its foot and the running head from page 2, and no column runs over', () => {
  const doc = new Doc();
  const full = el(doc, 'section', 'layout full', 0, el(doc, 'header', 'cover', 30),
    ...Array.from({ length: 6 }, () => el(doc, 'section', 'slide', 0, el(doc, 'div', 'top', 40),
      el(doc, 'div', 'say', 0, para(doc, 'One. Two. Three. Four. Five.')))));
  doc.body.append(el(doc, 'main', '', 0, full));
  const box = sheetBox();
  const n = paginate(doc as unknown as Document, full as unknown as HTMLElement, { box, head: 'The portal circulation', label: 'Lecture notes' });
  const sheets = full.children[0]!.children;
  assert.ok(n >= 3 && sheets.length === n, 'several sheets');
  sheets.forEach((s, i) => {
    const foot = s.lastElementChild!;
    assert.equal(foot.className, 'sheet-foot');
    // (a magazine folio, as the samples he approved, 14 Dec: the page number and the talk's name, not "3 of 7")
    assert.equal(foot.textContent, `${CREDIT}${i + 1}The portal circulation`);
    assert.equal(foot.lastElementChild!.firstElementChild?.textContent, String(i + 1), 'the page number set apart from the name');
    const head = s.children[0]!;
    if (i === 0) assert.notEqual(head.className, 'sheet-head', 'page 1 opens with the title itself');
    else assert.equal(`${head.className}: ${head.textContent}`, 'sheet-head: Lecture notes · The portal circulation');
    for (const c of s.children.find((k) => k.className === 'cols')!.children) assert.ok(c.scrollHeight <= c.clientHeight, `a column holds ${c.scrollHeight} of ${c.clientHeight}`);
  });
  assert.equal((full.style as unknown as Record<string, string>)['--sheet-h'], `${box.h}mm`, 'the notes carry the box they were measured in');
  assert.equal(doc.body.children.length, 1, 'the off-screen copy used to measure is gone');
});

test('a running head never names the talk twice and its left is the same on every sheet: where the part of the talk is called as the talk is, the right is left empty (review item 20)', () => {
  const doc = new Doc();
  const slides = Array.from({ length: 6 }, (_, i) => {
    const kick = para(doc, i < 3 ? 'The portal circulation' : 'Inside the liver');
    kick.className = 'kick';
    return el(doc, 'section', 'slide', 0, el(doc, 'div', 'top', 40, kick), el(doc, 'div', 'say', 0, para(doc, 'One. Two. Three. Four. Five.')));
  });
  const full = el(doc, 'section', 'layout full', 0, el(doc, 'header', 'cover', 30), ...slides);
  doc.body.append(el(doc, 'main', '', 0, full));
  paginate(doc as unknown as Document, full as unknown as HTMLElement, { box: sheetBox(), head: 'The portal circulation', label: 'Lecture notes' });
  const heads = full.children[0]!.children.slice(1).map((s) => s.children[0]!).filter((h) => h.className === 'sheet-head')
    .map((h) => [h.children[0]!.textContent, h.children[1]?.textContent ?? '']);
  assert.ok(heads.some(([, part]) => part === '') && heads.some(([, part]) => part === 'Inside the liver'), 'both parts head a sheet, the one named as the talk unsaid');
  for (const [left] of heads) assert.equal(left, 'Lecture notes · The portal circulation');
});

test('the closing line never stands alone on a sheet: it is set in the last sheet\'s foot, as a colophon (Gradients printed a page that held it alone; Sites a near-blank last page)', () => {
  const doc = new Doc();
  // (columns of 100 and no cover: a slide and the two questions fill the first column to the brim, so the line alone would start the next)
  const full = el(doc, 'section', 'layout full', 0,
    el(doc, 'section', 'slide', 0, el(doc, 'div', 'top', 60)),
    el(doc, 'section', 'check', 0, el(doc, 'h2', '', 5), el(doc, 'ol', '', 0, el(doc, 'li', '', 30), el(doc, 'li', '', 5))),
    Object.assign(para(doc, 'The numbers are the model\'s.'), { className: 'foot' }));
  doc.body.append(el(doc, 'main', '', 0, full));
  paginate(doc as unknown as Document, full as unknown as HTMLElement, { box: sheetBox() });
  const sheets = full.children[0]!.children;
  const colo = sheets.flatMap((s) => all(s).filter((e) => e.className === 'colophon'));
  assert.equal(colo.length, 1, 'the line once');
  assert.ok(all(sheets.at(-1)!.children.find((k) => k.className === 'sheet-foot')!).includes(colo[0]!), 'in the last sheet\'s foot');
  assert.ok(all(sheets.at(-1)!).some((e) => e.tagName === 'li'), 'on the sheet that holds the last question');
  assert.equal(all(full).filter(hasFoot).length, 0, 'never a paragraph of its own in the columns');
});
const all = (e: El): El[] => [e, ...e.children.flatMap(all)];
const hasFoot = (c: El): boolean => all(c).some((e) => e.className === 'foot');

test('a figure that runs over a column which holds something is set smaller to stay beside its words, down to the least step; smaller still, it heads the next column', () => {
  const run = (figH: number) => {
    const t = columns(100);
    t.c.floats = (u) => u.id === 'fig';
    t.c.shrink = (u) => {
      if (u.id !== 'fig') return false;
      const last = t.cols.at(-1)!.at(-1)!;
      for (const k of FIG_STEPS) { last[1] = u.h * k; if (!t.c.over()) return true; }
      last[1] = u.h;
      return false;
    };
    pack([{ id: 'words', h: 60 }, { id: 'fig', h: figH }, { id: 'more', h: 10 }], t.c);
    return t.cols;
  };
  const kept = run(50);
  assert.deepEqual(kept[0]!.map(([id]) => id), ['words', 'fig'], 'set smaller, the figure stays in its column');
  assert.ok(kept[0]![1]![1] <= 40 && kept[0]![1]![1] >= 50 * FIG_STEPS.at(-1)! - 1e-9, 'no smaller than the least step');
  const moved = run(70);
  assert.deepEqual(moved[0]!.map(([id]) => id), ['words', 'more'], 'too tall at the least step: the words run on and the figure waits');
  assert.deepEqual(moved[1]!.map(([id, h]) => [id, h]), [['fig', 70]], 'at its full size, heading the next column');
});

test('a chart picture prints once in the notes: a later slide that draws the same picture leaves it out (his "NO repetitions. At all.")', () => {
  const d = builtinDecks().find((x) => x.slides.length >= 3)!;
  const svg = '<svg viewBox="0 0 10 10" aria-label="Pressure from gut to heart"><rect id="pn1x" width="10" height="10"/></svg>';
  const again = svg.replace('pn1x', 'pn2x'), other = '<svg viewBox="0 0 10 10" aria-label="Another chart"><circle r="3"/></svg>';
  const [a, b, c] = d.slides.map((s) => s.id);
  const html = handoutHTML(d, [], '', new Map([[a!, [svg]], [b!, [again]], [c!, [other]]]));
  assert.equal(html.split('Pressure from gut to heart').length - 1, 2, 'the picture and its caption, once');
  assert.ok(html.includes('Another chart'), 'a different picture still prints');
});

test('a comparison prints whole: a slide of several pictures keeps a panel shown before, and a single picture after it is still left out (ruling A8, 14 Dec)', () => {
  const d = builtinDecks().find((x) => x.slides.length >= 3)!;
  const pic = (name: string, id: string) => `<svg viewBox="0 0 10 10" aria-label="${name}"><rect id="${id}" width="10" height="10"/></svg>`;
  const [a, b, c] = d.slides.map((s) => s.id);
  const group = [pic('Ladder of the first man', 'pn2x'), pic('Ladder of the second man', 'pn3x'), pic('Ladder of the third man', 'pn4x')];
  const html = handoutHTML(d, [], '', new Map([[a!, [pic('Ladder of the first man', 'pn1x')]], [b!, group], [c!, [pic('Ladder of the second man', 'pn5x')]]]));
  const n = (t: string) => html.split(`aria-label="${t}"`).length - 1;
  assert.equal(n('Ladder of the first man'), 2, 'the comparison keeps its first panel, shown on its own before');
  assert.equal(n('Ladder of the third man'), 1, 'every panel of the comparison');
  assert.equal(n('Ladder of the second man'), 1, 'a single picture after the comparison that repeats one of its panels is left out');
});

test('a figure a little too tall for an empty column is set smaller there too, rather than head the next sheet', () => {
  const t = columns(100);
  t.c.whole = () => false;
  t.c.shrink = (u) => {
    if (u.id !== 'fig') return false;
    const last = t.cols.at(-1)!.at(-1)!;
    for (const k of FIG_STEPS) { last[1] = u.h * k; if (!t.c.over()) return true; }
    last[1] = u.h;
    return false;
  };
  pack([{ id: 'words', h: 100 }, { id: 'fig', h: 120 }], t.c);
  assert.deepEqual(t.cols[1]!.map(([id]) => id), ['fig'], 'it stays in the empty column, smaller');
  assert.ok(t.cols[1]![0]![1] <= 100);
});

test('an algorithm\'s source, left off the chart on paper, is said once in the block\'s source line', () => {
  const d = builtinDecks().find((x) => x.slides.length >= 2)!;
  const svg = '<svg viewBox="0 0 10 10" aria-label="The path" data-cite="Baveno VIII Fig. 2"><rect width="10" height="10"/></svg>';
  const html = handoutHTML(d, [], '', new Map([[d.slides[0]!.id, [svg]]]));
  const src = html.match(/<p class="src">[^<]*<\/p>/g) ?? [];
  assert.equal(src.filter((p) => p.includes('Baveno VIII Fig. 2')).length, 1, 'in the source line, once');
  assert.equal(html.split('Baveno VIII Fig. 2').length - 1, 2, 'the chart\'s own mark and the one line, nowhere else');
});

test('the last piece of a block that would head the next sheet alone asks the block\'s figure in its column to be set smaller still, and stays beside it', () => {
  const t = columns(100);
  t.c.shrink = (u) => {
    const col = t.cols.at(-1)!, fig = col.find(([id]) => id === 'fig');
    if (u.id !== 'tail' || !fig) return false;
    const full = 60, now = fig[1];
    for (const k of FIG_STEPS) { if (k * full >= now - 1e-9) continue; fig[1] = k * full; if (!t.c.over()) return true; }
    fig[1] = now;
    return false;
  };
  pack([{ id: 'fig', h: 60 }, { id: 'words', h: 30 }, { id: 'tail', h: 25 }], t.c);
  assert.deepEqual(t.cols[0]!.map(([id]) => id), ['fig', 'words', 'tail'], 'the block ends in its column');
  assert.ok(t.cols[0]!.reduce((a, [, h]) => a + h, 0) <= 100);
});

// (the recorder keeps each sheet's version and where it starts: tried alone, that version has to lay what it laid among the others, or the app misses the record)
test('each sheet laid again in the version it kept, with nothing else tried, starts and ends where it did', async () => {
  const lay = async (replay?: readonly Try[]): Promise<SheetPlan[]> => {
    const chosen: { of?: SheetsOf } = {};
    await layTalk('day', 'letter', false, { once: true, chosen, replay });
    return chosen.of!.plan!;
  };
  const searched = await lay();
  const replayed = await lay(searched.map((x) => x.t));
  assert.deepEqual(replayed.map((x) => x.at), searched.map((x) => x.at));
});

// (a record that lacks a talk's last sheets has to say so after the tail is laid again, or the recorder keeps it for ever)
test('a record that knows none of the sheets counts every one of them as missed, the ones the tail pass laid again too', async () => {
  const chosen: { of?: SheetsOf } = {};
  await layTalk('kidney', 'letter', false, { once: true, chosen, recipe: { rule: { twoLine: true, noise: undefined, leadHere: undefined, wide: undefined }, flat: false, sheets: [] } });
  assert.equal(chosen.of!.missed, chosen.of!.plan!.length);
});

test('words that end a section come up over a picture alone on its sheet; a new heading does not (owner, 25 Dec)', () => {
  const run = (cls: string) => {
    const doc = new PageDoc(), box = (tag: string, c: string, ...kids: PageEl[]): PageEl => { const e = doc.createElement(tag); e.className = c; e.append(...kids); return e; };
    const band = box('div', 'band plate-band', box('section', 'plate at-c')), under = box('div', 'cols', box('div', 'col'), box('div', 'col')), sheet = box('div', 'sheet', band, under);
    const ctx = {
      doc, aims: null, sheet, region: under, col: under.firstElementChild, held: [] as unknown[], headish: () => false, carriesFig: () => false, room: () => 40, sheetOver: () => false, balance: () => true,
      bandsOf: (s: PageEl) => s.children.filter((k) => k.classList.contains('band')), regionsOf: (s: PageEl) => s.children.filter((k) => k.classList.contains('cols')), colsIn: (r: PageEl) => r.children,
      kidsOf: (e: PageEl) => e.children, classed: (e: PageEl, c: string) => e.classList.contains(c), drop: (e: PageEl) => { e.remove(); },
      newRegion: () => { ctx.region = box('div', 'cols', box('div', 'col'), box('div', 'col')); ctx.col = ctx.region.firstElementChild; sheet.append(ctx.region); },
      flow: (u: { el: PageEl }) => { ctx.col!.append(u.el); return 'ok'; }, wordsUp: (_q: unknown[]) => {},
    };
    installSheet(ctx as unknown as LayCtx);
    const words = { el: box('section', cls), from: box('section', 'slide'), first: false, last: true, tail: box('p', 'src') }, next = { el: box('section', 'slide'), story: {}, first: true, last: true };
    const queue: unknown[] = [words, next];
    ctx.wordsUp(queue);
    return { queue, sheet, words };
  };
  const up = run('slide cont');
  assert.equal(up.queue.length, 1, 'the words and their Sources line left the queue');
  assert.deepEqual(up.sheet.children.map((c) => c.className), ['cols raised', 'band plate-band'], 'they stand over the picture');
  assert.equal(up.words.el.parentElement?.parentElement, up.sheet.children[0]);
  const held = run('slide');
  assert.equal(held.queue.length, 2);
  assert.deepEqual(held.sheet.children.map((c) => c.className), ['band plate-band', 'cols']);
});

test('beside a lower picture the words start in the short column over it, not level with the picture (owner, 25 Dec; ascites)', async () => {
  const laid = await layTalk('ascites', 'letter');
  const lifted: PageEl[] = [];
  const walk = (e: PageEl): void => { if (e.getAttribute('data-lift')) lifted.push(e); e.children.forEach(walk); };
  for (const s of laid.sheets) walk(s);
  assert.ok(lifted.length > 0, 'ascites has such a sheet');
  for (const plate of lifted) {
    const sheet = plate.parentElement!.parentElement!, at = sheet.children.indexOf(plate.parentElement!), above = sheet.children[at - 1]!;
    assert.ok(above.querySelector('.lift-room'), 'the column keeps the room the words took');
    assert.ok(plate.querySelector('.plate-text')!.children.some((k) => !k.classList.contains('plate-sp') && k.textContent.trim()), 'and words did take it');
  }
});

test('a column laid again at a set height is not a whole column, so no figure is squeezed into it (33 mm figures, 29 Dec)', () => {
  let height = '';
  const ctx = { o: { box: { w: 210, h: 280, pad: [10, 10, 10] } }, kidsOf: () => [], classed: () => false } as unknown as LayCtx;
  installCore(ctx);
  Object.assign(ctx, { bandsOf: () => [], regionsOf: () => [1], region: { style: { getPropertyValue: (k: string) => (k === 'height' ? height : '') } } });
  assert.equal(ctx.whole(), true);
  height = '120mm';
  assert.equal(ctx.whole(), false, 'so a figure too tall for it moves on instead of being squeezed (LONE_FIG_STEPS)');
  installFit(ctx);
  let least = -1;
  Object.assign(ctx, { ownFig: () => ({ style: { getPropertyValue: () => '60mm' } }), elastic: (_f: unknown, _fits: unknown, _from: number, l: number) => { least = l; return false; } });
  ctx.shrink({} as unknown as Parameters<LayCtx['shrink']>[0]);
  assert.equal(least, ctx.keep, 'the floor is 5/6 of the column, not 5/6 of the width the last laying left, so layings do not compound');
});
