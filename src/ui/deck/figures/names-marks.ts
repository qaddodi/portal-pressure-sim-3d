import {
  PRINT_NAME_PT, PRINT_CAPTION_PT, breakWide, stackOf, stackedAt, type Link, type NameBox, type NameText, type Pt, type Stack
} from './grow.ts';

const SVG_NS = 'http://www.w3.org/2000/svg';
export const kids = (e: Element): Element[] => Array.from(e.children);
export const tag = (e: Element): string => e.tagName.toLowerCase();
export const num = (e: Element, a: string): number => Number(e.getAttribute(a));
export const r1 = (v: number): string => String(Math.round(v * 10) / 10);
// (an svg element's className is not a string: its class attribute is read instead)
export const hasCls = (e: Element, cls: string): boolean => (typeof e.className === 'string' ? e.className : (e.getAttribute('class') ?? '')).split(' ').includes(cls);

/** A figure's view box (its left and top may be below 0 once a column widens it), or null. */
export function viewBoxOf(svg: Element): { x: number; y: number; w: number; h: number } | null {
  const m = /^(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)$/.exec(svg.getAttribute('viewBox') ?? '');
  return m ? { x: Number(m[1]), y: Number(m[2]), w: Number(m[3]), h: Number(m[4]) } : null;
}
/** The picture's size in the view's units (the figure's one image, at its origin); the view itself where there is none. */
export function picOf(svg: Element, vb: { w: number; h: number }): { w: number; h: number } {
  const im = kids(svg).find((e) => tag(e) === 'image'), w = im ? num(im, 'width') : 0, h = im ? num(im, 'height') : 0;
  return w > 0 && h > 0 ? { w, h } : { w: vb.w, h: vb.h };
}

/** A text the app turned (a probe's reading, a catheter brace's: svg.ts itemSvg writes its turn as the text's `transform`); x and y are its middle,
  so a name of turned text is grown and slid as a whole by its group's transform, never re-set or moved by its own x and y. */
export const turned = (t: Element): boolean => tag(t) === 'text' && t.getAttribute('transform') != null;
/** Whether a name holds a turned text. */
export const hasTurned = (g: Element): boolean => kids(g).some(turned);

/** The point a name's label names (svg.ts anchorAttr), or null. */
export const anchorOf = (g: Element): Pt | null => {
  const m = /^(-?[\d.]+) (-?[\d.]+)$/.exec(g.getAttribute('data-anchor') ?? '');
  return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
};
export const nameEls = (svg: Element): Element[] => kids(svg).filter((g) => tag(g) === 'g' && g.getAttribute('data-name') != null);
export const textsOf = (g: Element): NameText[] => kids(g).map((t) => ({ x: num(t, 'x'), y: num(t, 'y'), size: num(t, 'font-size'), ...(t.getAttribute('data-val') != null ? { val: true } : {}) }));
/** The name in two lines, when it is all text (a chip's ground would need its own shape). */
export const stackFor = (g: Element, b: NameBox): Stack | null => (kids(g).every((t) => tag(t) === 'text' && num(t, 'font-size') > 0 && !turned(t)) ? stackOf(b, textsOf(g)) : null);

/** Sets the name's texts in two lines, aligned to the box's left or right, and keeps the new box on the group. */
export function setStacked(g: Element, s: Stack, align: 'l' | 'r'): void {
  for (const t of kids(g)) {
    const p = stackedAt(s, { x: num(t, 'x'), y: num(t, 'y'), size: num(t, 'font-size') }, align);
    t.setAttribute('x', r1(p.x));
    t.setAttribute('y', r1(p.y));
  }
  g.setAttribute('data-name', boxAttr(s.box));
}
export const boxAttr = (b: NameBox): string => [b.x, b.y, b.w, b.h, b.f].map(r1).join(' ');
/** Moves every text and ground of the name by `dx`, `dy`. */
export function shift(g: Element, dx: number, dy: number): void {
  for (const t of kids(g)) {
    if (t.getAttribute('x') != null) t.setAttribute('x', r1(num(t, 'x') + dx));
    if (t.getAttribute('y') != null) t.setAttribute('y', r1(num(t, 'y') + dy));
    if (t.getAttribute('cx') != null) t.setAttribute('cx', r1(num(t, 'cx') + dx));
    if (t.getAttribute('cy') != null) t.setAttribute('cy', r1(num(t, 'cy') + dy));
  }
}

/** The numbers of a path's own placing as svg.ts itemSvg writes it, `translate(tx ty) matrix(a b c d e f)`, or null for a path that carries another. */
export function pathPlace(el: Element): { at: (x: number, y: number) => Pt; scale: number } | null {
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
export function dotMiddle(e: Element): Pt | null {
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
/** The small strokes the app drew that are no leader of a name (a catheter's bracket or brace, a tick): a name never stands on one (hvpg Fig. 5).
  Each is the box of the points of a stroked, unfilled path of absolute M, L, H and V under `limit` each way, in the figure's units. */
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
export function leadPaint(el: Element): { color: string; w: string; op: string | null } {
  const stroked = tag(el) === 'line' || tag(el) === 'path';
  const sw = Number(el.getAttribute('stroke-width') ?? 1);
  const w = tag(el) === 'path' ? sw * (pathPlace(el)?.scale ?? 1) : tag(el) === 'line' ? sw : Math.min(num(el, 'width'), num(el, 'height'));
  return { color: el.getAttribute(stroked ? 'stroke' : 'fill') ?? 'currentColor', w: r1(w), op: el.getAttribute('opacity') };
}
export function make(svg: Element, name: string, attrs: Record<string, string | null>): Element {
  const e = svg.ownerDocument.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  return e;
}

/** The share of a figure's width, from either side, that counts as a column's own band: a name whose part lies further in does not go to the column (inBand). */
const STRAY_BAND = 0.25;
export const inBand = (x: number, w: number): boolean => x < STRAY_BAND * w || x > (1 - STRAY_BAND) * w;
/** A column leader at least this long (a share of the figure's width) is a far leader: it is made visible all the way (seeLeaders). */
export const FAR_LEAD_LEN = 0.1;
/** A far leader prints at least this wide, mm, over a paper halo HALO_MM wider each side, so it reads over a busy drawing as a thin rule does in an atlas. */
// lint-ok raw-colour: the printed page's own paper, white whatever the app's look
export const LEAD_MIN_MM = 0.2, HALO_MM = 0.16, LEAD_HALO = 'rgba(255, 255, 255, 0.85)', LEAD_OPACITY = '0.92';
export const PT_MM = 25.4 / 72;
/** The least a name may print at once it has been made smaller to clear another name (grow.ts SHRINK_FLOOR of 8 pt): under it, the name that matters least is left off the figure instead. */
export const FLOOR_PT = 6;
/** Dense wide microscope views (sinusoid, data-wide with 6+ labels) step down cleanly to 6.5 pt (above FLOOR_PT) so labels fit without crowding or long crossing leaders. */
export const DENSE_WIDE_NAME_PT = 6.5;
/** A caption on a dense wide view prints below that view's names (owner, 17 Dec 2026: the sinusoid's structure names read bigger than its pressures). */
export const DENSE_WIDE_CAPTION_PT = 6;
/** An accessory name (data-rank, the sinusoid's cells and bands) prints on the label step (TYPE.label), under the pressures it stands beside (owner, 17 Dec 2026). */
export const QUIET_PT = 6.8;
export const namePtOf = (svg: Element, cap: boolean, count: number, quiet = false): number => {
  const dense = svg.getAttribute('data-wide') != null && count >= 6;
  const pt = cap ? (dense ? DENSE_WIDE_CAPTION_PT : PRINT_CAPTION_PT) : dense ? DENSE_WIDE_NAME_PT : PRINT_NAME_PT;
  return quiet ? Math.min(pt, QUIET_PT) : pt;
};
export const quietOf = (g: Element): boolean => g.getAttribute('data-rank') === 'quiet';
/** A name the app already stood in clean ground (an organ's caption, an accessory name) is not slid on paper. */
export const stays = (g: Element): boolean => organCaption(g) || quietOf(g);

/** The words of a name as the page reads them (each text once: a name drawn twice, halo and fill, is read once). */
export function nameWords(g: Element): string {
  // (each text is drawn twice, its halo (stroked) under its ink: the ink is read; a name of halo texts alone is read from them)
  const all = kids(g).filter((t) => tag(t) === 'text'), ink = all.filter((t) => t.getAttribute('stroke') == null);
  const words = (ink.length ? ink : all).flatMap((t) => (t.textContent ?? '').trim().split(/\s+/)).filter(Boolean);
  const half = words.length / 2, twice = Number.isInteger(half) && half > 0 && words.slice(0, half).join(' ') === words.slice(half).join(' ');
  return (twice ? words.slice(0, half) : words).join(' ');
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

/** The dots (the small rounded boxes or filled circles the app draws at a leader's vessel end) within half a unit of `at`. */
export function dotsAt(svg: Element, at: Pt): Element[] {
  return kids(svg).filter((e) => { const m = dotMiddle(e); return !!m && Math.hypot(m.x - at.x, m.y - at.y) < 0.5; });
}
/** What leaves the figure with `gone` names: each name, its leader and its dot (a dot is only drawn where a name points from it). */
export function marksWith(svg: Element, gs: readonly Element[], links: readonly Link[], leads: readonly { el: Element }[], gone: ReadonlySet<Element>): Set<Element> {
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
export type Break = NonNullable<ReturnType<typeof breakWide>>;
/** The break of a name in two lines at a run's start, or null where it is not all text, or no break leaves both lines within `maxW`. */
export function breakOf(g: Element, b: NameBox, maxW: number): Break | null {
  return kids(g).every((t) => tag(t) === 'text' && num(t, 'font-size') > 0 && !turned(t)) ? breakWide(b, textsOf(g), maxW) : null;
}
/** Sets the name's texts in the two lines of `br`, the second under the first from the box's left, and keeps the new box on the group. */
export function breakApply(g: Element, b: NameBox, br: Break): void {
  kids(g).forEach((t) => {
    if (num(t, 'x') < br.x1 - 0.01) return;
    t.setAttribute('x', r1(num(t, 'x') - br.x1 + b.x));
    t.setAttribute('y', r1(num(t, 'y') + br.l1));
  });
  g.setAttribute('data-name', boxAttr(br.box));
}

/** Whether the page's words (lower case) name the structure a name labels: its leading words, up to its first number, unit or mark ("Portal vein" of "Portal vein 19 mmHg",
 *  "Hepatic lymph" of "Hepatic lymph 5,330 mL/day · Protein 45%"), at least three letters. */
export function mentions(words: string, g: Element): boolean {
  const name = structureOf(g);
  return name.length >= 3 && words.includes(name);
}
/** A name's leading words, lower case: the structure it names ("portal vein" of "Portal vein 19 mmHg"). */
export function structureOf(g: Element): string {
  const lead: string[] = [];
  for (const w of nameWords(g).split(/\s+/).filter(Boolean)) {
    if (/\d/.test(w) || !/^[A-Za-z'\u2019-]+$/.test(w) || /^(mmHg|above|below|vs|healthy|drop|flow|reversed)$/i.test(w)) break;
    lead.push(w);
  }
  return lead.join(' ').toLowerCase();
}
/** A leader's ink with no alpha of its own: the app draws its leaders at half strength over the screen's crisp pixels, which on paper over tissue is not seen at all. */
export function solid(c: string): string {
  const m = /^rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*[\d.]+\s*\)$/.exec(c);
  return m ? `rgb(${m[1]}, ${m[2]}, ${m[3]})` : c;
}
/** A name's own ink: the colour of its first text that is painted (the halo texts are not). */
export const nameInk = (g: Element): string => kids(g).map((t) => t.getAttribute('fill') ?? '').find((f) => f && f !== 'none' && !/rgba\(0, ?0, ?0, ?0\)/.test(f)) ?? 'currentColor';
/** The radius of the dot at a stray name's leader end, as a share of the picture's width. */
export const DOT_R = 2.6 / 818;
