import { GIVE_MM, HOLE_MM, LIFT_MIN_MM, RUN_ON_SHARE, SRC_LOOK, type SheetMarks, type Took, type Try, type Unit, joined, panoramaOf, stripOf, tailOf, wideOf } from './notes-lay-base.ts';
import { MIN_FIG_SHARE, type Story } from './notes-wrap.ts';
import { readMetric } from '../layout-snap.ts';
import type { LayCtx } from './notes-lay-ctx.ts';

/** The sheet part of the composer's closure (notes-pages.ts composer): installs its functions on the shared LayCtx. */
export function installSheet(ctx: LayCtx): void {
  const { aims, doc } = ctx;

  /** The block a unit is a piece of (its section), or the unit itself when it is no block's (the cover, the questions after the talk). */
  ctx.blockOf = (u: Unit): HTMLElement => u.story?.sec ?? u.from ?? u.el;
  /** Words only: nothing in the unit is a figure, a chart or a table. */
  ctx.wordsOnly = (e: HTMLElement): boolean => !ctx.carriesFig(e, 8) && e.tagName.toLowerCase() !== 'table' && ctx.kidsOf(e).every(ctx.wordsOnly);
  /** A question of the review after the talk. */
  ctx.review = (u: Unit): boolean => !!u.from && ctx.classed(u.from, 'check');
  /** Whether `u` may print ahead of `w`, a picture or a table that waits for the head of the next sheet, as a journal's words run on past a figure set overleaf (design lead rulings A and C,
   *  14 Dec pm): words only, never a figure or a table; past a group's picture, the next block's words while the part goes on; past a wide algorithm or table, any words (ten-years p12). */
  ctx.ahead = (u: Unit, w: Unit): boolean => !u.story && !u.band && !wideOf(u) && ctx.wordsOnly(u.el)
    && (!!wideOf(w) || !ctx.review(u));
  /** A picture alone on its sheet, blank round it: the words next in line that end a section already begun come up to stand over it (owner, 25 Dec). */
  ctx.wordsUp = (queue: Unit[]): void => {
    const bands = ctx.bandsOf(ctx.sheet), band = bands[0], under = ctx.region;
    if (bands.length !== 1 || !band || !band.querySelector('.plate.at-c') || ctx.regionsOf(ctx.sheet).some((r) => ctx.colsIn(r).some((c) => c.children.length))) return;
    if (!(ctx.room() >= LIFT_MIN_MM)) return;
    const tail = (u: Unit): boolean => !u.story && !u.band && !wideOf(u) && ctx.wordsOnly(u.el) && ctx.classed(u.el, 'cont') && !ctx.kidsOf(u.el).some(ctx.headish);
    const src = (u: Unit): boolean => !u.story && !u.band && u.el.matches('p.src');
    let n = 0;
    while (queue[n] && (tail(queue[n]!) || (n > 0 && src(queue[n]!)))) n++;
    if (!n) return;
    const up = queue.slice(0, n), waiting = ctx.held;
    ctx.held = [];
    ctx.drop(under);
    ctx.newRegion();
    ctx.sheet.insertBefore(ctx.region, band);
    ctx.region.classList.add('raised');
    // (a Sources line goes as a unit of its own, so it may stand in the other column from the words it follows)
    const parts = up.flatMap((u) => [{ ...u, tail: undefined }, ...tailOf(u)]);
    if (parts.every((u) => ctx.flow(u, false) === 'ok') && !ctx.sheetOver() && (ctx.balance() || ctx.balance(true)) && !ctx.sheetOver()) queue.splice(0, n);
    else {
      ctx.drop(ctx.region);
      ctx.newRegion();
    }
    ctx.held = waiting;
  };
  /** A block's heading top (its small line, title and key line, then its figure or group) that runs ahead of a waiting picture: its heading here, its figure waiting behind the picture,
   *  so figures still print in their order. Null when the top is not that, or no words of its block follow it to stand under the heading. */
  ctx.headAhead = (u: Unit, next: Unit | undefined, w: Unit): { head: Unit; fig: Unit } | null => {
    const ks = ctx.kidsOf(u.el);
    if (!next) return null;
    // (what waits is the top's figure, or what is on screen when it holds a table, with anything after it (core 12 review, 17 Dec, kind C: carvedilol p5, 170 mm blank beside the
    // ascites group because block 7's top ended on its lab table, so its heading could not run ahead and the sheet ended): the table follows right after the picture (ruling 14 Dec pm))
    const at = ks.findIndex((k) => !ctx.wordsOnly(k)), f = ks[at];
    if (u.story || !u.el.matches('div.top') || at < 1 || !f || f.matches('figure.pic.wide')) return null;
    if (!(f.matches('figure.fig') || f.matches('figure.pic') || (f.matches('div.screen') && !!f.querySelector('table')))) return null;
    if (ks.slice(at).some((k) => k.matches('figure.pic.wide') || (!k.matches('figure.fig') && !k.matches('figure.pic') && !k.matches('div.screen')))) return null;
    // (its heading parts, then what is on screen when that is words alone (a case): the case runs ahead under its heading too, the figure after it waits (15 Dec, text never waits)) (and any words
    // of the top between them, an equation among them (hvpg 12, 15 Dec: "PPG = P portal vein − P IVC" under the key line kept the ... (full text: docs/notes-lay-comments.md)
    const lead = ks.slice(0, at);
    if (!ctx.headish(lead[0]!)) return null;
    if (next.from !== u.from || !ctx.texty(next) || !ctx.ahead(next, w)) return null;
    const shell = (kids: HTMLElement[], cont: boolean): HTMLElement => {
      const e = u.el.cloneNode(false) as HTMLElement;
      e.append(...kids.map((k) => k.cloneNode(true) as HTMLElement));
      if (cont) e.classList.add('cont');
      return e;
    };
    // (a group's picture keeps its band: it is set across the sheet after the one it waits behind)
    return { head: { ...u, el: shell(lead, ctx.classed(u.el, 'cont')), last: false, band: undefined, tail: undefined }, fig: { ...u, el: shell(ks.slice(at), true), first: false, goesOn: true } };
  };
  /** A piece of a block that waits behind a waiting picture when its block's heading ran ahead: a figure or chart, or what is on screen when it holds a table (its lab table, ruling
   *  of 14 Dec pm: the case's words run ahead, the table follows right after the picture). Never a plate, a band or a wide table, which end the run. */
  ctx.waits = (u: Unit): boolean => !u.story && !u.band && !wideOf(u) && (ctx.floats(u) || !ctx.wordsOnly(u.el));
  /** The first words of `u`'s block in `rest` that may stand under its heading, past the pieces that wait (waits). */
  /** A picture or chart set across the page (not a table): it waits behind a waiting picture as a column figure does, in its order (tips-complete p6). */
  ctx.wideFig = (u: Unit): boolean => !u.story && !u.band && wideOf(u)?.tagName.toLowerCase() === 'figure';
  ctx.wordsPast = (u: Unit, rest: readonly Unit[]): Unit | undefined => {
    let j = 0;
    while (rest[j] && rest[j]!.from === u.from && (ctx.waits(rest[j]!) || ctx.wideFig(rest[j]!))) j++;
    return rest[j];
  };
  /** A group's picture that waited for the next sheet, set under its block's words on this one, as large as the room left allows and down to where its names print at NAME_FLOOR_PT
   *  (design lead ruling A, 14 Dec pm: the 6.5 pt floor is the hard rule, the panels' least share gives way to it). */
  ctx.underWords = (pic: Unit, t: Try, after: readonly Unit[] = []): boolean => {
    ctx.nextUnits = after;
    ctx.tookBeside = null;
    const own = pic.band ? { ...ctx.headless(pic.band), hero: !!pic.band.group || pic.band.hero } : null;
    // (at the sheet's foot first, the words after it filling the region over it; else between the regions, the words after it beside it and under it)
    const ok = !!own && (!!ctx.tryPlate(own, t, MIN_FIG_SHARE, true, true) || !!ctx.tryPlate(own, t, MIN_FIG_SHARE, true));
    ctx.nextUnits = [];
    return ok;
  };
  /** A plate's heading stood in the foot of the region's shortest column, which a chart beside it left short (Try.headUp): the story without its heading, or null. */
  ctx.headUp = (u: Unit): Unit | null => {
    const s = u.story!, pieces = u.fallback ?? [];
    if (!s.head.length || s.lead || ctx.regionEmpty()) return null;
    const sp = pieces[0] ? ctx.headAhead(pieces[0], ctx.wordsPast(pieces[0], pieces.slice(1)), pieces[0]) : null;
    const into = ctx.colsIn(ctx.region).filter((c) => c.children.length).sort((a, b) => ctx.held1(a) - ctx.held1(b))[0];
    if (!sp || !into) return null;
    const was = ctx.col;
    ctx.col = into;
    ctx.put(sp.head);
    const fits = !ctx.over();
    const missed = ctx.mm(readMetric(ctx.col, 'scrollHeight') - readMetric(ctx.col, 'clientHeight'));
    if (!fits) ctx.undo(sp.head);
    ctx.col = was;
    if (!fits) { if (missed <= GIVE_MM) ctx.giveWant = Math.max(ctx.giveWant, missed); return null; }
    // (laid again in this order, the heading follows the words of its column, before the chart that stands in the next)
    ctx.placed = ctx.placed.filter((x) => x !== sp.head);
    ctx.placed.splice(ctx.placed.findLastIndex((x) => ctx.within(x.el, into)) + 1, 0, sp.head);
    return { ...u, story: { ...s, head: [], line: null, eqs: null }, fallback: [sp.fig, ...pieces.slice(1)] };
  };
  /** Version `srcUp`: a block's Sources line stands under its words, ahead of its question, so the question (kept whole) is the one tall unit (ascites p14). */
  ctx.srcUp = (q: readonly Unit[], t: Try): readonly Unit[] => {
    const words = (u: Unit | undefined, to: Unit): boolean => !!u && u.from === to.from && !u.tail && !u.story && u.el.matches('div.say');
    const i = q.slice(0, SRC_LOOK).findIndex((u, k) => k > 0 && !!u.tail && u.el.matches('div.ask') && words(q[k - 1], u));
    if (i < 0 || !t.srcUp) return q;
    const out = [...q];
    out[i - 1] = { ...q[i - 1]!, tail: q[i]!.tail };
    out[i] = { ...q[i]!, tail: undefined };
    return out;
  };
  /** Lays one sheet from `q` (the units still to place, in order) with version `t`: what is left for the next sheet, and the marks the sheet is judged by. */
  ctx.laySheet = function* (q0: readonly Unit[], t: Try, close = false): Generator<void, { rest: Unit[]; marks: SheetMarks }> {
    ctx.tableT = t;
    const q = ctx.srcUp(q0, t);
    ctx.laidPlates = 0; ctx.shrunk = 0; ctx.spilled = 0; ctx.held = []; ctx.aimsOff = false; ctx.frontKept = false; ctx.giveWant = 0; ctx.crowdedBeside = false;
    ctx.untall();
    ctx.unwide();
    ctx.unnarrow();
    /** the pictures of figure groups that wait for the head of the next sheet */
    const floated: Unit[] = [];
    /** the waiting pictures already tried under their words on this sheet; the blocks whose headings ran ahead of them */
    const triedUnder = new Map<Unit, number>(), ranAhead = new Set<HTMLElement>();
    /** The waiting group's picture set under the words, tried again before the sheet ends where more has been laid since it was last tried (the words that ran ahead of it
     *  can balance the columns over it now: a chart alone over an empty column kept it off, and the paper under the run-ahead words stood blank, 66%, Ascites 6) */
    const underAgain = (): boolean => {
      const f = floated[0];
      if (!f?.band || (triedUnder.get(f) ?? -1) >= ctx.puts) return false;
      const src = tailOf(f), ok = ctx.underWords(f, t, [...src, ...queue]);
      triedUnder.set(f, ctx.puts);
      if (!ok) return false;
      floated.shift();
      const took = ctx.tookBeside as Took;
      if (took) queue.splice(0, queue.length, ...took.next); else queue.unshift(...src);
      return true;
    };
    ctx.newSheet(q[0], close);
    const queue = [...q];
    /** Whether `u` carries the heading that `next`, words of its own block, stand under. */
    const headed = (u: Unit, next: Unit): boolean => !!u.from && next.from === u.from && ctx.kidsOf(u.el).some(ctx.headish);
    out: while (queue.length || ctx.held.length) {
      // (a place to rest between two units: one version of a sheet is a few hundred ms of layout)
      yield;
      // (a chart still waiting takes the next room there is before a plate or the end of the notes)
      if (!queue.length || queue[0]!.story || wideOf(queue[0]!)) {
        if (queue[0]?.story && !floated.length && t.headUp) queue[0] = ctx.headUp(queue[0]) ?? queue[0];
        // (one that does not fit ends the sheet: it and the ones after it open the next, in their order)
        while (ctx.held.length) {
          if (ctx.fitHere(ctx.held[0]!)) { ctx.held.shift(); continue; }
          const x = ctx.held.shift()!; const r = ctx.flow(x, false);
          // (before a block set as a plate, a chart that finds no room left waits for the next sheet's head as a group's picture does, and the block's heading and words run on here ahead of it,
          // its figure behind it (text never waits for a figure, design lead 15 Dec: a chart too tall for the room under a group left ... (full text: docs/notes-lay-comments.md)
          if (r === x && (queue[0]?.story || (queue[0]?.band && ctx.blockOf(queue[0]) !== ctx.blockOf(x))) && ctx.floats(x)) { floated.push(x, ...ctx.held); ctx.held = []; break; }
          if (r !== 'ok') { queue.unshift(r, ...ctx.held); ctx.held = []; break out; }
        }
        if (!queue.length) break;
      }
      const u = queue[0]!;
      // (nothing of another block prints ahead of a group's picture that waits for the next sheet: the next section's heading and words printed before the figure of the section above it (Sites 8
      // and 9, 14 Dec: "Where does the pressure fall?" on page 6, the right-heart-failure figure and its profile at the head of page ... (full text: docs/notes-lay-comments.md)
      if (floated.length && ctx.blockOf(u) !== ctx.blockOf(floated[0]!)) {
        if (!triedUnder.has(floated[0]!) && underAgain()) continue;
        // (a chart or figure of a block whose heading ran ahead waits behind the picture too, and the block's words go on)
        if (ranAhead.has(ctx.blockOf(u)) && (ctx.waits(u) || ctx.wideFig(u))) { floated.push(queue.shift()!); continue; }
        // (and a picture with no heading of its own (its block's heading printed before, a group or a chart that goes on from it) waits behind the picture in its order, so the words after it run
        // on here (core 12 review, 17 Dec, kind C: stiffness p3, the elastography trace and then the lobule group, both too tall for ... (full text: docs/notes-lay-comments.md)
        if (!u.story && u.el.matches('div.top.cont') && !ctx.kidsOf(u.el).some(ctx.headish) && (!!u.band || ctx.floats(u))) { floated.push(queue.shift()!); continue; }
        // (words of another block that run on past the picture: their block's figure, when it comes, waits behind the picture too, and its words after it go on)
        if (ctx.ahead(u, floated[0]!)) ranAhead.add(ctx.blockOf(u));
        if (!ctx.ahead(u, floated[0]!)) {
          // (a block set as a plate runs ahead in its pieces: its heading and words here, its figure a column wide right after the waiting picture, so figures keep their order
          // (design lead, 14 Dec pm). Blocks after it run on too, headings and words, until the columns are full; never past the part's end, never a chart or a table)
          const pieces = u.story && !wideOf(floated[0]!) ? u.fallback ?? [] : [u, ...queue.slice(1)];
          const words1 = pieces[0] ? ctx.wordsPast(pieces[0], pieces.slice(1)) : undefined, sp = pieces[0] ? ctx.headAhead(pieces[0], words1, floated[0]!) : null;
          // (a block that opens on its wide table: its heading and words run ahead too, the table behind the picture, heading the next sheet after it (besideFirst) (core 12 review,
          // 17 Dec, kind C: tips-complete p13, the summary's heading stopped behind the waiting group picture and 81 mm of the column stood blank))
          const late = !sp && !u.story && !u.later && wideOf(u) ? ctx.besideFirst(u, queue) : null;
          if (late) { queue.splice(0, late.n, ...late.units); continue; }
          if (!sp) { if (underAgain()) continue; break; }
          ctx.after1 = words1!;
          const r = ctx.flow(sp.head, true);
          ctx.after1 = null;
          // (a heading whose key line broke at the foot (leadBreak) leaves the rest of the key line to head the next sheet, its figure waiting behind the picture)
          if (r !== 'ok' && r === sp.head) { if (underAgain()) continue; break; }
          if (u.story) queue.splice(0, 1, ...(r === 'ok' ? [] : [r]), ...pieces.slice(1)); else if (r === 'ok') queue.shift(); else queue[0] = r;
          floated.push(sp.fig);
          ranAhead.add(ctx.blockOf(sp.head));
          continue;
        }
      }
      // (nothing that carries a figure prints ahead of a group's picture that waits for the next sheet: figures are numbered in print order, so it took the waiting one's number and
      // printed a page before it (hvpg on iPhone, Figs. 10 and 11 swapped, outside audit 14 Dec item 4). A picture alone waits behind it; a block's plate or a figure with words ends the sheet)
      if (floated.length && (u.story || u.band || ctx.carriesFig(u.el))) {
        if (u.band || (!u.story && ctx.floats(u))) { floated.push(queue.shift()!); continue; }
        if (underAgain()) continue;
        break;
      }
      if (u.story) {
        ctx.nextUnits = queue.slice(1);
        ctx.tookBeside = null;
        const r = ctx.plateStep(u, t);
        ctx.nextUnits = [];
        // (text never waits for a figure (design lead, 15 Dec, the journal float rule: 90% of the short columns on the 8 talks were a sheet ended before a figure, a case or a table that did not
        // fit the room left): the block's heading and words go on here in the columns, its figure opens the next sheet as a band ... (full text: docs/notes-lay-comments.md)
        if (r === 'end') {
          const pieces = u.fallback ?? [], words1 = pieces[0] ? ctx.wordsPast(pieces[0], pieces.slice(1)) : undefined;
          const sp = t.runOn && pieces[0] && !ctx.fresh() && ctx.freeShare() > RUN_ON_SHARE ? ctx.headAhead(pieces[0], words1, pieces[0]) : null;
          // (or the sheet ends here, its columns level above the foot)
          if (!sp) { if (!ctx.regionEmpty()) ctx.balance(); break; }
          ctx.after1 = words1!;
          const fr = ctx.flow(sp.head, true);
          ctx.after1 = null;
          if (fr === sp.head) { if (!ctx.regionEmpty()) ctx.balance(); break; }
          queue.splice(0, 1, ...(fr === 'ok' ? [] : [fr]), ...pieces.slice(1));
          // (its figure waits for the next sheet's head, a plate with no heading of its own, the words that come next in line beside it (besideMore))
          floated.push({ ...sp.fig, band: ctx.headless(u.story) });
          ranAhead.add(ctx.blockOf(sp.head));
          if (fr !== 'ok') break;
          continue;
        }
        // (a block that opens the notes and is set in the columns still carries the objectives and the running order: they head its first column)
        if (!r && !ctx.aimsOut) { ctx.aimsOut = true; queue.splice(0, 1, ...(aims ? [ctx.aimsUnit()] : []), ...ctx.tocUnit(), ...u.fallback!); continue; }
        // (with the units laid beside its figure after it)
        const took = ctx.tookBeside as Took;
        if (r && took) queue.splice(0, queue.length, ...r, ...took.next); else queue.splice(0, 1, ...(r ?? u.fallback!));
        continue;
      }
      const st = t.strip ? stripOf(u, doc) : null;
      if (st) {
        const w = ctx.wideStep(st);
        if (w === 'ok') { queue.shift(); continue; }
        if (w === 'end') break;
      }
      // (a panorama that waited for this sheet, or comes where the sheet has room: a band across it, the words after it under it)
      // (where there is no room for it, nothing is laid: the columns go on, and break the block's top between its heading, here, and its picture, which heads the next sheet (split))
      if (panoramaOf(u) && ctx.wideStep(u) === 'ok') { queue.shift(); continue; }
      if (wideOf(u)) {
        // (a block whose table or wide picture would stand under columns that cannot end level (a chart alone in one, paper beside it) opens in the column beside instead: its heading and words go
        // on there and the table follows them, in the first band across both columns (Ascites 6, Table 1 under a profile alone in ... (full text: docs/notes-lay-comments.md)
        const moved = t.spill && !u.later && !ctx.regionEmpty() ? ctx.besideFirst(u, queue) : null;
        if (moved && !ctx.balance()) { queue.splice(0, moved.n, ...moved.units); continue; }
        // (a version in which the algorithm waits where the columns above it end 3 lines or more apart: the next block's words fill them, it heads the next sheet (wideWaits))
        if (t.wideWaits && !ctx.regionEmpty()) {
          let m = 1;
          while (queue[m] && queue[m]!.from === u.from && queue[m]!.el.matches('p.src')) m++;
          const us = joined(ctx.placed), back = ctx.standing(), hs = ctx.balance() ? ctx.colsIn(ctx.region).map(ctx.held1) : [0];
          ctx.asWas(us, back);
          const nx = queue[m], runs = !!nx && !headed(u, nx) && (ctx.ahead(nx, u) || !!ctx.headAhead(nx, ctx.wordsPast(nx, queue.slice(m + 1)), u));
          if (runs && Math.max(...hs) - Math.min(...hs) >= HOLE_MM) { floated.push(...queue.splice(0, m)); continue; }
        }
        const w = ctx.wideStep(u);
        if (w === 'ok') { queue.shift(); continue; }
        // (and where the table has no room left on this sheet: its block's heading and words go on in the columns here, the table opens the next sheet)
        if (w === 'end') {
          if (moved) { queue.splice(0, moved.n, ...moved.units); continue; }
          // (and where the region the table would open is empty (under a band, a chart across the page): its block's heading and words fill it, the table heads the next sheet, as a plate's words
          // run on past its figure (core 12 review, 17 Dec, kind C: carvedilol p10 and ascites p8, the summary's table with no room ... (full text: docs/notes-lay-comments.md)
          const late = t.spill && !u.later && ctx.regionEmpty() && !ctx.fresh() ? ctx.besideFirst(u, queue) : null;
          if (late) { queue.splice(0, late.n, ...late.units); continue; }
          // (the talk's wide table with no room left here heads the next sheet, its sources line under it, and the review questions after it fill the columns here (design lead ruling C,
          // 14 Dec pm: the table that did not fit ended the sheet over a column half blank, hvpg p12, where-resistance p10))
          let n = 1;
          while (queue[n] && queue[n]!.from === u.from && queue[n]!.el.matches('p.src')) n++;
          // (its own block's words never run on ahead of the heading it carries: heading and words here, the table after them (Gastric varices 4, 22 Dec))
          const own = queue[n] && !u.later && headed(u, queue[n]!) ? ctx.besideFirst(u, queue) : null;
          if (own) { queue.splice(0, own.n, ...own.units); continue; }
          if (queue[n] && ctx.ahead(queue[n]!, u)) {
            floated.push(...queue.splice(0, n));
            // (where this column holds only the charts that waited for its head, the words that run ahead fill the column before it first, under the words above them, as they would have run on
            // past the waiting chart (runAhead) (core 12 review, 17 Dec, kind C: next-bleed p8, 102 mm blank under the summary's ... (full text: docs/notes-lay-comments.md)
            const prev = ctx.col.previousElementSibling as HTMLElement | null, mine = ctx.placed.filter((x) => ctx.within(x.el, ctx.col));
            if (prev && prev.children.length && mine.length && mine.every(ctx.floats) && !ctx.overCol(prev)) ctx.col = prev;
            continue;
          }
          break;
        }
      }
      // (the picture of a figure group: a band across the sheet when its panels are PANEL_MIN_SHARE of the measure there; else it waits for the head of the next sheet while the words after it
      // fill this one, as a textbook floats its figures)
      if (u.band) {
        // (its heading, where the unit carries it, goes across over the band, as a plate's does)
        const kids = ctx.kidsOf(u.el), at = kids.findIndex((k) => k.matches('figure.fig.group')), headed = at > 0;
        const own: Story = { ...u.band, ...(headed ? {} : { head: [], line: null, eqs: null }), after: [], paras: [], asks: [], lead: false, hero: !!u.band.group || u.band.hero };
        // (the words after it go on beside the picture where it is set with room beside it, as beside a plate; its Sources line first (L3))
        const src = tailOf(u);
        ctx.nextUnits = [...src, ...queue.slice(1)];
        ctx.tookBeside = null;
        const set = ctx.tryPlate(own, t);
        ctx.nextUnits = [];
        if (set) {
          const took = ctx.tookBeside as Took;
          queue.splice(0, took ? queue.length : 1, ...(took ? took.next : src));
          continue;
        }
        if (!(ctx.fresh() && !ctx.bandsOf(ctx.sheet).length)) {
          // (the picture waits for the next sheet's head; its heading stays here, the block's words under it, so no words print ahead of their heading)
          if (headed) {
            const part = (ks: HTMLElement[], cont: boolean): HTMLElement => {
              const e = u.el.cloneNode(false) as HTMLElement;
              e.append(...ks.map((k) => k.cloneNode(true) as HTMLElement));
              if (cont) e.classList.add('cont');
              return e;
            };
            const pic: Unit = { ...u, el: part(kids.slice(at), true), first: false, goesOn: true };
            queue[0] = { ...u, el: part(kids.slice(0, at), u.el.classList.contains('cont')), band: undefined, last: false, tail: undefined };
            floated.push(pic);
            continue;
          }
          floated.push(queue.shift()!);
          continue;
        }
      }
      const after = queue[1];
      // (words of the block come next: its background, its question, or what is on screen (a case is words): the journal rule, a figure that does not fit the rest of the column goes to the next
      // column's head and these words fill the room under its heading (his ask, 14 Dec pm: half-empty columns before a figure that ... (full text: docs/notes-lay-comments.md)
      let j = 1;
      while (queue[j] && queue[j]!.from === u.from && !queue[j]!.story && ctx.floats(queue[j]!)) j++;
      const words1 = queue[j];
      ctx.wordsNext = !!words1 && words1.from === u.from && !words1.story && ctx.texty(words1);
      ctx.after1 = ctx.wordsNext ? words1! : after ?? null;
      const r = ctx.flow(u, true);
      ctx.wordsNext = false;
      ctx.after1 = null;
      if (r === 'ok') { queue.shift(); continue; }
      // (a chart of the block above that waits for the next sheet's head leaves the last column's foot to this block's heading and words, as past a waiting picture: ten-years p9, 86 mm blank)
      if (r === u && ctx.held.length && !floated.length && !!words1 && words1.from === u.from && !words1.story && ctx.texty(words1) && ctx.held[0]!.from !== u.from && ctx.ahead(u, ctx.held[0]!)
        && !ctx.classed(u.el, 'aims') && !ctx.classed(u.el, 'rail') && ctx.freeShare() > RUN_ON_SHARE) { floated.push(...ctx.held); ctx.held = []; continue; }
      // (a figure or chart taller than any column left on the sheet waits for the next sheet's head, and what follows runs on here ahead of it: the next block's heading and words, its own figure
      // behind it, so figures keep their order (the journal float rule: text never waits for a figure, design lead 15 Dec; a chart ... (full text: docs/notes-lay-comments.md)
      const w2 = queue[1];
      if (r === u && ctx.floats(u) && ctx.regionEmpty()) {
        ctx.col = ctx.region.firstElementChild as HTMLElement;
        ctx.put(u);
        const f = u.el.matches('figure.pic') ? u.el : ctx.kidsOf(u.el)[0]!;
        if (!ctx.over() || ctx.elastic(f, () => !ctx.over())) { queue.shift(); continue; }
        ctx.undo(u);
      }
      // (its own block's words too, a case or a paragraph, never its Sources line: a figure or chart too tall for the room left under a plate heads the next sheet and the words after it fill this
      // one, as a journal's words run on past a figure set overleaf (core 12 review, 17 Dec, kind C: stiffness p3, 79 mm blank ... (full text: docs/notes-lay-comments.md)
      const own = !!w2 && !w2.story && ctx.blockOf(w2) === ctx.blockOf(u) && ctx.ahead(w2, u) && !w2.el.matches('p.src') && ctx.texty(w2);
      // (and past the next block's picture that waits too (its group or figure, laid or set to wait in turn as the loop comes to it), so the words after both fill the room: stiffness p3,
      // the elastography trace then the lobule group, both too tall for the 76 mm left, the case after them overleaf)
      const next = !!w2 && !w2.story && ctx.blockOf(w2) !== ctx.blockOf(u) && (!!w2.band || ctx.floats(w2));
      if (r === u && ctx.floats(u) && w2 && (((w2.story || ctx.ahead(w2, u)) && ctx.blockOf(w2) !== ctx.blockOf(u)) || own || next)) {
        floated.push(queue.shift()!);
        continue;
      }
      queue[0] = r;
      break;
    }
    // (a figure next in line, too tall for the room left at the sheet's foot, is set smaller there, down to FOOT_FIG_MIN of a column's width, rather than leave that room blank and open the next
    // sheet: the room is blank paper otherwise (owner, 13 Dec: "still some wasted space")) (the notes end while a group's picture ... (full text: docs/notes-lay-comments.md)
    if (!queue.length && floated[0] && ctx.underWords(floated[0], t)) {
      // (its Sources line under it, in the columns, where there is room; else it opens the next sheet (L3))
      const src = tailOf(floated.shift()!)[0];
      if (src && ctx.flow(src, false) !== 'ok') queue.push(src);
    }
    const nx = ctx.held[0] ?? (ctx.held.length ? undefined : queue[0]);
    if (nx && !nx.story && !floated.length && ctx.footFig(nx)) { if (ctx.held[0] === nx) ctx.held.shift(); else queue.shift(); }
    if (!ctx.o.rule?.wait) ctx.wordsUp(queue);
    const rest = [...floated, ...ctx.held, ...queue];
    ctx.held = [];
    // (the notes' last sheet ends as a journal page ends: its last columns balanced, level)
    const last = !rest.length;
    if (last && !ctx.regionEmpty()) ctx.balance();
    // (an empty region left under a plate that reached the sheet's foot is taken away: nothing stands under the plate, so no blank columns are kept there)
    const under = ctx.kidsOf(ctx.sheet)[ctx.kidsOf(ctx.sheet).indexOf(ctx.region) - 1];
    if (ctx.regionEmpty() && ctx.regionsOf(ctx.sheet).length > 1 && under && (ctx.classed(under, 'plate-band') || ctx.classed(under, 'wide-band'))) ctx.drop(ctx.region);
    // (a sheet that kept room for the colophon and does not end the notes gives it back: the next sheet ends them)
    if (rest.length && ctx.colo?.parentElement === ctx.foot) ctx.drop(ctx.colo);
    if (!last) { ctx.growTall(); ctx.growWide(); ctx.levelUnderWide(); ctx.growNarrow(); }
    const lone = !!rest[0] && !rest[0].story && ctx.floats(rest[0]) && !!rest[1]?.story;
    // (whether the sheet holds anything of `q`: a plate, or a unit in its columns. Not read from what is left: a chart that waited heads what is left, the same unit `q` began with, and what is
    // left can be as long as `q` was, so a sheet of two plates passed for empty and its blocks printed again on the next sheet, 13 ... (full text: docs/notes-lay-comments.md)
    const none = ctx.laidPlates === 0 && !ctx.bandsOf(ctx.sheet).some((b) => ctx.classed(b, 'wide-band')) && ctx.regionsOf(ctx.sheet).every((r) => ctx.colsIn(r).every((c) => !c.children.length));
    // (a figure or chart that goes overleaf while its block's words or heading print here: it would print a page from its section, Landmark trials 3, instruments, 14 Dec)
    const here = new Set(ctx.regionsOf(ctx.sheet).flatMap((r) => ctx.colsIn(r)).flatMap((c) => ctx.kidsOf(c)).map((f) => ctx.fromOf.get(f)).filter((x): x is HTMLElement => !!x));
    const gone = (u: Unit): boolean => !u.story && !!u.from && ctx.floats(u) && here.has(u.from);
    const parted = rest.filter(gone).length;
    // (those at the head of what is left, of the block this sheet ends in: they open the page turned to)
    const lastFrom = rest[0]?.from;
    let overleaf = 0;
    while (overleaf < rest.length && gone(rest[overleaf]!) && rest[overleaf]!.from === lastFrom) overleaf++;
    const leadless = ctx.kept === 0 && !ctx.sheet.querySelector('p.lead');
    // (a wide algorithm left in a column, scaled to it: the band ones keep their natural size)
    const squeezed = ctx.regionsOf(ctx.sheet).flatMap((r) => ctx.colsIn(r)).flatMap((c) => ctx.kidsOf(c))
      .filter((k) => k.matches('figure.pic.wide') || !!ctx.kidsOf(k).at(-1)?.matches('figure.pic.wide')).length;
    const marks = {
      empty: ctx.emptyShare(last), shrunk: ctx.shrunk, spilled: ctx.spilled, stranded: !last && ctx.stranded(), lone, aimsOff: ctx.aimsOff, holes: ctx.holes, none, parted, overleaf, leadless,
      squeezed, give: ctx.giveWant, crowded: ctx.crowdedBeside,
    };
    return { rest, marks };
  };
}
