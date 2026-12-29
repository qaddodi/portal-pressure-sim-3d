import { BALANCE_SLACK_MM, FIG_FLOOR_SHARE, FOOT_ROOM_MM, LONE_FIG_STEPS, LONE_MM, SHRINK_KEEP, type Unit, WORDS_MM, joined } from './notes-lay-base.ts';
import { BAND_MM, NAME_FLOOR_PT, colOf, roomOf } from './notes-wrap.ts';
import { GROW_MAX } from './figures/grow.ts';
import { readMetric } from '../layout-snap.ts';
import type { LayCtx } from './notes-lay-ctx.ts';

/** The fit part of the composer's closure (notes-pages.ts composer): installs its functions on the shared LayCtx. */
export function installFit(ctx: LayCtx): void {
  const { o } = ctx;

  /** The share shrink keeps: SHRINK_KEEP, but 0 where a laid column is laid again as it was (relay at its natural height), which must reproduce any width it held (it lost a figure). */
  ctx.keep = SHRINK_KEEP;
  /** A figure in a column that runs over it, set a little smaller (to no less than 5/6 of the column, however often it is laid again) to stay beside its words; or, for the last piece of a block, the block's figure already in this column. */
  ctx.shrink = (u: Unit): boolean => {
    const own = ctx.ownFig(u);
    const mine = (): HTMLElement | undefined => ctx.kidsOf(ctx.col).filter((x) => ctx.fromOf.get(x) === u.from).flatMap((x) => ctx.kidsOf(x))
      .flatMap((x) => (x.matches('div.top') ? ctx.kidsOf(x) : [])).filter((x) => x.matches('figure.fig')).at(-1);
    const f = own ?? (u.last && u.from ? mine() : undefined);
    if (!f) return false;
    const w = colOf(roomOf(o.box).w), was = f.style.getPropertyValue('width');
    const share = was ? parseFloat(was) / w : 1;
    return ctx.elastic(f, () => !ctx.overCol(ctx.col), share, ctx.keep);
  };
  /** Sets a figure `f` in a column smaller, a twentieth of the column at a time below `from` of it, down to its names' floor (floorOf), until `fits`: true at the first width that does; false, its
   * width as it was, where none does. Figures are elastic (design lead rule 3, 15 Dec): one shrinks into room that would go blank, before anything moves to the next column or page. */
  ctx.elastic = (f: HTMLElement, fits: () => boolean, from = 1, least = 0): boolean => {
    const w = colOf(roomOf(o.box).w), floor = Math.max(ctx.floorOf(f), least * w), was = f.style.getPropertyValue('width');
    const widths: string[] = [];
    for (let k = Math.min(0.95, from - 0.05); k > 0.3 - 1e-9 && k * w >= floor - 1e-6; k -= 0.05) widths.push(`${(k * w).toFixed(1)}mm`);
    // (a narrower figure is never taller, so the widest width that fits is found by halving, a layout for each halving, not for each width: 14 widths were 14 forced layouts)
    let lo = 0, hi = widths.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      f.style.setProperty('width', widths[mid]!);
      if (fits()) hi = mid; else lo = mid + 1;
    }
    if (lo < widths.length) { f.style.setProperty('width', widths[lo]!); return true; }
    if (was) f.style.setProperty('width', was); else f.style.removeProperty('width');
    return false;
  };
  /** The narrowest a figure may be set, mm: where its smallest name (a figure's, figures/svg.ts data-name, grown as far as names grow) or its smallest word (a chart's) prints at
   *  NAME_FLOOR_PT; FIG_FLOOR_SHARE of a column where it says neither. */
  ctx.floorOf = (f: HTMLElement): number => {
    const w = colOf(roomOf(o.box).w), all = (e: HTMLElement): HTMLElement[] => [e, ...ctx.kidsOf(e).flatMap(all)];
    const els = all(f), svg = els.find((e) => e.tagName.toLowerCase() === 'svg');
    const stageW = Number((svg?.getAttribute('viewBox') ?? '').split(/[\s,]+/)[2]);
    if (!svg || !(stageW > 0)) return w * FIG_FLOOR_SHARE;
    const names = els.map((e) => Number((e.getAttribute('data-name') ?? '').split(' ')[4])).filter((v) => v > 0);
    const words = els.filter((e) => e.tagName.toLowerCase() === 'text').map((e) => Number.parseFloat(e.getAttribute('font-size') ?? '')).filter((v) => v > 0);
    const pt = NAME_FLOOR_PT * (25.4 / 72);
    if (names.length) return (pt * stageW) / (Math.min(...names) * GROW_MAX);
    if (words.length) return (pt * stageW) / Math.min(...words);
    return w * FIG_FLOOR_SHARE;
  };
  /** A waiting figure set in the rest of the current column, smaller, down to its floor (floorOf); false (the column as it was) where it does not fit even there, or the column is empty. */
  ctx.fitHere = (u: Unit): boolean => {
    const f = u.el.matches('figure.pic') ? u.el : ctx.ownFig(u);
    if (!f || ctx.empty()) return false;
    const w = colOf(roomOf(o.box).w), floor = ctx.floorOf(f);
    ctx.put(u);
    if (!ctx.over()) return true;
    for (let k = 0.95; k > 0.3 && k * w >= floor - 1e-6; k -= 0.05) {
      f.style.setProperty('width', `${(k * w).toFixed(1)}mm`);
      if (!ctx.over()) return true;
    }
    ctx.undo(u);
    f.style.removeProperty('width');
    return false;
  };
  /** A unit alone in its column that still runs past it: its figure set smaller, LONE_FIG_STEPS, the first width that fits; the smallest when none does. */
  ctx.lone = (u: Unit): void => {
    const f = ctx.ownFig(u), w = colOf(roomOf(o.box).w);
    if (!f) return;
    for (const k of LONE_FIG_STEPS) {
      f.style.setProperty('width', `${(k * w).toFixed(1)}mm`);
      if (!ctx.over()) return;
    }
  };
  /** A block's figure set at the foot of the current column, smaller, down to its names' floor (elastic), when that is what keeps the room there from going blank;
   *  false (the column as it was) when it does not fit even so, or the column has little room. */
  ctx.footFig = (u: Unit): boolean => {
    const f = ctx.ownFig(u);
    if (!f || ctx.mm(readMetric(ctx.col, 'clientHeight') - ctx.held1(ctx.col)) < FOOT_ROOM_MM) return false;
    ctx.put(u);
    if (!ctx.over() || ctx.elastic(f, () => !ctx.over())) return true;
    ctx.undo(u);
    return false;
  };
  /** The next column of this region, with the charts that waited for it at its head; false at the region's last column (the sheet is full, or a region laid again ran over). */
  ctx.next = (): boolean => {
    const other = ctx.col.nextElementSibling as HTMLElement | null;
    if (!other) return false;
    ctx.col = other;
    const h = ctx.held;
    ctx.held = [];
    for (let i = 0; i < h.length; i++) {
      const r = ctx.flow(h[i]!, false);
      if (r !== 'ok') { ctx.held = [r, ...h.slice(i + 1), ...ctx.held]; break; }
    }
    return true;
  };
  /** Puts a unit in the columns from where they have reached. 'ok' when it is laid (or waits, a chart, for the next column's head); otherwise what is left of it when the region's last column is
   * reached (the unit itself, or the rest of a paragraph broken there). A unit that runs over a column which holds something breaks ... (full text: docs/notes-lay-comments.md) */
  ctx.flow = function flow(unit: Unit, wait: boolean): 'ok' | Unit {
    // (a figure or chart never goes ahead of one that waits for the next column: they print in their order, Fig. 3 before Fig. 4; the words may go on past them)
    if (wait && ctx.held.length && ctx.floats(unit)) { ctx.held.push(unit); return 'ok'; }
    // (nothing of another block goes ahead of a chart that waits: the chart heads the next column first, so it never prints after the next block's heading (Varices 8, 13 Dec)) (a section ends
    // while its figure waits for the next column: the figure is set smaller here, to the room its section leaves, while its names stay ... (full text: docs/notes-lay-comments.md)
    while (ctx.held.length && !ctx.early.has(ctx.held[0]!) && ctx.held[0]!.from !== unit.from && ctx.fitHere(ctx.held[0]!)) ctx.held.shift();
    // (but text never waits for a figure (design lead, 15 Dec, the journal float rule): where the region has a next column, the chart that waits will head it, so the next block's heading and
    // words fill the foot of this one first rather than leave it blank (Mohammad, 16 Dec, tips-doppler p5 and Ascites p1: "empty!!!!!" ... (full text: docs/notes-lay-comments.md)
    const front = ctx.classed(unit.el, 'aims') || ctx.classed(unit.el, 'rail');
    if (ctx.held.length && !ctx.early.has(ctx.held[0]!) && ctx.held[0]!.from !== unit.from && (front || !ctx.runAhead()) && !ctx.next()) return unit;
    let u = unit;
    for (;;) {
      const fresh1 = ctx.empty();
      ctx.put(u);
      // (a heading alone in its unit stays at a column's foot only with three lines of its own words under it (design lead ruling, 14 Dec pm): else it heads the next column)
      if ((!ctx.over() || ctx.shrink(u)) && (fresh1 || !ctx.headOnly(u) || ctx.roomFor(ctx.after1)) ) return 'ok';
      ctx.undo(u);
      if (fresh1) {
        const rest = ctx.split(u, true);
        // (a heading that opens its column without its figure: the figure waits for the next column's head and the block's words fill under the heading here, as in a column that
        // holds something (below); moved on at once it took the next column and the words went overleaf, circulation p2, 15 Dec: the column under a heading 49 mm blank)
        if (wait && rest && ctx.wordsNext && ctx.floats(rest)) { ctx.held.push(rest); return 'ok'; }
        if (rest) { if (!ctx.next()) return rest; u = rest; continue; }
        if (!ctx.whole()) { if (!ctx.next()) return u; continue; }
        ctx.put(u);
        // (too tall for a whole column on its own: its figure is set smaller until it fits, never cut off at the page's foot (the column clips what runs past it): a group of panels with
        // their monitors printed its caption, key and scale under the folio, gastric-varices Figs 7 and 8, 14 Dec pm)
        if (ctx.over()) ctx.lone(u);
        ctx.next();
        return 'ok';
      }
      if (wait && ctx.floats(u)) { ctx.held.push(u); return 'ok'; }
      const rest = ctx.split(u);
      // (a heading that stood without its picture: the picture waits for the next column, the block's words go on here under the heading)
      if (wait && rest && ctx.wordsNext && ctx.floats(rest)) { ctx.held.push(rest); return 'ok'; }
      // (a column that holds only figures or charts at its head, with room the words after them cannot take: the figures go to the head of the next column of the region and the
      // words take this one, as a journal floats a figure to a column's head (where-resistance p2, 15 Dec: a profile alone in its column over 80 mm of paper, the next case beside it))
      if (wait && !rest && ctx.col.nextElementSibling) {
        // (only real figures (taller than the words' room for a heading and its lines), and only for a block's words: never past the objectives or the running order, nor the review)
        const heads = ctx.placed.filter((x) => ctx.within(x.el, ctx.col)), tall = heads.reduce((a, x) => a + ctx.hOf(x.el), 0) >= WORDS_MM;
        if (heads.length && tall && !!u.from && !ctx.review(u) && heads.every((x) => ctx.floats(x) && !x.story && !!x.from)) {
          for (const x of heads) ctx.undo(x);
          ctx.held = [...heads, ...ctx.held];
          for (const x of heads) ctx.early.add(x);
          continue;
        }
      }
      if (!ctx.next()) return rest ?? u;
      if (rest) u = rest;
    }
  };;

  /** Whether the next block's words may fill the foot of this column while a chart waits for the head of the next: the region has a next column, empty, that the chart fits. */
  ctx.runAhead = (): boolean => {
    const nx = ctx.col.nextElementSibling as HTMLElement | null;
    return !!nx && !nx.children.length && !ctx.empty();
  };
  /** The figures laid to wait for the head of the next column while the words after them fill this one (relay's `defer`). */
  ctx.early = new Set<Unit>();
  /** Lays `us` again in the current region at `h` mm of height (null: the room the sheet leaves it): true when they all fit in its columns, none running over. `defer`: the figures and
   *  charts that open `us` wait for the head of the next column, and the words after them fill this one first (a journal's float at a column's head). */
  ctx.relay = (us: readonly Unit[], h: number | null, defer = false): boolean => {
    if (h == null) {
      ctx.region.style.removeProperty('flex');
      ctx.region.style.removeProperty('height');
    } else {
      ctx.region.style.setProperty('flex', 'none');
      ctx.region.style.setProperty('height', `${h}mm`);
    }
    for (const c of ctx.colsIn(ctx.region)) c.replaceChildren();
    ctx.col = ctx.region.firstElementChild as HTMLElement;
    ctx.placed = [];
    const outer = ctx.held, outerEarly = ctx.early;
    const outerKeep = ctx.keep;
    ctx.keep = h == null ? 0 : SHRINK_KEEP;
    let from = 0;
    if (defer) while (from < us.length - 1 && ctx.floats(us[from]!)) from++;
    ctx.held = us.slice(0, from);
    ctx.early = new Set(ctx.held);
    try {
      for (const [i, u] of us.entries()) {
        if (i < from) continue;
        ctx.after1 = us[i + 1] ?? null;
        if (ctx.flow(u, true) !== 'ok') return false;
      }
      ctx.after1 = null;
      const last = ctx.held;
      ctx.held = [];
      for (const u of last) if (ctx.flow(u, false) !== 'ok') return false;
      return ctx.held.length === 0 && ctx.colsIn(ctx.region).every((c) => !ctx.overCol(c));
    } finally { ctx.held = outer; ctx.early = outerEarly; ctx.keep = outerKeep; }
  };
  /** The region as it stands, and a way to put it back piece for piece. */
  ctx.standing = (): (() => void) => {
    const { region, col, placed } = ctx, own = new Set(placed.flatMap((u) => [u.el, u.tail]));
    const cols = ctx.colsIn(region).map((c) => ({ c, held: ctx.kidsOf(c).map((h) => ({ h, cls: h.className, kids: own.has(h) ? null : ctx.kidsOf(h) })) }));
    const figs = placed.flatMap((u) => { const f = u.el.matches('figure.pic') ? u.el : ctx.ownFig(u); return f ? [{ f, w: f.style.getPropertyValue('width') }] : []; });
    const set = ['flex', 'height'].map((k) => ({ k, v: region.style.getPropertyValue(k) }));
    return () => {
      for (const { k, v } of set) if (v) region.style.setProperty(k, v); else region.style.removeProperty(k);
      for (const { c, held } of cols) {
        for (const { h, cls, kids } of held) if (kids) { h.replaceChildren(...kids); h.className = cls; }
        c.replaceChildren(...held.map((x) => x.h));
      }
      for (const { f, w } of figs) if (w) f.style.setProperty('width', w); else f.style.removeProperty('width');
      ctx.region = region; ctx.col = col; ctx.placed = placed;
    };
  };
  /** Lays `us` again at the room the sheet leaves. Laid afresh they can break otherwise and no longer fit; what did not fit was left off the paper
   *  (Gastric varices 3 lost its Sources, 22 Dec), so the region is then put back as it stood. */
  ctx.asWas = (us: readonly Unit[], back: () => void): void => { if (!ctx.relay(us, null)) back(); };
  /** Whether the region's columns came out near level (what each column holds, not its box): no column holding under a third of the fullest, or ending more than LONE_MM short of it
   *  (a unit that cannot be shared may stand beside the words after it). */
  ctx.level = (): boolean => {
    const hs = ctx.colsIn(ctx.region).map(ctx.held1);
    // (never one column holding something beside an empty one: a lone unit that cannot be shared over a band leaves a column of blank paper beside it (design lead A11, 14 Dec:
    // "above a spanning block the two columns differ by at most one line"); the block after it goes on in the empty column instead, in a version that sets a block in the columns)
    if (Math.min(...hs) <= 0.5 && Math.max(...hs) > BAND_MM + 0.5) return false;
    return Math.min(...hs) >= Math.max(...hs) / 3 || Math.max(...hs) - Math.min(...hs) <= LONE_MM;
  };
  /** The least height, mm, at which `us` fit the current region's columns, or null where they do not fit its room; the region is laid again at its room. */
  ctx.leastOf = (us: readonly Unit[]): number | null => {
    const full = ctx.room(), back = ctx.standing();
    if (!ctx.relay(us, full)) { ctx.asWas(us, back); return null; }
    let lo = 0, hi = full;
    while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (ctx.relay(us, mid)) hi = mid; else lo = mid; }
    ctx.asWas(us, back);
    return hi + BALANCE_SLACK_MM;
  };
  /** The current region's columns balanced: the least height (to half a millimetre) at which what it holds still fits, so its columns end level. False (the region as it was) when it cannot be. */
  ctx.balance = (loose = false): boolean => {
    const us = joined(ctx.placed), full = ctx.room(), back = ctx.standing();
    // (laid a little taller than the least height: at the very edge a column's fraction of a pixel decides, and a single chart went to the second column beside an empty first, run8 proof)
    // (`loose`: as short as what it holds allows even when the columns cannot end level, a chart that does not break standing alone in its column)
    const least = (defer: boolean): { h: number; again: () => void } | null => {
      let lo = 0, hi = full;
      while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (ctx.relay(us, mid, defer)) hi = mid; else lo = mid; }
      return ctx.relay(us, Math.min(full, hi + BALANCE_SLACK_MM), defer) && (loose || ctx.level()) ? { h: hi, again: ctx.standing() } : null;
    };
    // (and, where a figure or a chart opens the region, with it at the head of the second column, the words that follow it filling the first: a chart alone over its column
    // could not end level with the words beside it, 40 to 70 mm of the column blank over each plate of where-resistance, 15 Dec)
    const a = least(false), b = us.length > 1 && ctx.floats(us[0]!) ? least(true) : null;
    const defer = b != null && (a == null || b.h < a.h - BAND_MM);
    const kept = defer ? b : a;
    // (put back piece for piece, not laid again: the try after it can leave a figure at another width, and the words that then found no room were left off the paper)
    if (kept) { kept.again(); return true; }
    ctx.asWas(us, back);
    return false;
  };
}
