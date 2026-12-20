import { HEAD_CHARS, LINES_CHARS, WIDOW_CHARS, sentencesOf } from './notes-wrap.ts';
import { LEAD_HERE_LINES, LEAD_NEXT_LINES, type Unit, textSlice, wordBits } from './notes-lay-base.ts';
import { readMetric, readStyle } from '../layout-snap.ts';
import type { LayCtx } from './notes-lay-ctx.ts';

/** The split part of the composer's closure (notes-pages.ts composer): installs its functions on the shared LayCtx. */
export function installSplit(ctx: LayCtx): void {
  const { o } = ctx;

  /** The version being laid, read only when a lab table asks whether it waits (so a sheet with no lab table never reads tableWaits, notes-knobs.ts). */
  ctx.tableT = null;
  /** A lab table alone in its block's piece: a screen holding one `table.labs` (the Tests card's results, printed with its caption). */
  ctx.labTable = (e: HTMLElement): boolean => e.matches('div.screen') && e.children.length === 1 && e.firstElementChild!.matches('table.labs');
  /** A chart (or a figure set in a column) that may wait for the head of the next column while the words after it fill this one, as a journal places a figure. */
  ctx.floats = (u: Unit): boolean => {
    if (!u.from || u.story) return false;
    if (u.el.matches('figure.pic') || u.el.matches('div.pic-last')) return true;
    if (!u.el.matches('div.top') || u.el.children.length !== 1) return false;
    const only = u.el.firstElementChild as HTMLElement;
    return only.matches('figure.fig') || only.matches('figure.pic') || (ctx.labTable(only) && !!ctx.tableT?.tableWaits && (!!ctx.col.nextElementSibling || !!ctx.tableT.tableOverleaf));
  };
  /** A block's top that is its heading alone (its small line, title and key line). */
  ctx.headOnly = (u: Unit): boolean => u.el.matches('div.top') && u.el.children.length > 0 && ctx.kidsOf(u.el).every(ctx.headish);
  /** Whether the words `w` that a heading heads can start under it in this column: whole, or broken (split) with its least piece here. Nothing is left laid. */
  ctx.roomFor = (w: Unit | null): boolean => {
    if (!w || !ctx.texty(w)) return true;
    // (a case is one piece, never broken: a heading and its key line stand at the column's foot with it heading the next column (owner, 15 Dec: "lots of wasted space"; Outflow 4 and 5, the whole
    // block moved on and the foot stood 17 and 22% blank). Measured on the real pages, blank over 16 mm summed over each paper's pages but the last: Letter 1071 to 1046, iPhone sheet 902 to 900)
    if (w.el.matches('div.top') && ctx.kidsOf(w.el).every((k) => k.matches('div.screen'))) return true;
    ctx.put(w);
    const fits = !ctx.over();
    ctx.undo(w);
    if (fits) return true;
    const n = ctx.placed.length, rest = ctx.split(w);
    if (rest && ctx.placed.length > n) ctx.undo(ctx.placed.at(-1)!);
    return !!rest;
  };
  /** A unit of words a heading may stand over while its figure waits for the next column: a paragraph of the background, a question, or what is on screen alone. */
  ctx.texty = (u: Unit): boolean => u.el.matches('div.say') || u.el.matches('div.ask')
    || (u.el.matches('div.top') && u.el.children.length > 0 && ctx.kidsOf(u.el).every((k) => k.matches('div.screen')));
  /** A block top's heading parts: its small line, its title and its key line. */
  ctx.headish = (k: HTMLElement): boolean => k.tagName.toLowerCase() === 'h2' || k.matches('p.kick') || k.matches('div.line-say');
  /** The boxes from a top that holds only what is on screen down to its case's one paragraph (the screen, then the paragraph), or null when it is not that: a case alone. */
  ctx.caseVia = (e: HTMLElement): HTMLElement[] | null => {
    if (!e.matches('div.top') || e.children.length !== 1) return null;
    const sc = e.firstElementChild as HTMLElement;
    if (!sc.matches('div.screen') || sc.children.length !== 1) return null;
    const c = sc.firstElementChild as HTMLElement;
    return c.tagName.toLowerCase() === 'p' && !c.children.length ? [sc, c] : null;
  };
  /** A heading top whose key line is too long for the room left breaks inside the key line, between words: LEAD_HERE_LINES stay under the heading and LEAD_NEXT_LINES or more go on, so a heading
   *  need not leave a column's foot blank when only its whole head (small line, title, key line) does not fit (TIPS 3, HVPG 2: 40 to 50 mm blank at the column's foot, 17 Dec). */
  ctx.leadBreak = (u: Unit, kids: HTMLElement[], at: number): Unit | null => {
    if (typeof getComputedStyle !== 'function') return null;
    const hereMin = o.rule?.leadHere ?? LEAD_HERE_LINES;
    const say = kids[at], paras = say ? ctx.kidsOf(say) : [], p = paras.length === 1 ? paras[0]! : null;
    if (!say || !paras.length || !kids.slice(0, at).some((k) => k.tagName.toLowerCase() === 'h2') || !kids.slice(0, at).every(ctx.headish)) return null;
    // (a key line of several paragraphs breaks between them, the first hereMin lines or more stay: the rest is a key line of its own at the head of the next column)
    if (paras.length > 1) {
      if (paras.some((x) => x.tagName.toLowerCase() !== 'p')) return null;
      for (let j = paras.length - 1; j >= 1; j--) {
        const el = u.el.cloneNode(false) as HTMLElement, line = say.cloneNode(false) as HTMLElement;
        line.append(...paras.slice(0, j).map((x) => x.cloneNode(true) as HTMLElement));
        el.append(...kids.slice(0, at).map((x) => x.cloneNode(true) as HTMLElement), line);
        if (ctx.classed(u.el, 'cont')) el.classList.add('cont');
        const head: Unit = { ...u, el, last: false, tail: undefined };
        ctx.put(head);
        const lh = parseFloat(readStyle(line).lineHeight);
        if (ctx.over() || !(lh > 0) || readMetric(line, 'offsetHeight') / lh < hereMin - 0.5) { ctx.undo(head); continue; }
        const el2 = u.el.cloneNode(false) as HTMLElement, line2 = say.cloneNode(false) as HTMLElement;
        line2.classList.add('cont', 'paras');
        line2.append(...paras.slice(j).map((x) => x.cloneNode(true) as HTMLElement));
        el2.append(line2, ...kids.slice(at + 1).map((x) => x.cloneNode(true) as HTMLElement));
        el2.classList.add('cont');
        return { ...u, el: el2, first: false, goesOn: true };
      }
      return null;
    }
    if (!p || p.tagName.toLowerCase() !== 'p') return null;
    const text = p.textContent ?? '', cuts: number[] = [];
    for (let i = 0; i < text.length; i++) if (text[i] === ' ') cuts.push(i + 1);
    const cont = ctx.classed(u.el, 'cont');
    const piece = (k: number): Unit => {
      const el = u.el.cloneNode(false) as HTMLElement, line = say.cloneNode(false) as HTMLElement;
      line.append(textSlice(p, 0, k));
      el.append(...kids.slice(0, at).map((x) => x.cloneNode(true) as HTMLElement), line);
      if (cont) el.classList.add('cont');
      return { ...u, el, last: false, tail: undefined };
    };
    const linesOf = (x: Unit): number => {
      const q = ctx.kidsOf(ctx.kidsOf(x.el).at(-1)!)[0]!, lh = parseFloat(readStyle(q).lineHeight);
      return lh > 0 ? Math.round(readMetric(q, 'offsetHeight') / lh) : 0;
    };
    // (the whole key line stands here when it fits with three lines or more and only a lab table follows it, the table waiting overleaf: no cut inside the key line)
    if (ctx.tableT?.tableOverleaf && kids.length === at + 2 && ctx.labTable(kids[at + 1]!)) {
      const whole = piece(text.length);
      ctx.put(whole);
      if (!ctx.over() && linesOf(whole) >= hereMin) {
        const el = u.el.cloneNode(false) as HTMLElement;
        el.append(...kids.slice(at + 1).map((x) => x.cloneNode(true) as HTMLElement));
        el.classList.add('cont');
        return { ...u, el, first: false, goesOn: true };
      }
      ctx.undo(whole);
    }
    let a = -1, b = cuts.length - 1;
    while (a < b) {
      const m = Math.ceil((a + b) / 2), head = piece(cuts[m]!);
      ctx.put(head);
      const o1 = ctx.over();
      ctx.undo(head);
      if (o1) b = m - 1; else a = m;
    }
    if (a < 0) return null;
    let k = cuts[a]!, head = piece(k);
    ctx.put(head);
    let here = linesOf(head);
    ctx.undo(head);
    // (the tail keeps at least two lines: its length against the average line of the head)
    const avg = k / Math.max(1, here);
    while (a > 0 && text.length - k < LEAD_NEXT_LINES * avg * 0.8) { k = cuts[--a]!; }
    head = piece(k);
    ctx.put(head);
    here = linesOf(head);
    if (ctx.over() || here < hereMin || text.length - k < LEAD_NEXT_LINES * avg * 0.8) { ctx.undo(head); return null; }
    const el = u.el.cloneNode(false) as HTMLElement, line = say.cloneNode(false) as HTMLElement;
    line.classList.add('cont');
    line.append(textSlice(p, k, text.length));
    el.append(line, ...kids.slice(at + 1).map((x) => x.cloneNode(true) as HTMLElement));
    el.classList.add('cont');
    return { ...u, el, first: false, goesOn: true };
  };
  /** A question kept whole with at least two lines of its answer (HEAD_CHARS), the rest going on at the next column's head (owner, 17 Dec). */
  ctx.splitAnswer = (u: Unit): Unit | null => {
    const isAsk = u.el.matches('div.ask'), wrap = !isAsk && u.el.matches('div.qhead');
    const ol = !isAsk ? (wrap ? ctx.kidsOf(u.el).at(-1) : u.el) : null;
    const li = ol && ol.tagName.toLowerCase() === 'ol' ? ctx.kidsOf(ol)[0] : undefined;
    const box = isAsk ? u.el : li, isCont = isAsk ? u.el.matches('div.ask.cont') : !!li?.matches('li.cont');
    if (!box) return null;
    const kids = ctx.kidsOf(box), at = kids.findIndex((k) => k.matches('p.a'));
    if (at < 0 || (!isCont && (at < 1 || !kids.slice(0, at).some((k) => k.matches('p.q'))))) return null;
    const para = kids[at]!, words = wordBits(para.textContent ?? ''), said = (a: number, b: number): string => words.slice(a, b).join(' ');
    const dup = <T extends HTMLElement>(e: T): T => e.cloneNode(false) as T, copy = (e: HTMLElement): HTMLElement => e.cloneNode(true) as HTMLElement;
    const head = (k: number): Unit => {
      const box1 = dup(box), a1 = dup(para);
      a1.textContent = said(0, k);
      box1.append(...kids.slice(0, at).map(copy), a1);
      if (isAsk) return { ...u, el: box1, last: false, tail: undefined };
      const ol1 = dup(ol!); ol1.append(box1);
      const el = wrap ? dup(u.el) : ol1;
      if (wrap) el.append(...ctx.kidsOf(u.el).slice(0, -1).map(copy), ol1);
      return { ...u, el, last: false, tail: undefined };
    };
    const rest = (k: number): Unit => {
      const box2 = dup(box), a2 = dup(para);
      a2.textContent = said(k, words.length);
      box2.classList.add('cont');
      box2.append(a2, ...kids.slice(at + 1).map(copy));
      if (isAsk) return { ...u, el: box2, first: false, goesOn: true };
      box2.removeAttribute('data-n');
      const ol2 = dup(ol!); ol2.append(box2);
      return { ...u, el: ol2, first: false, goesOn: true };
    };
    let lo = 1, hi = words.length - 1;
    while (lo <= hi && said(0, lo).length < HEAD_CHARS) lo++;
    while (hi >= lo && said(hi, words.length).length < HEAD_CHARS) hi--;
    if (lo > hi) return null;
    const fits = (k: number): boolean => { const h = head(k); ctx.put(h); const o1 = ctx.over(); ctx.undo(h); return !o1; };
    if (!fits(lo)) return null;
    while (lo < hi) { const k = Math.ceil((lo + hi) / 2); if (fits(k)) lo = k; else hi = k - 1; }
    ctx.put(head(lo));
    return rest(lo);
  };
  ctx.split = (u: Unit, alone = false): Unit | null => {
    const answered = u.el.matches('div.qhead') || u.el.matches('ol') || u.el.matches('div.ask') ? ctx.splitAnswer(u) : null;
    if (answered) return answered;
    // (a review's question never parts from its answer nor its heading from its first question; only a whole-column first question breaks to the next column)
    if (u.el.matches('div.qhead') && !(alone && ctx.whole())) return null;
    if (u.el.matches('div.qhead')) {
      const kids = ctx.kidsOf(u.el), ol = kids.at(-1), li = ol ? ctx.kidsOf(ol)[0] : undefined;
      const ans = li ? ctx.kidsOf(li).filter((k) => k.matches('p.a')) : [];
      if (!ol || !li || !ans.length || ans.length === ctx.kidsOf(li).length) return null;
      const shell = <T extends HTMLElement>(e: T): T => e.cloneNode(false) as T;
      const head = shell(u.el), ol1 = shell(ol), li1 = shell(li);
      li1.append(...ctx.kidsOf(li).filter((k) => !ans.includes(k)).map((k) => k.cloneNode(true) as HTMLElement));
      ol1.append(li1);
      head.append(...kids.slice(0, -1).map((k) => k.cloneNode(true) as HTMLElement), ol1);
      const ol2 = shell(ol), li2 = shell(li);
      li2.classList.add('cont');
      li2.removeAttribute('data-n');
      li2.append(...ans.map((k) => k.cloneNode(true) as HTMLElement));
      ol2.append(li2);
      const first: Unit = { ...u, el: head, last: false, tail: undefined };
      ctx.put(first);
      if (!ctx.over()) return { ...u, el: ol2, first: false, goesOn: true };
      ctx.undo(first);
      return null;
    }
    const top = !alone && u.el.matches('div.top');
    // (nor the running order or the objectives from their label)
    const whole1 = ['div.ask', 'figure.pic', 'figure.fig', 'div.pic-last', 'nav.rail', 'div.aims'].some((q) => u.el.matches(q));
    if ((alone || top) && !u.breaks && u.el.children.length > 1 && !whole1) {
      const kids = ctx.kidsOf(u.el);
      const part = (from: number, to: number, cont: boolean): Unit => {
        const el = u.el.cloneNode(false) as HTMLElement;
        el.append(...kids.slice(from, to).map((k) => k.cloneNode(true) as HTMLElement));
        if (cont) el.classList.add('cont');
        return { ...u, el, first: u.first && !cont, last: cont ? u.last : false, goesOn: cont || u.goesOn, tail: to === kids.length ? u.tail : undefined };
      };
      // (the head keeps at least the title, so a title never stands alone at a column's foot)
      const least = Math.max(1, kids.findIndex((k) => k.tagName.toLowerCase() === 'h2') + (top ? 2 : 1));
      // (nor a title, its small line or its key line at a column's foot without what they head: the head reaches past the key line to the figure, readings or chart, or it does not break
      // here (Day 2, 14 Dec: the title in one column, the key line alone in the next, the figure overleaf))
      const say1 = kids.findIndex((k) => k.matches('div.line-say'));
      // (but a head that keeps its key line, opening a column with the next column of the region beside it, may let its case go on at that column's head: what it heads
      // is beside it on the same paper, not overleaf (stiffness p7, 17 Dec: block 8's title, key line and case stood in one column over a wide chart, the other column 78 mm blank))
      const beside = alone && !!ctx.col.nextElementSibling && ctx.empty();
      const bare = (k: number): boolean => {
        const hs = kids.slice(0, k);
        if (beside && hs.some((x) => x.matches('div.line-say')) && hs.some((x) => x.tagName.toLowerCase() === 'h2')
          && kids.slice(k).every((x) => x.matches('div.screen') && !!x.querySelector('p.case'))) return false;
        return hs.some(ctx.headish) && (hs.every(ctx.headish) || (say1 >= 0 && k <= say1 && hs.some((x) => x.tagName.toLowerCase() === 'h2')));
      };
      // (a heading whose figure or chart is all that follows it in its top, with its block's words next in line, may stand without it: the words go on under the heading and the picture
      // waits for the next column's head (flow), so the column is not left blank under a heading that moved on with its figure (HVPG 6, a column 60% empty, review item 14, 14 Dec))
      const floatAfter = (k: number): boolean => ctx.wordsNext && k === kids.length - 1 && kids.slice(0, k).every(ctx.headish)
        && (kids[k]!.matches('figure.fig') || kids[k]!.matches('figure.pic'));
      for (let k = kids.length - 1; k >= least; k--) {
        if (bare(k) && !floatAfter(k)) continue;
        const head = part(0, k, u.el.classList.contains('cont'));
        ctx.put(head);
        // (a heading that stays while its figure goes on keeps three lines of its own words under it, or goes on too)
        if (!ctx.over() && (!bare(k) || ctx.roomFor(ctx.after1))) return part(k, kids.length, true);
        ctx.undo(head);
      }
      return top ? ctx.leadBreak(u, kids, say1) : null;
    }
    // (a paragraph of the background, or the case on screen: a patient's story is words and breaks between sentences as the background does, so a heading need not leave the
    // column's foot blank over a case that is longer than the room left (15 Dec, the text never waits: a third of the short columns on the 8 talks stood over a case))
    const via = u.breaks ? [] : ctx.caseVia(u.el), p = u.breaks ? u.el.firstElementChild : via ? via.at(-1)! : null, text = p?.textContent ?? '';
    if (!p) return null;
    const said = sentencesOf(text);
    const piece = (words: string, cont: boolean, on: boolean, end = on): Unit => {
      const el = u.el.cloneNode(false) as HTMLElement, q = p.cloneNode(false) as HTMLElement;
      q.textContent = words;
      // (the case's own boxes between the unit and its paragraph, each a shell, marked as going on where the piece does)
      let at = el;
      for (const box of (via ?? []).slice(0, -1)) { const c = box.cloneNode(false) as HTMLElement; if (cont) c.classList.add('cont'); at.append(c); at = c; }
      at.append(q);
      if (cont) el.classList.add('cont');
      // (the grid's set-down belongs to the piece under the plate, not to one that goes on in the next column)
      if (on) el.style.removeProperty('margin-top');
      return { ...u, el, first: u.first && !cont, last: cont ? u.last : false, goesOn: on ? true : u.goesOn, tail: end ? u.tail : undefined };
    };
    const part = (from: number, to: number, cont: boolean): Unit => piece(said.slice(from, to).join(' '), cont, from > 0, to === said.length);
    const own = u.el.classList.contains('cont');
    // (a piece under a heading at the column's foot needs two lines (owner, 17 Dec); elsewhere more than two, broken at word boundaries)
    const lastIn = ctx.placed.at(-1), minHead = lastIn && o.rule?.twoLine !== false && ctx.within(lastIn.el, ctx.col) && lastIn.from === u.from && ctx.headOnly(lastIn) ? HEAD_CHARS : WIDOW_CHARS;
    const words = wordBits(text);
    const byWords = (atLeast: number): Unit | null => {
      let a = 0, b = words.length - 1;
      while (a < b) {
        const k = Math.ceil((a + b) / 2), head = piece(words.slice(0, k).join(' '), own, false);
        ctx.put(head);
        const o1 = ctx.over();
        ctx.undo(head);
        if (o1) b = k - 1; else a = k;
      }
      const head = words.slice(0, a).join(' '), tail = words.slice(a).join(' ');
      if (head.length <= minHead || (atLeast > 0 && head.length < atLeast + LINES_CHARS) || tail.length < WIDOW_CHARS) return null;
      if (o.rule && minHead < WIDOW_CHARS && head.length <= WIDOW_CHARS) o.rule.fired++;
      ctx.put(piece(head, own, false));
      return piece(tail, true, true);
    };
    if (said.length < 2) return byWords(0);
    // (no 1-line widow at foot/head, except HEAD_CHARS under a heading)
    const widow = (from: number, to: number): boolean => to - from < 2 && (said[from]?.length ?? 0) < (from === 0 ? minHead : WIDOW_CHARS);
    let lo = 0, hi = said.length - 1;
    while (lo < hi) {
      const k = Math.ceil((lo + hi) / 2), head = part(0, k, u.el.classList.contains('cont'));
      ctx.put(head);
      const o1 = ctx.over();
      ctx.undo(head);
      if (o1) hi = k - 1; else lo = k;
    }
    // (a tail of one short sentence: one sentence less stays, so two go on)
    if (lo > 1 && widow(lo, said.length)) lo--;
    const ok = !(lo < 1 || widow(0, lo) || widow(lo, said.length));
    const finer = byWords(ok ? said.slice(0, lo).join(' ').length : 0);
    if (finer) return finer;
    if (!ok) return null;
    if (o.rule && minHead < WIDOW_CHARS && said.slice(0, lo).join(' ').length < WIDOW_CHARS) o.rule.fired++;
    ctx.put(part(0, lo, own));
    return part(lo, said.length, true);
  };
}
