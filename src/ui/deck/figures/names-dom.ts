// The figures' names laid on paper, on the printed SVG itself (owner's rules, 13 Dec 2026, for every figure of every talk and custom deck): crowded edge names in a column beside the drawing,
// before the notes are laid out (the column widens the figure, and the words wrap its new outline); then, once each figure's printed width is known, every name grown toward 8 pt, slid off
// the vessel strokes and kept out of the faded edge, its leader redrawn to where it now stands. The numbers are all grow.ts (pure, tested in node); this file only reads and writes the SVG.
import { GROW_MAX, NAME_AIR, PLATE_AIR,
  PRINT_GUESSES_MM, aboutTransform, columnK, edgeColumns, evenName, fadeInset, growTransform, linkLeaders, parseName, placeFit, stackOf, stackedAt, strayNames, widenRows,
  type Ink, type Laid, type Link, type NameBox, type NameIn, type NameText, type Pt, type Stack } from './grow.ts';
import { FEATHER, GRID_W, SEAM, parseInkAttr, parseWrapAttr, wrapAttr } from './wrap.ts';

const SVG_NS = 'http://www.w3.org/2000/svg';
const kids = (e: Element): Element[] => Array.from(e.children);
const tag = (e: Element): string => e.tagName.toLowerCase();
const num = (e: Element, a: string): number => Number(e.getAttribute(a));
const r1 = (v: number): string => String(Math.round(v * 10) / 10);
// (an svg element's className is not a string: its class attribute is read instead)
const hasCls = (e: Element, cls: string): boolean => (typeof e.className === 'string' ? e.className : (e.getAttribute('class') ?? '')).split(' ').includes(cls);

/** A figure's view box (its left and top may be below 0 once a column widens it), or null. */
export function viewBoxOf(svg: Element): { x: number; y: number; w: number; h: number } | null {
  const m = /^(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)$/.exec(svg.getAttribute('viewBox') ?? '');
  return m ? { x: Number(m[1]), y: Number(m[2]), w: Number(m[3]), h: Number(m[4]) } : null;
}
/** The picture's size in the view's units (the figure's one image, at its origin); the view itself where there is none. */
function picOf(svg: Element, vb: { w: number; h: number }): { w: number; h: number } {
  const im = kids(svg).find((e) => tag(e) === 'image'), w = im ? num(im, 'width') : 0, h = im ? num(im, 'height') : 0;
  return w > 0 && h > 0 ? { w, h } : { w: vb.w, h: vb.h };
}

const nameEls = (svg: Element): Element[] => kids(svg).filter((g) => tag(g) === 'g' && g.getAttribute('data-name') != null);
const textsOf = (g: Element): NameText[] => kids(g).map((t) => ({ x: num(t, 'x'), y: num(t, 'y'), size: num(t, 'font-size'), ...(t.getAttribute('data-val') != null ? { val: true } : {}) }));
/** The name in two lines, when it is all text (a chip's ground would need its own shape). */
const stackFor = (g: Element, b: NameBox): Stack | null => (kids(g).every((t) => tag(t) === 'text' && num(t, 'font-size') > 0) ? stackOf(b, textsOf(g)) : null);

/** Sets the name's texts in two lines, aligned to the box's left or right, and keeps the new box on the group. */
function setStacked(g: Element, s: Stack, align: 'l' | 'r'): void {
  for (const t of kids(g)) {
    const p = stackedAt(s, { x: num(t, 'x'), y: num(t, 'y'), size: num(t, 'font-size') }, align);
    t.setAttribute('x', r1(p.x));
    t.setAttribute('y', r1(p.y));
  }
  g.setAttribute('data-name', boxAttr(s.box));
}
const boxAttr = (b: NameBox): string => [b.x, b.y, b.w, b.h, b.f].map(r1).join(' ');
/** Moves every text and ground of the name by `dx`, `dy`. */
function shift(g: Element, dx: number, dy: number): void {
  for (const t of kids(g)) {
    if (t.getAttribute('x') != null) t.setAttribute('x', r1(num(t, 'x') + dx));
    if (t.getAttribute('y') != null) t.setAttribute('y', r1(num(t, 'y') + dy));
  }
}

/** The leaders' dots and the leaders (each its element and two ends) the app drew straight on the figure. */
function marksOf(svg: Element): { dots: Pt[]; leads: { el: Element; ends: readonly [Pt, Pt] }[] } {
  const dots: Pt[] = [], leads: { el: Element; ends: readonly [Pt, Pt] }[] = [];
  for (const e of kids(svg)) {
    if (tag(e) === 'line') leads.push({ el: e, ends: [{ x: num(e, 'x1'), y: num(e, 'y1') }, { x: num(e, 'x2'), y: num(e, 'y2') }] });
    if (tag(e) !== 'rect') continue;
    const x = num(e, 'x'), y = num(e, 'y'), w = num(e, 'width'), h = num(e, 'height');
    // (a dot: the small rounded square at a leader's vessel end; a leader: a box one pixel thin)
    if (Math.abs(w - h) < 0.3 && w >= 4 && w <= 8 && num(e, 'rx') >= w / 2 - 0.6) dots.push({ x: x + w / 2, y: y + h / 2 });
    else if (h <= 1.5 && w > 3) leads.push({ el: e, ends: [{ x, y: y + h / 2 }, { x: x + w, y: y + h / 2 }] });
    else if (w <= 1.5 && h > 3) leads.push({ el: e, ends: [{ x: x + w / 2, y }, { x: x + w / 2, y: y + h }] });
  }
  return { dots, leads };
}
/** A leader's paint, whichever way the app drew it: a line's stroke, a thin box's fill. */
function leadPaint(el: Element): { color: string; w: string; op: string | null } {
  const line = tag(el) === 'line';
  return { color: el.getAttribute(line ? 'stroke' : 'fill') ?? 'currentColor', w: line ? el.getAttribute('stroke-width') ?? '1' : r1(Math.min(num(el, 'width'), num(el, 'height'))),
    op: el.getAttribute('opacity') };
}
function make(svg: Element, name: string, attrs: Record<string, string | null>): Element {
  const e = svg.ownerDocument.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  return e;
}

/**
 * Crowded edge columns (grow.ts edgeColumns), before the notes are laid out: the names move to their column (a long one in two lines), their straight leaders give way to elbow leaders, the
 * view widens to hold the column and the figure's outline (`data-wrap`, `data-wrap-l`) takes in the column and the picture's new place. A figure with no crowded edge is left as it is.
 */
export function columnNames(svg: Element): void {
  const vb = viewBoxOf(svg), groups = nameEls(svg);
  if (!vb || vb.x !== 0 || vb.y !== 0 || groups.some((g) => g.getAttribute('data-col') != null)) return;
  const pic = picOf(svg, vb), boxes = groups.map((g) => parseName(g.getAttribute('data-name')));
  const ok = boxes.flatMap((b, i) => (b ? [{ b, g: groups[i]! }] : []));
  if (ok.length < 3) return;
  const names: NameIn[] = ok.map(({ b, g }) => ({ box: b, two: stackFor(g, b) }));
  const { dots, leads } = marksOf(svg);
  const links = linkLeaders(names.map((n) => n.box), dots, leads.map((l) => l.ends), pic.w);
  // (the names no clear ground holds, judged at the size the figure is guessed to print, may join a column the figure has, a leader to where each stood)
  const faded = svg.getAttribute('data-plate') == null && svg.getAttribute('data-wrap') != null;
  const where = { ink: parseInkAttr(svg.getAttribute('data-ink')), inset: faded ? fadeInset(pic, SEAM, GRID_W, FEATHER) : svg.getAttribute('data-plate') != null ? PLATE_AIR * pic.w : 0 };
  // (judged at the largest and at a smaller size the figure may print at: a smaller print gives the names less ground)
  const stray = [...new Set(PRINT_GUESSES_MM.flatMap((mm) => strayNames(names, pic, mm / pic.w, where)))].sort((a, b) => a - b);
  const strays = stray.map((i): Link => links.find((l) => l.name === i) ?? { name: i, dot: { x: names[i]!.box.x + names[i]!.box.w / 2, y: names[i]!.box.y + names[i]!.box.h / 2 }, lead: -1, at: 0 });
  const cols = edgeColumns(names, links, pic, GROW_MAX, strays);
  if (!cols.names.length) return;
  const gone = new Set<Element>(), paths: Element[] = [], spans: [number, number, number, number][] = [];
  for (const c of cols.names) {
    const g = ok[c.name]!.g, n = names[c.name]!;
    let at = n.box;
    if (c.two && n.two) { setStacked(g, n.two, c.side === 'l' ? 'r' : 'l'); at = n.two.box; }
    shift(g, c.box.x - at.x, c.box.y - at.y);
    g.setAttribute('data-name', boxAttr(c.box));
    g.setAttribute('data-col', `${c.side} ${r1(c.about.x)} ${r1(c.about.y)}`);
    const old = c.lead >= 0 ? leads[c.lead]!.el : null, paint = old ? leadPaint(old) : { color: nameInk(g), w: r1(FAR_LEAD.w * pic.w), op: FAR_LEAD.op };
    if (old) gone.add(old);
    // (a name that had no leader of its own marks where it stood with a small dot, as the app marks a leader's vessel end)
    if (!old) paths.push(make(svg, 'circle', { cx: r1(c.path[0].x), cy: r1(c.path[0].y), r: r1(DOT_R * pic.w), fill: paint.color, opacity: '0.85' }));
    paths.push(make(svg, 'path', { d: `M${c.path.map((p) => `${r1(p.x)} ${r1(p.y)}`).join(' L')}`, fill: 'none', stroke: paint.color, 'stroke-width': paint.w,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: paint.op }));
    // (what the column takes beside the picture, at the most its names grow: the words lay their lines clear of it)
    const xs = [...c.path.map((p) => p.x), c.side === 'l' ? c.about.x - c.box.w * GROW_MAX : c.about.x + c.box.w * GROW_MAX];
    const hh = (c.box.h * GROW_MAX) / 2, ys = [c.about.y - hh, c.about.y + hh, c.path[0].y];
    spans.push([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]);
  }
  // (the elbow leaders run over the picture and under every name, where the straight ones were)
  const im = kids(svg).find((e) => tag(e) === 'image');
  svg.replaceChildren(...kids(svg).flatMap((e) => (gone.has(e) ? [] : e === im ? [e, ...paths] : [e])));
  const { l, r } = cols.ext, W = pic.w + l + r;
  svg.setAttribute('viewBox', `${r1(-l)} 0 ${r1(W)} ${r1(vb.h)}`);
  if (svg.getAttribute('width') != null) svg.setAttribute('width', r1(W));
  for (const [attr, fromRight] of [['data-wrap', false], ['data-wrap-l', true]] as const) {
    const rows = parseWrapAttr(svg.getAttribute(attr));
    if (rows) svg.setAttribute(attr, wrapAttr(widenRows(rows, pic, cols.ext, spans, fromRight)));
  }
}

/**
 * A name with no structure and no number in it: every word is the unit or the tail of a reading ("mmHg above healthy", "healthy"), its name and number having been cut off where the screen wrapped or
 * clipped the label. A label that names nothing is worse than none (owner's audit, 14 Dec 2026: an orphan "mmHg above healthy" under Fig. 20), so it is left off the page.
 */
export function orphan(g: Element): boolean {
  const words = kids(g).filter((t) => tag(t) === 'text').flatMap((t) => (t.textContent ?? '').trim().split(/\s+/)).filter(Boolean);
  // (lower case as a reading's tail is: a label "Healthy" that names a reference is not one)
  return words.length > 0 && words.every((w) => /^(mmHg|above|vs\.?|healthy)$/.test(w));
}

/**
 * Every name of a figure set at one size (grow.ts evenName): the value and unit the app sets larger than the words come down to the words' size, the value in bold, the words keep their
 * line, and the name's box is its new one. Before the columns and the wrap are made, so they are judged on the names as printed. A name already at one size is left as it is.
 */
export function evenNames(svg: Element): void {
  for (const g of nameEls(svg)) {
    if (orphan(g)) { svg.replaceChildren(...kids(svg).filter((e) => e !== g)); continue; }
    const b = parseName(g.getAttribute('data-name'));
    if (!b || g.getAttribute('data-even') != null || !kids(g).every((t) => tag(t) === 'text' && num(t, 'font-size') > 0)) continue;
    const e = evenName(b, textsOf(g));
    if (!e) continue;
    const y = num(kids(g).reduce((a, t) => (num(t, 'x') < num(a, 'x') ? t : a), kids(g)[0]!), 'y');
    for (const t of kids(g)) {
      const x0 = num(t, 'x'), s0 = num(t, 'font-size'), sw = t.getAttribute('stroke-width');
      t.setAttribute('x', r1(e.at.get(x0) ?? x0));
      t.setAttribute('y', r1(y));
      t.setAttribute('font-size', r1(e.size));
      // (a halo is a share of the letters' size)
      if (sw != null && s0 > 0) t.setAttribute('stroke-width', r1((Number(sw) * e.size) / s0));
      if (e.val != null && x0 >= e.val - 0.01) { t.setAttribute('data-val', ''); t.setAttribute('font-weight', '700'); }
    }
    g.setAttribute('data-name', boxAttr(e.box));
    g.setAttribute('data-even', '');
  }
}

/** A name's words with no reading (a structure, "Arteriole"), lower case, or null where it carries a number. Each text is drawn twice (halo, then fill). */
function wordsOnly(g: Element): string | null {
  const texts = kids(g).filter((t) => tag(t) === 'text').flatMap((t) => (t.textContent ?? '').trim().split(/\s+/)).filter(Boolean);
  if (!texts.length || texts.some((w) => /\d/.test(w))) return null;
  const half = texts.length / 2, drawnTwice = Number.isInteger(half) && texts.slice(0, half).join(' ') === texts.slice(half).join(' ');
  return (drawnTwice ? texts.slice(0, half) : texts).join(' ').toLowerCase();
}

/**
 * The panels of a figure group name a structure once (owner's rule: no repeated words): a name with no reading that the first panel already carries is left off the panels after it, with its
 * dot and its leader. Their readings stay: "Sinusoids 9.4" is a different number in each panel. Leaves the later panels room for the names that differ.
 */
export function dropRepeats(svgs: readonly Element[]): void {
  const first = svgs[0];
  if (!first || svgs.length < 2) return;
  const seen = new Set(nameEls(first).map(wordsOnly).filter((w): w is string => !!w));
  for (const svg of svgs.slice(1)) dropNames(svg, (g) => { const w = wordsOnly(g); return !!w && seen.has(w); });
}

/** A name that reads no rise ("Right atrium 0.0 mmHg above healthy"): clutter on a figure where the part is normal (critic, 14 Dec 2026). Only a rise over healthy: an absolute 0.0 is kept. */
export function zeroRise(g: Element): boolean {
  const said = kids(g).filter((t) => tag(t) === 'text').map((t) => (t.textContent ?? '').trim()).join(' ');
  return /(^|\s)[-\u2212]?0\.0(\s|$)/.test(said) && /(above|vs\.?)\s+healthy/.test(said);
}

/** Leaves the names `gone` says off a figure, each with its dot and its leader. */
function dropNames(svg: Element, gone: (g: Element) => boolean): void {
  const gs = nameEls(svg), vb = viewBoxOf(svg), repeats = gs.filter(gone);
  if (!repeats.length || !vb) return;
  const boxes = gs.map((g) => parseName(g.getAttribute('data-name')));
  const out = new Set<Element>(repeats);
  if (!boxes.some((b) => !b)) {
    const { dots, leads } = marksOf(svg);
    const links = linkLeaders(boxes as NameBox[], dots, leads.map((l) => l.ends), vb.w);
    for (const g of repeats) {
      const link = links.find((l) => l.name === gs.indexOf(g));
      if (!link) continue;
      out.add(leads[link.lead]!.el);
      // (the dot at the vessel's end of that leader: the small rounded box the app drew on it)
      for (const e of kids(svg)) {
        if (tag(e) !== 'rect') continue;
        const w = num(e, 'width'), h = num(e, 'height');
        if (Math.abs(w - h) < 0.3 && w >= 4 && w <= 8 && Math.hypot(num(e, 'x') + w / 2 - link.dot.x, num(e, 'y') + h / 2 - link.dot.y) < 0.5) out.add(e);
      }
    }
  }
  svg.replaceChildren(...kids(svg).filter((e) => !out.has(e)));
}

/** Every figure under `root` (each `.fig-pic`'s svg) through evenNames, then columnNames. */
export function columnAll(root: Element): void {
  const panels = kids(root).filter((k) => hasCls(k, 'fig-pic') && hasCls(k, 'gp')).map((k) => kids(k)[0]).filter((e): e is Element => !!e && tag(e) === 'svg');
  dropRepeats(panels);
  for (const k of kids(root)) {
    if (!hasCls(k, 'fig-pic')) { columnAll(k); continue; }
    const svg = kids(k)[0];
    // (a panel of a figure group keeps its shape: the group is laid out as one picture, figures/group.ts)
    if (svg && tag(svg) === 'svg') { dropNames(svg, zeroRise); evenNames(svg); if (!hasCls(k, 'gp')) columnNames(svg); }
  }
}

/**
 * A figure's names on paper, now that it prints `figMm` wide: each grown toward 8 pt and slid off the ink and out of the faded edge (grow.ts placeNames), a column's names grown about their
 * column's edge, and each moved name's straight leader redrawn from its dot to the name's nearest side. `rightMm(y0, y1)` / `leftMm(y0, y1)`: how far a name may reach, mm from the figure's
 * left, between those heights (mm from its top): the words beside a plate.
 */
export function layNames(svg: Element, figMm: number, rightMm?: (y0: number, y1: number) => number, leftMm?: (y0: number, y1: number) => number): void {
  const vb = viewBoxOf(svg), groups = nameEls(svg);
  if (!vb || !(figMm > 0) || !groups.length) return;
  const unit = figMm / vb.w, pic = picOf(svg, vb), panel = !!svg.parentElement && hasCls(svg.parentElement, 'gp'), plate = svg.getAttribute('data-plate') != null;
  const mm = (y: number): number => (y - vb.y) * unit, toX = (x: number): number => x / unit + vb.x;
  for (const g of groups) {
    const col = /^[lr] (-?[\d.]+) (-?[\d.]+)$/.exec(g.getAttribute('data-col') ?? ''), b = parseName(g.getAttribute('data-name'));
    if (!col || !b) continue;
    const k = columnK(b.f, unit);
    if (k > 1) g.setAttribute('transform', aboutTransform({ x: Number(col[1]), y: Number(col[2]) }, k));
  }
  const ok = groups.flatMap((g) => { const b = g.getAttribute('data-col') == null ? parseName(g.getAttribute('data-name')) : null; return b ? [{ b, g }] : []; });
  if (!ok.length) return;
  const names: NameIn[] = ok.map(({ b, g }) => ({ box: b, two: stackFor(g, b) }));
  const { dots, leads } = marksOf(svg);
  const links = linkLeaders(names.map((n) => n.box), dots, leads.map((l) => l.ends), pic.w);
  // (a plate is clipped whole, and a figure with no wrap design wears no fade: only the faded picture keeps its names inside its fade)
  const faded = svg.getAttribute('data-plate') == null && svg.getAttribute('data-wrap') != null;
  const { laid } = placeFit(names, pic, unit, {
    ...(rightMm ? { right: (y0: number, y1: number) => toX(rightMm(mm(y0), mm(y1))) } : {}),
    ...(leftMm ? { left: (y0: number, y1: number) => toX(leftMm(mm(y0), mm(y1))) } : {}),
    ink: panel ? withLetter(parseInkAttr(svg.getAttribute('data-ink')), pic, unit) : parseInkAttr(svg.getAttribute('data-ink')),
    inset: faded ? fadeInset(pic, SEAM, GRID_W, FEATHER) : svg.getAttribute('data-plate') != null ? PLATE_AIR * pic.w : 0,
    // (a panel of a group or a plate has no column beside it: a name no ground nearby holds goes to clear ground anywhere in the panel, a leader back to where it stood)
    ...(panel || plate ? { anywhere: true } : {}),
  });
  // (an organ's caption stands for orientation: it is left out where it cannot stand on clear ground or clear of another name,
  // as a textbook leaves a label off a crowded figure; owner's audit, 14 Dec 2026, "leave out names the section doesn't need")
  const dropped = droppedCaptions(ok.map((o) => o.g), names, laid, pic.w);
  const swap = new Map<Element, Element>(), added: Element[] = [];
  laid.forEach((gr, i) => {
    const { g } = ok[i]!, n = names[i]!;
    if (dropped.has(g)) return;
    let box = n.box;
    if (gr.two && n.two) { setStacked(g, n.two, 'l'); box = n.two.box; }
    if (!(gr.k > 1 || gr.dx || gr.dy || gr.two)) return;
    g.setAttribute('transform', growTransform(box, gr));
    // (its leader from its dot to the nearest side of where the name now stands; one whose dot the name now covers is left as it was)
    const link = links.find((x) => x.name === i);
    const w = box.w * gr.k, h = box.h * gr.k, x = box.x + box.w / 2 - w / 2 + gr.dx, y = box.y + box.h / 2 - h / 2 + gr.dy;
    if (!link) {
      // (a name with no leader of its own that went far for clear ground draws one, from where it stood to the nearest side of where it stands: grow.ts slideOff)
      if (!gr.from) return;
      const end = { x: Math.max(x, Math.min(x + w, gr.from.x)), y: Math.max(y, Math.min(y + h, gr.from.y)) };
      // (in the name's own ink, as the app draws a name's leader)
      const ink = kids(g).find((e) => tag(e) === 'text')?.getAttribute('fill') ?? 'currentColor';
      added.push(make(svg, 'line', { x1: r1(gr.from.x), y1: r1(gr.from.y), x2: r1(end.x), y2: r1(end.y), stroke: ink, 'stroke-width': r1(FAR_LEAD.w * pic.w),
        'stroke-linecap': 'round', opacity: FAR_LEAD.op }));
      return;
    }
    const end = { x: Math.max(x, Math.min(x + w, link.dot.x)), y: Math.max(y, Math.min(y + h, link.dot.y)) };
    if (end.x === link.dot.x && end.y === link.dot.y) return;
    const el = leads[link.lead]!.el, from = leads[link.lead]!.ends[link.at];
    if (tag(el) === 'line') {
      const e = link.at === 0 ? '2' : '1';
      el.setAttribute(`x${e}`, r1(end.x));
      el.setAttribute(`y${e}`, r1(end.y));
      return;
    }
    const p = leadPaint(el);
    swap.set(el, make(svg, 'line', { x1: r1(from.x), y1: r1(from.y), x2: r1(end.x), y2: r1(end.y), stroke: p.color, 'stroke-width': p.w, 'stroke-linecap': 'round', opacity: p.op }));
  });
  if (!swap.size && !added.length && !dropped.size) return;
  // (the leaders drawn here go over the picture and under every name)
  const im = kids(svg).find((e) => tag(e) === 'image');
  svg.replaceChildren(...kids(svg).flatMap((e) => (dropped.has(e) ? [] : e === im ? [e, ...added] : [swap.get(e) ?? e])));
}

/** An organ's caption: its letters all capitals, no number ("SMALL BOWEL", set letter by letter). */
export function organCaption(g: Element): boolean {
  const said = kids(g).filter((t) => tag(t) === 'text').flatMap((t) => (t.textContent ?? '').trim().split(/\s+/)).filter(Boolean);
  // (four letters at least: a short capitals name is a station's abbreviation, "SVC", never left off)
  return said.length > 0 && said.every((w) => /^[A-Z]+$/.test(w)) && said.join('').length >= 4;
}

/** The organ captions a laid figure leaves out: one that still stands on ink, or meets another name, after every name has been placed. */
function droppedCaptions(gs: readonly Element[], names: readonly NameIn[], laid: readonly Laid[], picW: number): Set<Element> {
  const out = new Set<Element>(), pad = NAME_AIR * picW * 0.5;
  const rect = (i: number): { x: number; y: number; w: number; h: number } => {
    const n = names[i]!, g = laid[i]!, b = g.two && n.two ? n.two.box : n.box, w = b.w * g.k, h = b.h * g.k;
    return { x: b.x + b.w / 2 - w / 2 + g.dx, y: b.y + b.h / 2 - h / 2 + g.dy, w, h };
  };
  gs.forEach((g, i) => { if (organCaption(g) && (laid[i]!.cost ?? 0) > 0) out.add(g); });
  const rs = gs.map((_, i) => rect(i));
  gs.forEach((g, i) => {
    if (out.has(g) || !organCaption(g)) return;
    const r = rs[i]!;
    const hit = rs.some((o, j) => j !== i && !out.has(gs[j]!) && r.x < o.x + o.w + pad && o.x < r.x + r.w + pad && r.y < o.y + o.h + pad && o.y < r.y + r.h + pad);
    if (hit) out.add(g);
  });
  return out;
}

/** A panel's letter (handout.ts .gp-no: 1.6 mm in, 0.8 mm down, about 4 mm square) as ink, so no name stands under it. */
const LETTER_MM = { w: 7, h: 6 };
function withLetter(ink: Ink | null, pic: { w: number; h: number }, unit: number): Ink | null {
  if (!ink) return ink;
  const grid = Uint8Array.from(ink.grid), sx = ink.w / pic.w, sy = ink.h / pic.h;
  const c1 = Math.min(ink.w, Math.ceil((LETTER_MM.w / unit) * sx)), r1 = Math.min(ink.h, Math.ceil((LETTER_MM.h / unit) * sy));
  for (let r = 0; r < r1; r++) for (let c = 0; c < c1; c++) grid[r * ink.w + c] = 1;
  return { w: ink.w, h: ink.h, grid };
}

/** A name's own ink: the colour of its first text that is painted (the halo texts are not). */
const nameInk = (g: Element): string => kids(g).map((t) => t.getAttribute('fill') ?? '').find((f) => f && f !== 'none' && !/rgba\(0, ?0, ?0, ?0\)/.test(f)) ?? 'currentColor';
/** The radius of the dot at a stray name's leader end, as a share of the picture's width. */
const DOT_R = 2.6 / 818;
/** A leader drawn for a name that went far from where it stood: its width a share of the picture's width, and its opacity. */
const FAR_LEAD = { w: 1.2 / 818, op: '0.7' };
