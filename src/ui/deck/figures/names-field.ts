// The names of one printed figure while they are placed: where each stands, what it names, the leaders, and the questions every placing pass asks of them.
// The passes are in names-clear.ts (the order they run in), names-joint.ts and names-settle.ts; `move` is the one way a name changes place.
import { LINE_PITCH, linkLeaders, nameAir, parseName, type Link, type NameBox, type Pt } from './grow.ts';
import {
  anchorOf, boxAttr, leadPaint, make, markBoxes, marksOf, mentions, nameEls, nameInk, nameWords, organCaption, r1, shift, tag
} from './names-marks.ts';
import { MARK_AIR, MARK_SHARE, LEAD_NEED, POINT_CLEAR, WIDTH_SLACK, WORDS_CLEAR, type Room } from './names-rules.ts';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Step { dx: number; dy: number }

/** The step every search grows its reach by, in a name's lines. */
export const CLEAR_STEP = 0.25;

/** A figure's names being placed. The lists run by name, except `leads` and `ends`, which run by leader. */
export interface Field {
  readonly svg: Element;
  readonly pic: { w: number; h: number };
  readonly room: Room;
  /** A group panel's letter at the room's top left, which no name is sent under, or null. */
  readonly letter: { w: number; h: number } | null;
  readonly gs: readonly Element[];
  /** Each name's box as the type scale set it, never changed. */
  readonly first: readonly NameBox[];
  /** Each name's box where it stands now. */
  readonly boxes: NameBox[];
  /** Where each name stood once the room had taken it in: a name is looked for a place near that, never walked further by pass on pass. */
  origin: NameBox[];
  /** The point each name names; one the app gave none may take the dot of the leader drawn for it (`adopt`). */
  readonly anchors: (Pt | null)[];
  /** Whether the page's words mention the name. */
  readonly kept: readonly boolean[];
  readonly dots: readonly Pt[];
  readonly leads: readonly { el: Element; ends: readonly [Pt, Pt] }[];
  /** Every leader's two ends where they stand now: the app's own first, then those drawn here. */
  readonly ends: [Pt, Pt][];
  readonly links: Link[];
  /** The small strokes that are no leader (a catheter's bracket). */
  readonly marks: readonly NameBox[];
  /** The names left off. */
  readonly off: Set<number>;
  /** The names the settling set in two lines. */
  readonly twoLines: Set<number>;
  /** The leader drawn here for a name: its index in `added` and in `ends`. */
  readonly mine: Map<number, { at: number; end: number }>;
  readonly added: Element[];
  /** An app leader that is no line, and the line drawn in its place. */
  readonly swap: Map<Element, Element>;
  /** Leaders, and their dots, too short to print. */
  readonly stubs: Set<Element>;
}

/** The names of `svg` read for placing, or null where it has none. */
export function fieldOf(svg: Element, pic: { w: number; h: number }, pageWords: string, room: Room, letter: { w: number; h: number } | null): Field | null {
  const all = nameEls(svg).flatMap((g) => { const b = parseName(g.getAttribute('data-name')); return b ? [{ g, b }] : []; });
  if (!all.length) return null;
  const gs = all.map((o) => o.g), first = all.map((o) => o.b), boxes = first.map((b) => ({ ...b })), anchors = gs.map(anchorOf), said = pageWords.toLowerCase();
  const { dots, leads } = marksOf(svg), ends = leads.map((l) => [...l.ends] as [Pt, Pt]);
  return {
    svg, pic, room, letter, gs, first, boxes, origin: boxes.map((b) => ({ ...b })), anchors, kept: gs.map((g) => mentions(said, g)), dots, leads, ends,
    links: linkLeaders(boxes, dots, ends, pic.w, anchors, true), marks: markBoxes(svg, new Set(leads.map((l) => l.el)), MARK_SHARE * pic.w),
    off: new Set(), twoLines: new Set(), mine: new Map(), added: [], swap: new Map(), stubs: new Set()
  };
}

// --- geometry ---

/** The distance from point p to segment a-b. */
const segDist = (p: Pt, a: Pt, b: Pt): number => {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
};
/** Whether segments a-b and c-d cross (touching at an end is not crossing). */
export function crosses(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o = (p: Pt, q: Pt, r: Pt): number => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
/** Whether segment a-b runs through box r (shrunk a little, so a leader that ends on its own name's edge does not count). */
export function through(a: Pt, b: Pt, r: Rect): boolean {
  const i = { x: r.x + 0.5, y: r.y + 0.5, w: r.w - 1, h: r.h - 1 };
  if (i.w <= 0 || i.h <= 0) return false;
  const inside = (p: Pt): boolean => p.x > i.x && p.x < i.x + i.w && p.y > i.y && p.y < i.y + i.h;
  if (inside(a) || inside(b)) return true;
  const c = [{ x: i.x, y: i.y }, { x: i.x + i.w, y: i.y }, { x: i.x + i.w, y: i.y + i.h }, { x: i.x, y: i.y + i.h }];
  return c.some((p, k) => crosses(a, b, p, c[(k + 1) % 4]!));
}
/** The point of box r nearest p. */
export const nearOn = (p: Pt, r: Rect): Pt => ({ x: Math.max(r.x, Math.min(r.x + r.w, p.x)), y: Math.max(r.y, Math.min(r.y + r.h, p.y)) });
/** How far point p is from box r. */
export const gapTo = (p: Pt, r: Rect): number => { const e = nearOn(p, r); return Math.hypot(e.x - p.x, e.y - p.y); };
/** Whether box r covers point p, its edges too. */
export const covers = (r: Rect, p: Pt): boolean => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
/** Box `b` set with its near edge `d` from point `a` in the direction `t`: its middle further out by its own half extent that way. */
export function boxOut(b: NameBox, a: Pt, d: number, t: number): NameBox {
  const ux = Math.cos(t), uy = Math.sin(t), half = Math.abs(ux) * b.w / 2 + Math.abs(uy) * b.h / 2;
  return { ...b, x: a.x + ux * (d + half) - b.w / 2, y: a.y + uy * (d + half) - b.h / 2 };
}

// --- what a name says ---

/** How much a name says: an organ's caption 0, a name with no reading 1, a reading 2, a gradient 3. */
export function rank(f: Field, i: number): number {
  const g = f.gs[i]!, w = nameWords(g);
  return organCaption(g) ? 0 : /\b(?:HVPG|PPG|PSG|EUS)\b/.test(w) ? 3 : /\d/.test(w) ? 2 : 1;
}

// --- the names against each other ---

/** Whether two boxes meet, the air names keep between them counted (grow.ts nameAir). */
export function meet(f: Field, a: NameBox, b: NameBox): boolean {
  const p = nameAir(a, b, f.pic.w);
  return a.x < b.x + b.w + p && b.x < a.x + a.w + p && a.y < b.y + b.h + p && b.y < a.y + a.h + p;
}
/** `meet`, each name at the width the page's font may set it (WIDTH_SLACK). */
export const meetWide = (f: Field, p: NameBox, q: NameBox): boolean => meet(f, { ...p, w: p.w * (1 + WIDTH_SLACK) }, { ...q, w: q.w * (1 + WIDTH_SLACK) });
/** Whether any other name still on the figure answers `test`. */
export const anyOther = (f: Field, i: number, test: (o: NameBox, j: number) => boolean): boolean => f.boxes.some((o, j) => j !== i && !f.off.has(j) && test(o, j));
/** The first two names still on the figure that `hit` each other and are not in `skip` ("i j"). */
export function firstPair(f: Field, skip: ReadonlySet<string>, hit: (a: NameBox, b: NameBox) => boolean): [number, number] | null {
  for (let i = 0; i < f.boxes.length; i++) for (let j = i + 1; j < f.boxes.length; j++) {
    if (!f.off.has(i) && !f.off.has(j) && !skip.has(`${i} ${j}`) && hit(f.boxes[i]!, f.boxes[j]!)) return [i, j];
  }
  return null;
}
/** Whether a box stands on a small stroke that is no leader (a bracket's foot through its letters). */
export const onMark = (f: Field, r: Rect): boolean =>
  f.marks.some((m) => r.x < m.x + m.w + MARK_AIR && m.x < r.x + r.w + MARK_AIR && r.y < m.y + m.h + MARK_AIR && m.y < r.y + r.h + MARK_AIR);
/** How far a box stands from where its name was first set, in its lines. */
export function drift(f: Field, i: number, r: NameBox): number {
  const o = f.origin[i]!;
  return Math.hypot(r.x + r.w / 2 - o.x - o.w / 2, r.y + r.h / 2 - o.y - o.h / 2) / (LINE_PITCH * r.f);
}

// --- the leaders ---

/** The app's own leader of a name. */
export const leadOf = (f: Field, i: number): Link | undefined => f.links.find((l) => l.name === i);
/** The index in `ends` of the leader a name now has: the app's own, or the one drawn for it here. */
export const ownEnd = (f: Field, i: number): number | undefined => leadOf(f, i)?.lead ?? f.mine.get(i)?.end;
/** Whether another name's leader runs through this box; the names in `free` are not counted. */
export const leaderThrough = (f: Field, i: number, r: NameBox, free?: ReadonlySet<number>): boolean => anyOther(f, i, (_, j) => {
  const k = free?.has(j) ? undefined : ownEnd(f, j);
  return k !== undefined && through(f.ends[k]![0], f.ends[k]![1], r);
});
/** Whether a leader from a to e crosses any leader but `own`. */
export const crossesLead = (f: Field, own: number | undefined, a: Pt, e: Pt): boolean => f.ends.some((l, j) => j !== own && crosses(a, e, l[0], l[1]));
/** Whether a leader of name i from a to e runs through another name. */
export const leadsOver = (f: Field, i: number, a: Pt, e: Pt): boolean => anyOther(f, i, (o) => through(a, e, o));

// --- the points the names name ---

/** Whether a name's words would stand at the point another name names (an organ's caption's excepted). */
export function atOther(f: Field, i: number, r: NameBox): boolean {
  const clear = WORDS_CLEAR * POINT_CLEAR * LINE_PITCH * r.f;
  return f.anchors.some((p, j) => !!p && j !== i && !f.off.has(j) && !organCaption(f.gs[j]!) && gapTo(p, r) < clear);
}
/** The names whose points name i, standing at r, would stand on or send its leader past (an organ's caption's excepted, and one at its own point). */
export function fouled(f: Field, i: number, r: NameBox): number[] {
  const a = f.anchors[i];
  if (!a) return [];
  const rho = POINT_CLEAR * LINE_PITCH * r.f, e = nearOn(a, r), led = Math.hypot(e.x - a.x, e.y - a.y) > LEAD_NEED * r.h || !!leadOf(f, i);
  return f.anchors.flatMap((p, j) => {
    if (!p || j === i || f.off.has(j) || organCaption(f.gs[j]!) || Math.hypot(p.x - a.x, p.y - a.y) < rho) return [];
    return gapTo(p, r) < WORDS_CLEAR * rho || (led && segDist(p, a, e) < rho) ? [j] : [];
  });
}
export const fouls = (f: Field, i: number, r: NameBox): boolean => fouled(f, i, r).length > 0;

/** The leader the app drew for a name it gave neither a point nor a known leader, where one is guessed and no other name's; else null. */
export function homeOf(f: Field, i: number): Link | null {
  if (f.anchors[i] || leadOf(f, i)) return null;
  return linkLeaders(f.boxes, f.dots, f.ends, f.pic.w, f.anchors).find((l) => l.name === i && !f.links.some((k) => k.lead === l.lead)) ?? null;
}
/** Moves a name, first giving it the point and the leader of `homeOf` where it has none. */
export function moveHomed(f: Field, i: number, d: Step): void {
  const h = homeOf(f, i);
  if (h) { f.anchors[i] = h.dot; f.links.push(h); }
  move(f, i, d);
}

// --- moving a name ---

/** Moves a name by `d`, its leader with it. */
export function move(f: Field, i: number, d: Step): void {
  const g = f.gs[i]!, b = f.boxes[i]!, a = f.anchors[i];
  shift(g, d.dx, d.dy);
  b.x += d.dx; b.y += d.dy;
  g.setAttribute('data-name', boxAttr(b));
  if (!a) return;
  const link = leadOf(f, i);
  if (link) redrawLead(f, link, nearOn(a, b));
  else drawLead(f, i, a, nearOn(a, b));
}
/** Moves a name to stand at `r`. */
export const moveTo = (f: Field, i: number, r: Rect): void => move(f, i, { dx: r.x - f.boxes[i]!.x, dy: r.y - f.boxes[i]!.y });

/** The app's own leader ends at `to` on its name's side. */
export function redrawLead(f: Field, link: Link, to: Pt): void {
  const el = f.leads[link.lead]!.el, end = f.ends[link.lead]!, from = end[link.at];
  end[link.at === 0 ? 1 : 0] = to;
  if (tag(el) === 'line') { el.setAttribute(`x${link.at === 0 ? 2 : 1}`, r1(to.x)); el.setAttribute(`y${link.at === 0 ? 2 : 1}`, r1(to.y)); return; }
  const p = leadPaint(el);
  f.swap.set(el, make(f.svg, 'line', { x1: r1(from.x), y1: r1(from.y), x2: r1(to.x), y2: r1(to.y), stroke: p.color, 'stroke-width': p.w, 'stroke-linecap': 'round', opacity: p.op }));
}
/** The line drawn here from the point a name names, in the name's ink. */
export const clearedLead = (f: Field, i: number, a: Pt, e: Pt): Element => make(f.svg, 'line', { x1: r1(a.x), y1: r1(a.y), x2: r1(e.x), y2: r1(e.y),
  stroke: nameInk(f.gs[i]!), 'stroke-width': '1', 'stroke-linecap': 'round', 'data-cleared': '', 'data-for': String(i) });
/** A name the app drew no leader for takes one where its point is now off it; moved again it keeps that one, or loses it back at its point. */
function drawLead(f: Field, i: number, a: Pt, e: Pt): void {
  const had = f.mine.get(i), atPoint = Math.hypot(e.x - a.x, e.y - a.y) < 0.5 * f.boxes[i]!.h;
  if (!had) {
    if (atPoint) return;
    f.mine.set(i, { at: f.added.length, end: f.ends.length });
    f.added.push(clearedLead(f, i, a, e));
    f.ends.push([{ ...a }, e]);
    return;
  }
  if (atPoint) {
    f.added.splice(had.at, 1);
    f.ends[had.end] = [{ ...a }, { ...a }];
    f.mine.delete(i);
    for (const m of f.mine.values()) if (m.at > had.at) m.at--;
    return;
  }
  const lead = f.added[had.at]!;
  lead.setAttribute('x2', r1(e.x)); lead.setAttribute('y2', r1(e.y));
  f.ends[had.end] = [{ ...a }, e];
}
