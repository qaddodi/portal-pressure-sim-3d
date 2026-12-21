// The names of a printed figure cleared of each other (design lead, 15 Dec 2026): the passes in the order they run. The figure's names being placed are a `Field` (names-field.ts).
import { LINE_PITCH, linkLeaders, parseName, type NameBox, type Pt } from './grow.ts';
import { DOT_R, breakApply, breakOf, dotsAt, kids, make, marksWith, nameEls, nameInk, nameWords, organCaption, r1, solid, structureOf, tag } from './names-marks.ts';
import { CLEAR_LINES, FAR_LINES, LEAD_NEED, STUB, WIDTH_SLACK, inward, within, type Room } from './names-rules.ts';
import {
  CLEAR_STEP, anyOther, clearedLead, covers, crossesLead, drift, fieldOf, firstPair, fouled, fouls, leaderThrough, leadOf, leadsOver, meet, move, nearOn, rank, redrawLead,
  type Field, type Step
} from './names-field.ts';
import { crowdOf, placeTogether } from './names-joint.ts';
import { settleNames } from './names-settle.ts';

/** A name wider than the room is set in two lines before any is placed: the picture is clipped to its box, so its last letters would be missing. */
function breakWideNames(svg: Element, maxW: number): void {
  for (const g of nameEls(svg)) {
    const b = parseName(g.getAttribute('data-name')), br = b ? breakOf(g, b, maxW) : null;
    if (b && br) breakApply(g, b, br);
  }
}

/** A name past the figure's box, or into its edge's air, comes back wholly inside it; where each then stands is its origin. */
function bringInside(f: Field): void {
  f.boxes.forEach((b, i) => { const d = inward(b, f.room, f.anchors[i]!); if (d) move(f, i, d); });
  f.origin = f.boxes.map((b) => ({ ...b }));
}

/** Whether name i may stand at r, within `reach` lines of its origin: in the room, off its point, clear of every name, leader and point, its own leader too. */
function fits(f: Field, i: number, r: NameBox, a: Pt, reach: number): boolean {
  if (drift(f, i, r) > reach + 0.01 || !within(r, f.room) || covers(r, a) || anyOther(f, i, (o) => meet(f, r, o))) return false;
  const e = nearOn(a, r);
  // (only the app's own leader is let cross: one drawn here is counted against its own name)
  return !crossesLead(f, leadOf(f, i)?.lead, a, e) && !leadsOver(f, i, a, e) && !leaderThrough(f, i, r) && !fouls(f, i, r);
}
/** The first spot along a name's leader, away from its point or back toward it, within CLEAR_LINES. */
function slide(f: Field, i: number): Step | null {
  const a = f.anchors[i], b = f.boxes[i]!;
  if (!a) return null;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, len = Math.hypot(cx - a.x, cy - a.y);
  if (len < 0.5 * b.h) return null;
  const ux = (cx - a.x) / len, uy = (cy - a.y) / len, line = LINE_PITCH * b.f;
  for (let k = 1; k <= CLEAR_LINES / CLEAR_STEP; k++) for (const sgn of [1, -1]) {
    const d = sgn * k * CLEAR_STEP * line;
    if (fits(f, i, { ...b, x: b.x + ux * d, y: b.y + uy * d }, a, CLEAR_LINES)) return { dx: ux * d, dy: uy * d };
  }
  return null;
}
/** The nearest spot any way within `reach` lines, `half` directions to the half turn. */
function anyWay(f: Field, i: number, reach: number, half: number): Step | null {
  const a = f.anchors[i], b = f.boxes[i]!, line = LINE_PITCH * b.f;
  if (!a) return null;
  for (let k = 1; k <= reach / CLEAR_STEP; k++) for (let q = 0; q < 2 * half; q++) {
    const d = k * CLEAR_STEP * line, t = (q * Math.PI) / half, m = { dx: d * Math.cos(t), dy: d * Math.sin(t) };
    if (fits(f, i, { ...b, x: b.x + m.dx, y: b.y + m.dy }, a, reach)) return m;
  }
  return null;
}
/** Along its leader first, then any way, within CLEAR_LINES. */
const stepOff = (f: Field, i: number): Step | null => slide(f, i) ?? anyWay(f, i, CLEAR_LINES, 8);
/** Any way within FAR_LINES: two names the words both mention never print over each other (owner, 15 Dec 2026, Lobule Fig. 1). */
const farOff = (f: Field, i: number): Step | null => anyWay(f, i, FAR_LINES, 12);

/** Every two names that meet: placed together with those in their way; else one of them moved, the lesser first; else the lesser left off, or met where the words mention both. */
function clearPairs(f: Field): void {
  const met = new Set<string>(), triedTogether = new Set<string>();
  for (let pass = 0; pass < 4 * f.gs.length; pass++) {
    const pair = firstPair(f, met, (a, b) => meet(f, a, b));
    if (!pair) return;
    const key = `${pair[0]} ${pair[1]}`;
    if (!triedTogether.has(key)) {
      triedTogether.add(key);
      if (placeTogether(f, crowdOf(f, pair))) continue;
    }
    const order = [...pair].sort((a, b) => Number(f.kept[a]) - Number(f.kept[b]) || rank(f, a) - rank(f, b) || b - a);
    // (each way is tried on both names before the next way)
    const moved = [slide, stepOff, farOff].some((way) => order.some((i) => {
      const d = way(f, i);
      if (d) move(f, i, d);
      return !!d;
    }));
    if (moved) continue;
    if (f.kept[order[0]!]) met.add(key); else f.off.add(order[0]!);
  }
}

/** Of two names, the one that says less, or -1 where neither does: two alike with no reading, name i, whose words stand on the other's point. */
function lesser(f: Field, i: number, j: number): number {
  const ri = rank(f, i), rj = rank(f, j);
  if (ri !== rj) return ri < rj ? i : j;
  // (the lymphatic and the bile ductule say less than the venule and the arteriole that carry the blood: the corner stack, N3)
  const minor = (k: number): number => (/^(?:hepatic )?lymph$|^lymphatic|^bile ductule$/i.test(structureOf(f.gs[k]!)) ? 1 : 0);
  const mi = minor(i), mj = minor(j);
  if (mi !== mj) return mi > mj ? i : j;
  return ri < 2 ? i : -1;
}
/** No leader runs past another name's point and no name stands on one: the name steps off; else the lesser of the two, unless the words mention it, is left off. */
function clearPoints(f: Field): void {
  f.boxes.forEach((b, i) => {
    if (f.off.has(i) || !fouls(f, i, b)) return;
    if (placeTogether(f, [i, ...fouled(f, i, b)])) return;
    const d = stepOff(f, i);
    if (d) { move(f, i, d); return; }
    for (const j of fouled(f, i, b)) {
      const less = lesser(f, i, j);
      if (less >= 0 && !f.kept[less]) f.off.add(less);
      if (f.off.has(i)) return;
    }
  });
}

/** Each app leader still reaches its name; one that would print as a stub goes with its dot (lobule Fig. 20b, N7). */
function endLeaders(f: Field): void {
  f.boxes.forEach((b, i) => {
    const link = leadOf(f, i);
    if (f.off.has(i) || !link) return;
    const dot = f.ends[link.lead]![link.at], end = f.ends[link.lead]![link.at === 0 ? 1 : 0], e = nearOn(end, b);
    if (Math.hypot(e.x - end.x, e.y - end.y) <= 1 && Math.hypot(end.x - dot.x, end.y - dot.y) >= STUB * b.h) return;
    const to = nearOn(dot, b);
    if (Math.hypot(to.x - dot.x, to.y - dot.y) >= STUB * b.h) { redrawLead(f, link, to); return; }
    f.stubs.add(f.leads[link.lead]!.el);
    for (const d of dotsAt(f.svg, dot)) f.stubs.add(d);
  });
}
/** A name away from its point with no leader takes one, and a dot (design lead's N1, 15 Dec 2026); an organ's caption stands on its organ and takes none. */
function leadStrays(f: Field): void {
  f.boxes.forEach((b, i) => {
    const a = f.anchors[i];
    if (f.off.has(i) || !a || leadOf(f, i) || organCaption(f.gs[i]!) || f.added.some((l) => l.getAttribute('data-for') === String(i))) return;
    const e = nearOn(a, b);
    if (Math.hypot(e.x - a.x, e.y - a.y) <= LEAD_NEED * b.h) return;
    f.added.push(clearedLead(f, i, a, e));
    f.added.push(make(f.svg, 'circle', { cx: r1(a.x), cy: r1(a.y), r: r1(DOT_R * f.pic.w), fill: solid(nameInk(f.gs[i]!)), opacity: '0.85', 'data-anchor-dot': '' }));
  });
}

/** The figure with its dropped names, their dots and leaders gone (a reading left off is kept for its caption, `data-dropped`), and the leaders drawn here laid in. */
function writeBack(f: Field): void {
  const { svg, gs, off, added, swap, stubs } = f;
  if (!off.size && !added.length && !swap.size && !stubs.size) return;
  const dropped = [...off].map((i) => gs[i]!);
  const anyLinks = linkLeaders([...f.first], [...f.dots], f.leads.map((l) => l.ends), f.pic.w, f.anchors);
  const gone = marksWith(svg, gs, anyLinks, f.leads, new Set(dropped));
  for (const e of stubs) gone.add(e);
  const lost = dropped.filter((g) => !organCaption(g)).map(nameWords).filter(Boolean);
  if (lost.length) svg.setAttribute('data-dropped', [svg.getAttribute('data-dropped'), ...lost].filter(Boolean).join('; '));
  // (over the picture and under every name)
  const im = kids(svg).find((e) => tag(e) === 'image') ?? null, first = im ? null : gs[0]!;
  svg.replaceChildren(...kids(svg).flatMap((e) => (gone.has(e) ? [] : e === im ? [e, ...added] : e === first ? [...added, e] : [swap.get(e) ?? e])));
}

/** The names of a figure set on the type scale, cleared of each other, of the points others name, of the vessels and the brackets, each inside `room` with its leader.
 *  What cannot be cleared leaves the less important off, never a name `pageWords` mention. */
export function clearNames(svg: Element, pic: { w: number; h: number }, pageWords: string, room: Room, letter: { w: number; h: number } | null): void {
  breakWideNames(svg, (room.x1 - room.x0) / (1 + WIDTH_SLACK) - 1);
  const f = fieldOf(svg, pic, pageWords, room, letter);
  if (!f) return;
  bringInside(f);
  clearPairs(f);
  clearPoints(f);
  settleNames(f);
  endLeaders(f);
  leadStrays(f);
  writeBack(f);
}
