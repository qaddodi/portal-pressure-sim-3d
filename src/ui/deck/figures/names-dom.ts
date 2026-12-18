// The figures' names laid on paper, on the printed SVG itself (owner's rules, 13 Dec 2026, for every figure of every talk and custom deck): crowded edge names in a column beside the drawing,
// before the notes are laid out (the column widens the figure, and the words wrap its new outline); then, once each figure's printed width is known, every name set on the one type scale, slid off
// the vessel strokes and kept out of the faded edge, its leader redrawn to where it now stands. The numbers are all grow.ts (pure, tested in node); this file only reads and writes the SVG.
import { GROW_MAX, NAME_AIR, NAME_PT, PLATE_AIR,
  PRINT_GUESSES_MM, aboutTransform, inkCost, PRINT_NAME_PT, PRINT_CAPTION_PT, MARK_MM, MARK_PT, LINE_PITCH, VALUE_WEIGHT, UNIT_WEIGHT, emOf, typeSet,
  breakWide, inkSums, nameAir, columnK, edgeColumns, evenName, fadeInset, growTransform, linkLeaders, parseName, placeFit, stackOf, stackedAt, strayNames, widenRows,
  type Ink, type Laid, type Link, type NameBox, type NameIn, type NameText, type Pt, type Stack } from './grow.ts';
import { FEATHER, GRID_W, SEAM, parseInkAttr, parseWrapAttr, wrapAttr } from './wrap.ts';
import { noZeroChange } from './svg.ts';
import type { Item } from '../../shell/figure-image.ts';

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

/** A text the app turned (a probe's reading, a catheter brace's: svg.ts itemSvg writes its turn as the text's own `transform`).
 *  Its x and y are the turn's middle, so a name of turned text is grown and slid as a whole by its group's transform and never
 *  re-set, stacked in two lines or moved to a column by its own x and y. */
const turned = (t: Element): boolean => tag(t) === 'text' && t.getAttribute('transform') != null;
/** Whether a name holds a turned text. */
const hasTurned = (g: Element): boolean => kids(g).some(turned);

/** The point a name's label names (svg.ts anchorAttr), or null. */
const anchorOf = (g: Element): Pt | null => {
  const m = /^(-?[\d.]+) (-?[\d.]+)$/.exec(g.getAttribute('data-anchor') ?? '');
  return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
};
const nameEls = (svg: Element): Element[] => kids(svg).filter((g) => tag(g) === 'g' && g.getAttribute('data-name') != null);
const textsOf = (g: Element): NameText[] => kids(g).map((t) => ({ x: num(t, 'x'), y: num(t, 'y'), size: num(t, 'font-size'), ...(t.getAttribute('data-val') != null ? { val: true } : {}) }));
/** The name in two lines, when it is all text (a chip's ground would need its own shape). */
const stackFor = (g: Element, b: NameBox): Stack | null => (kids(g).every((t) => tag(t) === 'text' && num(t, 'font-size') > 0 && !turned(t)) ? stackOf(b, textsOf(g)) : null);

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
    if (t.getAttribute('cx') != null) t.setAttribute('cx', r1(num(t, 'cx') + dx));
    if (t.getAttribute('cy') != null) t.setAttribute('cy', r1(num(t, 'cy') + dy));
  }
}

/** The numbers of a path's own placing as svg.ts itemSvg writes it, `translate(tx ty) matrix(a b c d e f)`, or null for a path that carries another. */
function pathPlace(el: Element): { at: (x: number, y: number) => Pt; scale: number } | null {
  const m = /^translate\((-?[\d.e-]+) (-?[\d.e-]+)\) matrix\((-?[\d.e-]+) (-?[\d.e-]+) (-?[\d.e-]+) (-?[\d.e-]+) (-?[\d.e-]+) (-?[\d.e-]+)\)$/.exec(el.getAttribute('transform') ?? '');
  if (!m) return null;
  const [tx, ty, a, b, c, d, e, f] = m.slice(1).map(Number) as [number, number, number, number, number, number, number, number];
  return { at: (x, y) => ({ x: a * x + c * y + e + tx, y: b * x + d * y + f + ty }), scale: Math.sqrt(Math.abs(a * d - b * c)) };
}
/** The points of a straight run of path data (absolute M, L, H and V only: how the app draws a leader), or null for any other path (a curve, a brace, a shape). */
function runOf(d: string): Pt[] | null {
  const pts: Pt[] = [];
  const parts = d.match(/[A-Za-z][^A-Za-z]*/g);
  if (!parts || parts.join('') !== d.trim()) return null;
  for (const part of parts) {
    const cmd = part[0]!, nums = (part.slice(1).match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number), last = pts.at(-1);
    if (cmd === 'M' || cmd === 'L') {
      // (one run: a second M starts another stroke, a brace or a bracket's stem, not a leader)
      if (!nums.length || nums.length % 2 || (cmd === 'M' && pts.length)) return null;
      for (let i = 0; i < nums.length; i += 2) pts.push({ x: nums[i]!, y: nums[i + 1]! });
    } else if ((cmd === 'H' || cmd === 'V') && last && nums.length) {
      for (const v of nums) pts.push(cmd === 'H' ? { x: v, y: pts.at(-1)!.y } : { x: pts.at(-1)!.x, y: v });
    } else return null;
  }
  return pts.length >= 2 && pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) ? pts : null;
}
/** A dot as the app draws it, as a small rounded square (a box) or a small filled circle (capture-dom.ts writes a circle as two arcs): its middle in the figure's units, or null for anything else. */
function dotMiddle(e: Element): Pt | null {
  if (tag(e) === 'rect') {
    const x = num(e, 'x'), y = num(e, 'y'), w = num(e, 'width'), h = num(e, 'height');
    return Math.abs(w - h) < 0.3 && w >= 4 && w <= 8 && num(e, 'rx') >= w / 2 - 0.6 ? { x: x + w / 2, y: y + h / 2 } : null;
  }
  if (tag(e) !== 'path' || (e.getAttribute('fill') ?? 'none') === 'none') return null;
  const m = /^M(-?[\d.e-]+) (-?[\d.e-]+)a([\d.e-]+) ([\d.e-]+) 0 1 0 (-?[\d.e-]+) 0a/.exec(e.getAttribute('d') ?? ''), at = pathPlace(e);
  if (!m || !at) return null;
  const r = Number(m[3]);
  return Math.abs(Number(m[3]) - Number(m[4])) < 0.01 && Math.abs(Number(m[5]) - 2 * r) < 0.01 && 2 * r * at.scale >= 4 && 2 * r * at.scale <= 8 ? at.at(Number(m[1]) + r, Number(m[2])) : null;
}
/** A path drawn as a leader: stroked, not filled, a straight run (runOf); its two ends in the figure's units. */
function pathLeader(e: Element): [Pt, Pt] | null {
  if (tag(e) !== 'path' || (e.getAttribute('fill') ?? 'none') !== 'none' || (e.getAttribute('stroke') ?? 'none') === 'none') return null;
  const run = runOf(e.getAttribute('d') ?? ''), at = pathPlace(e);
  if (!run || !at) return null;
  const a = at.at(run[0]!.x, run[0]!.y), b = at.at(run.at(-1)!.x, run.at(-1)!.y);
  return Math.hypot(a.x - b.x, a.y - b.y) > 3 ? [a, b] : null;
}

/** The leaders' dots and the leaders (each its element and two ends) the app drew straight on the figure: a line, a thin box, or a straight path (the catheter stack's leaders and dots are paths,
 *  capture-dom.ts svgShape), so a name that is slid on paper keeps its leader whichever way the app drew it. */
export function marksOf(svg: Element): { dots: Pt[]; leads: { el: Element; ends: readonly [Pt, Pt] }[] } {
  const dots: Pt[] = [], leads: { el: Element; ends: readonly [Pt, Pt] }[] = [];
  for (const e of kids(svg)) {
    if (tag(e) === 'line') leads.push({ el: e, ends: [{ x: num(e, 'x1'), y: num(e, 'y1') }, { x: num(e, 'x2'), y: num(e, 'y2') }] });
    const dm = dotMiddle(e), pl = pathLeader(e);
    if (pl) leads.push({ el: e, ends: pl });
    if (dm) { dots.push(dm); continue; }
    if (tag(e) !== 'rect') continue;
    const x = num(e, 'x'), y = num(e, 'y'), w = num(e, 'width'), h = num(e, 'height');
    // (a leader: a box one pixel thin)
    if (h <= 1.5 && w > 3) leads.push({ el: e, ends: [{ x, y: y + h / 2 }, { x: x + w, y: y + h / 2 }] });
    else if (w <= 1.5 && h > 3) leads.push({ el: e, ends: [{ x: x + w / 2, y }, { x: x + w / 2, y: y + h }] });
  }
  return { dots, leads };
}
/**
 * The small strokes the app drew that are no leader of a name: a catheter's bracket or brace, a tick. A name never stands on one (hvpg Fig. 5: the bracket's foot printed through the "H" of
 * "HVPG", carvedilol Fig. 5 alike). Each is the box of the points of a path of absolute M, L, H and V, in the figure's units, that is stroked and not filled and is under `limit` each way.
 */
export function markBoxes(svg: Element, led: ReadonlySet<Element>, limit: number): NameBox[] {
  const out: NameBox[] = [];
  for (const e of kids(svg)) {
    if (tag(e) !== 'path' || led.has(e) || (e.getAttribute('fill') ?? 'none') !== 'none' || (e.getAttribute('stroke') ?? 'none') === 'none') continue;
    const at = pathPlace(e), parts = (e.getAttribute('d') ?? '').match(/[A-Za-z][^A-Za-z]*/g);
    if (!at || !parts) continue;
    const pts: Pt[] = [];
    let ok = true;
    for (const part of parts) {
      const cmd = part[0]!, nums = (part.slice(1).match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number);
      if ((cmd === 'M' || cmd === 'L') && nums.length >= 2 && nums.length % 2 === 0) for (let i = 0; i < nums.length; i += 2) pts.push({ x: nums[i]!, y: nums[i + 1]! });
      else if ((cmd === 'H' || cmd === 'V') && pts.length && nums.length) for (const v of nums) pts.push(cmd === 'H' ? { x: v, y: pts.at(-1)!.y } : { x: pts.at(-1)!.x, y: v });
      else ok = false;
    }
    if (!ok || pts.length < 2) continue;
    const q = pts.map((t) => at.at(t.x, t.y)), x0 = Math.min(...q.map((t) => t.x)), x1 = Math.max(...q.map((t) => t.x)), y0 = Math.min(...q.map((t) => t.y)), y1 = Math.max(...q.map((t) => t.y));
    if (x1 - x0 <= limit && y1 - y0 <= limit && Math.max(x1 - x0, y1 - y0) > 3) out.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, f: 0 });
  }
  return out;
}
/** A leader's paint, whichever way the app drew it: a line's or a path's stroke (a path's width in its own units, made the figure's), a thin box's fill. */
function leadPaint(el: Element): { color: string; w: string; op: string | null } {
  const stroked = tag(el) === 'line' || tag(el) === 'path';
  const sw = Number(el.getAttribute('stroke-width') ?? 1);
  const w = tag(el) === 'path' ? sw * (pathPlace(el)?.scale ?? 1) : tag(el) === 'line' ? sw : Math.min(num(el, 'width'), num(el, 'height'));
  return { color: el.getAttribute(stroked ? 'stroke' : 'fill') ?? 'currentColor', w: r1(w), op: el.getAttribute('opacity') };
}
function make(svg: Element, name: string, attrs: Record<string, string | null>): Element {
  const e = svg.ownerDocument.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  return e;
}

/** The share of a figure's width, from either side, that counts as a column's own band: a name whose part lies further in does not go to the column (inBand). */
const STRAY_BAND = 0.25;
const inBand = (x: number, w: number): boolean => x < STRAY_BAND * w || x > (1 - STRAY_BAND) * w;
/** A column leader at least this long (a share of the figure's width) is a far leader: it is made visible all the way (seeLeaders). */
const FAR_LEAD_LEN = 0.1;
/** A far leader prints at least this wide, mm, over a paper halo HALO_MM wider each side, so it reads over a busy drawing as a thin rule does in an atlas. */
// lint-ok raw-colour: the printed page's own paper, white whatever the app's look
const LEAD_MIN_MM = 0.2, HALO_MM = 0.16, LEAD_HALO = 'rgba(255, 255, 255, 0.85)', LEAD_OPACITY = '0.92';
const PT_MM = 25.4 / 72;
/** The least a name may print at once it has been made smaller to clear another name (grow.ts SHRINK_FLOOR of 8 pt): under it, the name that matters least is left off the figure instead. */
export const FLOOR_PT = 6;
/** Dense wide microscope views (sinusoid, data-wide with 6+ labels) step down cleanly to 6.5 pt (above FLOOR_PT) so labels fit without crowding or long crossing leaders. */
export const DENSE_WIDE_NAME_PT = 6.5;
/** A caption on a dense wide view prints below that view's names (owner, 17 Dec 2026: the sinusoid's structure names read bigger than its pressures). */
export const DENSE_WIDE_CAPTION_PT = 6;
/** An accessory name (data-rank, the sinusoid's cells and bands) prints on the label step (TYPE.label), under the pressures it stands beside (owner, 17 Dec 2026). */
export const QUIET_PT = 6.8;
const namePtOf = (svg: Element, cap: boolean, count: number, quiet = false): number => {
  const dense = svg.getAttribute('data-wide') != null && count >= 6;
  const pt = cap ? (dense ? DENSE_WIDE_CAPTION_PT : PRINT_CAPTION_PT) : dense ? DENSE_WIDE_NAME_PT : PRINT_NAME_PT;
  return quiet ? Math.min(pt, QUIET_PT) : pt;
};
const quietOf = (g: Element): boolean => g.getAttribute('data-rank') === 'quiet';
/** A name the app already stood in clean ground (an organ's caption, an accessory name) is not slid on paper. */
const stays = (g: Element): boolean => organCaption(g) || quietOf(g);

/** The words of a name as the page reads them (each text once: a name drawn twice, halo and fill, is read once). */
export function nameWords(g: Element): string {
  // (each text is drawn twice, its halo (stroked) under its ink: the ink is read; a name of halo texts alone is read from them)
  const all = kids(g).filter((t) => tag(t) === 'text'), ink = all.filter((t) => t.getAttribute('stroke') == null);
  const words = (ink.length ? ink : all).flatMap((t) => (t.textContent ?? '').trim().split(/\s+/)).filter(Boolean);
  const half = words.length / 2, twice = Number.isInteger(half) && half > 0 && words.slice(0, half).join(' ') === words.slice(half).join(' ');
  return (twice ? words.slice(0, half) : words).join(' ');
}

/** The dots (the small rounded boxes or filled circles the app draws at a leader's vessel end) within half a unit of `at`. */
function dotsAt(svg: Element, at: Pt): Element[] {
  return kids(svg).filter((e) => { const m = dotMiddle(e); return !!m && Math.hypot(m.x - at.x, m.y - at.y) < 0.5; });
}
/** What leaves the figure with `gone` names: each name, its leader and its dot (a dot is only drawn where a name points from it). */
function marksWith(svg: Element, gs: readonly Element[], links: readonly Link[], leads: readonly { el: Element }[], gone: ReadonlySet<Element>): Set<Element> {
  const out = new Set<Element>(gone);
  for (const g of gone) {
    const link = links.find((l) => l.name === gs.indexOf(g));
    if (!link) continue;
    const lead = leads[link.lead];
    if (lead) out.add(lead.el);
    for (const d of dotsAt(svg, link.dot)) out.add(d);
  }
  return out;
}

/**
 * Crowded edge columns (grow.ts edgeColumns), before the notes are laid out: the names move to their column (a long one in two lines), their straight leaders give way to elbow leaders, the
 * view widens to hold the column and the figure's outline (`data-wrap`, `data-wrap-l`) takes in the column and the picture's new place. A figure with no crowded edge is left as it is.
 */
export function columnNames(svg: Element): void {
  const vb = viewBoxOf(svg), groups = nameEls(svg);
  if (!vb || vb.x !== 0 || vb.y !== 0 || groups.some((g) => g.getAttribute('data-col') != null)) return;
  const pic = picOf(svg, vb), boxes = groups.map((g) => parseName(g.getAttribute('data-name')));
  // (a name of turned text stays by its part: a column sets texts by their own x and y, which a turn is about)
  const ok = boxes.flatMap((b, i) => (b && !hasTurned(groups[i]!) ? [{ b, g: groups[i]! }] : []));
  if (ok.length < 3) return;
  const names: NameIn[] = ok.map(({ b, g }) => ({ box: b, two: stackFor(g, b), anchor: anchorOf(g) }));
  const { dots, leads } = marksOf(svg);
  const links = linkLeaders(names.map((n) => n.box), dots, leads.map((l) => l.ends), pic.w, names.map((n) => n.anchor), true);
  for (const l of links) names[l.name]!.led = true;
  // (the names no clear ground holds, judged at the size the figure is guessed to print, may join a column the figure has, a leader to where each stood)
  const faded = svg.getAttribute('data-plate') == null && svg.getAttribute('data-whole') == null && svg.getAttribute('data-wrap') != null;
  const where = { ink: parseInkAttr(svg.getAttribute('data-ink')), inset: faded ? fadeInset(pic, SEAM, GRID_W, FEATHER) : svg.getAttribute('data-plate') != null ? PLATE_AIR * pic.w : 0 };
  // (judged at the largest and at a smaller size the figure may print at: a smaller print gives the names less ground)
  const stray = [...new Set(PRINT_GUESSES_MM.flatMap((mm) => strayNames(names, pic, mm / pic.w, where)))].sort((a, b) => a - b);
  // (a column is for the parts in its own band: a name whose part lies far from both sides stays by its part, where layNames stands it on the nearest ground; owner's audit, 14 Dec 2026,
  // "Central vein 2.7 above healthy sits by the portal triad, 60 mm from the central vein")
  // (its leader runs to the point its label names; a name with neither a leader nor such a point has nothing to point at, and stays by its part)
  const strays = stray.flatMap((i): Link[] => {
    const own = links.find((l) => l.name === i), a = names[i]!.anchor;
    return own ? [own] : a ? [{ name: i, dot: { ...a }, lead: -1, at: 0 }] : [];
  }).filter((l) => inBand(l.dot.x, pic.w));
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
    // (a leader that runs far, or that stands in for a name's own place, is marked: layNames makes it visible all the way at its printed width)
    const far = !old || c.path.slice(1).reduce((a, p, k) => a + Math.hypot(p.x - c.path[k]!.x, p.y - c.path[k]!.y), 0) >= FAR_LEAD_LEN * pic.w;
    paths.push(make(svg, 'path', { d: `M${c.path.map((p) => `${r1(p.x)} ${r1(p.y)}`).join(' L')}`, fill: 'none', stroke: paint.color, 'stroke-width': paint.w,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: paint.op, ...(far ? { 'data-far': '' } : {}) }));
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
    if (!b || g.getAttribute('data-even') != null || hasTurned(g) || !kids(g).every((t) => tag(t) === 'text' && num(t, 'font-size') > 0)) continue;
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
  // (only where the panel shows the same view: the structure stands where the first panel has it. A panel of another view (lobule Fig. 19: the classic lobule, the acinus, the portal
  // lobule) names its own structures, though the words are the same: design lead's N6, 15 Dec 2026, "b and c have no names at all")
  const seen = nameEls(first).flatMap((g) => { const w = wordsOnly(g), at = placeOf(first, g); return w && at ? [{ w, at }] : []; });
  for (const svg of svgs.slice(1)) dropNames(svg, (g) => {
    const w = wordsOnly(g), at = placeOf(svg, g);
    return !!w && !!at && seen.some((o) => o.w === w && Math.hypot(o.at.x - at.x, o.at.y - at.y) <= SAME_VIEW);
  });
}
/** How near, as a share of its panel, a structure stands to where the first panel has it for the two panels to show the same view. */
export const SAME_VIEW = 0.03;
/** Where a name's structure stands in its panel, as shares of the panel's width and height: the point it names, or its own middle. */
function placeOf(svg: Element, g: Element): Pt | null {
  const vb = viewBoxOf(svg), a = anchorOf(g), b = parseName(g.getAttribute('data-name'));
  const p = a ?? (b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : null);
  return vb && p && vb.w > 0 && vb.h > 0 ? { x: (p.x - vb.x) / vb.w, y: (p.y - vb.y) / vb.h } : null;
}

/** A name that reads no rise ("Right atrium 0.0 mmHg above healthy"): clutter on a figure where the part is normal (critic, 14 Dec 2026). Only a rise over healthy: an absolute 0.0 is kept. */
export function zeroRise(g: Element): boolean {
  const said = kids(g).filter((t) => tag(t) === 'text').map((t) => (t.textContent ?? '').trim()).join(' ');
  return /(^|\s)[-\u2212]?0\.0(\s|$)/.test(said) && /(above|vs\.?)\s+healthy/.test(said);
}

/**
 * Each name's change reading that is zero as printed, left off with the name kept (svg.ts noZeroChange, the same rule on the figure as it was saved): a figure saved before that rule read the
 * app's row (the number larger than its "mmHg drop") as two lines and printed "Right hepatic vein 0 mmHg drop" (prehepatic gradients Fig. 2 at 6b1eeecc4; Circulation Fig. 5, design lead 15 Dec).
 */
export function zeroReadings(svg: Element): void {
  for (const g of nameEls(svg)) {
    const texts = kids(g).filter((t) => tag(t) === 'text' && !turned(t));
    const items: Item[] = texts.map((t) => ({ k: 'text', text: t.textContent ?? '', x: num(t, 'x'), y: num(t, 'y'), w: 0,
      font: `normal ${t.getAttribute('font-weight') ?? '400'} ${num(t, 'font-size') || 12}px x`, fill: '', halo: t.getAttribute('stroke') ?? '',
      haloW: Number(t.getAttribute('stroke-width') ?? 0), spacing: 0, rot: 0, alpha: 1 }));
    const keep = new Set(noZeroChange(items));
    if (keep.size < items.length) g.replaceChildren(...kids(g).filter((e) => { const k = texts.indexOf(e); return k < 0 || keep.has(items[k]!); }));
  }
}

/** Leaves the names `gone` says off a figure, each with its dot and its leader. */
function dropNames(svg: Element, gone: (g: Element) => boolean): void {
  const gs = nameEls(svg), vb = viewBoxOf(svg), repeats = gs.filter(gone);
  if (!repeats.length || !vb) return;
  const boxes = gs.map((g) => parseName(g.getAttribute('data-name')));
  let out = new Set<Element>(repeats);
  if (!boxes.some((b) => !b)) {
    const { dots, leads } = marksOf(svg);
    out = marksWith(svg, gs, linkLeaders(boxes as NameBox[], dots, leads.map((l) => l.ends), vb.w, gs.map(anchorOf)), leads, out);
  }
  svg.replaceChildren(...kids(svg).filter((e) => !out.has(e)));
}

/**
 * A reading that names no part: its words are only numbers, units and the words of a change ("+763% vs healthy", "11.6 mmHg above healthy"), its name having been faded, clipped or left off
 * the stage where the screen set it. It would stand alone, or under another name's caption, and read as that name's (Collaterals and varices Fig. 5, "RIGHT ATRIUM +763% vs healthy": a reading
 * must stand with its own vessel's name, owner's audit 14 Dec 2026, item 24), so it is left off with its dot and its leader, as an orphan is. A name with any other word is a real name.
 */
export function nameless(g: Element): boolean {
  const words = nameWords(g).split(/\s+/).filter(Boolean);
  const rest = words.filter((w) => !/\d/.test(w) && !/^(mmHg|mL\/min|L\/min|mL\/day|L|above|below|vs\.?|healthy|higher|lower|than|from|since|drop|rise|rises|fall|up|down|change|%|flow)$/i.test(w));
  return words.length > 0 && !rest.length && words.some((w) => /^(above|below|vs\.?|healthy|higher|lower|than|since|drop|rise|fall|change)$/i.test(w));
}

/** One text of an organ's caption: capitals only, set letter by letter ("S", "T", ...) or letter-spaced ("STOMACH"). A short capitals word with no spacing is a station ("SVC", "HV"), never one. */
function captionText(t: Element): boolean {
  const said = (t.textContent ?? '').trim();
  return tag(t) === 'text' && /^[A-Z][A-Z ]*$/.test(said) && (said.length === 1 || num(t, 'letter-spacing') > 0);
}

/**
 * An organ's caption is its own name and takes no reading line (item 24): where the app's texts of a caption and of another name stand close enough to be grouped as one name (svg.ts
 * nameGroups joins texts within half an em), they are split into two names, each with its own box (the letters' and the words' widths judged from their characters, scaled to the group's
 * own width). The caption stays an organ caption for the placement and the drop rules, and the rest is a name of its own: with its structure's name it stands, without one it is nameless.
 */
export function splitCaptions(svg: Element): void {
  const out: Element[] = [];
  let split = false;
  for (const e of kids(svg)) {
    out.push(e);
    const b = tag(e) === 'g' ? parseName(e.getAttribute('data-name')) : null;
    if (!b || e.getAttribute('data-name') == null) continue;
    const texts = kids(e).filter((t) => tag(t) === 'text' && num(t, 'font-size') > 0), cap = texts.filter(captionText), rest = texts.filter((t) => !captionText(t));
    if (!cap.length || !rest.length || texts.length !== kids(e).length) continue;
    const wide = (t: Element): number => (t.textContent ?? '').trim().length * (0.58 * num(t, 'font-size') + Math.max(0, num(t, 'letter-spacing')));
    const right = Math.max(...texts.map((t) => num(t, 'x') + wide(t))), fit = Math.min(1.4, Math.max(0.6, b.w / Math.max(1, right - b.x)));
    const boxOf = (ts: Element[]): NameBox => {
      const x = Math.min(...ts.map((t) => num(t, 'x'))), f = Math.min(...ts.map((t) => num(t, 'font-size')));
      const y0 = Math.min(...ts.map((t) => num(t, 'y') - 0.625 * num(t, 'font-size'))), y1 = Math.max(...ts.map((t) => num(t, 'y') + 0.625 * num(t, 'font-size')));
      const x1 = Math.max(...ts.map((t) => num(t, 'x') + wide(t) * fit));
      return { x, y: y0, w: Math.max(1, Math.min(x1, b.x + b.w) - x), h: y1 - y0, f };
    };
    const caption = make(svg, 'g', { 'data-name': boxAttr(boxOf(cap)), ...(quietOf(e) ? { 'data-rank': 'quiet' } : {}) });
    const boxRest = boxOf(rest);
    caption.append(...cap);
    e.replaceChildren(...rest);
    e.setAttribute('data-name', boxAttr(boxRest));
    out.push(caption);
    split = true;
  }
  if (split) svg.replaceChildren(...out);
}

/** Every figure under `root` (each `.fig-pic`'s svg) through evenNames, then columnNames. */
/**
 * The notes print every name where the app set it, on the one printed type scale (printType, clearNames), with the app's own leaders, and stack none in a column
 * (design lead, 14 Dec 2026). The render at 39805c89f showed the
 * Lobule's names still moved to a column with no leader to what they name (Lobule Figs 4a and 7, Sites Fig 8), though their captions now carry an anchor: until a moved name is shown,
 * on a real captured figure, to take a leader to its anchor in the same step, nothing moves. Collisions are better than leaders that point at the wrong structure.
 */
export const PRINT_STAY = true;

export function columnAll(root: Element, stay = false): void {
  const panels = kids(root).filter((k) => hasCls(k, 'fig-pic') && hasCls(k, 'gp')).map((k) => kids(k)[0]).filter((e): e is Element => !!e && tag(e) === 'svg');
  dropRepeats(panels);
  for (const k of kids(root)) {
    if (!hasCls(k, 'fig-pic')) { columnAll(k, stay); continue; }
    const svg = kids(k)[0];
    // (a panel of a figure group keeps its shape: the group is laid out as one picture, figures/group.ts)
    if (svg && tag(svg) === 'svg') { splitCaptions(svg); dropNames(svg, (g) => zeroRise(g) || orphan(g) || nameless(g)); zeroReadings(svg);
      const again = repeatNames(svg);
      if (again.size) dropNames(svg, (g) => again.has(g));
      // (staying put, no name is stacked or moved to a column: PRINT_STAY)
      if (!stay) { evenNames(svg); if (!hasCls(k, 'gp')) columnNames(svg); }
    }
  }
}

/**
 * A figure's names on paper, now that it prints `figMm` wide. Staying put (`stay`, PRINT_STAY): each on the one printed type scale where the app set it (stayOnPaper). Moving (after the
 * lecture): each on the same type scale (printType) and slid off the ink and out of the faded edge (grow.ts placeNames), a column's names grown about their
 * column's edge, and each moved name's straight leader redrawn from its dot to the name's nearest side. `rightMm(y0, y1)` / `leftMm(y0, y1)`: how far a name may reach, mm from the figure's
 * left, between those heights (mm from its top): the words beside a plate.
 */
export function layNames(svg: Element, figMm: number, rightMm?: (y0: number, y1: number) => number, leftMm?: (y0: number, y1: number) => number, pageWords = '', stay = false,
  cut: Cut = NO_CUT): void {
  if (stay) stayOnPaper(svg, figMm, pageWords, cut);
  else placeOnPaper(svg, figMm, rightMm, leftMm, pageWords);
  // (then every leader is seen on paper: seeAllLeaders)
  const vb = viewBoxOf(svg);
  if (vb && figMm > 0) seeAllLeaders(svg, figMm / vb.w);
  // (the last step: each line of every name one text, set by the browser that prints it)
  oneTextPerLine(svg);
}

/** How many pairs of a figure's names stand within half a line of each other on the type scale at `figMm` wide, before any is slid (a copy is read). */
export function namesCrowded(svg: Element, figMm: number): number {
  const vb = viewBoxOf(svg), c = svg.cloneNode(true) as Element;
  if (!vb || !(figMm > 0)) return 0;
  printType(c, figMm / vb.w);
  const boxes = nameEls(c).flatMap((g) => { const b = parseName(g.getAttribute('data-name')); return b ? [b] : []; });
  let n = 0;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i]!, b = boxes[j]!, air = 0.5 * LINE_PITCH * Math.min(a.f, b.f);
    if (a.x < b.x + b.w + air && b.x < a.x + a.w + air && a.y < b.y + b.h + air && b.y < a.y + a.h + air) n++;
  }
  return n;
}

/**
 * Each line of a name printed as ONE text that the printing browser sets, with no x of its own for any word, number or unit after the line's first (owner's capture, 14 Dec 2026, Safari:
 * "ortal vei n", a lone "P" on the leader, "10   mmHg"). Every x the notes hold for a name's texts was measured on the screen, in the screen's font, and every step that moves them
 * (evenNames, stackOf, stationsWhole) only estimates the printed widths; a word set at such an x lands on, or far from, the word before it once the page's font sets it. So the texts
 * of each line (in the order the screen read them) become the runs of one text from the line's left: each run a tspan in its own size, weight and ink, a space before it unless it touched
 * the one before on the screen (svg.ts gluedTexts, `data-glue`). A name's halo is set the same way under its letters. The name's box, grounds, place and transform are kept. Done once.
 */
export function oneTextPerLine(svg: Element): void {
  for (const g of nameEls(svg)) {
    if (g.getAttribute('data-lines') != null) continue;
    g.setAttribute('data-lines', '');
    const all = kids(g), texts = all.filter((t) => tag(t) === 'text' && t.getAttribute('transform') == null);
    if (!texts.length) continue;
    // (a halo text is one with a stroke: drawn under every letter, as the app's paint-order: stroke fill)
    const lines: { halo: boolean; y: number; size: number; ts: Element[] }[] = [];
    for (const t of texts) {
      const halo = t.getAttribute('stroke') != null, y = num(t, 'y'), size = num(t, 'font-size') || 12;
      const line = lines.find((l) => l.halo === halo && Math.abs(l.y - y) < 0.35 * Math.min(l.size, size));
      if (line) line.ts.push(t);
      else lines.push({ halo, y, size, ts: [t] });
    }
    const set = (l: (typeof lines)[number]): Element => {
      const first = l.ts[0]!, x = Math.min(...l.ts.map((t) => num(t, 'x')));
      const line = make(svg, 'text', { x: r1(x), y: first.getAttribute('y'), 'dominant-baseline': first.getAttribute('dominant-baseline') ?? 'central', 'font-size': first.getAttribute('font-size'),
        'data-line': '' });
      l.ts.forEach((t, k) => {
        const run = make(svg, 'tspan', {});
        for (const a of t.getAttributeNames()) {
          if (a === 'x' || a === 'y' || a === 'dominant-baseline' || a === 'data-glue') continue;
          // (opacity is not a tspan's: it is said as the run's fill and stroke opacity)
          if (a === 'opacity') { run.setAttribute('fill-opacity', t.getAttribute(a)!); run.setAttribute('stroke-opacity', t.getAttribute(a)!); continue; }
          run.setAttribute(a, t.getAttribute(a)!);
        }
        const said = (t.textContent ?? '').trim();
        run.textContent = k > 0 && t.getAttribute('data-glue') == null ? ` ${said}` : said;
        line.append(run);
      });
      return line;
    };
    const set1 = [...lines.filter((l) => l.halo), ...lines.filter((l) => !l.halo)].map(set);
    g.replaceChildren(...all.filter((e) => !texts.includes(e)), ...set1);
  }
}

/**
 * layNames staying put (PRINT_STAY): every name set on the one printed type scale where the app set it (printType), then the names that meet another slid along their leader, at most two
 * lines, or the less important left off (clearNames). No name is grown or shrunk to fit.
 */
function stayOnPaper(svg: Element, figMm: number, pageWords: string, cut: Cut = NO_CUT): void {
  const vb = viewBoxOf(svg);
  if (!vb || !(figMm > 0) || !nameEls(svg).length) return;
  const unit = figMm / vb.w;
  const pre = new Map(nameEls(svg).map((g) => [g, parseName(g.getAttribute('data-name'))] as const));
  printType(svg, unit);
  standOffMarks(svg, pre, MARK_SHARE * (picOf(svg, vb)?.w ?? vb.w));
  standOffNames(svg, pre, picOf(svg, vb)?.w ?? vb.w);
  const letter = svg.parentElement && hasCls(svg.parentElement, 'gp') ? { w: PANEL_LETTER_MM / unit, h: PANEL_LETTER_MM / unit } : null;
  clearNames(svg, picOf(svg, vb), pageWords, cutRoom(roomOf(vb, picOf(svg, vb), unit), cut, unit), letter);
}

/** A name grown onto a bracket it stood clear of is slid back off it, so the placing does not send it away (prehepatic Fig. 4). */
function standOffMarks(svg: Element, pre: ReadonlyMap<Element, NameBox | null>, limit: number): void {
  const marks = markBoxes(svg, new Set(marksOf(svg).leads.map((l) => l.el)), limit);
  const hit = (a: NameBox, m: NameBox): boolean => a.x < m.x + m.w + MARK_AIR && m.x < a.x + a.w + MARK_AIR && a.y < m.y + m.h + MARK_AIR && m.y < a.y + a.h + MARK_AIR;
  for (const g of nameEls(svg)) {
    const was = pre.get(g), now = parseName(g.getAttribute('data-name'));
    if (!was || !now) continue;
    for (const m of marks) {
      if (!hit(now, m) || hit(was, m)) continue;
      const right = was.x + was.w / 2 > m.x + m.w / 2, dx = right ? m.x + m.w + MARK_AIR - now.x : -(now.x + now.w + MARK_AIR - m.x);
      shift(g, dx, 0);
      g.setAttribute('data-name', boxAttr({ ...now, x: now.x + dx }));
      break;
    }
  }
}

/** Two pointless names that grew into each other are slid apart by half what they lack, before the placing (Fig. 4 FHVP, WHVP). */
function standOffNames(svg: Element, pre: ReadonlyMap<Element, NameBox | null>, picW: number): void {
  const gs = nameEls(svg), wide = (b: NameBox): NameBox => ({ ...b, w: b.w * (1 + WIDTH_SLACK) });
  const gap = (a: NameBox, b: NameBox): { x: number; y: number } => {
    const p = nameAir(a, b, picW);
    return { x: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + p, y: Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + p };
  };
  for (let pass = 0; pass < gs.length; pass++) {
    let moved = false;
    for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
      const wa = pre.get(gs[i]!), wb = pre.get(gs[j]!), a = parseName(gs[i]!.getAttribute('data-name')), b = parseName(gs[j]!.getAttribute('data-name'));
      if (!wa || !wb || !a || !b || anchorOf(gs[i]!) || anchorOf(gs[j]!)) continue;
      const was = gap(wide(wa), wide(wb)), now = gap(wide(a), wide(b));
      if (now.x <= 0 || now.y <= 0 || (was.x > 0 && was.y > 0)) continue;
      const alongY = now.y <= now.x, d = alongY ? now.y : now.x, sgn = (alongY ? a.y + a.h / 2 <= b.y + b.h / 2 : a.x + a.w / 2 <= b.x + b.w / 2) ? -1 : 1;
      const mv = (g: Element, n: NameBox, k: number): void => {
        const dx = alongY ? 0 : k, dy = alongY ? k : 0;
        shift(g, dx, dy);
        g.setAttribute('data-name', boxAttr({ ...n, x: n.x + dx, y: n.y + dy }));
      };
      mv(gs[i]!, a, (sgn * d) / 2);
      mv(gs[j]!, b, (-sgn * d) / 2);
      moved = true;
    }
    if (!moved) break;
  }
}

/** How far a figure's drawing runs past the type area at each side, mm (a bled figure, notes-wrap.ts bleedOf): its names are kept inside the type area, only the drawing bleeds. */
export interface Cut { l: number; r: number }
export const NO_CUT: Cut = { l: 0, r: 0 };
/** The names' room with the bled strip at each side taken off: no name stands in the margin or off the paper (owner, 15 Dec: "huge figures that bleed outside the paper", words in the type area). */
export function cutRoom(room: Room, cut: Cut, unit: number): Room {
  if (!(unit > 0)) return room;
  return { ...room, x0: room.x0 + Math.max(0, cut.l) / unit, x1: room.x1 - Math.max(0, cut.r) / unit };
}

const r2 = (v: number): string => String(Math.round(v * 100) / 100);
const keyOf = (t: Element): string => `${t.getAttribute('x')}|${t.getAttribute('y')}`;
/**
 * A numbered step of the figure (svg.ts isStepName: `data-marker`) printed as the marker the words use (handout.ts `.mk`): a dark disc of MARK_MM with its numeral in paper white, MARK_PT, centred
 * where the number stood. The name's box is the disc, so leaders, clearing and the page's room all see its real shape.
 */
function stepDisc(g: Element, unit: number): void {
  const b = parseName(g.getAttribute('data-name'));
  if (!b) return;
  const ink = nameInk(g), said = nameWords(g), r = (MARK_MM / 2) / unit, size = (MARK_PT * PT_MM) / unit, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const doc = g.ownerDocument, ns = 'http://www.w3.org/2000/svg';
  const disc = doc.createElementNS(ns, 'circle'), text = doc.createElementNS(ns, 'text');
  const ring = { stroke: STEP_RING, 'stroke-width': r2(STEP_RING_MM / unit) };
  for (const [k, v] of Object.entries({ cx: r2(cx), cy: r2(cy), r: r2(r), fill: ink, ...ring, 'data-step-disc': '' })) disc.setAttribute(k, v);
  const lead = emOf(said) * size;
  const face = { 'dominant-baseline': 'central', 'font-weight': '600', 'font-size': r2(size), 'font-family': FIGURE_FACE, fill: STEP_PAPER };
  for (const [k, v] of Object.entries({ x: r2(cx - lead / 2), y: r2(cy), ...face })) text.setAttribute(k, v);
  text.textContent = said;
  g.replaceChildren(disc, text);
  g.setAttribute('data-name', boxAttr({ x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, f: size }));
  g.setAttribute('data-lines', '');
  g.setAttribute('data-typed', '');
}
/** The paper's white, the ring that parts a disc from the picture under it, and the face the figure's names are set in. */
// lint-ok raw-colour: the notes' paper is white; a figure is a picture on it, outside the app's palette
const STEP_RING_MM = 0.25, STEP_PAPER = '#fff', STEP_RING = 'rgba(255, 255, 255, 0.9)';
const FIGURE_FACE = 'Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

/**
 * Every name of a printed figure on the one type scale (grow.ts typeSet): its words, value and unit at PRINT_NAME_PT whatever the figure's printed width, the value's numeral medium and its
 * unit lighter; an organ's caption at PRINT_CAPTION_PT in tracked capitals. Each name keeps the side its leader meets. A turned reading (a catheter's brace) keeps its middle and its turn.
 * The name's box is its new one. Done once.
 */
export function printType(svg: Element, unit: number): void {
  const allNames = nameEls(svg);
  for (const g of allNames) {
    if (g.getAttribute('data-typed') != null) continue;
    g.setAttribute('data-typed', '');
    if (g.getAttribute('data-marker') != null) { stepDisc(g, unit); continue; }
    const cap = organCaption(g), size = (namePtOf(svg, cap, allNames.length, quietOf(g)) * PT_MM) / unit;
    const b = parseName(g.getAttribute('data-name')), texts = kids(g).filter((t) => tag(t) === 'text');
    if (!b || !texts.length) continue;
    const resize = (t: Element): void => {
      const s0 = num(t, 'font-size') || 12, sw = t.getAttribute('stroke-width');
      t.setAttribute('font-size', r2(size));
      // (a halo is a share of the letters' size)
      if (sw != null) t.setAttribute('stroke-width', r2((Number(sw) * size) / s0));
    };
    if (hasTurned(g) && PROBE_READ.test(nameWords(g))) { levelProbe(g, texts, size, resize); continue; }
    if (hasTurned(g)) {
      // (a turned text turns about its middle (svg.ts itemSvg): it keeps that middle at its new width)
      for (const t of texts) {
        const m = /rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\)/.exec(t.getAttribute('transform') ?? '');
        resize(t);
        if (m) t.setAttribute('x', r2(Number(m[2]) - (emOf(t.textContent ?? '') * size) / 2));
      }
      continue;
    }
    const set = typeSet(texts.map((t) => ({ key: keyOf(t), x: num(t, 'x'), y: num(t, 'y'), size: num(t, 'font-size') || 12, said: t.textContent ?? '',
      glue: t.getAttribute('data-glue') != null })), size, anchorOf(g), cap);
    if (!set) continue;
    const k = size / b.f;
    for (const e of kids(g)) {
      if (tag(e) === 'rect' && num(e, 'height') > 1.5 && num(e, 'width') > 1.5) {
        // (a chip's ground: round the name's new box, its margins at the name's new size)
        const x = num(e, 'x'), y = num(e, 'y');
        e.setAttribute('x', r2(set.box.x - (b.x - x) * k)); e.setAttribute('y', r2(set.box.y - (b.y - y) * k));
        e.setAttribute('width', r2(set.box.w + (num(e, 'width') - b.w) * k)); e.setAttribute('height', r2(set.box.h + (num(e, 'height') - b.h) * k));
        continue;
      }
      if (tag(e) !== 'text') continue;
      const p = set.at.get(keyOf(e));
      if (!p) continue;
      resize(e);
      e.setAttribute('x', r2(p.x));
      e.setAttribute('y', r2(p.y));
      if (p.role === 'value') e.setAttribute('font-weight', VALUE_WEIGHT);
      else if (p.role === 'unit') e.setAttribute('font-weight', UNIT_WEIGHT);
      if (cap) e.setAttribute('letter-spacing', r2(set.track));
    }
    g.setAttribute('data-name', boxAttr(set.box));
  }
}

/** A probe's reading (the FibroScan's screen: "23.7 kPa"), which the app turns with the probe's body. */
const PROBE_READ = /\bkPa\b/;
/** How far a probe's level reading stands from the probe's axis, in the screen's units (the body is about 24 across): clear of the probe's drawing. */
export const PROBE_CLEAR = 16;
/**
 * A probe's reading set level on paper, never turned (design lead's N5, 15 Dec 2026: "23.7 kPa" turned with the probe, struck through by it and cut, "28.3 kP"): its number and unit on one
 * line at the name's size, standing beside the probe's screen, PROBE_CLEAR off the probe's axis on the side away from the picture's middle, so the probe never crosses it. The point it
 * names is the probe's screen; clearNames then keeps it inside the figure's box.
 */
function levelProbe(g: Element, texts: Element[], size: number, resize: (t: Element) => void): void {
  const turns = texts.flatMap((t) => {
    const m = /rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\)/.exec(t.getAttribute('transform') ?? '');
    return m ? [{ t, a: Number(m[1]), x: Number(m[2]), y: Number(m[3]) }] : [];
  });
  if (!turns.length) return;
  const th = (turns[0]!.a * Math.PI) / 180, ux = Math.cos(th), uy = Math.sin(th);
  const mid = { x: turns.reduce((s, o) => s + o.x, 0) / turns.length, y: turns.reduce((s, o) => s + o.y, 0) / turns.length };
  // (the reading's texts in the order they read along the probe; a halo and its ink share a place)
  const order = [...new Map([...turns].sort((p, q) => (p.x * ux + p.y * uy) - (q.x * ux + q.y * uy)).map((o) => [`${r1(o.x)} ${r1(o.y)}`, o] as const)).keys()];
  const words = order.map((k) => turns.find((o) => `${r1(o.x)} ${r1(o.y)}` === k)!.t.textContent?.trim() ?? '');
  const widths = words.map((w) => emOf(w) * size), gap = 0.27 * size, w = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, words.length - 1), h = LINE_PITCH * size;
  // (beside the probe: off its axis along its normal, the side away from the picture's middle; the box's reach along that normal is added so no corner meets the probe)
  const svg = g.parentElement, vb = svg ? viewBoxOf(svg) : null, cx = vb ? vb.x + vb.w / 2 : mid.x, cy = vb ? vb.y + vb.h / 2 : mid.y;
  let nx = -uy, ny = ux;
  if (nx * (mid.x - cx) + ny * (mid.y - cy) < 0) { nx = -nx; ny = -ny; }
  const reach = Math.abs(nx) * (w / 2) + Math.abs(ny) * (h / 2), at = { x: mid.x + nx * (PROBE_CLEAR + reach), y: mid.y + ny * (PROBE_CLEAR + reach) };
  const x0 = at.x - w / 2, x = order.map((_, k) => x0 + widths.slice(0, k).reduce((a, b) => a + b, 0) + gap * k);
  for (const o of turns) {
    const k = order.indexOf(`${r1(o.x)} ${r1(o.y)}`);
    o.t.removeAttribute('transform');
    resize(o.t);
    o.t.setAttribute('x', r2(x[k]!));
    o.t.setAttribute('y', r2(at.y));
    o.t.setAttribute('font-weight', NUMERAL_SAID.test(words[k]!) ? VALUE_WEIGHT : UNIT_WEIGHT);
    if (k > 0) o.t.removeAttribute('data-glue');
  }
  g.setAttribute('data-name', boxAttr({ x: x0, y: at.y - h / 2, w, h, f: size }));
  g.setAttribute('data-anchor', `${r1(mid.x)} ${r1(mid.y)}`);
}
const NUMERAL_SAID = /^[+\u2212\u2013-]?\d[\d.,]*%?$/;

/** A name further than this from the point it names (in its own heights) with no leader of its own takes one to it on paper. */
export const LEAD_NEED = 0.6;
/** A leader shorter than this, in its name's heights, once its name is set on paper, is a stub: the name stands at its point and the leader is left off. */
export const STUB = 0.3;
/** The furthest a name is slid along its leader to clear another, in its lines, and the step it is tried at. */
export const CLEAR_LINES = 2;
/** How far, in lines of a name, two names the page mentions are looked for a clear place before they are left met (CLEAR_LINES is the first reach). */
export const FAR_LINES = 8;
const CLEAR_STEP = 0.25;
/** Names that meet or stand on one another's points are placed together, not one at a time: the most names looked for places at once, the directions each is tried in, the reach it grows by
 *  (in its lines), the tries before the search lets go, and how much dearer moving a name that was not in the way is than one that was. */
export const JOINT_MAX = 8, JOINT_DIRS = 24, JOINT_STEP = 0.5, JOINT_NODES = 32000, JOINT_BYSTANDER = 3;
/** How far, in a name's lines, its leader and its words keep from the point another name names (the venule's leader grazing the arteriole's disc read as the arteriole's: design lead's N3, 15 Dec). */
export const POINT_CLEAR = 0.6;
/** How far (in a name's lines) and in how many directions a name still met is looked for a clear place (settleMeets). */
export const SETTLE_LINES = 12, SETTLE_DIRS = 24;
/** A name over this many cells of the strong-ink grid sits on a vessel stroke (the notes proof's rule 4), and is looked for a spot within INK_LINES of its lines that covers fewer. */
export const STROKE_CELLS = 3, INK_LINES = 3;
/** A name with its point (never an organ's caption: it stays on its organ, owner 17 Dec) and no calm place within INK_LINES looks as far as FAR_INK_LINES of where the app set it,
 *  then for the quietest spot: at most RELIEF of its strokes. A name still on a vessel at the end looks LEAVE_LINES, never into PANEL_LETTER_MM (docs/decisions.md). */
export const LEAVE_LINES = 12, PANEL_LETTER_MM = 10;
export const FAR_INK_LINES = 4, AWAY_LINES = 5, RELIEF = [0.25, 0.5, 0.75] as const;
/** A name this many lines from its point, crowded or crossed, is looked for a place nearer it: at most HOME_SHARE of the way it stood; HOME_MET how close to another name is crowded;
 *  HOME_INK a stroke cell's cost in lines. */
/** A stroke the app drew that is smaller than this share of the figure's width, and no leader, is a mark names keep off (MARK_AIR: how close). */
export const MARK_SHARE = 0.12, MARK_AIR = 1;
/** How near a bracket, in a name's lines, a name is its reading. */
export const BESIDE_LINES = 0.5;
/** A name nearer another name's point than its own is set again within OWN_LINES of its lines of its own point (settleMeets), where no point is nearer than OWN_RATIO of its own's distance. */
export const OWN_LINES = 5, OWN_RATIO = 1, OWN_INK = 0.01, TWO_COST = 0.5;
/** How close (in strong-ink cells) a name's words may come to a vessel, and how far (in its lines) it is moved from one (settleMeets). */
export const TOUCH_CELLS = 2, TOUCH_LINES = 1;
/** A one-line name over this many cells of strong ink, with no calm place in one line, is set in two lines where none lies under it (settleMeets). */
export const ACROSS_CELLS = 20, ACROSS_SLACK = 0.25;
export const HOME_FAR_LINES = 4, HOME_SHARE = 0.6, HOME_MET = 0.6, HOME_INK = 0.15;
/** The share of POINT_CLEAR a name's words keep from another name's point: a name beside the arteriole's tip read as the arteriole's (lobule Fig. 1a, design lead's N3 remainder). */
export const WORDS_CLEAR = 0.5;
/** The distance from point p to segment a-b. */
const segDist = (p: Pt, a: Pt, b: Pt): number => {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
};
/** Whether segments a-b and c-d cross (touching at an end is not crossing). */
function crosses(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o = (p: Pt, q: Pt, r: Pt): number => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
/** Whether segment a-b runs through box r (shrunk a little, so a leader that ends on its own name's edge does not count). */
function through(a: Pt, b: Pt, r: { x: number; y: number; w: number; h: number }): boolean {
  const i = { x: r.x + 0.5, y: r.y + 0.5, w: r.w - 1, h: r.h - 1 };
  if (i.w <= 0 || i.h <= 0) return false;
  const inside = (p: Pt): boolean => p.x > i.x && p.x < i.x + i.w && p.y > i.y && p.y < i.y + i.h;
  if (inside(a) || inside(b)) return true;
  const c = [{ x: i.x, y: i.y }, { x: i.x + i.w, y: i.y }, { x: i.x + i.w, y: i.y + i.h }, { x: i.x, y: i.y + i.h }];
  return c.some((p, k) => crosses(a, b, p, c[(k + 1) % 4]!));
}
const nearOn = (p: Pt, r: { x: number; y: number; w: number; h: number }): Pt => ({ x: Math.max(r.x, Math.min(r.x + r.w, p.x)), y: Math.max(r.y, Math.min(r.y + r.h, p.y)) });

/** The box every printed name lies wholly inside: the figure's box as printed (its view, which the notes may have cut down: notes-wrap.ts trimEmpty) within its picture. */
export interface Room { x0: number; y0: number; x1: number; y1: number }
/** The air a name keeps from the figure's box, mm: the tile's rounded corner and the print's own setting of the letters (a name's width is estimated before its font sets it) never
 *  cut a letter off. */
export const EDGE_MM = 1;
/** A share of a name's estimated width that its printed letters may run past the estimate (grow.ts emOf), at its right: kept inside the figure's box too. */
export const WIDTH_SLACK = 0.06;
/** The room the names of a figure printed `unit` mm a unit stand in: its view within its picture, EDGE_MM inside. */
export function roomOf(vb: { x: number; y: number; w: number; h: number }, pic: { w: number; h: number }, unit: number): Room {
  const air = unit > 0 ? EDGE_MM / unit : 0;
  return { x0: Math.max(0, vb.x) + air, y0: Math.max(0, vb.y) + air, x1: Math.min(pic.w, vb.x + vb.w) - air, y1: Math.min(pic.h, vb.y + vb.h) - air };
}
/** Whether a name's box, its slack at its right, lies wholly inside the room. */
export const within = (r: NameBox, room: Room): boolean => r.x >= room.x0 - 0.1 && r.y >= room.y0 - 0.1 && r.x + r.w * (1 + WIDTH_SLACK) <= room.x1 + 0.1 && r.y + r.h <= room.y1 + 0.1;
/**
 * The move that brings a name wholly inside the room, or null where it is inside: along the line from the point it names through the name (its leader) where it has one and that line
 * runs inward, else straight in. A name wider or taller than the room stands at its left or top.
 */
export function inward(b: NameBox, room: Room, a: Pt | null): { dx: number; dy: number } | null {
  const w = b.w * (1 + WIDTH_SLACK);
  const need = (lo: number, hi: number, x: number, size: number): number => (x < lo || size > hi - lo ? lo - x : x + size > hi ? hi - x - size : 0);
  const nx = need(room.x0, room.x1, b.x, w), ny = need(room.y0, room.y1, b.y, b.h);
  if (Math.abs(nx) < 0.01 && Math.abs(ny) < 0.01) return null;
  if (a) {
    // (along the leader: the step t on the line from the name's middle toward the point it names that brings each side in, when the line runs that way)
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, ux = a.x - cx, uy = a.y - cy;
    const tx = nx ? (Math.sign(ux) === Math.sign(nx) && Math.abs(ux) > 0.01 ? nx / ux : -1) : 0, ty = ny ? (Math.sign(uy) === Math.sign(ny) && Math.abs(uy) > 0.01 ? ny / uy : -1) : 0;
    const t = Math.max(tx, ty);
    if (tx >= 0 && ty >= 0 && t <= 1) {
      const m = { ...b, x: b.x + ux * t, y: b.y + uy * t };
      if (within(m, room)) return { dx: ux * t, dy: uy * t };
    }
  }
  return { dx: nx, dy: ny };
}

/**
 * A name wider than the picture's room is set in two lines (grow.ts breakWide), before any name is placed: the picture is clipped to its box, so a name that cannot stand inside it prints with
 * its last letters missing. The texts after the break keep their own offsets, the second line under the first from the box's left.
 */
function breakWideNames(svg: Element, maxW: number): void {
  for (const g of nameEls(svg)) {
    const b = parseName(g.getAttribute('data-name'));
    const br = b ? breakOf(g, b, maxW) : null;
    if (b && br) breakApply(g, b, br);
  }
}
type Break = NonNullable<ReturnType<typeof breakWide>>;
/** The break of a name in two lines at a run's start, or null where it is not all text, or no break leaves both lines within `maxW`. */
function breakOf(g: Element, b: NameBox, maxW: number): Break | null {
  return kids(g).every((t) => tag(t) === 'text' && num(t, 'font-size') > 0 && !turned(t)) ? breakWide(b, textsOf(g), maxW) : null;
}
/** Sets the name's texts in the two lines of `br`, the second under the first from the box's left, and keeps the new box on the group. */
function breakApply(g: Element, b: NameBox, br: Break): void {
  kids(g).forEach((t) => {
    if (num(t, 'x') < br.x1 - 0.01) return;
    t.setAttribute('x', r1(num(t, 'x') - br.x1 + b.x));
    t.setAttribute('y', r1(num(t, 'y') + br.l1));
  });
  g.setAttribute('data-name', boxAttr(br.box));
}

/**
 * The names of a figure set on the type scale that now meet another name (grow.ts nameAir): the less important of the two (an organ's caption, then a name with no reading, then a reading,
 * then a gradient; never one the page's words mention) is slid along its leader, away from the point it names or back toward it, at most CLEAR_LINES of its lines, to the first place clear of
 * every name, wholly inside the figure's box (roomOf), whose leader crosses no other leader and runs through no name; else the other is tried; then each is stepped any way within the same two
 * lines (stepOff); else the less important is left off with its leader and dot
 * (design lead, 15 Dec 2026). A name with no anchor apart from where it stands (a caption on its organ) is never slid. Two names the words both mention stay, met.
 */
function clearNames(svg: Element, pic: { w: number; h: number }, pageWords: string, room: Room = { x0: 0, y0: 0, x1: pic.w, y1: pic.h }, letter: { w: number; h: number } | null = null): void {
  breakWideNames(svg, (room.x1 - room.x0) / (1 + WIDTH_SLACK) - 1);
  const all = nameEls(svg).flatMap((g) => { const b = parseName(g.getAttribute('data-name')); return b ? [{ g, b }] : []; });
  if (!all.length) return;
  const gs = all.map((o) => o.g), boxes = all.map((o) => ({ ...o.b })), anchors = gs.map(anchorOf), said = pageWords.toLowerCase(), kept = gs.map((g) => mentions(said, g));
  const { dots, leads } = marksOf(svg), ends = leads.map((l) => [...l.ends] as [Pt, Pt]);
  const links = linkLeaders(boxes, dots, ends, pic.w, anchors, true), off = new Set<number>(), met = new Set<string>();
  const strokesOff = markBoxes(svg, new Set(leads.map((l) => l.el)), MARK_SHARE * pic.w);
  const rank = (i: number): number => { const w = nameWords(gs[i]!); return organCaption(gs[i]!) ? 0 : /\b(?:HVPG|PPG|PSG|EUS)\b/.test(w) ? 3 : /\d/.test(w) ? 2 : 1; };
  // (of two names alike at a portal tract's corner, the lymphatic and the bile ductule say less than the venule and the arteriole that carry the blood: the corner stack, N3)
  const minor = (i: number): number => (/^(?:hepatic )?lymph$|^lymphatic|^bile ductule$/i.test(structureOf(gs[i]!)) ? 1 : 0);
  const meet = (a: NameBox, b: NameBox): boolean => { const p = nameAir(a, b, pic.w); return a.x < b.x + b.w + p && b.x < a.x + a.w + p && a.y < b.y + b.h + p && b.y < a.y + a.h + p; };
  const leadOf = (i: number): Link | undefined => links.find((l) => l.name === i);
  // (the leader a name now has, from its point to where it stands: the app's own, or the one drawn for it here)
  const mine = new Map<number, { at: number; end: number }>();
  const leaderOf = (j: number): [Pt, Pt] | null => { const l = leadOf(j); if (l) return ends[l.lead]!; const m = mine.get(j); return m ? ends[m.end]! : null; };
  // (another name's leader runs through this box: a name never stands on a leader that is not its own)
  const leaderThrough = (i: number, r: NameBox, free?: Set<number>): boolean => boxes.some((_, j) => {
    if (j === i || off.has(j) || free?.has(j)) return false;
    const l = leaderOf(j);
    return !!l && through(l[0], l[1], r);
  });
  // (the points the other names name, an organ's caption's excepted (a name may stand on an organ); one at its own point is its own)
  const fouled = (i: number, r: NameBox): number[] => {
    const a = anchors[i];
    if (!a) return [];
    const rho = POINT_CLEAR * LINE_PITCH * r.f, e = nearOn(a, r), led = Math.hypot(e.x - a.x, e.y - a.y) > LEAD_NEED * r.h || !!leadOf(i);
    return anchors.flatMap((p, j) => {
      if (!p || j === i || off.has(j) || organCaption(gs[j]!) || Math.hypot(p.x - a.x, p.y - a.y) < rho) return [];
      const q = nearOn(p, r);
      return Math.hypot(q.x - p.x, q.y - p.y) < WORDS_CLEAR * rho || (led && segDist(p, a, e) < rho) ? [j] : [];
    });
  };
  const fouls = (i: number, r: NameBox): boolean => fouled(i, r).length > 0;
  // (where each name stood once the type scale had set it and the room had taken it in: a name is looked for a place within CLEAR_LINES of its lines of that, never walked further by pass on pass)
  let origin = boxes.map((b) => ({ ...b }));
  const drift = (i: number, r: NameBox): number => Math.hypot(r.x + r.w / 2 - origin[i]!.x - origin[i]!.w / 2, r.y + r.h / 2 - origin[i]!.y - origin[i]!.h / 2) / (LINE_PITCH * r.f);
  const fit = (i: number, r: NameBox, a: Pt, own: number | undefined, reach = CLEAR_LINES): boolean => {
    if (drift(i, r) > reach + 0.01) return false;
    if (!within(r, room)) return false;
    if (a.x >= r.x && a.x <= r.x + r.w && a.y >= r.y && a.y <= r.y + r.h) return false;
    if (boxes.some((o, j) => j !== i && !off.has(j) && meet(r, o))) return false;
    const e = nearOn(a, r);
    if (ends.some((l, j) => j !== own && crosses(a, e, l[0], l[1]))) return false;
    if (boxes.some((o, j) => j !== i && !off.has(j) && through(a, e, o))) return false;
    if (leaderThrough(i, r)) return false;
    return !fouls(i, r);
  };
  const slide = (i: number): { dx: number; dy: number } | null => {
    const a = anchors[i], b = boxes[i]!;
    if (!a) return null;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, len = Math.hypot(cx - a.x, cy - a.y);
    if (len < 0.5 * b.h) return null;
    const ux = (cx - a.x) / len, uy = (cy - a.y) / len, line = LINE_PITCH * b.f, own = leadOf(i)?.lead;
    for (let k = 1; k <= CLEAR_LINES / CLEAR_STEP; k++) for (const sgn of [1, -1]) {
      const d = sgn * k * CLEAR_STEP * line, r = { ...b, x: b.x + ux * d, y: b.y + uy * d };
      if (fit(i, r, a, own)) return { dx: ux * d, dy: uy * d };
    }
    return null;
  };
  // (a name whose leader passes another's point, or whose words stand on it, steps off: along its leader first, then any way, the nearest spot within CLEAR_LINES of its lines)
  const stepOff = (i: number): { dx: number; dy: number } | null => {
    const a = anchors[i], b = boxes[i]!;
    if (!a) return null;
    const along = slide(i);
    if (along) return along;
    const line = LINE_PITCH * b.f, own = leadOf(i)?.lead, tries: { dx: number; dy: number; d: number }[] = [];
    for (let k = 1; k <= CLEAR_LINES / CLEAR_STEP; k++) for (let q = 0; q < 16; q++) {
      const d = k * CLEAR_STEP * line, t = (q * Math.PI) / 8;
      tries.push({ dx: d * Math.cos(t), dy: d * Math.sin(t), d });
    }
    return tries.find((m) => fit(i, { ...b, x: b.x + m.dx, y: b.y + m.dy }, a, own)) ?? null;
  };
  // (two names the page's words both mention never go, but never print over each other either: before they are left met, either is looked for a clear spot anywhere in the figure's room, nearest
  // first, up to FAR_LINES of its lines away (owner, 15 Dec 2026: "every element": Lobule Fig. 1 printed 'Portal ve' under 'Central vein 6.7')
  const farOff = (i: number): { dx: number; dy: number } | null => {
    const a = anchors[i], b = boxes[i]!;
    if (!a) return null;
    const line = LINE_PITCH * b.f, own = leadOf(i)?.lead;
    for (let k = 1; k <= FAR_LINES / CLEAR_STEP; k++) for (let q = 0; q < 24; q++) {
      const d = k * CLEAR_STEP * line, t = (q * Math.PI) / 12, m = { dx: d * Math.cos(t), dy: d * Math.sin(t) };
      if (fit(i, { ...b, x: b.x + m.dx, y: b.y + m.dy }, a, own, FAR_LINES)) return m;
    }
    return null;
  };
  const added: Element[] = [], swap = new Map<Element, Element>(), stubs = new Set<Element>();
  const move = (i: number, d: { dx: number; dy: number }): void => {
    const g = gs[i]!, b = boxes[i]!, a = anchors[i];
    shift(g, d.dx, d.dy);
    b.x += d.dx; b.y += d.dy;
    g.setAttribute('data-name', boxAttr(b));
    if (!a) return;
    const e = nearOn(a, b), link = leadOf(i);
    // (its own leader now ends on its new edge; a name the app drew no leader for takes one from the point it names, in its ink, where that point is now off it)
    if (!link) {
      // (a name moved again keeps the one leader it was given: its end on the name goes to the new edge, or the leader goes where the name now stands at its point)
      const had = mine.get(i);
      if (had != null) {
        const lead = added[had.at]!;
        if (Math.hypot(e.x - a.x, e.y - a.y) < 0.5 * b.h) {
          added.splice(had.at, 1);
          ends[had.end] = [{ ...a }, { ...a }];
          mine.delete(i);
          for (const m of mine.values()) if (m.at > had.at) m.at--;
          return;
        }
        lead.setAttribute('x2', r1(e.x)); lead.setAttribute('y2', r1(e.y));
        ends[had.end] = [{ ...a }, e];
        return;
      }
      if (Math.hypot(e.x - a.x, e.y - a.y) < 0.5 * b.h) return;
      const lead = make(svg, 'line', { x1: r1(a.x), y1: r1(a.y), x2: r1(e.x), y2: r1(e.y), stroke: nameInk(g), 'stroke-width': '1', 'stroke-linecap': 'round', 'data-cleared': '',
        'data-for': String(i) });
      mine.set(i, { at: added.length, end: ends.length });
      added.push(lead);
      ends.push([{ ...a }, e]);
      return;
    }
    const el = leads[link.lead]!.el, from = ends[link.lead]![link.at];
    ends[link.lead]![link.at === 0 ? 1 : 0] = e;
    if (tag(el) === 'line') { el.setAttribute(`x${link.at === 0 ? 2 : 1}`, r1(e.x)); el.setAttribute(`y${link.at === 0 ? 2 : 1}`, r1(e.y)); return; }
    const p = leadPaint(el);
    swap.set(el, make(svg, 'line', { x1: r1(from.x), y1: r1(from.y), x2: r1(e.x), y2: r1(e.y), stroke: p.color, 'stroke-width': p.w, 'stroke-linecap': 'round', opacity: p.op }));
  };
  // (names that meet, or stand on another's point, are placed together: see JOINT_* and `together`)
  const together = (seed: number[]): boolean => {
    const line = (i: number): number => LINE_PITCH * boxes[i]!.f;
    const gapTo = (a: NameBox, b: NameBox): number => Math.hypot(Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w), Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h));
    // (how far a name of the set may be looked for a place: the nearest clear place first, within CLEAR_LINES of its lines if there is one, else as far as FAR_LINES)
    const most = FAR_LINES;
    // (the names that may move: those in the way and, nearest first, the ones around them that could make room; a name with no point to lead from is never moved)
    const movable = seed.filter((i) => !!anchors[i] && !off.has(i));
    const near = boxes.map((b, i) => [i, Math.min(...seed.map((k) => gapTo(b, boxes[k]!)))] as const)
      .filter(([i, d]) => !!anchors[i] && !off.has(i) && !seed.includes(i) && d <= CLEAR_LINES * line(i) && !organCaption(gs[i]!)).sort((p, q) => p[1] - q[1]);
    for (const [i] of near) if (movable.length < JOINT_MAX) movable.push(i);
    if (!movable.length) return false;
    const free = new Set(movable);
    const own = (i: number): number | undefined => leadOf(i)?.lead ?? mine.get(i)?.end;
    const mineEnds = new Set(movable.flatMap((i) => (own(i) != null ? [own(i)!] : [])));
    // (alone: inside the room, off its own point, clear of every name that stays and of every leader that stays, its leader through no name that stays, no other name's point near it)
    const alone = (i: number, r: NameBox): boolean => {
      const a = anchors[i]!;
      if (!within(r, room) || (a.x >= r.x && a.x <= r.x + r.w && a.y >= r.y && a.y <= r.y + r.h)) return false;
      if (boxes.some((o, j) => j !== i && !free.has(j) && !off.has(j) && meet(r, o))) return false;
      const e = nearOn(a, r);
      if (ends.some((l, j) => !mineEnds.has(j) && crosses(a, e, l[0], l[1]))) return false;
      if (boxes.some((o, j) => j !== i && !free.has(j) && !off.has(j) && through(a, e, o))) return false;
      if (leaderThrough(i, r, free)) return false;
      return !fouls(i, r);
    };
    // (two of the names placed together: apart, their leaders crossing nothing and passing through neither name)
    const apart = (i: number, r: NameBox, j: number, o: NameBox): boolean => {
      if (meet(r, o)) return false;
      const a = anchors[i]!, p = anchors[j]!, e = nearOn(a, r), q = nearOn(p, o);
      return !crosses(a, e, p, q) && !through(a, e, o) && !through(p, q, r);
    };
    // (every place each name may stand, by how far it is from where the type scale set it)
    type Cand = { r: NameBox; cost: number; id: number };
    let ids = 0;
    const cands = new Map<number, Cand[]>();
    for (const i of movable) {
      const b = origin[i]!, a = anchors[i]!, ln = line(i), cx = b.x + b.w / 2, cy = b.y + b.h / 2, len = Math.hypot(cx - a.x, cy - a.y), reach = seed.includes(i) ? most : CLEAR_LINES;
      const dirs: [number, number][] = [];
      for (let q = 0; q < JOINT_DIRS; q++) dirs.push([Math.cos((q * 2 * Math.PI) / JOINT_DIRS), Math.sin((q * 2 * Math.PI) / JOINT_DIRS)]);
      if (len > 0.5 * b.h) dirs.unshift([(cx - a.x) / len, (cy - a.y) / len], [-(cx - a.x) / len, -(cy - a.y) / len]);
      const far = dirs.filter((_, q) => q % 2 === 0 || q < 2);
      const out: Cand[] = [], seen = new Set<string>();
      const add = (r: NameBox): void => {
        const key = `${Math.round(r.x * 10)} ${Math.round(r.y * 10)}`;
        if (seen.has(key) || !alone(i, r)) return;
        seen.add(key);
        out.push({ r, cost: drift(i, r), id: ids++ });
      };
      add({ ...b });
      add({ ...boxes[i]! });
      for (let k = 1; k * CLEAR_STEP <= reach + 1e-9; k += k * CLEAR_STEP >= CLEAR_LINES ? 2 : 1) {
        const d = k * CLEAR_STEP * ln;
        for (const [ux, uy] of k * CLEAR_STEP > CLEAR_LINES ? far : dirs) add({ ...b, x: b.x + ux * d, y: b.y + uy * d });
      }
      out.sort((p, q) => p.cost - q.cost);
      cands.set(i, out);
    }
    const order = [...movable].sort((p, q) => cands.get(p)!.length - cands.get(q)!.length);
    // (the nearest places first: each level of reach, the cheapest set of places that stand apart; a name that was not in the way is dear to move)
    const memo = new Map<number, boolean>();
    const compatible = (i: number, c: Cand, j: number, d: Cand): boolean => {
      const key = c.id < d.id ? c.id * 65536 + d.id : d.id * 65536 + c.id;
      let ok = memo.get(key);
      if (ok === undefined) { ok = apart(i, c.r, j, d.r); memo.set(key, ok); }
      return ok;
    };
    for (const reach of [1, CLEAR_LINES, 4, 6, FAR_LINES].filter((r) => r <= most + 1e-9)) {
      let best: Cand[] | null = null, bestCost = Infinity, nodes = 0;
      const pick: Cand[] = [];
      const go = (n: number, cost: number): void => {
        if (cost >= bestCost || nodes > JOINT_NODES) return;
        if (n === order.length) { best = [...pick]; bestCost = cost; return; }
        const i = order[n]!, lim = seed.includes(i) ? reach : Math.min(reach, CLEAR_LINES);
        for (const c of cands.get(i)!) {
          if (c.cost > lim + 1e-9) break;
          nodes++;
          const add = c.cost * (seed.includes(i) ? 1 : JOINT_BYSTANDER);
          if (cost + add >= bestCost) break;
          if (pick.every((d, m) => compatible(i, c, order[m]!, d))) { pick[n] = c; go(n + 1, cost + add); pick.length = n; }
        }
      };
      go(0, 0);
      if (best) {
        const chosen = best as Cand[];
        order.forEach((i, n) => { const r = chosen[n]!.r, b = boxes[i]!; if (Math.abs(r.x - b.x) > 0.01 || Math.abs(r.y - b.y) > 0.01) move(i, { dx: r.x - b.x, dy: r.y - b.y }); });
        return true;
      }
    }
    return false;
  };
  // (a name the type scale took past the figure's box, or into its edge's air, comes back wholly inside it, its leader with it: slid inward along its leader where it has one, else
  // straight in (a caption along its organ); the Sites and HVPG figures printed "STOMAC", "KIDNE", "SPLEEI" at their right edge, 15 Dec)
  boxes.forEach((b, i) => { const d = inward(b, room, anchors[i]); if (d) move(i, d); });
  origin = boxes.map((b) => ({ ...b }));
  const jointTried = new Set<string>();
  for (let pass = 0; pass < 4 * all.length; pass++) {
    let pair: [number, number] | null = null;
    for (let i = 0; i < boxes.length && !pair; i++) for (let j = i + 1; j < boxes.length; j++) {
      if (off.has(i) || off.has(j) || met.has(`${i} ${j}`) || !meet(boxes[i]!, boxes[j]!)) continue;
      pair = [i, j];
      break;
    }
    if (!pair) break;
    // (first, the names in the way of each other placed together, each within CLEAR_LINES of where the type scale set it; only where that finds no place for them, one at a time as below)
    const key = `${pair[0]} ${pair[1]}`;
    if (!jointTried.has(key)) {
      jointTried.add(key);
      const set = new Set<number>(pair);
      for (let grew = true; grew && set.size < JOINT_MAX;) {
        grew = false;
        for (const k of [...set]) boxes.forEach((o, j) => {
          if (set.has(j) || off.has(j) || set.size >= JOINT_MAX) return;
          if (meet(boxes[k]!, o) || fouled(k, boxes[k]!).includes(j) || fouled(j, o).includes(k)) { set.add(j); grew = true; }
        });
      }
      if (together([...set])) continue;
    }
    const order = [...pair].sort((a, b) => Number(kept[a]) - Number(kept[b]) || rank(a) - rank(b) || b - a);
    // (along its leader first, either name; then, before one is left off, any way within the same two lines, its leader drawn to where it stands)
    const tried = order.map((i) => [i, slide(i)] as const).find(([, d]) => !!d) ?? order.map((i) => [i, stepOff(i)] as const).find(([, d]) => !!d);
    if (tried) { move(tried[0], tried[1]!); continue; }
    const far = order.map((i) => [i, farOff(i)] as const).find(([, d]) => !!d);
    if (far) { move(far[0], far[1]!); continue; }
    if (kept[order[0]!]) { met.add(`${pair[0]} ${pair[1]}`); continue; }
    off.add(order[0]!);
  }
  // (then no leader runs past another name's point and no name stands on one: the name steps off; with no spot to step to, of it and the name whose point it passes, one that says
  // less (a name with no reading beside a reading) and that the words do not mention is left off; two alike both stay)
  boxes.forEach((b, i) => {
    if (off.has(i) || !fouls(i, b)) return;
    if (together([i, ...fouled(i, b)])) return;
    const d = stepOff(i);
    if (d) { move(i, d); return; }
    for (const j of fouled(i, b)) {
      // (of two alike, neither says less: the name whose words stand on the other's point goes, unless the page mentions it or both are readings, which are left met)
      const alike = rank(i) < 2 && rank(j) < 2;
      const less = rank(i) < rank(j) ? i : rank(j) < rank(i) ? j : minor(i) > minor(j) ? i : minor(j) > minor(i) ? j : alike ? i : -1;
      if (less >= 0 && !kept[less]) off.add(less);
      if (off.has(i)) return;
    }
  });
  // (no two names ever print over each other: owner, 17 Dec 2026, review of the 12 core talks, "FHVP, WHVP and HVPG collide", about 30 figures. The placing above keeps a name near the point it
  // names, and a name the page mentions, or one the app gave no point, was left met where nothing within its reach was clear. Every pair still met is now settled here, whatever the name is:
  // the one that can reach clear paper nearest stands there, its leader redrawn from its point (a name the app gave no point takes the dot of the leader the app drew for it), or none where
  // it has none; first with its leader kept clear of other leaders and points, then clear of every other name, then, as a last resort, with its leader over another name)
  // (a name on a small stroke of the app's that is no leader: a bracket's foot through its letters)
  const onMark = (r: NameBox): boolean => strokesOff.some((m) => r.x < m.x + m.w + MARK_AIR && m.x < r.x + r.w + MARK_AIR && r.y < m.y + m.h + MARK_AIR && m.y < r.y + r.h + MARK_AIR);
  const settleMeets = (): void => {
    const home = (i: number): Link | null => {
      if (anchors[i] || leadOf(i)) return null;
      return linkLeaders(boxes, dots, ends, pic.w, anchors).find((l) => l.name === i && !links.some((k) => k.lead === l.lead)) ?? null;
    };
    // (names stand wider once the page's font sets them than the estimate: WIDTH_SLACK)
    const hit = (p: NameBox, q: NameBox): boolean => meet({ ...p, w: p.w * (1 + WIDTH_SLACK) }, { ...q, w: q.w * (1 + WIDTH_SLACK) });
    const stuck = new Set<string>(), twoLines = new Set<number>();
    const place = (i: number, tier: 0 | 1 | 2, accept: (r: NameBox) => boolean = () => true, reach = SETTLE_LINES): { dx: number; dy: number; cost: number } | null => {
      const b = boxes[i]!, line = LINE_PITCH * b.f, guess = home(i), a = anchors[i] ?? guess?.dot ?? null, own = leadOf(i)?.lead ?? mine.get(i)?.end ?? guess?.lead;
      for (let k = 1; k <= reach / CLEAR_STEP; k++) for (let q = 0; q < SETTLE_DIRS; q++) {
        const d = k * CLEAR_STEP * line, t = (q * 2 * Math.PI) / SETTLE_DIRS, r = { ...b, x: b.x + d * Math.cos(t), y: b.y + d * Math.sin(t) };
        if (!within(r, room) || !accept(r) || onMark(r) || boxes.some((o, j) => j !== i && !off.has(j) && hit(r, o))) continue;
        if (a) {
          if (a.x >= r.x && a.x <= r.x + r.w && a.y >= r.y && a.y <= r.y + r.h) continue;
          const e = nearOn(a, r);
          if (tier > 0 && boxes.some((o, j) => j !== i && !off.has(j) && through(a, e, o))) continue;
          if (tier > 1 && ends.some((l, j) => j !== own && crosses(a, e, l[0], l[1]))) continue;
        }
        if (tier > 1 && leaderThrough(i, r)) continue;
        // (nor does a name stand at the point another names: its words keep WORDS_CLEAR of POINT_CLEAR of their lines from it, as `fouled`)
        const clear = WORDS_CLEAR * POINT_CLEAR * LINE_PITCH * r.f;
        if (tier > 0 && anchors.some((p, j) => !!p && j !== i && !off.has(j) && !organCaption(gs[j]!) && Math.hypot(nearOn(p, r).x - p.x, nearOn(p, r).y - p.y) < clear)) continue;
        return { dx: r.x - b.x, dy: r.y - b.y, cost: d / line };
      }
      return null;
    };
    for (let pass = 0; pass < 4 * all.length; pass++) {
      let pair: [number, number] | null = null;
      for (let i = 0; i < boxes.length && !pair; i++) for (let j = i + 1; j < boxes.length; j++) {
        if (!off.has(i) && !off.has(j) && !stuck.has(`${i} ${j}`) && hit(boxes[i]!, boxes[j]!)) { pair = [i, j]; break; }
      }
      if (!pair) break;
      const order = [...pair].sort((p, q) => rank(p) - rank(q) || q - p);
      const pick = (tier: 0 | 1 | 2): { i: number; to: { dx: number; dy: number; cost: number } } | undefined =>
        order.flatMap((i) => { const to = place(i, tier); return to ? [{ i, to }] : []; }).sort((p, q) => p.to.cost - q.to.cost)[0];
      const best = pick(2) ?? pick(1) ?? pick(0);
      if (!best) {
        // (no clear place: a wide name that is all text is set in two lines, narrower and taller, and the pair looked at again)
        const wide = order.find((i) => !twoLines.has(i) && stackFor(gs[i]!, boxes[i]!));
        if (wide != null) {
          const two = stackFor(gs[wide]!, boxes[wide]!)!;
          twoLines.add(wide);
          setStacked(gs[wide]!, two, 'l');
          Object.assign(boxes[wide]!, two.box);
          continue;
        }
        // (no clear place within reach: the name that matters least and that the words do not mention goes; two that both matter stay, and are named by the test that judges the figures)
        const less = order.find((i) => !kept[i]);
        if (less != null) off.add(less); else stuck.add(`${pair[0]} ${pair[1]}`);
        continue;
      }
      const g = best.i, h = home(g);
      if (h) { anchors[g] = h.dot; links.push(h); }
      move(g, best.to);
    }
    // (then no name sits on a vessel: a name over STROKE_CELLS or more cells of the figure's strong-ink grid (wrap.ts inkGrid; the notes proof's rule 4) is looked for a spot within INK_LINES
    // of its lines that covers fewer, clear of every other name and of the other leaders and points; none such, it stays where it is.
    // A plate is picture to its frame, strokes everywhere: its names are left)
    const gapTo = (p: Pt, r: NameBox): number => { const e = nearOn(p, r); return Math.hypot(e.x - p.x, e.y - p.y); };
    const strangerGap = (i: number, r: NameBox): number => anchors.reduce((m, p, j) => (p && j !== i && !off.has(j) && !organCaption(gs[j]!) ? Math.min(m, gapTo(p, r)) : m), Infinity);
    const readsAsOther = (i: number, r: NameBox): boolean => strangerGap(i, r) < OWN_RATIO * gapTo(anchors[i]!, r);
    const grid = parseInkAttr(svg.getAttribute('data-ink'));
    const bare = !grid || svg.getAttribute('data-plate') != null;
    const strokes = (r: NameBox): number => {
      let n = 0;
      if (!grid) return 0;
      for (let y = 0; y < grid.h; y++) {
        const cy = ((y + 0.5) * pic.h) / grid.h;
        if (cy < r.y || cy > r.y + r.h) continue;
        for (let x = 0; x < grid.w; x++) {
          const cx = ((x + 0.5) * pic.w) / grid.w;
          if (cx >= r.x && cx <= r.x + r.w && grid.grid[y * grid.w + x]) n++;
        }
      }
      return n;
    };
    // (a name right beside a bracket is its reading: never moved off vessels, it would stand apart from it)
    const besideMark = (r: NameBox): boolean => strokesOff.some((m) => r.y < m.y + m.h && m.y < r.y + r.h && r.x < m.x + m.w + BESIDE_LINES * LINE_PITCH * r.f && m.x < r.x + r.w);
    const over = boxes.map((b, i) => [i, strokes(b) + (strokesOff.length && onMark(b) ? STROKE_CELLS : 0)] as const)
      .filter(([i, n]) => n >= STROKE_CELLS && !off.has(i) && !besideMark(boxes[i]!) && (!bare || onMark(boxes[i]!))).sort((p, q) => q[1] - p[1]);
    // (a name stands on the structure it names within AWAY_LINES of its point: it stays there; only one further off, on a stroke that is not its own, is moved on)
    const awayFromPoint = (i: number): boolean => !!anchors[i] && !organCaption(gs[i]!) && gapTo(anchors[i]!, boxes[i]!) >= AWAY_LINES * LINE_PITCH * boxes[i]!.f;
    const relieved = new Set<number>();
    for (const [i] of over) {
      const calm = (r: NameBox): boolean => strokes(r) < STROKE_CELLS;
      // (a name on a mark is moved at any cost to its leader's tidiness: a bracket through letters reads worse than a leader over a word)
      // (none that near: further off, a name with a point only)
      const far = (r: NameBox): boolean => calm(r) && drift(i, r) <= FAR_INK_LINES;
      const farther = awayFromPoint(i) ? place(i, 2, far, FAR_INK_LINES) : null;
      const onAMark = onMark(boxes[i]!) ? place(i, 1, calm, INK_LINES) ?? place(i, 0, () => true, INK_LINES) : null;
      const to = place(i, 2, calm, INK_LINES) ?? farther ?? onAMark;
      if (!to) { relieved.add(i); continue; }
      const h = home(i);
      if (h) { anchors[i] = h.dot; links.push(h); }
      move(i, to);
    }
    // (no calm place, tissue under every spot: the quietest clear one, never one that reads as another's name)
    for (const i of relieved) {
      if (off.has(i) || !awayFromPoint(i)) continue;
      const s0 = strokes(boxes[i]!);
      for (const share of RELIEF) {
        const quiet = (r: NameBox): boolean => strokes(r) <= share * s0 && drift(i, r) <= FAR_INK_LINES;
        const to = place(i, 2, (r) => quiet(r) && !readsAsOther(i, r), INK_LINES * 2);
        if (!to) continue;
        const h = home(i);
        if (h) { anchors[i] = h.dot; links.push(h); }
        move(i, to);
        break;
      }
    }
    // (then a name that stands far from the structure it names, crowded against another name or with its leader crossing another, is brought home: the nearest clear place around its own
    // point, at most HOME_SHARE of the way it stood, as clear of vessels as it can be, its leader clear of the other leaders and names. Owner, 17 Dec 2026, Sites Fig. 10: "Portal venule"
    // stood under "Central vein", its leader running across the figure to the corner portal tract; "placement of portal venule UNDER central vein doesn't make sense")
    const reachOf = (i: number): number => { const a = anchors[i]!, e = nearOn(a, boxes[i]!); return Math.hypot(e.x - a.x, e.y - a.y); };
    const homeOne = (i: number): void => {
      const b = boxes[i]!, a = anchors[i], line = LINE_PITCH * b.f, link = leadOf(i), own = link?.lead ?? mine.get(i)?.end;
      if (!a || off.has(i) || stays(gs[i]!)) return;
      const far = reachOf(i);
      if (far < HOME_FAR_LINES * line) return;
      const hold = HOME_MET * line, crowded = boxes.some((o, j) => j !== i && !off.has(j) && hit({ ...b, x: b.x - hold, y: b.y - hold, w: b.w + 2 * hold, h: b.h + 2 * hold }, o));
      const e0 = nearOn(a, b), crossed = ends.some((l, j) => j !== own && crosses(a, e0, l[0], l[1]));
      if (!crowded && !crossed) return;
      let best: { r: NameBox; cost: number } | null = null;
      for (let k = 1; k * CLEAR_STEP * line < far * HOME_SHARE; k++) for (let q = 0; q < SETTLE_DIRS; q++) {
        const t = (q * 2 * Math.PI) / SETTLE_DIRS, d = k * CLEAR_STEP * line, ux = Math.cos(t), uy = Math.sin(t);
        // (the box is set with its near edge d from the point: its centre further out by its own half extent along the direction)
        const half = Math.abs(ux) * b.w / 2 + Math.abs(uy) * b.h / 2, r = { ...b, x: a.x + ux * (d + half) - b.w / 2, y: a.y + uy * (d + half) - b.h / 2 };
        if (!within(r, room) || onMark(r) || boxes.some((o, j) => j !== i && !off.has(j) && hit(r, o)) || (a.x >= r.x && a.x <= r.x + r.w && a.y >= r.y && a.y <= r.y + r.h)) continue;
        const e = nearOn(a, r), reach = Math.hypot(e.x - a.x, e.y - a.y);
        if (reach >= far * HOME_SHARE || boxes.some((o, j) => j !== i && !off.has(j) && through(a, e, o)) || ends.some((l, j) => j !== own && crosses(a, e, l[0], l[1]))) continue;
        const clear = WORDS_CLEAR * POINT_CLEAR * LINE_PITCH * r.f;
        if (anchors.some((p, j) => !!p && j !== i && !off.has(j) && !organCaption(gs[j]!) && Math.hypot(nearOn(p, r).x - p.x, nearOn(p, r).y - p.y) < clear)) continue;
        const cost = reach / line + strokes(r) * HOME_INK;
        if (!best || cost < best.cost) best = { r, cost };
      }
      if (best) move(i, { dx: best.r.x - b.x, dy: best.r.y - b.y });
    };
    boxes.forEach((_, i) => homeOne(i));
    // (and no leader runs through another name: its name is moved, or the name it runs through, to the nearest place where none does, Sites Fig. 10: "Central vein"'s leader ran through
    // "Portal venule". A name moved here keeps clear of strokes as far as it can)
    for (let i = 0; i < boxes.length; i++) {
      const a = anchors[i];
      if (!a || off.has(i) || stays(gs[i]!)) continue;
      const e = nearOn(a, boxes[i]!), across = boxes.findIndex((o, j) => j !== i && !off.has(j) && through(a, e, o));
      if (across < 0) continue;
      // (it may not end farther from its own point than it stood, or than a few lines: the cure is never a leader across the figure)
      const near = (k: number) => (r: NameBox): boolean => {
        const p = anchors[k];
        if (!p) return true;
        const q = nearOn(p, r), line = LINE_PITCH * r.f, old = nearOn(p, boxes[k]!);
        return Math.hypot(q.x - p.x, q.y - p.y) <= Math.max(Math.hypot(old.x - p.x, old.y - p.y), HOME_FAR_LINES * line) && (k !== i || strokes(r) <= strokes(boxes[i]!));
      };
      const mover = [i, across].map((k) => ({ k, to: place(k, 2, near(k), FAR_LINES) })).filter((m) => !!m.to).sort((p, q) => p.to!.cost - q.to!.cost)[0];
      if (mover) move(mover.k, mover.to!);
    }
    // (and every name stands nearer the structure it names than any other name's structure: the owner, 17 Dec 2026, Sites Fig. 10, "Portal venule is NOT in the center and central vein is not in the
    // portal triad". The app set "Portal venule" at the bottom and "Central vein" lower left, each nearer a stranger's point than its own, so the words read under the wrong structure. A name nearer
    // another name's point than its own is set again round its own point, OWN_LINES of its lines at most, clear of the names, marks and leaders, the nearest place where no stranger's point is
    // as near as its own; none in one line, then in two lines)
    const ownPlace = (i: number, dims: NameBox, accept: (r: NameBox) => boolean = () => true): { r: NameBox; cost: number } | null => {
      const a = anchors[i]!, line = LINE_PITCH * dims.f, own = leadOf(i)?.lead ?? mine.get(i)?.end;
      let best: { r: NameBox; cost: number } | null = null;
      for (let k = 0; k * CLEAR_STEP <= OWN_LINES; k++) for (let q = 0; q < SETTLE_DIRS; q++) {
        const t = (q * 2 * Math.PI) / SETTLE_DIRS, d = k * CLEAR_STEP * line, ux = Math.cos(t), uy = Math.sin(t);
        const half = Math.abs(ux) * dims.w / 2 + Math.abs(uy) * dims.h / 2, r = { ...dims, x: a.x + ux * (d + half) - dims.w / 2, y: a.y + uy * (d + half) - dims.h / 2 };
        if (!within(r, room) || !accept(r) || onMark(r) || boxes.some((o, j) => j !== i && !off.has(j) && hit(r, o)) || readsAsOther(i, r)) continue;
        if (a.x >= r.x && a.x <= r.x + r.w && a.y >= r.y && a.y <= r.y + r.h) continue;
        const e = nearOn(a, r);
        if (boxes.some((o, j) => j !== i && !off.has(j) && through(a, e, o)) || ends.some((l, j) => j !== own && crosses(a, e, l[0], l[1]))) continue;
        // (nor does another name's leader run through where it would stand)
        if (anchors.some((p, j) => !!p && j !== i && !off.has(j) && through(p, nearOn(p, boxes[j]!), r))) continue;
        const clear = WORDS_CLEAR * POINT_CLEAR * LINE_PITCH * r.f;
        if (anchors.some((p, j) => !!p && j !== i && !off.has(j) && !organCaption(gs[j]!) && gapTo(p, r) < clear)) continue;
        // (dearer the farther its middle stands from the point: a long name beside a corner reaches the centre; and a little for each stroke cell it covers)
        const cost = Math.hypot(r.x + r.w / 2 - a.x, r.y + r.h / 2 - a.y) / line + strokes(r) * OWN_INK;
        if (!best || cost < best.cost) best = { r, cost };
      }
      return best;
    };
    // (only a name that reads as another's is set again: a long name beside its own point reaches many lines across with no stranger's point nearer, and Circulation Fig. 3's names, each in the
    // clear on its short leader, were set down on the veins in two lines with their leaders gone)
    for (let round = 0; round < 2; round++) for (let i = 0; i < boxes.length; i++) {
      if (!anchors[i] || off.has(i) || stays(gs[i]!) || !readsAsOther(i, boxes[i]!)) continue;
      const b0 = { ...boxes[i]! }, one = ownPlace(i, b0), two = twoLines.has(i) ? null : breakOf(gs[i]!, b0, b0.w - 1), pair = two ? ownPlace(i, two.box) : null;
      // (two lines are taken when the one-line name finds no place, or its place is TWO_COST lines dearer)
      const stack = !!two && !!pair && (one ? pair.cost + TWO_COST < one.cost : true), at = stack ? pair!.r : one?.r;
      if (!at) continue;
      if (stack) {
        breakApply(gs[i]!, b0, two!);
        twoLines.add(i);
        Object.assign(boxes[i]!, two!.box);
      }
      move(i, { dx: at.x - boxes[i]!.x, dy: at.y - boxes[i]!.y });
    }
    const sameSide = (i: number, was: NameBox, r: NameBox): boolean => {
      const a = anchors[i]!;
      return (was.x + was.w / 2 - a.x) * (r.x + r.w / 2 - a.x) + (was.y + was.h / 2 - a.y) * (r.y + r.h / 2 - a.y) > 0;
    };
    // (a name still on a vessel that found no calm place in one line is set in two, narrower, where none lies under it: on the side of its point it stood and no farther,
    // so Varices Fig. 7's name never crosses to the vessels; Sites Fig. 14b "Middle hepatic vein +13 mmHg" stood across the red IVC)
    if (!bare) for (const [i] of over) {
      if (!anchors[i] || off.has(i) || stays(gs[i]!) || twoLines.has(i) || strokes(boxes[i]!) < ACROSS_CELLS) continue;
      const b0 = { ...boxes[i]! }, two = breakOf(gs[i]!, b0, b0.w - 1), slack = ACROSS_SLACK * LINE_PITCH * b0.f;
      const calm = (r: NameBox): boolean => strokes(r) < STROKE_CELLS && sameSide(i, b0, r) && gapTo(anchors[i]!, r) <= gapTo(anchors[i]!, b0) + slack;
      const at = two ? ownPlace(i, two.box, calm) : null;
      if (!two || !at) continue;
      breakApply(gs[i]!, b0, two);
      twoLines.add(i);
      Object.assign(boxes[i]!, two.box);
      move(i, { dx: at.r.x - boxes[i]!.x, dy: at.r.y - boxes[i]!.y });
    }
    // (and no name's words touch a vessel: ink within TOUCH_CELLS of its box, none under it, moves it straight away from its point, up to TOUCH_LINES; Sites Fig. 14b)
    const touches = (r: NameBox): boolean => {
      if (!grid) return false;
      const px = (TOUCH_CELLS * pic.w) / grid.w, py = (TOUCH_CELLS * pic.h) / grid.h;
      return strokes({ ...r, x: r.x - px, y: r.y - py, w: r.w + 2 * px, h: r.h + 2 * py }) > strokes(r);
    };
    if (!bare) for (let i = 0; i < boxes.length; i++) {
      const a = anchors[i], b = boxes[i]!;
      if (!a || off.has(i) || stays(gs[i]!) || strokes(b) >= STROKE_CELLS || !touches(b)) continue;
      const line = LINE_PITCH * b.f, e = nearOn(a, b), ex = Math.abs(e.x - a.x) >= Math.abs(e.y - a.y);
      const sx = Math.sign(b.x + b.w / 2 - a.x) || 1, sy = Math.sign(b.y + b.h / 2 - a.y) || 1, own = leadOf(i)?.lead ?? mine.get(i)?.end;
      for (let k = 1; k <= TOUCH_LINES / CLEAR_STEP; k++) {
        const r = { ...b, x: b.x + (ex ? sx * k * CLEAR_STEP * line : 0), y: b.y + (ex ? 0 : sy * k * CLEAR_STEP * line) };
        if (!within(r, room) || onMark(r) || strokes(r) >= STROKE_CELLS || boxes.some((o, j) => j !== i && !off.has(j) && hit(r, o)) || readsAsOther(i, r)) continue;
        if (touches(r)) continue;
        const q = nearOn(a, r);
        if (boxes.some((o, j) => j !== i && !off.has(j) && through(a, q, o)) || ends.some((l, j) => j !== own && crosses(a, q, l[0], l[1]))) continue;
        move(i, { dx: r.x - b.x, dy: r.y - b.y });
        break;
      }
    }
    if (!bare || strokesOff.length) {
      const pointed = (i: number): boolean => !!anchors[i] || !!leadOf(i) || !!home(i);
      const still = boxes.map((b, i) => [i, strokes(b)] as const)
        .filter(([i, n]) => n >= STROKE_CELLS && !off.has(i) && !stays(gs[i]!) && !besideMark(boxes[i]!) && pointed(i)).sort((p, q) => q[1] - p[1]);
      for (const [i] of still) {
        const to = place(i, 2, (r) => strokes(r) < STROKE_CELLS && !(letter && r.x < room.x0 + letter.w && r.y < room.y0 + letter.h), LEAVE_LINES);
        if (!to) continue;
        const h = home(i);
        if (h) { anchors[i] = h.dot; links.push(h); }
        move(i, to);
      }
    }
  };
  settleMeets();
  // (a name that stands away from the point it names, with no leader of its own, takes one to it: on the screen a name beside its vessel needs none, its words a few pixels from the
  // vessel's edge; on paper the anchor is the vessel's middle, the name set at another size, and the reader has no hover (design lead's N1, 15 Dec 2026: "every name sits on its structure
  // or draws a visible leader that ends on it"). An organ's caption stands on its organ and takes none.)
  // (a name's own leader still reaches it once the name is set on the type scale: its end on the name's side goes to the name's nearest edge)
  boxes.forEach((b, i) => {
    const link = leadOf(i);
    if (off.has(i) || !link) return;
    const end = ends[link.lead]![link.at === 0 ? 1 : 0], e = nearOn(end, b), at = ends[link.lead]![link.at];
    if (Math.hypot(e.x - end.x, e.y - end.y) <= 1 && Math.hypot(end.x - at.x, end.y - at.y) >= STUB * b.h) return;
    const dot = ends[link.lead]![link.at], to = nearOn(dot, b);
    // (a name that stands at the point its leader names needs none: the leader would print as a stub, a dot of ink beside its words (lobule Fig. 20b's 3 px mark, N7); it goes, and its dot)
    if (Math.hypot(to.x - dot.x, to.y - dot.y) < STUB * b.h) { stubs.add(leads[link.lead]!.el); for (const d of dotsAt(svg, dot)) stubs.add(d); return; }
    ends[link.lead]![link.at === 0 ? 1 : 0] = to;
    const el = leads[link.lead]!.el;
    if (tag(el) === 'line') { el.setAttribute(`x${link.at === 0 ? 2 : 1}`, r1(to.x)); el.setAttribute(`y${link.at === 0 ? 2 : 1}`, r1(to.y)); return; }
    const p = leadPaint(el);
    swap.set(el, make(svg, 'line', { x1: r1(dot.x), y1: r1(dot.y), x2: r1(to.x), y2: r1(to.y), stroke: p.color, 'stroke-width': p.w, 'stroke-linecap': 'round', opacity: p.op }));
  });
  boxes.forEach((b, i) => {
    const a = anchors[i];
    if (off.has(i) || !a || leadOf(i) || organCaption(gs[i]!) || added.some((l) => l.getAttribute('data-for') === String(i))) return;
    const e = nearOn(a, b);
    if (Math.hypot(e.x - a.x, e.y - a.y) <= LEAD_NEED * b.h) return;
    const ink = nameInk(gs[i]!);
    added.push(make(svg, 'line', { x1: r1(a.x), y1: r1(a.y), x2: r1(e.x), y2: r1(e.y), stroke: ink, 'stroke-width': '1', 'stroke-linecap': 'round', 'data-cleared': '', 'data-for': String(i) }));
    added.push(make(svg, 'circle', { cx: r1(a.x), cy: r1(a.y), r: r1(DOT_R * pic.w), fill: solid(ink), opacity: '0.85', 'data-anchor-dot': '' }));
  });
  if (!off.size && !added.length && !swap.size && !stubs.size) return;
  // (a name left off takes its dot and its leader with it; a reading left off is kept for its caption, `data-dropped`)
  const anyLinks = linkLeaders(all.map((o) => o.b), dots, leads.map((l) => l.ends), pic.w, anchors);
  const gone = marksWith(svg, gs, anyLinks, leads, new Set([...off].map((i) => gs[i]!)));
  for (const e of stubs) gone.add(e);
  const lost = [...off].map((i) => gs[i]!).filter((g) => !organCaption(g)).map(nameWords).filter(Boolean);
  if (lost.length) svg.setAttribute('data-dropped', [svg.getAttribute('data-dropped'), ...lost].filter(Boolean).join('; '));
  // (the leaders drawn here go over the picture and under every name)
  const im = kids(svg).find((e) => tag(e) === 'image') ?? null, first = im ? null : gs[0]!;
  svg.replaceChildren(...kids(svg).flatMap((e) => (gone.has(e) ? [] : e === im ? [e, ...added] : e === first ? [...added, e] : [swap.get(e) ?? e])));
}

/** layNames' placing: the names grown, slid, stacked, dropped and their leaders redrawn, on the texts as the screen set them. */
function placeOnPaper(svg: Element, figMm: number, rightMm?: (y0: number, y1: number) => number, leftMm?: (y0: number, y1: number) => number, pageWords = ''): void {
  const vb = viewBoxOf(svg), groups = nameEls(svg);
  if (!vb || !(figMm > 0) || !groups.length) return;
  const unit = figMm / vb.w, pic = picOf(svg, vb), panel = !!svg.parentElement && hasCls(svg.parentElement, 'gp'), plate = svg.getAttribute('data-plate') != null;
  const mm = (y: number): number => (y - vb.y) * unit, toX = (x: number): number => x / unit + vb.x;
  seeLeaders(svg, unit);
  for (const g of groups) {
    const col = /^[lr] (-?[\d.]+) (-?[\d.]+)$/.exec(g.getAttribute('data-col') ?? ''), b = parseName(g.getAttribute('data-name'));
    if (!col || !b) continue;
    const k = columnK(b.f, unit, namePtOf(svg, organCaption(g), groups.length, quietOf(g)));
    if (k > 1) g.setAttribute('transform', aboutTransform({ x: Number(col[1]), y: Number(col[2]) }, k));
  }
  // (each grown to its size on the one type scale: a name to PRINT_NAME_PT or DENSE_WIDE_NAME_PT on dense wide views, an organ's caption to PRINT_CAPTION_PT, grow.ts toSize)
  const ok = groups.flatMap((g) => {
    const b = g.getAttribute('data-col') == null ? parseName(g.getAttribute('data-name')) : null;
    return b ? [{ b: { ...b, pt: namePtOf(svg, organCaption(g), groups.length, quietOf(g)) }, g }] : [];
  });
  if (!ok.length) return;
  const names: NameIn[] = ok.map(({ b, g }) => ({ box: b, two: stackFor(g, b), anchor: anchorOf(g) }));
  const { dots, leads } = marksOf(svg);
  // (only a leader known to end at its name's anchor is moved with its name: grow.ts linkLeaders trueOnly)
  const links = linkLeaders(names.map((n) => n.box), dots, leads.map((l) => l.ends), pic.w, names.map((n) => n.anchor), true);
  for (const l of links) names[l.name]!.led = true;
  // (a plate is clipped whole, and a figure with no wrap design wears no fade: only the faded picture keeps its names inside its fade)
  const faded = svg.getAttribute('data-plate') == null && svg.getAttribute('data-whole') == null && svg.getAttribute('data-wrap') != null;
  const ink = panel ? withLetter(parseInkAttr(svg.getAttribute('data-ink')), pic, unit) : parseInkAttr(svg.getAttribute('data-ink'));
  const fit = (alive: readonly number[]): { laid: Laid[]; scale: number } => placeFit(alive.map((i) => names[i]!), pic, unit, {
    ...(rightMm ? { right: (y0: number, y1: number) => toX(rightMm(mm(y0), mm(y1))) } : {}),
    ...(leftMm ? { left: (y0: number, y1: number) => toX(leftMm(mm(y0), mm(y1))) } : {}),
    ink,
    inset: faded ? fadeInset(pic, SEAM, GRID_W, FEATHER) : svg.getAttribute('data-plate') != null ? PLATE_AIR * pic.w : 0,
    // (a panel of a group or a plate has no column beside it: a name no ground nearby holds goes to clear ground anywhere in the panel, a leader back to where it stood)
    ...(panel || plate ? { anywhere: true } : {}),
  });
  // (names are set, then judged: an organ's caption is left out where it cannot stand on clear ground or clear of another name, as a textbook leaves a label off a crowded figure; owner's
  // audit, 14 Dec 2026, "leave out names the section doesn't need". Then no two names may meet, and none may print under the floor because it was made smaller to clear another: the name
  // that matters least is left off, the rest are set again with its room, until none does; owner's audit item 7, "where they cannot all fit, the least important drop")
  // (before a name is left off it is slid along its own leader, away from its point and the crowd, a step at a time (design lead, 14 Dec 2026); and a name the page's words mention is
  // never left off: unfit)
  const alive = ok.map((_, i) => i), off = new Set<number>(), pushed = new Map<number, Laid>(), tried = new Set<number>();
  const said = pageWords.toLowerCase(), mentioned = ok.map(({ g }) => mentions(said, g));
  const inset = faded ? fadeInset(pic, SEAM, GRID_W, FEATHER) : plate ? PLATE_AIR * pic.w : 0, sums = ink ? inkSums(ink) : null;
  let laid: Laid[] = [], capOff = new Set<Element>();
  for (;;) {
    const set = alive.length ? fit(alive) : { laid: [], scale: 1 };
    laid = set.laid.map((l, pos) => pushed.get(alive[pos]!) ?? l);
    // (a caption the page's words mention is never left off: where it had to leave its organ it keeps a leader back to where the app set it, on that organ)
    laid = laid.map((l, pos) => (mentioned[alive[pos]!] ? homeLed(ok[alive[pos]!]!.g, names[alive[pos]!]!, l) : l));
    capOff = droppedCaptions(alive.map((i) => ok[i]!.g), alive.map((i) => names[i]!), laid, pic.w, alive.map((i) => mentioned[i]!));
    const gone = unfit(alive.map((i) => ok[i]!.g), alive.map((i) => names[i]!), laid, set.scale, pic.w, unit, capOff, alive.map((i) => mentioned[i]!));
    if (gone < 0) break;
    const oi = alive[gone]!;
    if (!tried.has(oi)) {
      tried.add(oi);
      const link = links.find((l) => l.name === oi), at = link?.dot ?? names[oi]!.anchor ?? null;
      const moved = at ? alongLeader(gone, at, alive.map((i) => names[i]!), laid, pic, inset, ink && sums ? { ink, sums } : null) : null;
      if (moved) { pushed.set(oi, link ? moved : { ...moved, from: { ...at! } }); continue; }
    }
    off.add(oi);
    alive.splice(gone, 1);
  }
  const swap = new Map<Element, Element>(), added: Element[] = [], covered = new Set<Element>();
  alive.forEach((oi, pos) => {
    const { g } = ok[oi]!, n = names[oi]!, gr = laid[pos]!;
    if (capOff.has(g)) return;
    let box = n.box;
    if (gr.two && n.two) { setStacked(g, n.two, 'l'); box = n.two.box; }
    if (!(gr.k > 1 || gr.dx || gr.dy || gr.two)) return;
    g.setAttribute('transform', growTransform(box, gr));
    // (its leader from its dot to the nearest side of where the name now stands; one whose dot the name now covers is left as it was)
    const link = links.find((x) => x.name === oi);
    const w = box.w * gr.k, h = box.h * gr.k, x = box.x + box.w / 2 - w / 2 + gr.dx, y = box.y + box.h / 2 - h / 2 + gr.dy;
    if (!link) {
      // (a name with no leader of its own that went far for clear ground draws one, from the point its label names (its anchor: grow.ts placeNames) to the nearest side of where it
      // stands, with the app's dot there; a name with no anchor never goes far)
      if (!gr.from) return;
      const end = { x: Math.max(x, Math.min(x + w, gr.from.x)), y: Math.max(y, Math.min(y + h, gr.from.y)) };
      // (in the name's own ink (its painted text, never the halo copy, whose fill is clear), as the app draws a name's leader, and seen all the way: seeLeaders)
      const ink = nameInk(g);
      added.push(...seenLead(svg, make(svg, 'line', { x1: r1(gr.from.x), y1: r1(gr.from.y), x2: r1(end.x), y2: r1(end.y), stroke: ink, 'stroke-width': r1(FAR_LEAD.w * pic.w),
        'stroke-linecap': 'round', opacity: FAR_LEAD.op, 'data-far': '' }), unit));
      added.push(make(svg, 'circle', { cx: r1(gr.from.x), cy: r1(gr.from.y), r: r1(DOT_R * pic.w), fill: solid(ink), opacity: '0.85', 'data-anchor-dot': '' }));
      return;
    }
    const end = { x: Math.max(x, Math.min(x + w, link.dot.x)), y: Math.max(y, Math.min(y + h, link.dot.y)) };
    // (a name that now stands over the point it names needs no leader: the leader, left as the app drew it, pointed from there to where the name no longer is; it goes, and the dot under the
    // words with it)
    if (end.x === link.dot.x && end.y === link.dot.y) { covered.add(leads[link.lead]!.el); for (const d of dotsAt(svg, link.dot)) covered.add(d); return; }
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
  // (a name left off takes its dot and its leader with it: a dot is only drawn where a name points from it; a reading left off is kept on the figure for its caption, `data-dropped`)
  // (found by every guess, the leaders a name with no anchor hangs on too: one that is never moved is still taken away with its name)
  const anyLinks = linkLeaders(names.map((n) => n.box), dots, leads.map((l) => l.ends), pic.w, names.map((n) => n.anchor));
  const gone = marksWith(svg, ok.map((o) => o.g), anyLinks, leads, new Set([...off].map((i) => ok[i]!.g).concat(ok.filter((o) => capOff.has(o.g)).map((o) => o.g))));
  for (const e of covered) gone.add(e);
  const lost = [...off].map((i) => ok[i]!.g).filter((g) => !organCaption(g)).map(nameWords).filter(Boolean);
  if (lost.length) svg.setAttribute('data-dropped', lost.join('; '));
  if (!swap.size && !added.length && !gone.size) return;
  // (the leaders drawn here go over the picture and under every name)
  const im = kids(svg).find((e) => tag(e) === 'image');
  svg.replaceChildren(...kids(svg).flatMap((e) => (gone.has(e) ? [] : e === im ? [e, ...added] : [swap.get(e) ?? e])));
}

/**
 * The index (into `gs`) of the name to leave off a laid figure, or -1 when every name stands: one that still meets another name, or one made smaller than FLOOR_PT to clear another (smaller
 * than its size at the figure's chosen scale, so a name a small print merely cannot grow is not one). The name of least importance among them goes: an organ's caption, then a name with no
 * reading, then a reading, then a gradient (HVPG, PPG, the slide's key readings); of two alike, the one still on ink, then the later.
 */
function unfit(gs: readonly Element[], names: readonly NameIn[], laid: readonly Laid[], scale: number, picW: number, unit: number, capOff: ReadonlySet<Element>,
  kept: readonly boolean[] = []): number {
  const rect = (i: number): { x: number; y: number; w: number; h: number } => {
    const n = names[i]!, g = laid[i]!, b = g.two && n.two ? n.two.box : n.box, w = b.w * g.k, h = b.h * g.k;
    return { x: b.x + b.w / 2 - w / 2 + g.dx, y: b.y + b.h / 2 - h / 2 + g.dy, w, h };
  };
  const rs = names.map((_, i) => rect(i)), bad = new Set<number>();
  const live = (i: number): boolean => !capOff.has(gs[i]!);
  for (let i = 0; i < names.length; i++) {
    if (!live(i)) continue;
    const b = names[i]!.box, full = Math.min(GROW_MAX, Math.max(1, (NAME_PT * scale * PT_MM) / (b.f * unit)));
    if ((b.f * laid[i]!.k * unit) / PT_MM < FLOOR_PT && laid[i]!.k < 0.97 * full) bad.add(i);
    for (let j = i + 1; j < names.length; j++) {
      // (two names keep a share of a line clear between them, so neither reads as a line of the other: grow.ts nameAir)
      const a = rs[i]!, o = rs[j]!, pad = nameAir(a, o, picW);
      if (live(j) && a.x < o.x + o.w + pad && o.x < a.x + a.w + pad && a.y < o.y + o.h + pad && o.y < a.y + a.h + pad) { bad.add(i); bad.add(j); }
    }
  }
  // (a name the page's words mention is never the one left off: its figure keeps it however crowded, design lead 14 Dec 2026)
  for (const i of [...bad]) if (kept[i]) bad.delete(i);
  if (!bad.size) return -1;
  const rank = (i: number): number => {
    const said = nameWords(gs[i]!);
    return organCaption(gs[i]!) ? 0 : /\b(?:HVPG|PPG|PSG|EUS)\b/.test(said) ? 3 : /\d/.test(said) ? 2 : 1;
  };
  return [...bad].sort((a, b) => rank(a) - rank(b) || (laid[b]!.cost ?? 0) - (laid[a]!.cost ?? 0) || b - a)[0]!;
}

/** Whether the page's words (lower case) name the structure a name labels: its leading words, up to its first number, unit or mark ("Portal vein" of "Portal vein 19 mmHg",
 *  "Hepatic lymph" of "Hepatic lymph 5,330 mL/day · Protein 45%"), at least three letters. */
export function mentions(words: string, g: Element): boolean {
  const name = structureOf(g);
  return name.length >= 3 && words.includes(name);
}
/** A name's leading words, lower case: the structure it names ("portal vein" of "Portal vein 19 mmHg"). */
function structureOf(g: Element): string {
  const lead: string[] = [];
  for (const w of nameWords(g).split(/\s+/).filter(Boolean)) {
    if (/\d/.test(w) || !/^[A-Za-z'\u2019-]+$/.test(w) || /^(mmHg|above|below|vs|healthy|drop|flow|reversed)$/i.test(w)) break;
    lead.push(w);
  }
  return lead.join(' ').toLowerCase();
}

/**
 * The names of one figure that say a structure another name of it already says, with nothing more (design lead's N4, 15 Dec 2026: "DIPS" printed twice on one stent, the stent's own mark
 * and its reading "DIPS 8 mm", tips-complete Fig. 18, budd-chiari Fig. 8b): a name with no reading whose words lead another name's is the repeat, or, of two alike with no reading, the
 * later. A structure with two readings keeps both. Organ captions are left to their own rule.
 */
export function repeatNames(svg: Element): Set<Element> {
  const gs = nameEls(svg).filter((g) => !organCaption(g)), out = new Set<Element>();
  gs.forEach((g, i) => {
    const lead = structureOf(g);
    if (lead.length < 2 || /\d/.test(nameWords(g))) return;
    if (gs.some((o, j) => o !== g && structureOf(o) === lead && (/\d/.test(nameWords(o)) || j < i))) out.add(g);
  });
  return out;
}

/** The steps a name about to be left off is tried at, along its leader, in its own heights. */
const ALONG_STEP = 0.6, ALONG_STEPS = 10;
/**
 * A place for name `i` of a laid figure along its leader: from the point it names through where it stands, onward, a step of ALONG_STEP of its height at a time, the first place clear of every
 * other name (grow.ts nameAir) and inside the picture's shown part, on no more ink than it stands on now. Null where there is none; the name is then left off.
 */
function alongLeader(i: number, at: Pt, names: readonly NameIn[], laid: readonly Laid[], pic: { w: number; h: number }, inset: number,
  paint: { ink: Ink; sums: Float64Array } | null): Laid | null {
  const rect = (j: number, g: Laid = laid[j]!): { x: number; y: number; w: number; h: number } => {
    const n = names[j]!, b = g.two && n.two ? n.two.box : n.box, w = b.w * g.k, h = b.h * g.k;
    return { x: b.x + b.w / 2 - w / 2 + g.dx, y: b.y + b.h / 2 - h / 2 + g.dy, w, h };
  };
  const r = rect(i), cx = r.x + r.w / 2, cy = r.y + r.h / 2, len = Math.hypot(cx - at.x, cy - at.y);
  const ux = len > 1e-6 ? (cx - at.x) / len : 0, uy = len > 1e-6 ? (cy - at.y) / len : -1;
  const others = laid.map((_, j) => (j === i ? null : rect(j))).filter((o): o is NonNullable<typeof o> => !!o);
  const cost = (b: typeof r): number => (paint ? inkCost(paint.ink, paint.sums, b, pic, 0) : 0), now = cost(r);
  for (let k = 1; k <= ALONG_STEPS; k++) {
    const d = k * ALONG_STEP * r.h, b = { ...r, x: r.x + ux * d, y: r.y + uy * d };
    if (b.x < inset || b.y < inset || b.x + b.w > pic.w - inset || b.y + b.h > pic.h - inset) break;
    const clear = others.every((o) => { const p = nameAir(b, o, pic.w); return !(b.x < o.x + o.w + p && o.x < b.x + b.w + p && b.y < o.y + o.h + p && o.y < b.y + b.h + p); });
    if (clear && cost(b) <= now + 1e-9) return { ...laid[i]!, dx: Math.round((laid[i]!.dx + ux * d) * 10) / 10, dy: Math.round((laid[i]!.dy + uy * d) * 10) / 10 };
  }
  return null;
}

/** A far leader (data-far) seen all the way: at least LEAD_MIN_MM wide on paper, nearly opaque, over a paper halo that parts it from the drawing under it. Done once. */
function seenLead(svg: Element, lead: Element, unit: number): Element[] {
  const w = Math.max(Number(lead.getAttribute('stroke-width') ?? 0), LEAD_MIN_MM / unit);
  lead.setAttribute('stroke-width', r1(w));
  lead.setAttribute('stroke', solid(lead.getAttribute('stroke') ?? 'currentColor'));
  lead.setAttribute('opacity', LEAD_OPACITY);
  lead.setAttribute('data-seen', '');
  const halo = make(svg, tag(lead), { stroke: LEAD_HALO, 'stroke-width': r1(w + (2 * HALO_MM) / unit), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'data-halo': '' });
  for (const a of ['d', 'x1', 'y1', 'x2', 'y2']) if (lead.getAttribute(a) != null) halo.setAttribute(a, lead.getAttribute(a)!);
  return [halo, lead];
}
/** Every far leader the columns drew (names-dom.ts columnNames) made visible at the printed size, once the figure's width is known. */
function seeLeaders(svg: Element, unit: number): void {
  const far = kids(svg).filter((e) => e.getAttribute('data-far') != null && e.getAttribute('data-seen') == null);
  if (!far.length) return;
  const set = new Map(far.map((e) => [e, seenLead(svg, e, unit)] as const));
  svg.replaceChildren(...kids(svg).flatMap((e) => set.get(e) ?? [e]));
}

/** A leader's ink with no alpha of its own: the app draws its leaders at half strength over the screen's crisp pixels, which on paper over tissue is not seen at all. */
function solid(c: string): string {
  const m = /^rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*[\d.]+\s*\)$/.exec(c);
  return m ? `rgb(${m[1]}, ${m[2]}, ${m[3]})` : c;
}
/**
 * Every leader of a printed figure seen all the way, as a far one is (seenLead): the app's own (a line, a box one pixel thin, a path), where they stand now, each a straight line in its
 * ink at full strength, at least LEAD_MIN_MM wide on paper, over a paper halo. The app draws a leader one screen pixel wide at half strength; printed at a figure's width that is a rule
 * a tenth of a millimetre wide at half ink, lost over the tissue it crosses (Mohammad, 14 Dec 2026: "leaders aren't visible"; the Lobule's leaders in the render at 39805c89f were
 * drawn to their structures and could not be seen). Done once.
 */
function seeAllLeaders(svg: Element, unit: number): void {
  const { leads } = marksOf(svg), set = new Map<Element, Element[]>();
  for (const { el, ends } of leads) {
    if (el.getAttribute('data-seen') != null || el.getAttribute('data-halo') != null) continue;
    const p = leadPaint(el);
    if (tag(el) === 'line') { el.setAttribute('stroke', solid(p.color)); set.set(el, seenLead(svg, el, unit)); continue; }
    if (tag(el) === 'path') {
      // (a path keeps its own shape and place (its transform scales its width): only its paint changes, and a halo of the same path goes under it)
      const k = pathPlace(el)?.scale ?? 1, w = Math.max(Number(el.getAttribute('stroke-width') ?? 1), LEAD_MIN_MM / unit / k);
      el.setAttribute('stroke', solid(p.color)); el.setAttribute('stroke-width', r1(w)); el.setAttribute('opacity', LEAD_OPACITY); el.setAttribute('data-seen', '');
      const halo = make(svg, 'path', { d: el.getAttribute('d'), transform: el.getAttribute('transform'), stroke: LEAD_HALO, 'stroke-width': r1(w + (2 * HALO_MM) / unit / k),
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'data-halo': '' });
      set.set(el, [halo, el]);
      continue;
    }
    // (a box one pixel thin: the same rule as a line)
    const line = make(svg, 'line', { x1: r1(ends[0].x), y1: r1(ends[0].y), x2: r1(ends[1].x), y2: r1(ends[1].y), stroke: solid(p.color), 'stroke-width': p.w, 'stroke-linecap': 'round' });
    set.set(el, seenLead(svg, line, unit));
  }
  if (set.size) svg.replaceChildren(...kids(svg).flatMap((e) => set.get(e) ?? [e]));
}

/** A device's name in capitals: a shunt's, never an organ's caption. */
const DEVICE = /^(?:TIPS|DIPS|BRTO|PARTO|CARTO|DSRS)$/;
/** An organ's caption: its letters all capitals, no number ("SMALL BOWEL", set letter by letter). */
export function organCaption(g: Element): boolean {
  // (its words read once: each text is drawn twice, halo and ink, and "LHV" read twice was six letters, a caption: Sites Fig. 14 printed the left hepatic vein's name at a caption's size
  // with no leader, beside the middle vein's point, 15 Dec)
  const said = nameWords(g).split(/\s+/).filter(Boolean);
  // (four letters at least: a short capitals name is a station's abbreviation, "SVC", never left off; a shunt's name, "TIPS", "DIPS", is a device's, with a leader to its stent)
  return said.length > 0 && said.every((w) => /^[A-Z]+$/.test(w)) && said.join('').length >= 4 && !DEVICE.test(said.join(' '));
}

/** The furthest an organ caption may be slid from where the app set it, in its own heights. */
const CAPTION_SLIDE = 1.5;
/** The organ captions a laid figure leaves out: one that still stands on ink, or meets another name, after every name has been placed. */
function droppedCaptions(gs: readonly Element[], names: readonly NameIn[], laid: readonly Laid[], picW: number, kept: readonly boolean[] = []): Set<Element> {
  const out = new Set<Element>(), pad = NAME_AIR * picW * 0.5;
  const rect = (i: number): { x: number; y: number; w: number; h: number } => {
    const n = names[i]!, g = laid[i]!, b = g.two && n.two ? n.two.box : n.box, w = b.w * g.k, h = b.h * g.k;
    return { x: b.x + b.w / 2 - w / 2 + g.dx, y: b.y + b.h / 2 - h / 2 + g.dy, w, h };
  };
  // (a caption names the organ it stands on and has no leader: one that had to go further than CAPTION_SLIDE of its own height from where the app set it stands on another organ, and is
  // left off (owner's audit, 14 Dec 2026: RIGHT ATRIUM printed on the liver, the varices and the colon))
  gs.forEach((g, i) => {
    if (!organCaption(g) || kept[i]) return;
    const l = laid[i]!, n = names[i]!, h = (l.two && n.two ? n.two.box : n.box).h * l.k;
    if ((l.cost ?? 0) > 0 || l.from || Math.hypot(l.dx, l.dy) > CAPTION_SLIDE * h) out.add(g);
  });
  const rs = gs.map((_, i) => rect(i));
  gs.forEach((g, i) => {
    if (out.has(g) || !organCaption(g) || kept[i]) return;
    // (and it keeps three quarters of its own height clear of every other name, so it never reads as a line of the name above it: KIDNEY under the IMV's reading, circulation Fig. 1)
    const r = rs[i]!, air = Math.max(pad, CAPTION_AIR * r.h);
    const hit = rs.some((o, j) => j !== i && !out.has(gs[j]!) && r.x < o.x + o.w + air && o.x < r.x + r.w + air && r.y < o.y + o.h + air && o.y < r.y + r.h + air);
    if (hit) out.add(g);
  });
  return out;
}

/** The air an organ's caption keeps from every other name, in its own heights: more than a line's leading (about a quarter), so it never reads as one more line of the name beside it. */
const CAPTION_AIR = 0.75;

/** A caption that went further than CAPTION_SLIDE of its height from where the app set it, given a leader to the point its label names (its organ); any other laid name as it is. */
function homeLed(g: Element, n: NameIn, l: Laid): Laid {
  if (!organCaption(g) || l.from || !n.anchor) return l;
  const b = l.two && n.two ? n.two.box : n.box;
  return Math.hypot(l.dx, l.dy) > CAPTION_SLIDE * b.h * l.k ? { ...l, from: { ...n.anchor } } : l;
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
