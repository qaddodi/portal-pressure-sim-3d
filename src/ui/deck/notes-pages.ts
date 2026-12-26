
import { readMetric, readPlace } from '../layout-snap.ts';
import { type Cut, NO_CUT, PRINT_STAY, columnAll, layNames } from './figures/names-dom.ts';
import { finishSheets } from './notes-end.ts';
import { featherSheets } from './notes-feather.ts';
import { holdPictures } from './notes-hold.ts';
import { sameOn, watched } from './notes-knobs.ts';
import { sheetBlank } from './notes-blank.ts';
import { sideFives } from './notes-side.ts';
import { sheetHoles } from './notes-holes.ts';
import { type Memo, type Recipe, type Search, SEARCH_TRIES, sheetCost, memoOf, recipeFrom, recipeOf, figWidths, shrunk } from './notes-recipe.ts';
import { titleStep } from './notes-title.ts';
import { keysOnce } from './figures/key-once.ts';
import { AIR_MM, colOf, BLEED_MAX_MM, bleedOf, bleedRoom, COLUMN_BLEED_MM, freeEdge, roomOf, trimEmpty } from './notes-wrap.ts';
import {
  type Box, GOOD_ENOUGH, GROW_MM, pxMm, elKids, hasCls, centreLoneIn, growNarrowIn, LEAD_HERE_MIN, HOLE_MM, type LayRule, SIDE_W_SHARE, STRIP_LOOK,
  type SheetMarks, type SheetPlan, type SheetsOf, TAIL_CANDS, TAIL_FILL, TAIL_TRIES, TRIES, type Try, type Unit, WIDE_TRIES, boxVars,
  sheetScore, strippable, unitsOf,
} from './notes-lay-base.ts';
import type { LayCtx } from './notes-lay-ctx.ts';
import { installCore } from './notes-lay-core.ts';
import { installSplit } from './notes-lay-split.ts';
import { installFit } from './notes-lay-fit.ts';
import { installPlate } from './notes-lay-plate.ts';
import { installGrow } from './notes-lay-grow.ts';
import { installSheet } from './notes-lay-sheet.ts';
export * from './notes-lay-base.ts';

/** The sheets of the notes in the tab, laid one at a time. A sheet holds one or more regions of columns, one under the other: a story's plate closes the region above it (its columns balanced,
 *  so they end level, as a journal's do above a figure) and opens a new one under it. A unit goes into its section's fragment when the column's last fragment is that section's (so a block stays
 *  one block in a column); a fragment that continues a section drops its top space, one the section goes on from drops its rule. A column runs over when its content is taller than the column.
 *  Each sheet is laid in several versions (TRIES) from where the sheet before it ended, and the version that leaves the least of its page empty is kept: a page is composed, not poured. */
function composer(doc: Document, host: HTMLElement, band: HTMLElement | null, n: number, o: SheetsOf, aims: HTMLElement | null, colophon: HTMLElement | null = null,
  toc: HTMLElement | null = null) {
  // (the one place a laid node is taken off again, off screen: a block tried and not fitting, a region laid again, a version of a sheet not kept)
  const drop = (e: HTMLElement): void => e.remove();
  const ctx = { doc, host, band, n, o, aims, colophon, toc, drop } as LayCtx;
  installCore(ctx);
  installSplit(ctx);
  installFit(ctx);
  installPlate(ctx);
  installGrow(ctx);
  installSheet(ctx);
  return {
    /** Lays every sheet: each in the versions of TRIES (stopping at the first that is good enough), the best one kept. */
    *run(units: readonly Unit[]): Generator<void, void> {
      // (notes that do not open on a figure: the objectives and the running order head the first column)
      for (const u of units) if (u.story) WHOLE.set(u, wordsIn(u.el));
      const first = !units[0]?.story && !ctx.aimsOut;
      const q0: Unit[] = first ? [...(aims ? [ctx.aimsUnit()] : []), ...ctx.tocUnit(), ...units] : [...units];
      if (first) ctx.aimsOut = true;
      /** What each kept sheet started from, so the sheets from one of them on can be laid again. */
      const log: { q: Unit[]; at: string; aims: boolean; plates: number; t: Try; laid: number; left: string; score: number; alts: SheetPlan['alts']; known: boolean }[] = [];
      // (starts this laying searched itself: the tail pass finds them in the memo, and they still count as missed by a record)
      const added = new Set<string>();
      /** Lays sheets from `q` until the notes end: the first in the versions of `tries`, the rest in TRIES, or each in the version `replay` names. */
      function* pass(q: Unit[], tries: readonly Try[], replay: Try[] = []): Generator<void, void> {
        for (let guard = 0; q.length && guard < 400 && !(o.first && ctx.kept); guard++) {
          const aimsBefore = ctx.aimsOut, platesBefore = ctx.plates, fixed = replay[guard];
          let best: { t: Try; score: number } | null = null, got: { rest: Unit[]; marks?: SheetMarks } | null = null, onPage = false;
          // (what each version laid read of itself: a version that agrees with one laid on all of that, and on nothing else, would lay the sheet just as it did, so it is not laid, notes-knobs.ts)
          const laidTries: { t: Try; used: ReadonlySet<keyof Try> }[] = [];
          const own: readonly Try[] = o.rule?.wide ? WIDE_TRIES : guard === 0 ? tries : TRIES, searching = own === TRIES || own === WIDE_TRIES;
          // (the recorder's search also tries the sizes between TRIES')
          const full: readonly Try[] = searching && o.search ? [...own, ...SEARCH_TRIES] : own;
          // (a sheet searched before from the same start is laid in the version that search kept; its other versions are remembered for the repair)
          const at = `${leftOf(q)}|${aimsBefore}|${platesBefore}|${ctx.kept === 0}`, seen = o.memo?.get(at);
          const todo: Try[] = [...(fixed ? [fixed] : seen && searching ? [seen.t] : full)];
          let firstPlates = -1;
          const tried: SheetPlan['alts'] = [];
          const restore = asItCame(q);
          const fresh = (): void => { restore(); ctx.aimsOut = aimsBefore; ctx.early.clear(); };
          for (let ti = 0; ti < todo.length; ti++) {
            const t = todo[ti]!;
            // (the strip versions only where a chart that carries a strip is near: elsewhere they lay the sheet as the version before them did)
            if (t.strip && !fixed && !seen && !q.slice(0, STRIP_LOOK).some(strippable)) continue;
            if (!fixed && laidTries.some((l) => sameOn(l.t, t, l.used))) continue;
            fresh();
            const watch = watched(t);
            const r = yield* ctx.laySheet(q, watch.probe);
            laidTries.push({ t, used: watch.used });
            // (a version that sets a plate's block in the columns, its figure smaller, is not one the Sources line's move may buy: srcUp keeps the plates the first version laid)
            const lp = ctx.laidPlates;
            if (firstPlates < 0) firstPlates = lp;
            // (a heading that missed a short column's foot by a few mm: this version again with the page-wide pictures that much lower (Try.give))
            if (r.marks.give && !t.give && !fixed) todo.splice(ti + 1, 0, { ...t, give: Math.ceil((r.marks.give + 0.6) * 10) / 10 });
            // (a version that places nothing is never kept while another places something)
            const blank = o.search ? o.search.weight * sheetCost(sheetHoles(ctx.sheet, HOLE_MM, !r.rest.length) ?? []) + shrunk(figWidths(ctx.sheet), o.search.base) : 0;
            const s = sheetScore(r.marks) + blank + (r.marks.none ? 10 : 0) + (t.srcUp && lp < firstPlates ? 10 : 0);
            tried.push({ t, score: s, left: leftOf(r.rest) });
            if (!best || s < best.score - (o.rule?.noise ?? 1e-6)) { best = { t, score: s }; got = r; }
            if (s <= GOOD_ENOUGH || fixed) { onPage = true; break; }
            ctx.drop(ctx.sheet);
          }
          // (the kept version is laid again, unless it is the one on the page now)
          if (!onPage) { fresh(); got = yield* ctx.laySheet(q, best!.t); }
          // (the sheet that ends the notes takes the colophon in its foot; when that runs it over, the sheet is laid again keeping room for it, and what no longer fits goes on)
          if (ctx.colo && !got!.rest.length && ctx.colo.parentElement !== ctx.foot) {
            ctx.foot.insertBefore(ctx.colo, ctx.foot.firstElementChild);
            if (ctx.sheetOver()) { ctx.drop(ctx.sheet); fresh(); got = yield* ctx.laySheet(q, best!.t, true); }
          }
          const keptT = best!.t, keptLeft = tried.find((x) => x.t === keptT)?.left ?? '';
          if (!seen && todo.length > 1) { o.memo?.set(at, { t: keptT, tried: [...tried] }); added.add(at); }
          const alts = (seen && !seen.tried.length ? tried : seen?.tried ?? tried).filter((x) => x.t !== keptT);
          log.push({ q, at, aims: aimsBefore, plates: platesBefore, t: keptT, laid: ctx.laidPlates, left: keptLeft, score: best!.score, alts, known: !!seen && !added.has(at) });
          ctx.plates += ctx.laidPlates;
          ctx.kept++;
          o.watch?.sheet?.(ctx.kept);
          if (o.rule) o.rule.score += best!.score;
          // (a sheet that placed nothing at all still moves on: its first unit stands alone on it, so nothing loops)
          if (got!.marks?.none) { ctx.put(q[0]!); got = { rest: q.slice(1) }; }
          q = got!.rest;
          // (page 1's running order that found no room there opens page 2, at the head of its first column, before what is left of block 1 (design lead, 14 Dec pm))
          const r = ctx.kept === 1 ? q.findIndex((u) => ctx.classed(u.el, 'rail')) : -1;
          if (r > 0) q = [q[r]!, ...q.slice(0, r), ...q.slice(r + 1)];
        }
      };
      yield* pass(q0, TRIES, o.walk ? yield* o.walk({ ctx, asItCame, leftOf }, q0) : [...(o.replay ?? [])]);
      // (a recorded laying holds its tail as laid: nothing is tried over where every sheet was known)
      if (!o.first && !o.walk && (o.search || !o.memo || log.some((x) => !x.known))) yield* tailPlates();
      o.missed = log.filter((x) => !x.known).length;
      o.plan = log.map((x) => ({ t: x.t, at: x.at, left: x.left, score: x.score, alts: x.alts }));
      /** A last sheet that would hold a few lines: the sheets from one of the last with a plate laid again tighter (below). */
      function* tailPlates(): Generator<void, void> {
      // (a last sheet that would hold a few lines (a question and the foot): one of the last TAIL_CANDS sheets with a plate is laid again in a tighter version (TAIL_TRIES: its short
      // blocks in the columns, or its figure smaller), the sheets after it in the versions they had, so what follows moves up and the notes end a sheet sooner; kept only when they do,
      // else the sheets are laid again as they were. Magazine review 13 Dec: no page is left near blank)
      const n0 = log.length;
      if (n0 < 2 || ctx.sheetFill(ctx.kidsOf(host).at(-1)!) >= TAIL_FILL) return;
      const all = log.slice(), cands = all.flatMap((x, i) => (x.laid > 0 && i < n0 - 1 ? [i] : [])).slice(-TAIL_CANDS).reverse();
      if (!cands.length) return;
      const back = (j: number): void => {
        for (const sh of ctx.kidsOf(host).slice(j)) ctx.drop(sh);
        log.length = j; ctx.kept = j; ctx.plates = all[j]!.plates; ctx.aimsOut = all[j]!.aims;
      };
      for (const j of cands) {
        for (const t of TAIL_TRIES) {
          back(j);
          yield* pass(all[j]!.q, [t], [t, ...all.slice(j + 1).map((x) => x.t)]);
          if (log.length < n0) return;
        }
      }
      const j = cands.at(-1)!;
      back(j);
      yield* pass(all[j]!.q, TRIES, all.slice(j).map((x) => x.t));
      }
    },
  };
}

/** What a trial laying may write on the pieces still to place (a figure set smaller, a class): read before a sheet's first version, put back before each of the others and before the kept one, so a
 *  version lays the same whatever was tried before it and a recorded laying replays. A drawing's own insides are left alone (growTall and growNarrow put theirs back themselves). */
function asItCame(q: readonly Unit[]): () => void {
  const held: [HTMLElement, string | null, string | null][] = [];
  const walk = (e: HTMLElement): void => {
    held.push([e, e.getAttribute('style'), e.getAttribute('class')]);
    if (e.tagName.toLowerCase() !== 'svg') for (const k of elKids(e)) walk(k);
  };
  const unit = (u: Unit): void => { walk(u.el); if (u.tail) walk(u.tail); u.fallback?.forEach(unit); };
  q.forEach(unit);
  const put = (e: HTMLElement, name: string, was: string | null): void => {
    if (e.getAttribute(name) === was) return;
    if (was == null) e.removeAttribute(name); else e.setAttribute(name, was);
  };
  return () => { for (const [e, style, cls] of held) { put(e, 'style', style); put(e, 'class', cls); } };
}

/** Packs units into sheets inside a copy of `scope` shown off screen (so nothing moves on screen while it is measured, and the copy carries the classes and the box the sheets
 *  are styled by), numbers the pages, and returns the host holding the sheets. */
function* lay(doc: Document, scope: HTMLElement, band: HTMLElement | null, units: Unit[], n: number, o: SheetsOf, colophon: HTMLElement | null = null): Generator<void, HTMLElement> {
  const probe = doc.createElement('section');
  probe.className = `${scope.className} paged`;
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;display:block;';
  boxVars(probe, o.box);
  const host = doc.createElement('div');
  host.className = 'sheets';
  probe.append(host);
  doc.body.append(probe);
  // (the objectives leave the opening: page 1 opens with the title, the standfirst and the first block's figure, and they follow under it; his pick, 13 Dec, "Figure first")
  // (and the running order, which follows the opening block's words: the samples he approved, 14 Dec)
  const aims = band ? elKids(band).find((k) => hasCls(k, 'aims')) ?? null : null, toc = band ? elKids(band).find((k) => hasCls(k, 'rail')) ?? null : null;
  // (both leave the opening in the hidden copy the sheets are laid in, before any sheet is shown, as the plan that held them did)
  for (const k of [aims, toc]) k?.remove();
  yield* composer(doc, host, band, n, o, aims, colophon, toc).run(units);
  const rest = o.first ? host.appendChild(Object.assign(doc.createElement('section'), { className: 'sheet' })) : null; // (page 1 alone: the rest's stand-in)
  const sheets = elKids(host);
  // (the folio: the page's number, then the talk's title, as a magazine's)
  sheets.forEach((sh, i) => {
    const f = elKids(sh).find((k) => hasCls(k, 'sheet-foot')), no = doc.createElement('b'), title = doc.createElement('span');
    no.textContent = String(i + 1);
    title.textContent = o.head ?? '';
    f?.lastElementChild?.replaceChildren(no, title);
  });
  finMark(host);
  yield;
  // (the running order's pages and the chapter review's scale: notes-end.ts)
  finishSheets(host);
  yield;
  // (final fill pass on every sheet but the last: grow plates, column bleeds and narrow figures into remaining empty space without changing pagination)
  const sided = sideFives(host, o.box); // (a widened group is judged as laid: the pictures never pick the laying)
  fillSheets(host, o.box);
  yield;
  growAll(host);
  yield;
  // (each column's foot shared out between its gaps, so the columns end level at the sheet's foot: notes-feather.ts)
  featherSheets(host);
  const sheets2 = elKids(host);
  const measured = sheets2.map((sh, i) => sheetBlank(sh, o.box, i === sheets2.length - 1, readMetric));
  o.blanks = measured.map((m, i) => sided.get(sheets2[i]!) ?? m.blank);
  o.fill = measured.at(-1)?.fill ?? 1;
  if (o.search) { // (only the recorder judges a laying by its blank rectangles)
    o.holes = sheets2.map((sh, i) => sheetHoles(sh, HOLE_MM, i === sheets2.length - 1) ?? []);
    o.small = shrunk(figWidths(host), o.search.base);
  }
  // (the app's own laying, asked for the sizes its figures print at)
  if (o.figs === null) { o.figs = figWidths(host); o.holes = sheets2.map((sh, i) => sheetHoles(sh, HOLE_MM, i === sheets2.length - 1) ?? []); }
  for (const x of [rest, probe]) x?.remove();
  return host;
}

/**
 * Post-layout final fill pass across every non-last sheet in `host`: measures empty area on each finished sheet and grows plates, column figures (into outer bleed), and narrow figures into the
 * remaining room without ever changing pagination or adding a page. Runs before `growAll` so labels are placed at final grown sizes and bleed cuts.
 */
export function fillSheets(host: HTMLElement, box: Box): void {
  const page = roomOf(box), colW = colOf(page.w);
  const px = (e: HTMLElement, k: 'offsetHeight' | 'clientHeight' | 'clientWidth'): number => readMetric(e, k);
  const hOf = (e: HTMLElement): number => pxMm(readMetric(e, 'offsetHeight'));
  const held1 = (c: HTMLElement): number => elKids(c).reduce((a, k) => a + hOf(k), 0);
  const overCol = (c: HTMLElement): boolean => readMetric(c, 'scrollHeight') > readMetric(c, 'clientHeight') + 0.5;
  const sheetOver = (sh: HTMLElement): boolean => elKids(sh).filter((k) => hasCls(k, 'cols')).some((r) => elKids(r).some(overCol))
    || readMetric(sh, 'scrollHeight') > readMetric(sh, 'clientHeight') + 0.5;
  const findSvg = (e: HTMLElement): HTMLElement | null => (e.tagName.toLowerCase() === 'svg' ? e : elKids(e).map(findSvg).find(Boolean) ?? null);
  const hasCase = (e: HTMLElement): boolean => hasCls(e, 'case') || elKids(e).some(hasCase);
  const walkFigs = (e: HTMLElement): HTMLElement[] => (e.tagName.toLowerCase() === 'figure' && hasCls(e, 'fig') && !hasCls(e, 'group') ? [e] : elKids(e).flatMap(walkFigs));

  const tallAlts = (svg: HTMLElement): string[] => {
    try { const a = JSON.parse(svg.getAttribute('data-tall') ?? '[]') as unknown; return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
  };
  const picsIn = (e: HTMLElement): HTMLElement[] => (e.tagName.toLowerCase() === 'figure' && hasCls(e, 'pic') && !hasCls(e, 'wide') ? [e] : elKids(e).flatMap(picsIn));
  const textsIn = (e: HTMLElement): HTMLElement[] => (hasCls(e, 'plate-text') ? [e] : elKids(e).flatMap(textsIn));
  /** A chart drawn taller (`data-tall`) in a column or beside a plate's words takes the blank under it, the sheet and its foot kept (docs/decisions.md, 17 Dec). */
  const growTallPics = (sh: HTMLElement): boolean => {
    let grew = false;
    const foot = elKids(sh).find((k) => hasCls(k, 'sheet-foot')), ft0 = foot ? readMetric(foot, 'offsetTop') : 0;
    const areas: { at: HTMLElement; whole: () => boolean }[] = [];
    for (const b of elKids(sh)) {
      if (hasCls(b, 'cols')) for (const c of elKids(b)) areas.push({ at: c, whole: () => !overCol(c) });
      else if (hasCls(b, 'plate-band')) for (const t of textsIn(b)) {
        const body = t.parentElement, h0 = body ? hOf(body) : 0;
        if (body) areas.push({ at: t, whole: () => hOf(body) <= h0 + 0.5 });
      }
    }
    for (const { at, whole } of areas) {
      for (const f of picsIn(at).reverse()) {
        const now = findSvg(f), alts = now ? tallAlts(now) : [];
        if (!now || !alts.length) continue;
        const h0 = hOf(f);
        for (let k = alts.length - 1; k >= 0; k--) {
          const tmp = f.ownerDocument.createElement('div');
          tmp.innerHTML = alts[k]!;
          const next = tmp.firstElementChild;
          if (!next) continue;
          now.replaceWith(next);
          if (hOf(f) > h0 + 1 && whole() && !sheetOver(sh) && (!foot || readMetric(foot, 'offsetTop') <= ft0 + 0.5)) { grew = true; break; }
          next.replaceWith(now);
        }
      }
    }
    return grew;
  };

  for (const sh of elKids(host).slice(0, -1)) {
    centreLoneIn(sh, colW, () => sheetOver(sh));
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      // 1. Grow plate bands into page foot, tightened slack columns, or beside-plate blank space.
      const platesOn = elKids(sh).filter((b) => hasCls(b, 'plate-band'));
      if (platesOn.length) {
        const tightened: { r: HTMLElement; was: string }[] = [];
        for (const r of elKids(sh).filter((k) => hasCls(k, 'cols'))) {
          const rh = pxMm(readMetric(r, 'clientHeight')), maxH = Math.max(0, ...elKids(r).map(held1));
          if (rh - maxH > 2) { tightened.push({ r, was: r.style.height }); r.style.height = `${(maxH + 0.8).toFixed(2)}mm`; }
        }
        let plateGrew = false;
        for (const b of platesOn) {
          const plate = elKids(b).find((k) => hasCls(k, 'plate')), body = plate ? elKids(plate).find((k) => hasCls(k, 'plate-body')) : undefined;
          const fig = body ? elKids(body).find((k) => hasCls(k, 'fig')) : undefined, text = body ? elKids(body).find((k) => hasCls(k, 'plate-text')) : undefined;
          if (!plate || !body || !fig) continue;
          const fw = parseFloat(body.style.getPropertyValue('--fw')) || 0, fh = parseFloat(body.style.getPropertyValue('--fh')) || 0;
          if (!(fw > 0) || !(fh > 0)) continue;
          const bleed = Number(body.getAttribute('data-bleed')) || 0, isGroup = hasCls(fig, 'group');
          let ar = 0;
          if (isGroup) ar = Number(fig.getAttribute('data-aspect')) || 1.5;
          else {
            const vb = (findSvg(fig)?.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
            if (vb.length === 4 && vb[2]! > 0 && vb[3]! > 0) ar = vb[2]! / vb[3]!;
          }
          if (!(ar > 0)) continue;
          const capH = Math.max(0, fh - fw / ar);
          const wordsEls = text ? elKids(text).filter((k) => !hasCls(k, 'plate-sp')) : [];
          const cur = sheetBlank(sh, box, false, px, false);
          if (!wordsEls.length) {
            // (a figure with no words beside it may spread past the type area only over strips it leaves free of its drawing, at most BLEED_MAX_MM each side, so nothing it draws reaches
            // the paper's edge: a bled plate keeps the bleed it was given, a plate at the centre may bleed at both sides by what both of its sides leave free (17 Dec, kind B, his Safari PDFs))
            const sv = isGroup ? undefined : findSvg(fig) ?? undefined;
            const bothRoom = (w: number): number => Math.min(bleedRoom(freeEdge(sv, 'l'), w), bleedRoom(freeEdge(sv, 'r'), w));
            const symCap = isGroup ? page.w : bleed ? page.w + bleed : page.w + 2 * BLEED_MAX_MM;
            const targetW = Math.min(symCap, Math.max(fw, (fh + cur.foot - capH) * ar));
            if (targetW <= fw + 1) continue;
            const wasFw = body.style.getPropertyValue('--fw'), wasFh = body.style.getPropertyValue('--fh'), wasFx = body.style.getPropertyValue('--fx');
            const wasBls = body.style.getPropertyValue('--bl-s'), wasBoth = body.getAttribute('data-bleed-both');
            let hit = false;
            for (let w = targetW; w > fw + 1; w -= GROW_MM) {
              const newFh = w / ar + capH;
              body.style.setProperty('--fw', `${w.toFixed(2)}mm`);
              body.style.setProperty('--fh', `${newFh.toFixed(2)}mm`);
              if (w > page.w + 0.5 && !bleed && (w - page.w) / 2 > bothRoom(w) + 1e-6) continue;
              if (w > page.w + 0.5 && !bleed) {
                const bls = (w - page.w) / 2;
                body.style.setProperty('--bl-s', `${bls.toFixed(2)}mm`);
                body.setAttribute('data-bleed-both', bls.toFixed(2));
              } else {
                body.style.removeProperty('--bl-s');
                body.removeAttribute('data-bleed-both');
                if (hasCls(plate, 'at-c')) body.style.setProperty('--fx', `${Math.max(0, (page.w - w) / 2).toFixed(2)}mm`);
              }
              const realH = hOf(fig);
              if (realH > newFh + 0.3) body.style.setProperty('--fh', `${(realH + 0.2).toFixed(2)}mm`);
              const fhNow = parseFloat(body.style.getPropertyValue('--fh')) || newFh;
              if (!sheetOver(sh) && sheetBlank(sh, box, false, px, false).fill <= 1 + 0.5 / page.h && hOf(fig) <= fhNow + 0.5) { hit = true; break; }
            }
            if (hit) { plateGrew = true; changed = true; }
            else {
              body.style.setProperty('--fw', wasFw);
              body.style.setProperty('--fh', wasFh);
              if (wasFx) body.style.setProperty('--fx', wasFx);
              if (wasBls) body.style.setProperty('--bl-s', wasBls); else body.style.removeProperty('--bl-s');
              if (wasBoth != null) body.setAttribute('data-bleed-both', wasBoth); else body.removeAttribute('data-bleed-both');
            }
          } else if (text && !hasCase(text) && (cur.foot > 2 || (cur.why['beside a plate'] ?? 0) > 0.02)) {
            const maxW = Math.min(SIDE_W_SHARE * page.w + bleed, page.w + bleed - 52);
            if (maxW <= fw + 1) continue;
            const sps = elKids(text).filter((k) => hasCls(k, 'plate-sp'));
            const origSp = sps.map((sp) => {
              const w0 = Number(sp.getAttribute('data-w')) || 0;
              const swNum = parseFloat(sp.style.width) || 0;
              return { sp, w: w0, h: Number(sp.getAttribute('data-h')) || 0, sw: sp.style.width, sh: sp.style.height, dcExtra: Math.max(0, swNum - w0) };
            });
            const wasFw = body.style.getPropertyValue('--fw'), wasFh = body.style.getPropertyValue('--fh');
            const wasDcX = body.style.getPropertyValue('--dc-x');
            let hit = false;
            for (let w = maxW; w > fw + 1; w -= GROW_MM) {
              const sc = w / fw, newFh = w / ar + capH;
              body.style.setProperty('--fw', `${w.toFixed(2)}mm`);
              body.style.setProperty('--fh', `${newFh.toFixed(2)}mm`);
              let firstNw: number | null = null;
              for (const o0 of origSp) {
                const nw = Math.max(0, (o0.w + bleed) * sc - bleed), nh = o0.h * sc;
                if (firstNw === null && o0.dcExtra > 0) firstNw = nw;
                o0.sp.setAttribute('data-w', nw.toFixed(2));
                o0.sp.setAttribute('data-h', nh.toFixed(2));
                o0.sp.style.width = `${(nw + o0.dcExtra).toFixed(2)}mm`;
                o0.sp.style.height = `${nh.toFixed(2)}mm`;
              }
              if (wasDcX && firstNw !== null) body.style.setProperty('--dc-x', `${firstNw.toFixed(2)}mm`);
              const realH = hOf(fig);
              if (realH > newFh + 0.3) body.style.setProperty('--fh', `${(realH + 0.2).toFixed(2)}mm`);
              const fhNow = parseFloat(body.style.getPropertyValue('--fh')) || newFh;
              const next = sheetBlank(sh, box, false, px, false);
              if (!sheetOver(sh) && next.fill <= 1 + 0.5 / page.h && hOf(body) <= fhNow + 0.5 && hOf(fig) <= fhNow + 0.5 && next.blank < cur.blank - 0.002) { hit = true; break; }
            }
            if (hit) { plateGrew = true; changed = true; }
            else {
              body.style.setProperty('--fw', wasFw);
              body.style.setProperty('--fh', wasFh);
              if (wasDcX) body.style.setProperty('--dc-x', wasDcX);
              for (const o0 of origSp) {
                o0.sp.setAttribute('data-w', o0.w.toFixed(2));
                o0.sp.setAttribute('data-h', o0.h.toFixed(2));
                o0.sp.style.width = o0.sw;
                o0.sp.style.height = o0.sh;
              }
            }
          }
        }
        if (!plateGrew) for (const t0 of tightened) t0.r.style.height = t0.was;
      }
      // 2. Grow narrow column figures back and bleed outer-column figures into the margin.
      let colGrew = false;
      const lastR = elKids(sh).filter((k) => hasCls(k, 'cols')).at(-1);
      const locked = lastR && lastR.style.height && sheetBlank(sh, box, false, px, false).foot > 2 ? lastR.style.height : '';
      if (locked && lastR) lastR.style.height = '';
      growNarrowIn(sh, colW, () => { colGrew = true; });
      for (const r of elKids(sh).filter((k) => hasCls(k, 'cols'))) {
        const cs = elKids(r);
        cs.forEach((c, ci) => {
          if (ci > 0 && ci < cs.length - 1) return;
          const side: 'l' | 'r' = ci === 0 ? 'l' : 'r';
          if (pxMm(readMetric(r, 'clientHeight')) - held1(c) <= 2) return;
          for (const f of walkFigs(c).reverse()) {
            if (f.getAttribute('data-bleed-side')) continue;
            const maxBl = Math.min(COLUMN_BLEED_MM, bleedOf(freeEdge(findSvg(f) ?? undefined, side), colW));
            if (!(maxBl >= 2)) continue;
            const prev = { bl: f.style.getPropertyValue('--bl'), attr: f.getAttribute('data-bleed'), side: f.getAttribute('data-bleed-side') };
            let hit = 0;
            for (let bl = maxBl; bl >= 2; bl -= GROW_MM) {
              f.style.setProperty('--bl', `${bl.toFixed(2)}mm`);
              f.setAttribute('data-bleed', bl.toFixed(2));
              f.setAttribute('data-bleed-side', side);
              if (!overCol(c) && !sheetOver(sh) && sheetBlank(sh, box, false, px, false).fill <= 1 + 0.5 / page.h) { hit = bl; break; }
            }
            if (hit > 0) colGrew = true;
            else {
              if (prev.bl) f.style.setProperty('--bl', prev.bl); else f.style.removeProperty('--bl');
              if (prev.attr != null) f.setAttribute('data-bleed', prev.attr); else f.removeAttribute('data-bleed');
              if (prev.side != null) f.setAttribute('data-bleed-side', prev.side); else f.removeAttribute('data-bleed-side');
            }
          }
        });
      }
      if (growTallPics(sh)) colGrew = true;
      if (colGrew) changed = true;
      else if (locked && lastR) lastR.style.height = locked;
      if (!changed) break;
    }
    plateAloneIn(sh, () => sheetOver(sh));
  }
}

/** A sheet that holds one plate and no words, its figure already as large as the measure allows, stands in the middle of the type area, not over a blank foot (decisions.md). */
export function plateAloneIn(sheet: HTMLElement, over: () => boolean): void {
  const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[], has = (e: Element, c: string): boolean => (e.getAttribute('class') ?? '').split(' ').includes(c);
  const body = kids(sheet).filter((k) => !has(k, 'sheet-head') && !has(k, 'sheet-foot') && !(has(k, 'cols') && kids(k).every((c) => !c.children.length)));
  const b = body[0];
  if (body.length !== 1 || !b || !has(b, 'plate-band') || has(b, 'at-foot')) return;
  const deep = (e: HTMLElement): HTMLElement[] => [e, ...kids(e).flatMap(deep)];
  if (deep(b).some((e) => has(e, 'plate-text') && kids(e).some((k) => !has(k, 'plate-sp')))) return;
  const head = kids(sheet).find((k) => has(k, 'sheet-head')), foot = kids(sheet).find((k) => has(k, 'sheet-foot')), fig = deep(b).find((e) => e.tagName.toLowerCase() === 'figure');
  const pb = fig?.parentElement;
  if (!head || !foot || !fig || !pb) return;
  const top = (e: HTMLElement): number => readPlace(e).top, inkTop = top(pb) + top(fig), inkEnd = inkTop + readMetric(fig, 'offsetHeight');
  const shift = (top(foot) - inkEnd - (inkTop - top(head) - readMetric(head, 'offsetHeight'))) / 2;
  if (!(shift > 2)) return;
  b.style.setProperty('margin-top', `${pxMm(shift).toFixed(2)}mm`);
  if (over()) b.style.removeProperty('margin-top'); else sheet.classList.add('plate-page');
}

/** The article's last paragraph of background ends with the end mark (marks: its shell `data-fin`; a journal closes a feature with a small square): the last such paragraph laid. */
function finMark(root: HTMLElement): void {
  let last: HTMLElement | null = null;
  const walk = (e: HTMLElement, fin: boolean, say: boolean): void => {
    for (const k of elKids(e)) {
      const f = fin || k.getAttribute('data-fin') != null, s = say || hasCls(k, 'say');
      if (f && s && k.tagName.toLowerCase() === 'p') last = k;
      walk(k, f, s);
    }
  };
  walk(root, false, false);
  if (last) (last as HTMLElement).className = `${(last as HTMLElement).className} fin`.trim();
}

/** How far a plate's figure lets a name reach, mm from the figure's left, down its height: the floats its words start beside (notes-wrap.ts plateEls), less a millimetre of air. */
function wordsEdge(body: HTMLElement): { top: number; h: number; w: number; r: boolean }[] {
  const text = elKids(body).find((k) => hasCls(k, 'plate-text')), bleed = Number(body.getAttribute('data-bleed')) || 0;
  let at = 0;
  return (text ? elKids(text).filter((k) => hasCls(k, 'plate-sp')) : []).map((sp) => {
    const h = Number(sp.getAttribute('data-h')) || 0, top = at;
    at += h;
    // (a name keeps AIR_MM from the words, as the drawing does: it never reaches past the outline the words are laid against)
    return { top, h, w: Number(sp.getAttribute('data-w')) + bleed - AIR_MM, r: hasCls(sp, 'r') };
  });
}
/** The words of the sheet a figure prints on, without any figure's own names: a name they mention is never left off the figure (figures/names-dom.ts unfit). */
function pageWords(fig: Element, seen: Map<Element, string>): string {
  let sheet: Element | null = fig;
  while (sheet && !hasCls(sheet, 'sheet')) sheet = sheet.parentElement;
  if (!sheet) return '';
  const had = seen.get(sheet);
  if (had != null) return had;
  let said = sheet.textContent ?? '';
  const strip = (e: Element): void => {
    if (e.tagName.toLowerCase() !== 'svg') { elKids(e).forEach(strip); return; }
    const t = e.textContent ?? '';
    if (t) said = said.replace(t, ' ');
  };
  strip(sheet);
  seen.set(sheet, said);
  return said;
}
/** How far a figure runs past the type area, mm, at the side it bleeds: a plate's (plateEls `data-bleed` on its body: a plate at the right bleeds right, any other left), or any figure that
 *  says it itself (`data-bleed` mm and `data-bleed-side` l or r on its `figure.fig`: a column figure grown past its outer column into the margin, COLUMN_BLEED_MM). None otherwise. */
export function bledCut(el: Element | null | undefined): Cut {
  if (!el) return NO_CUT;
  const own = el.getAttribute('data-bleed-side');
  if (own === 'l' || own === 'r') {
    const b = Number(el.getAttribute('data-bleed')) || 0;
    return b > 0 ? (own === 'r' ? { l: 0, r: b } : { l: b, r: 0 }) : NO_CUT;
  }
  const both = hasCls(el, 'plate-body') ? Number(el.getAttribute('data-bleed-both')) || 0 : 0;
  if (both > 0) return { l: both, r: both };
  const bl = hasCls(el, 'plate-body') ? Number(el.getAttribute('data-bleed')) || 0 : 0;
  if (!(bl > 0)) return NO_CUT;
  return el.parentElement && hasCls(el.parentElement, 'at-r') ? { l: 0, r: bl } : { l: bl, r: 0 };
}
/** Every figure's names grown toward a print size now that its printed width is known (grow.ts; the outside reviews, 13 Dec: names printed at 2.5 to 3.9 pt). Beside a plate's words a name
 *  never reaches past where the words start: the figure's right on a plate at the left, its left on one at the right. */
export function growAll(root: HTMLElement, seen = new Map<Element, string>()): void {
  for (const k of elKids(root)) {
    if (!hasCls(k, 'fig-pic')) { growAll(k, seen); continue; }
    const svg = elKids(k)[0], figMm = pxMm(readMetric(k, 'clientWidth'));
    const body = k.parentElement?.parentElement, edge = body && hasCls(body, 'plate-body') ? wordsEdge(body) : [];
    const beside = (y0: number, y1: number): { w: number; r: boolean }[] => edge.filter((e) => e.top < y1 && e.top + e.h > y0);
    // (a figure that says its own bleed (a column figure grown past its column) is read before its plate's)
    const cut = k.parentElement?.getAttribute('data-bleed-side') ? bledCut(k.parentElement) : bledCut(body);
    if (svg) {
      layNames(svg, figMm, (y0, y1) => Math.min(figMm, ...beside(y0, y1).filter((e) => !e.r).map((e) => e.w)),
        (y0, y1) => Math.max(0, ...beside(y0, y1).filter((e) => e.r).map((e) => figMm - e.w)), pageWords(k, seen), PRINT_STAY, cut);
    }
  }
}

/** Each chart set to what it draws (the approved samples, 14 Dec: no empty band under a chart): its box cut to its drawing, read once while the notes stand laid out as one page, before
 *  they are measured into sheets. A box that already fits is left as it is; where the drawing cannot be read (no layout), nothing changes. */
function trimCharts(root: HTMLElement): void {
  for (const k of elKids(root)) {
    if (k.tagName.toLowerCase() !== 'svg') { trimCharts(k); continue; }
    // (an arrow of a table's cell or legend (notes-table.ts ARROW_PATH) is no chart: its box is its drawing, and cut with air round it it printed at 0.7 of its size)
    if (!k.closest('figure.pic') || k.closest('table') || k.classList.contains('ar')) continue;
    const vb = (k.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number), read = (k as Element & { getBBox?: () => { x: number; y: number; width: number; height: number } }).getBBox;
    if (vb.length !== 4 || vb.some((v) => !Number.isFinite(v)) || !read) continue;
    const bb = read.call(k);
    if (!(bb.height > 0)) continue;
    // (the box is rounded: drawing that reaches an edge is given CHART_PAD of air there, so the corner radius never cuts it; the bottom keeps TRIM_AIR or the pad, the more)
    const x0 = Math.min(vb[0]!, bb.x - CHART_PAD), x1 = Math.max(vb[0]! + vb[2]!, bb.x + bb.width + CHART_PAD);
    const top = Math.min(vb[1]!, bb.y - CHART_PAD), bottom = Math.max(bb.y + bb.height + Math.max(TRIM_AIR, CHART_PAD), top + 10);
    const same = x0 >= vb[0]! - 0.5 && x1 <= vb[0]! + vb[2]! + 0.5 && top >= vb[1]! - 0.5 && bottom >= vb[1]! + vb[3]! - 0.5;
    if (same) continue;
    const w = x1 - x0, h = bottom - top;
    k.setAttribute('viewBox', `${x0.toFixed(2)} ${top.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
    k.style.setProperty('aspect-ratio', `${w.toFixed(2)} / ${h.toFixed(2)}`);
    k.removeAttribute('height');
  }
}
/** Every lone figure under `root` cut to what it draws and names (notes-wrap.ts trimEmpty), once, before the sheets are laid: the plate path cut its figure when it read it (storyOf, figureOf),
 *  so a figure that printed in a column, or in a piece of a block that goes on, kept the stage's empty bands (HVPG Fig 4 on Letter: 13 mm of paper above and below the lobule, 15 Dec).
 *  The panels of a group are cut together where the group is made (figures/group-crop.ts) and are left as they are. */
export function trimFigures(root: Element): void {
  for (const k of elKids(root)) {
    if (!hasCls(k, 'fig-pic')) { trimFigures(k); continue; }
    const svg = elKids(k)[0];
    if (!hasCls(k, 'gp') && svg && svg.tagName.toLowerCase() === 'svg') trimEmpty(svg);
  }
}
/** The air a drawing that reaches a chart's edge keeps there, in the chart's units: more than a 2.6 mm corner radius cuts from a square corner (about 3.7 of 420 units at a column). */
const CHART_PAD = 4;
/** The air a trimmed chart keeps under its drawing, in its own units. */
const TRIM_AIR = 2;

/** The opening's title takes the size class its sheet's measure gives it (notes-title.ts): the same rule on every paper. */
export function setTitleStep(full: HTMLElement, box: Box): void {
  const cover = full.querySelector<HTMLElement>('.cover'), h1 = cover?.querySelector('h1');
  if (!cover || !h1) return;
  const cls = titleStep(h1.textContent ?? '', roomOf(box).w).trim();
  for (const c of ['long', 'longer']) cover.classList.toggle(c, c === cls);
}

/** Lays the full notes out as sheets of two columns, in place: `full` keeps its id and classes and gains `paged` and the sheets' box; its flowing contents move into the
 *  sheets. Returns the number of sheets. */
export function paginate(doc: Document, full: HTMLElement, o: SheetsOf): number {
  const steps = paginateSteps(doc, full, o);
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
}
/** The same, in turns: `rest` is awaited at each place the work can stop (between two units of a sheet, between the phases after them; a caller that wants a rest only once a turn is spent
 *  passes `() => turn.due() ? turn.rest() : undefined`), so a page that is drawing and taking taps is
 *  never held for the whole laying, which was one task of 43 s on Lobule (15 Dec: the app froze while the notes PDF was prepared). `rest` is a task of its own (clock/slice.ts). */
export async function paginateIn(doc: Document, full: HTMLElement, o: SheetsOf, rest: () => Promise<void> | void): Promise<number> {
  const steps = paginateSteps(doc, full, o);
  let r = steps.next();
  while (!r.done) { await rest(); r = steps.next(); }
  return r.value;
}
function* paginateSteps(doc: Document, full: HTMLElement, o: SheetsOf): Generator<void, number> {
  // (the pictures' bytes stand aside while the sheets are laid, notes-hold.ts, and come back into the sheets)
  const putBack = holdPictures(full);
  try { return yield* paginateHeld(doc, full, o); } finally { putBack(full); }
}
/** The pictures of an instrument monitor (a caption on the drawing) that carry a taller drawing of themselves (notes-charts.ts `data-tall`). */
const tallMonitors = (e: HTMLElement): HTMLElement[] => elKids(e).flatMap((k) => {
  if (k.tagName.toLowerCase() !== 'svg') return tallMonitors(k);
  return k.getAttribute('data-caption') && k.getAttribute('data-tall') ? [k] : [];
});
/** The blank a page may hold before the repair lays the talk again (the gate's PAGE_BLANK_MAX, tests/budgets.json), the lays a repair may spend, the versions of a sheet it tries in place of the
 *  kept one, and how many sheets back from a page over the limit it looks. A talk with no page over the limit is laid once, as before. */
export const BLANK_AIM = 0.12, REPAIR_LAYS = 20, REPAIR_ALTS = 10, REPAIR_BACK = 4;
/** What is left to lay after a sheet, as a key: two versions of a sheet with the same key lay every sheet after it alike. */
const leftOf = (rest: readonly Unit[]): string => `${rest.length}:${rest[0] ? (WHOLE.get(rest[0]) ?? wordsIn(rest[0].el)) : 0}`;
const wordsIn = (e: HTMLElement): number => (e.textContent?.length ?? 0) - drawnText(e);
/** A block still to be set as a plate is its section, which a trial laying empties of the pieces it places: its words are counted as it came, or the sheet's key follows what was tried. */
const WHOLE = new WeakMap<Unit, number>();
/** The letters inside an element's pictures. They are left out of the key: a device that names one structure more or fewer on a figure still has the talk its record was made of. */
const drawnText = (e: HTMLElement): number => (e.tagName.toLowerCase() === 'svg' ? e.textContent?.length ?? 0 : elKids(e).reduce((a, k) => a + drawnText(k), 0));
/** The ways a talk still over the limit is laid again, in turn: a key line may stand two lines under its heading, and the sheet judge's noise (a version scoring that much worse may stand). */
const LAY_VARIANTS: readonly Pick<LayRule, 'leadHere' | 'wide' | 'wait'>[] = [{ leadHere: LEAD_HERE_MIN }, { wide: true }, { wide: true, leadHere: LEAD_HERE_MIN }, { wait: true }];
/** The pages but the last that are over BLANK_AIM, by index. */
const overOf = (blanks: readonly number[]): number[] => blanks.slice(0, -1).flatMap((b, i) => (b > BLANK_AIM ? [i] : []));
/** Whether one laying stands in place of another: it costs less (fewer pages over the limit, sheets and excess), or as much with a lower sheet score. */
const beats = (x: number, y: number, aScore: number, bScore: number): boolean => x < y - 1e-9 || (x === y && aScore < bScore - 1e-6);
/** What a whole laying costs the repair (lower is better): the pages over the limit, then the sheets, then how far over they are. */
const layCost = (blanks: readonly number[], fill: number): number =>
  overOf(blanks).length * 100 + Math.max(0, STUB_AIM - fill) * 20 + blanks.length + overOf(blanks).reduce((a, i) => a + blanks[i]! - BLANK_AIM, 0);
/** The share of its page the last sheet should hold (tests/notes-journal-rules.ts LAST_FILL): a laying that ends on less is dearer by the shortfall, among layings with as many pages over. */
export const STUB_AIM = 0.5;
function* paginateHeld(doc: Document, full: HTMLElement, o: SheetsOf): Generator<void, number> {
  // (the notes as they came, for the recorder to lay as the app would)
  const pristine = o.search ? full.cloneNode(true) as HTMLElement : null;
  trimCharts(full);
  yield;
  // (crowded edge names stand in a column beside their figure before the words are laid against its outline: figures/names-dom.ts)
  columnAll(full, PRINT_STAY);
  // (every figure cut to its drawing and names before anything is laid, wherever it will print: trimFigures)
  trimFigures(full);
  yield;
  // (a copy of the notes as they stand, for laying them again: laying moves the pieces into the sheets)
  const twin = full.cloneNode(true) as HTMLElement, master = full.cloneNode(true) as HTMLElement;
  // (a monitor's tracing drawn taller (data-tall) moves a blank down the talk like any chart: the talk is also laid with the monitors at their size and the better one stands)
  const flat = tallMonitors(twin).length ? twin.cloneNode(true) as HTMLElement : null;
  if (flat) for (const m of tallMonitors(flat)) m.removeAttribute('data-tall');
  const { band, units, colophon } = unitsOf(full);
  setTitleStep(full, o.box);
  // (a record is of real pages: the node model, which has no layout, never takes one)
  const search = o.search, asked = o.recipe === undefined ? recipeOf(full.getAttribute('data-talk')) : o.recipe;
  const recipe = search || typeof full.getBoundingClientRect !== 'function' ? undefined : asked;
  if (o.first) {
    const page = yield* lay(doc, full, band, units, 2, { ...o, rule: { twoLine: true, ...asked?.rule, fired: 0, score: 0 }, replay: asked ? [asked.sheets[0]![1]] : [] }, colophon);
    return stand(full, page, o);
  }
  if (recipe) {
    const kept = yield* layRecipe(doc, master.cloneNode(true) as HTMLElement, o, recipe);
    // (a sheet the record does not know was searched where it stood (Safari breaks a line apart, a word was changed): the laying stands while its pages are as full as the record's, else the talk is
    // laid as before, unless the time for that is gone, and a slow phone keeps this laying)
    const asFull = overOf(kept.of.blanks ?? []).length <= (recipe.over ?? -1);
    if (!kept.of.missed || asFull || (o.watch?.spare && !o.watch.spare())) {
      if (o.chosen) Object.assign(o.chosen, { of: kept.of, flat: recipe.flat });
      return stand(full, kept.host, o);
    }
  }
  // (the recorder's search starts beside the app's own laying: a layout to beat, and the figure sizes it is held to)
  const app = search ? yield* ownLaying(doc, pristine!, master, o) : undefined;
  if (search && app) search.base = app.of.figs!;
  const memo: Memo | undefined = search ? new Map() : undefined;
  const rule: LayRule = { twoLine: true, fired: 0, score: 0 };
  const o1: SheetsOf = { ...o, rule, memo };
  let lays = 0;
  // (each laying after the first only makes the pages fuller: it runs while the watcher can spare the time, LayWatch)
  const more = (): boolean => { if (!search && o.watch?.spare && !o.watch.spare()) return false; o.watch?.laying?.(++lays, 'better'); return true; };
  // (the recorder's own search judges a laying by its blank rectangles; the app's by the share of each page left blank)
  const costOf = (x: SheetsOf): number => (search ? search.cost(x) : layCost(x.blanks ?? [], x.fill ?? 1));
  const spotsIn = (x: SheetsOf): number[] => (search ? search.spots(x) : overOf(x.blanks ?? []));
  // (a memo answers for one way of laying: each way the talk is laid has its own)
  const own = (): Memo | undefined => (search ? new Map() : undefined);
  o.watch?.laying?.(0, 'first');
  let host = yield* lay(doc, full, band, units, 2, o1, colophon), used = rule, won = o1, plain = false;
  // (where the two-line rule decided a break, the talk is laid again with the old three lines and the better layout stands: fewer sheets, then the lower score. A tiny change in one sheet
  // moves its blank down the talk, so which rule serves a talk is judged on the whole talk (Hvpg and Variceal bleed, 18 Dec))
  if (rule.fired > 0 && more()) {
    const again = unitsOf(twin), old: LayRule = { twoLine: false, fired: 0, score: 0, noise: 0.002 }, o2: SheetsOf = { ...o, rule: old, memo: own() };
    setTitleStep(twin, o.box);
    const host2 = yield* lay(doc, twin, again.band, again.units, 2, o2, again.colophon);
    if (beats(costOf(o2), costOf(won), old.score, rule.score)) { host = host2; used = old; won = o2; }
  }
  if (flat && more()) {
    const again = unitsOf(flat), plainRule: LayRule = { twoLine: used.twoLine, fired: 0, score: 0, noise: used.noise }, o3: SheetsOf = { ...o, rule: plainRule, memo: own() };
    setTitleStep(flat, o.box);
    const host3 = yield* lay(doc, flat, again.band, again.units, 2, o3, again.colophon);
    if (beats(costOf(o3), costOf(won), plainRule.score, used.score)) { host = host3; used = plainRule; won = o3; plain = true; }
  }
  // (a page still over the blank limit: the talk is laid again with a key line two lines under its heading at a column's foot instead of three, and with the sheet judge taking a version that scores
  // a little worse where that leaves a page fuller (its noise); the better laying stands, if it has fewer pages over the limit. Words that did not wait can end the talk on a stub: waiting stands there if it ends none)
  for (const v of LAY_VARIANTS) {
    if (!(v.wait ? (won.fill ?? 1) < STUB_AIM : spotsIn(won).length) || !more()) continue;
    const src = master.cloneNode(true) as HTMLElement;
    if (plain) for (const m of tallMonitors(src)) m.removeAttribute('data-tall');
    const again = unitsOf(src), o5: SheetsOf = { ...o, rule: { ...used, fired: 0, score: 0, ...v }, memo: own() }, r = o5.rule!;
    setTitleStep(src, o.box);
    const h5 = yield* lay(doc, src, again.band, again.units, 2, o5, again.colophon);
    if (costOf(o5) < costOf(won) - 1e-9 || (v.wait && (o5.fill ?? 1) >= STUB_AIM)) { host = h5; used = r; won = o5; }
  }
  // (and then the talk is laid again with another version of a sheet at or just before it, the pages after it searched anew, and a whole laying that leaves fewer
  // pages over stands. The sheet judge is greedy, a version that fills its own sheet can leave the next one a hole it cannot fill: only the whole talk can say)
  type Laying = { host: HTMLElement | null; of: SheetsOf; done?: boolean };
  // (the recorder's many layings keep their record, not their pages: it replays the best ones, and a tab holds only so many)
  const states: Laying[] = [{ host: search ? null : host, of: won }];
  const sigOf = (x: SheetsOf): string => `${(x.blanks ?? []).join()}:${(x.fill ?? 1).toFixed(2)}:${search ? JSON.stringify(x.holes) : ''}`;
  const seenStates = new Set<string>([sigOf(won)]), lays0 = search?.lays ?? REPAIR_LAYS, nAlts = search?.alts ?? REPAIR_ALTS, back = search?.back ?? REPAIR_BACK;
  if (app) states.push({ host: null, of: app.of });
  const again0: Memo | undefined = own();
  for (let repairs = 0; repairs < lays0; ) {
    // (the best laying not yet taken apart, its first page over the limit: each sheet from there back is laid in the versions that left another page after it)
    const cur = states.filter((x) => !x.done && spotsIn(x.of).length).sort((a, b) => costOf(a.of) - costOf(b.of))[0];
    if (!cur) break;
    cur.done = true;
    const spots = spotsIn(cur.of), tried = new Set<number>(), plan = cur.of.plan ?? [];
    for (const j of spots) for (let k = j; k >= Math.max(0, j - back) && repairs < lays0; k--) {
      // (a sheet is taken once, whichever page over the limit it stands behind)
      if (tried.has(k * 1000 + j)) continue;
      tried.add(k * 1000 + j);
      // (a version that leaves what the kept one left lays the sheets after it alike, so it is tried only on the sheet that is over, and only where its own score differs)
      const seen = new Set<string>(), kept = plan[k];
      const alts = (kept?.alts ?? []).slice().sort((a, b) => a.score - b.score).filter((a) => {
        const key = `${a.left}:${a.score.toFixed(3)}`;
        if (seen.has(key) || (a.left === kept?.left && (k < j || Math.abs(a.score - kept.score) < 1e-6))) return false;
        seen.add(key);
        return true;
      }).slice(0, nAlts);
      for (const a of alts) {
        if (repairs++ >= lays0 || !more()) break;
        const src = master.cloneNode(true) as HTMLElement;
        if (plain) for (const m of tallMonitors(src)) m.removeAttribute('data-tall');
        const again = unitsOf(src), r: LayRule = { twoLine: used.twoLine, fired: 0, score: 0, noise: used.noise, leadHere: used.leadHere };
        const o4: SheetsOf = { ...o, rule: r, replay: [...plan.slice(0, k).map((x) => x.t), a.t], memo: again0 };
        setTitleStep(src, o.box);
        const h = yield* lay(doc, src, again.band, again.units, 2, o4, again.colophon);
        const sig = sigOf(o4);
        if (!seenStates.has(sig)) { seenStates.add(sig); states.push({ host: search ? null : h, of: o4 }); }
      }
    }
  }
  if (search) return stand(full, yield* replayed(doc, master, o, search, states.map((x) => x.of), (x) => (x === app?.of ? app.flat : plain)), o);
  const best = states.reduce((a, b) => (costOf(b.of) < costOf(a.of) - 1e-9 ? b : a));
  if (o.chosen) Object.assign(o.chosen, { of: best.of, flat: plain });
  return stand(full, best.host!, o);
}

/** The recorder's pick: the cheapest of its best layings as the app will lay them, each replayed from its own record until every sheet is known (a version tried before can leave
 *  a figure's width behind, so a replay may differ from the search). */
function* replayed(doc: Document, master: HTMLElement, o: SheetsOf, search: Search, states: SheetsOf[], flatOf: (x: SheetsOf) => boolean): Generator<void, HTMLElement> {
  let best: { host: HTMLElement; cost: number } | null = null;
  for (const x of states.slice().sort((a, b) => search.cost(a) - search.cost(b)).slice(0, REPLAY_TOP)) {
    const flat = flatOf(x);
    let recipe = recipeFrom(x.rule!, flat, x.plan ?? []);
    for (let i = 0; i < 3; i++) {
      const { host, of } = yield* layRecipe(doc, master.cloneNode(true) as HTMLElement, o, recipe);
      if (of.missed) { recipe = recipeFrom(of.rule!, flat, of.plan ?? []); continue; }
      const cost = search.cost(of);
      if (!best || cost < best.cost) { best = { host, cost }; search.found = recipe; }
      break;
    }
  }
  return best!.host;
}

/** How many of the recorder's best layings are replayed. */
const REPLAY_TOP = 12;
/** A recorded laying, laid in one pass. `of.missed` counts sheets that start anywhere the record does not know (the talk's words have changed): the talk is then searched instead. */
function* layRecipe(doc: Document, src: HTMLElement, o: SheetsOf, recipe: Recipe): Generator<void, { host: HTMLElement; of: SheetsOf }> {
  if (recipe.flat) for (const m of tallMonitors(src)) m.removeAttribute('data-tall');
  const { band, units, colophon } = unitsOf(src), of: SheetsOf = { ...o, rule: { ...recipe.rule, fired: 0, score: 0 }, memo: memoOf(recipe) };
  setTitleStep(src, o.box);
  o.watch?.laying?.(0, 'first');
  const host = yield* lay(doc, src, band, units, 2, of, colophon);
  return { host, of };
}

/** The talk as the app lays it with no record, with the time the recorder gives it, then that laying again with its figures' widths and blanks read. */
function* ownLaying(doc: Document, src: HTMLElement, master: HTMLElement, o: SheetsOf): Generator<void, { of: SheetsOf; flat: boolean }> {
  const chosen: NonNullable<SheetsOf['chosen']> = {};
  yield* paginateSteps(doc, src, { ...o, search: undefined, recipe: null, chosen, watch: o.search!.own });
  const best = chosen.of!, flat = chosen.flat!;
  const { of } = yield* layRecipe(doc, master.cloneNode(true) as HTMLElement, { ...o, search: undefined, figs: null }, recipeFrom(best.rule!, flat, best.plan ?? []));
  // (the plan of the laying itself holds the other versions of each sheet, so the search can take it apart)
  of.plan = best.plan;
  return { of, flat };
}

/** The laid sheets put into the page. */
function stand(full: HTMLElement, host: HTMLElement, o: SheetsOf): number {
  full.replaceChildren(host);
  full.classList.add('paged');
  boxVars(full, o.box);
  renumber(host);
  keysOnce(host);
  return host.children.length;
}

/** The figures numbered in the order they print: a chart that waited for the room under the next plate (tryPlate) prints after that plate's figure, so "Fig. 3" always comes before "Fig. 4".
 *  The tables are numbered the same way, in a sequence of their own: "Table 2" never stands before "Table 1". */
function renumber(host: Element): void {
  let n = 0, t = 0;
  const walk = (e: Element): void => {
    if (e.classList.contains('fk-no')) { e.textContent = `Fig. ${++n}`; return; }
    if (e.classList.contains('tk-no')) { e.textContent = `Table ${++t}`; return; }
    for (const k of [...e.children]) walk(k);
  };
  walk(host);
}

