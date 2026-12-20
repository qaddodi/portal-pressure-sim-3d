import { CREDIT } from '../shell/words.ts';
import { type Unit } from './notes-lay-base.ts';
import { colOf, roomOf } from './notes-wrap.ts';
import { readMetric, readPlace } from '../layout-snap.ts';
import type { LayCtx } from './notes-lay-ctx.ts';

/** The core part of the composer's closure (notes-pages.ts composer): installs its functions on the shared LayCtx. */
export function installCore(ctx: LayCtx): void {
  const { aims, toc, doc, n, o, colophon, band, host } = ctx;

  // (the units laid in this region, in order: a balanced region is laid again from them; the charts waiting for the head of the next column)
  ctx.placed = []; ctx.held = [];
  // (whether the unit being laid is followed by its own block's words: its heading may then stand without its figure, the words after it, the figure waiting for the next column (item 14))
  ctx.wordsNext = false;
  /** how many units have been put so far (a waiting picture is tried again under the words only after more were laid: underAgain) */
  ctx.puts = 0;
  /** the unit after the one being laid, where the caller knows it (a heading looks at the words it heads: roomFor) */
  ctx.after1 = null;
  // (the sheets kept so far, the plates on them (they alternate sides), and the version being laid now: its plates, the figures set smaller, the blocks spilled into the columns)
  ctx.giveWant = 0; ctx.crowdedBeside = false;
  ctx.kept = 0; ctx.plates = 0; ctx.laidPlates = 0; ctx.shrunk = 0; ctx.spilled = 0; ctx.aimsOut = !aims && !toc; ctx.aimsOff = false; ctx.frontKept = false;
  ctx.classed = (e: Element, cls: string): boolean => e.className.split(' ').includes(cls);
  ctx.kidsOf = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
  ctx.bandsOf = (sh: HTMLElement): HTMLElement[] => ctx.kidsOf(sh).filter((c) => ctx.classed(c, 'band'));
  ctx.regionsOf = (sh: HTMLElement): HTMLElement[] => ctx.kidsOf(sh).filter((c) => ctx.classed(c, 'cols'));
  ctx.colsIn = (r: HTMLElement): HTMLElement[] => ctx.kidsOf(r);
  ctx.regionEmpty = (): boolean => ctx.colsIn(ctx.region).every((c) => !c.children.length);
  // (a sheet that holds nothing yet: its first region empty, no plate on it)
  ctx.fresh = (): boolean => ctx.regionEmpty() && ctx.regionsOf(ctx.sheet).length === 1 && !ctx.bandsOf(ctx.sheet).some((b) => ctx.classed(b, 'plate-band') || ctx.classed(b, 'wide-band'));
  ctx.line = (cls: string, tag: string, left: string, right = ''): HTMLElement => {
    const e = doc.createElement(tag), a = doc.createElement('span'), b = doc.createElement('span');
    e.className = cls; a.textContent = left; b.className = cls === 'sheet-foot' ? 'n' : 'part'; b.textContent = right; e.append(a, b);
    return e;
  };
  ctx.fromOf = new WeakMap<HTMLElement, HTMLElement>();   // (a fragment, and the section it is a piece of)
  ctx.newRegion = (): void => {
    ctx.region = doc.createElement('div');
    ctx.region.className = 'cols';
    // (a column's width, for the caption of a figure set narrower than its column: handout.ts)
    ctx.region.style.setProperty('--colw', `${(n > 1 ? colOf(roomOf(o.box).w) : roomOf(o.box).w).toFixed(2)}mm`);
    for (let i = 0; i < n; i++) { const c = doc.createElement('div'); c.className = 'col'; ctx.region.append(c); }
    ctx.sheet.insertBefore(ctx.region, ctx.tail());
    ctx.col = ctx.region.firstElementChild as HTMLElement;
    ctx.placed = [];
  };
  /** Where what is laid next on the sheet goes: before a figure set at the sheet's foot (tryPlate `atFoot`), else before the foot line. */
  ctx.tail = (): HTMLElement => ctx.kidsOf(ctx.sheet).find((k) => ctx.classed(k, 'at-foot')) ?? ctx.foot;
  /** The part of the talk a unit belongs to (marks: each block's section `data-part`): the running head names the part a sheet opens in. */
  ctx.partOf = (u: Unit | undefined): string => (u?.story?.sec ?? u?.from)?.getAttribute('data-part') ?? '';
  /** The colophon as the foot sets it (a line of its own over the copyright line), made once. */
  ctx.colo = colophon ? doc.createElement('span') : null;
  if (ctx.colo) { ctx.colo.className = 'colophon'; ctx.colo.textContent = (colophon!.textContent ?? '').replace(/\s+/g, ' ').trim(); }
  /** What is left is the questions after the talk alone: the sheet that takes them may be the last, so its foot keeps room for the colophon from the start. */
  ctx.endOnly = (q: readonly Unit[]): boolean => q.every((u) => !u.story && !!u.from?.classList.contains('check'));
  /** Whether a sheet runs over: a column, or the sheet itself (a region laid at a fixed height that a longer foot pushes down). */
  ctx.sheetOver = (): boolean => ctx.regionsOf(ctx.sheet).some((r) => ctx.colsIn(r).some(ctx.overCol)) || readMetric(ctx.sheet, 'scrollHeight') > readMetric(ctx.sheet, 'clientHeight') + 0.5;
  ctx.newSheet = (first: Unit | undefined, close = false): void => {
    ctx.sheet = doc.createElement('div');
    ctx.sheet.className = 'sheet';
    // (the running head, from page 2: "Lecture notes · the talk's title" at the left, the part of the talk the sheet opens in at the right, so a reader knows where they are; page 1 opens with the
    // title) (a talk whose first part is named as the talk is would print its title twice across the head: the right is then left ... (full text: docs/notes-lay-comments.md)
    if (ctx.kept > 0 && o.head) {
      const part = ctx.partOf(first), same = part.trim().toLowerCase() === o.head.trim().toLowerCase();
      ctx.sheet.append(ctx.line('sheet-head', 'div', o.label ? `${o.label} · ${o.head}` : o.head, same ? '' : part));
    }
    if (band && ctx.kept === 0) { const b = doc.createElement('div'); b.className = 'band'; b.append(band); ctx.sheet.append(b); }
    // (the copyright line and the page number close every sheet, so they are on every printed page; the number is filled in once the sheets are counted)
    ctx.foot = ctx.line('sheet-foot', 'p', o.foot ?? CREDIT);
    // (the notes' colophon over the copyright line of the sheet they end on: close)
    if (close && ctx.colo) ctx.foot.insertBefore(ctx.colo, ctx.foot.firstElementChild);
    ctx.sheet.append(ctx.foot);
    host.append(ctx.sheet);
    ctx.newRegion();
  };
  // (the one place a laid node is taken off again: a block tried and not fitting, a plate that leaves the columns no room, a region laid again, a version of a sheet not kept; the sheets are laid
  // off screen)
  ctx.drop = (e: HTMLElement): void => e.remove();
  ctx.mm = (px: number): number => (px * 25.4) / 96;
  ctx.hOf = (e: HTMLElement): number => ctx.mm(readMetric(e, 'offsetHeight'));
  /** An element's top from the page's, px, through its offset parents (NaN where a box has no place, as in a document that lays nothing out). */
  ctx.pageTop = (e: HTMLElement): number => {
    let t = 0;
    for (let at: Element | null = e, n = 0; at && n < 40; n++) { const p = readPlace(at as HTMLElement); t += p.top; at = p.parent; }
    return t;
  };
  /** The current region's room, mm (what the bands and regions above leave of the sheet, or the height it was set to). */
  ctx.room = (): number => ctx.mm(readMetric(ctx.region, 'clientHeight'));
  /** What a column holds, mm (never its box: a column's scrollHeight is the region's height whenever it holds less). */
  ctx.held1 = (c: HTMLElement): number => ctx.kidsOf(c).reduce((a, k) => a + ctx.hOf(k), 0);
  /** The share of the sheet's column area still free from where the columns have reached: what is left of the current column and every column after it. */
  ctx.freeShare = (): number => {
    const r = ctx.room(), cs = ctx.colsIn(ctx.region), at = cs.indexOf(ctx.col);
    return (Math.max(0, r - ctx.held1(ctx.col)) + r * (cs.length - 1 - at)) / (cs.length * roomOf(o.box).h);
  };
  ctx.overCol = (c: HTMLElement): boolean => readMetric(c, 'scrollHeight') > readMetric(c, 'clientHeight') + 0.5;
  ctx.holder = (u: Unit): HTMLElement => {
    if (!u.from) return ctx.col;
    const last = ctx.col.lastElementChild as HTMLElement | null;
    if (last && ctx.fromOf.get(last) === u.from) return last;
    const frag = u.from.cloneNode(false) as HTMLElement;
    ctx.fromOf.set(frag, u.from);
    if (!u.first) frag.classList.add('cont');
    ctx.col.append(frag);
    return frag;
  };
  /** A unit's own figure (a block's top that is its figure alone), which a column may set smaller (shrink); laid again, it starts at its column's width. */
  /** Whether an element is or holds a figure or a chart (two levels down: a block's top, a column's fragment). */
  ctx.carriesFig = (e: HTMLElement, depth = 2): boolean =>
    ['figure', 'svg'].includes(e.tagName.toLowerCase()) || ctx.classed(e, 'pic-last') || (depth > 0 && ctx.kidsOf(e).some((k) => ctx.carriesFig(k, depth - 1)));
  // (the top's figure under its heading too: a heading keeps what it heads in its unit (018fe2922), and a figure reached only when it stood alone was never set smaller under its title)
  ctx.ownFig = (u: Unit): HTMLElement | null => (u.el.matches('div.top') ? ctx.kidsOf(u.el).find((k) => k.matches('figure.fig')) ?? null : null);

  ctx.put = (u: Unit): void => {
    ctx.puts++;
    const h = ctx.holder(u);
    ctx.ownFig(u)?.style.removeProperty('width');
    h.append(u.el, ...(u.tail ? [u.tail] : []));
    if (u.from) h.classList.toggle('open', !u.last);
    ctx.placed.push(u);
  };
  ctx.undo = (u: Unit): void => {
    const h = u.el.parentElement;
    ctx.drop(u.el);
    if (u.tail) ctx.drop(u.tail);
    ctx.placed = ctx.placed.filter((x) => x !== u);
    if (h && h !== ctx.col && !h.children.length) ctx.drop(h);
    else if (h && h !== ctx.col && u.from) h.classList.add('open');
  };
  /** Whether `e` stands in `box` (its parents up to it). */
  ctx.within = (e: HTMLElement, box: HTMLElement): boolean => { for (let x: HTMLElement | null = e; x; x = x.parentElement) if (x === box) return true; return false; };
  ctx.over = (): boolean => ctx.overCol(ctx.col);
  ctx.empty = (): boolean => !ctx.col.children.length;
  // (a column under a band, or under another region, is short)
  ctx.whole = (): boolean => !ctx.bandsOf(ctx.sheet).length && ctx.regionsOf(ctx.sheet).length === 1;
}
