import { HOLE_MM, HOLE_SPAN_MM, growNarrowIn, joined } from './notes-lay-base.ts';
import { colOf, roomOf } from './notes-wrap.ts';
import { readMetric } from '../layout-snap.ts';
import { sheetBlank } from './notes-blank.ts';
import type { LayCtx } from './notes-lay-ctx.ts';

/** The grow part of the composer's closure (notes-pages.ts composer): installs its functions on the shared LayCtx. */
export function installGrow(ctx: LayCtx): void {
  const { o, host, doc, n } = ctx;

  /** What a laid sheet leaves empty, as a share of its page: columns short of their region (a region that goes on to the next sheet is full by its nature), paper beside a figure its words
   *  did not reach, and paper under its last row (none on the notes' last sheet, which ends where the words do). */
  ctx.holes = 0;
  ctx.emptyShare = (last: boolean, sh: HTMLElement = ctx.sheet): number => {
    // (one measure with the model's (notes-blank.ts): a figure or table set narrower than its measure leaves its side air. Not the air inside a drawing's own box, which no version
    // changes but by the figure's size: counted, the chooser traded a figure's size for a page foot, real circulation p5 28% to 49% blank, 15 Dec round 4)
    const b = sheetBlank(sh, o.box, last, readMetric, false);
    ctx.holes = 0;
    if (!last) {
      for (const f of b.feet) if (f.mm > HOLE_MM) ctx.holes += Math.ceil(f.mm / HOLE_SPAN_MM);
      if (b.foot > HOLE_MM) ctx.holes += 2;
    }
    return b.blank;
  };
  /** The charts set taller (growTall), each with the drawing it printed before: a version of a sheet that is not kept puts them back (untall). */
  ctx.talled = new Map<HTMLElement, Element>();
  /** The drawings of a chart taller at its own layout width, shortest first, its words kept (notes-charts.ts `data-tall`), or none. */
  ctx.talls = (orig: Element): string[] => {
    try { const a = JSON.parse(orig.getAttribute('data-tall') ?? '[]') as unknown; return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
  };
  /** Puts back the charts set taller on a version of a sheet that was not kept (their sheet is off the host). */
  ctx.untall = (): void => {
    for (const [f, orig] of ctx.talled) if (!host.contains(f)) { f.querySelector('svg')?.replaceWith(orig); ctx.talled.delete(f); }
  };
  /** A column that ends with a blank over HOLE_MM gets its charts set taller (owner, 15 Dec: "if gaps are big make the figure bigger to fill"): a chart in a column is as wide as the column, so
   * the way to a bigger one is the same chart drawn taller at its own layout width, its words kept (notes-charts.ts `data-tall`). The ... (full text: docs/notes-lay-comments.md) */
  ctx.growTall = (): boolean => {
    let grew = false;
    const walkPics = (e: HTMLElement): HTMLElement[] => (e.tagName.toLowerCase() === 'figure' && ctx.classed(e, 'pic') && !ctx.classed(e, 'wide')
      ? [e] : ctx.kidsOf(e).flatMap(walkPics));
    const findSvg = (e: HTMLElement): HTMLElement | null => (e.tagName.toLowerCase() === 'svg' ? e : ctx.kidsOf(e).map(findSvg).find(Boolean) ?? null);
    for (const r of ctx.regionsOf(ctx.sheet)) {
      for (const c of ctx.colsIn(r)) {
        const footGap = (): number => ctx.mm(readMetric(r, 'clientHeight')) - ctx.held1(c);
        if (footGap() <= HOLE_MM) continue;
        const figs = walkPics(c).filter((f) => !!findSvg(f)?.getAttribute('data-tall')).reverse();
        for (const f of figs) {
          const now = findSvg(f)!, orig = ctx.talled.get(f) ?? now, alts = ctx.talls(orig);
          for (let k = alts.length - 1; k >= 0 && footGap() > HOLE_MM; k--) {
            const tmp = doc.createElement('div');
            tmp.innerHTML = alts[k]!;
            const next = tmp.firstElementChild;
            if (!next) continue;
            now.replaceWith(next);
            if (ctx.overCol(c)) { next.replaceWith(now); continue; }
            // (the drawing keeps its list, so the final fill pass may set a taller one where room has come free (fillSheets))
            const list = orig.getAttribute('data-tall');
            if (list) next.setAttribute('data-tall', list);
            ctx.talled.set(f, orig);
            grew = true;
            break;
          }
        }
      }
    }
    return grew;
  };
  /** The wide pictures set larger (growWide), each with the width it was drawn at: a version of a sheet that is not kept puts them back (unwide), as its figure is laid again from its own width. */
  ctx.wided = new Map<HTMLElement, string>();
  ctx.unwide = (): void => {
    const held0 = (e: HTMLElement | null): boolean => !!e && (e === host || held0(e.parentElement));
    for (const [f, was] of ctx.wided) if (!held0(f)) { f.style.setProperty('--wide', was); ctx.wided.delete(f); }
  };
  /** The shares an algorithm set across the page is grown by, the largest first, where the sheet has a blank under it (growWide). */
  ctx.WIDE_GROW = [1.3, 1.2, 1.1, 1.05];
  /** An algorithm or chart set across the page at its natural width (a wide band) is grown to fill the blank under it (owner, 15 Dec: "if gaps are big make the figure bigger to fill"): its
   * drawing scales with its width, so its words grow with it, the largest share that leaves the sheet whole. Never a table or a pair of pictures in a row. */
  ctx.growWide = (): boolean => {
    let grew = false;
    const blank = (): number => (1 - ctx.sheetFill(ctx.sheet)) * roomOf(o.box).h;
    // (the sheet's foot stays where it stands: a figure that reached into the page's foot margin does not overflow the sheet, it pushes the page number down)
    const footTop = readMetric(ctx.foot, 'offsetTop');
    for (const b of ctx.bandsOf(ctx.sheet).filter((x) => ctx.classed(x, 'wide-band')).reverse()) {
      if (blank() <= HOLE_MM) return grew;
      const within = (e: HTMLElement): HTMLElement | undefined => (
        e.tagName.toLowerCase() === 'figure' && ctx.classed(e, 'pic') && ctx.classed(e, 'wide') ? e : ctx.kidsOf(e).map(within).find(Boolean));
      const fig = within(b);
      const was = fig && !ctx.classed(fig, 'row') && ctx.kidsOf(fig).some((k) => k.tagName.toLowerCase() === 'svg') ? fig.style.getPropertyValue('--wide') : '';
      if (!fig || !was || !(Number(was) > 0)) continue;
      const h0 = ctx.hOf(fig), svgW = ctx.kidsOf(fig).find((k) => k.tagName.toLowerCase() === 'svg'), nat = Number(svgW?.getAttribute('data-wide')) || Number(was);
      // (never past WIDE_GROW[0] of its natural width, however many times it is grown: levelUnderWide grows it again)
      for (const k of ctx.WIDE_GROW) {
        const to = Math.min(Math.round(Number(was) * k), Math.round(nat * ctx.WIDE_GROW[0]!));
        if (to <= Number(was)) continue;
        fig.style.setProperty('--wide', String(to));
        if (!ctx.sheetOver() && readMetric(ctx.foot, 'offsetTop') <= footTop + 0.5 && ctx.hOf(fig) > h0 + 1) { ctx.wided.set(fig, was); grew = true; break; }
        fig.style.setProperty('--wide', was);
      }
    }
    return grew;
  };
  /** The region under a page-wide algorithm, its columns uneven, set level so the algorithm grows into the room that frees (growWide); laid as it was where it cannot grow (decisions.md). */
  ctx.levelUnderWide = (): void => {
    const prev = ctx.region.previousElementSibling as HTMLElement | null, hs = ctx.colsIn(ctx.region).map(ctx.held1);
    if (!prev || !ctx.classed(prev, 'wide-band') || Math.max(...hs) - Math.min(...hs) <= HOLE_MM || !ctx.placed.length) return;
    const us = joined(ctx.placed), back = ctx.standing();
    if (ctx.balance() && !ctx.growWide()) ctx.asWas(us, back);
  };
  /** The column figures grown back (growNarrow), each with the width it was set at: a version of a sheet that is not kept puts them back (unnarrow). */
  ctx.narrowed = new Map<HTMLElement, string>();
  ctx.unnarrow = (): void => {
    const held0 = (e: HTMLElement | null): boolean => !!e && (e === host || held0(e.parentElement));
    for (const [f, was] of ctx.narrowed) if (!held0(f)) { f.style.setProperty('width', was); ctx.narrowed.delete(f); }
  };
  ctx.growNarrow = (): boolean => {
    let grew = false;
    growNarrowIn(ctx.sheet, colOf(roomOf(o.box).w), (f, was) => { if (!ctx.narrowed.has(f)) ctx.narrowed.set(f, was); grew = true; });
    return grew;
  };
  /** How much of a sheet's room it fills: its bands across the page and what its columns hold, as a share. */
  ctx.sheetFill = (sh: HTMLElement): number => {
    const across = ctx.bandsOf(sh).reduce((a, b) => a + ctx.hOf(b), 0) * n;
    const inCols = ctx.regionsOf(sh).reduce((a, r) => a + ctx.colsIn(r).reduce((x, c) => x + ctx.held1(c), 0), 0);
    return (across + inCols) / (n * roomOf(o.box).h);
  };
  /** A section's title (with its key line) left at the foot of the sheet's last column while its words go on overleaf. */
  ctx.stranded = (): boolean => {
    const lastRegion = ctx.regionsOf(ctx.sheet).at(-1);
    if (!lastRegion) return false;
    const lastCol = ctx.colsIn(lastRegion).filter((c) => c.children.length).at(-1);
    const frag = lastCol?.lastElementChild as HTMLElement | null | undefined;
    const tail = frag ? frag.lastElementChild as HTMLElement | null : null;
    // (a title without its figure, or a piece of heading alone: the small line, the title or the key line with nothing they head, Day 2, 14 Dec)
    return !!tail && tail.matches('div.top') && (ctx.kidsOf(tail).some((k) => k.tagName.toLowerCase() === 'h2') && !ctx.kidsOf(tail).some((k) => k.matches('figure.fig') || k.matches('figure.pic'))
      || ctx.kidsOf(tail).every(ctx.headish));
  };
}
