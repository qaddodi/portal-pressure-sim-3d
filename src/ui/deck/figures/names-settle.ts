// The last passes over a figure's names (names-clear.ts runs them once every pair has been tried near its point): no two names print over each other, none sits on a vessel or a bracket,
// each stands nearer its own structure than another's. In the order of `settleNames`; owner, 17 Dec 2026, review of the 12 core talks.
import { LINE_PITCH, type NameBox } from './grow.ts';
import { parseInkAttr } from './wrap.ts';
import { breakApply, breakOf, organCaption, setStacked, stackFor, stays } from './names-marks.ts';
import {
  ACROSS_CELLS, ACROSS_SLACK, AWAY_LINES, BESIDE_LINES, FAR_INK_LINES, FAR_LINES, HOME_FAR_LINES, HOME_INK, HOME_MET, HOME_SHARE, INK_LINES, LEAVE_LINES,
  OWN_INK, OWN_LINES, OWN_RATIO, RELIEF, SETTLE_DIRS, SETTLE_LINES, STROKE_CELLS, TOUCH_CELLS, TOUCH_LINES, TWO_COST, within
} from './names-rules.ts';
import {
  CLEAR_STEP, anyOther, atOther, boxOut, covers, crossesLead, drift, firstPair, fouls, gapTo, homeOf, leaderThrough, leadOf, leadsOver, meetWide, move, moveHomed, moveTo,
  nearOn, onMark, ownEnd, rank, through, type Field, type Step
} from './names-field.ts';

type Accept = (r: NameBox) => boolean;
/** How strict a search is: 0 clear of the other names; 1 its leader over no name and no name's point under it, too; 2 its leader crossing none and none running through it, too. */
type Tier = 0 | 1 | 2;
const angle = (q: number): number => (q * 2 * Math.PI) / SETTLE_DIRS;

/** The nearest clear spot for a name within `reach` of its lines of where it stands, `cost` lines away, or null. */
function clearSpot(f: Field, i: number, tier: Tier, accept: Accept = () => true, reach = SETTLE_LINES): (Step & { cost: number }) | null {
  const b = f.boxes[i]!, line = LINE_PITCH * b.f, guess = homeOf(f, i), a = f.anchors[i] ?? guess?.dot ?? null, own = ownEnd(f, i) ?? guess?.lead;
  const leaderClear = (r: NameBox): boolean => {
    if (!a) return true;
    if (covers(r, a)) return false;
    const e = nearOn(a, r);
    return !(tier > 0 && leadsOver(f, i, a, e)) && !(tier > 1 && crossesLead(f, own, a, e));
  };
  for (let k = 1; k <= reach / CLEAR_STEP; k++) for (let q = 0; q < SETTLE_DIRS; q++) {
    const d = k * CLEAR_STEP * line, t = angle(q), r = { ...b, x: b.x + d * Math.cos(t), y: b.y + d * Math.sin(t) };
    if (!within(r, f.room) || !accept(r) || onMark(f, r) || anyOther(f, i, (o) => meetWide(f, r, o)) || !leaderClear(r)) continue;
    if ((tier > 1 && leaderThrough(f, i, r)) || (tier > 0 && atOther(f, i, r))) continue;
    return { dx: r.x - b.x, dy: r.y - b.y, cost: d / line };
  }
  return null;
}

/** Every pair still met: the one that can reach clear paper nearest stands there; else a wide one is set in two lines; else the lesser one the words do not mention goes. */
function settlePairs(f: Field): void {
  const stuck = new Set<string>();
  for (let pass = 0; pass < 4 * f.gs.length; pass++) {
    const pair = firstPair(f, stuck, (a, b) => meetWide(f, a, b));
    if (!pair) return;
    const order = [...pair].sort((p, q) => rank(f, p) - rank(f, q) || q - p);
    const pick = (tier: Tier): { i: number; to: Step & { cost: number } } | undefined =>
      order.flatMap((i) => { const to = clearSpot(f, i, tier); return to ? [{ i, to }] : []; }).sort((p, q) => p.to.cost - q.to.cost)[0];
    const best = pick(2) ?? pick(1) ?? pick(0);
    if (best) { moveHomed(f, best.i, best.to); continue; }
    const wide = order.find((i) => !f.twoLines.has(i) && stackFor(f.gs[i]!, f.boxes[i]!));
    if (wide != null) {
      const two = stackFor(f.gs[wide]!, f.boxes[wide]!)!;
      f.twoLines.add(wide);
      setStacked(f.gs[wide]!, two, 'l');
      Object.assign(f.boxes[wide]!, two.box);
      continue;
    }
    // (two that both matter stay, and are named by the test that judges the figures)
    const less = order.find((i) => !f.kept[i]);
    if (less != null) f.off.add(less); else stuck.add(`${pair[0]} ${pair[1]}`);
  }
}

/** The figure's strong-ink grid (wrap.ts inkGrid) as the names are judged on it. */
interface Strokes {
  /** No vessel is judged: there is no grid, or the figure is a plate, picture to its frame, strokes everywhere. */
  bare: boolean;
  /** How many cells of strong ink lie under a box. */
  under(r: NameBox): number;
  /** Whether ink lies within TOUCH_CELLS of a box beyond what lies under it. */
  touching(r: NameBox): boolean;
}
function strokesOf(f: Field): Strokes {
  const grid = parseInkAttr(f.svg.getAttribute('data-ink')), pic = f.pic;
  if (!grid) return { bare: true, under: () => 0, touching: () => false };
  const under = (r: NameBox): number => {
    let n = 0;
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
  const px = (TOUCH_CELLS * pic.w) / grid.w, py = (TOUCH_CELLS * pic.h) / grid.h;
  return {
    bare: f.svg.getAttribute('data-plate') != null, under,
    touching: (r) => under({ ...r, x: r.x - px, y: r.y - py, w: r.w + 2 * px, h: r.h + 2 * py }) > under(r)
  };
}

/** Whether a name at r stands nearer another name's point than its own. */
function readsAsOther(f: Field, i: number, r: NameBox): boolean {
  const stranger = f.anchors.reduce((m, p, j) => (p && j !== i && !f.off.has(j) && !organCaption(f.gs[j]!) ? Math.min(m, gapTo(p, r)) : m), Infinity);
  return stranger < OWN_RATIO * gapTo(f.anchors[i]!, r);
}
/** A name right beside a bracket is its reading: moved off vessels, it would stand apart from it. */
const besideMark = (f: Field, r: NameBox): boolean =>
  f.marks.some((m) => r.y < m.y + m.h && m.y < r.y + r.h && r.x < m.x + m.w + BESIDE_LINES * LINE_PITCH * r.f && m.x < r.x + r.w);
/** A name AWAY_LINES or more from its point, on a stroke that is not its own; nearer, it stands on the structure it names and stays there. */
const awayFromPoint = (f: Field, i: number): boolean =>
  !!f.anchors[i] && !organCaption(f.gs[i]!) && gapTo(f.anchors[i]!, f.boxes[i]!) >= AWAY_LINES * LINE_PITCH * f.boxes[i]!.f;

/** The names on a vessel or a bracket, the most covered first. */
function namesOnInk(f: Field, ink: Strokes): number[] {
  return f.boxes.map((b, i) => [i, ink.under(b) + (f.marks.length && onMark(f, b) ? STROKE_CELLS : 0)] as const)
    .filter(([i, n]) => n >= STROKE_CELLS && !f.off.has(i) && !besideMark(f, f.boxes[i]!) && (!ink.bare || onMark(f, f.boxes[i]!)))
    .sort((p, q) => q[1] - p[1]).map(([i]) => i);
}
/** Each name of `over` to a calm spot near it; the names that found none are returned. */
function offVessels(f: Field, ink: Strokes, over: readonly number[]): number[] {
  const calm: Accept = (r) => ink.under(r) < STROKE_CELLS, noSpot: number[] = [];
  for (const i of over) {
    const near = clearSpot(f, i, 2, calm, INK_LINES);
    const farther = !near && awayFromPoint(f, i) ? clearSpot(f, i, 2, (r) => calm(r) && drift(f, i, r) <= FAR_INK_LINES, FAR_INK_LINES) : null;
    // (a name on a bracket is moved at any cost to its leader's tidiness: a bracket through letters reads worse than a leader over a word)
    const offMark = !near && !farther && onMark(f, f.boxes[i]!) ? clearSpot(f, i, 1, calm, INK_LINES) ?? clearSpot(f, i, 0, () => true, INK_LINES) : null;
    const to = near ?? farther ?? offMark;
    if (to) moveHomed(f, i, to); else noSpot.push(i);
  }
  return noSpot;
}
/** The names with tissue under every spot: each to the quietest clear one, never one that reads as another's name. */
function relieve(f: Field, ink: Strokes, noSpot: readonly number[]): void {
  for (const i of noSpot) {
    if (f.off.has(i) || !awayFromPoint(f, i)) continue;
    const s0 = ink.under(f.boxes[i]!);
    for (const share of RELIEF) {
      const to = clearSpot(f, i, 2, (r) => ink.under(r) <= share * s0 && drift(f, i, r) <= FAR_INK_LINES && !readsAsOther(f, i, r), INK_LINES * 2);
      if (!to) continue;
      moveHomed(f, i, to);
      break;
    }
  }
}

/** A name far from the structure it names, crowded or with its leader crossing another, brought home: the cheapest clear place round its own point (owner, Sites Fig. 10). */
function bringHome(f: Field, ink: Strokes, i: number): void {
  const b = f.boxes[i]!, a = f.anchors[i], line = LINE_PITCH * b.f, own = ownEnd(f, i);
  if (!a || f.off.has(i) || stays(f.gs[i]!)) return;
  const far = gapTo(a, b);
  if (far < HOME_FAR_LINES * line) return;
  const hold = HOME_MET * line, held = { ...b, x: b.x - hold, y: b.y - hold, w: b.w + 2 * hold, h: b.h + 2 * hold };
  if (!anyOther(f, i, (o) => meetWide(f, held, o)) && !crossesLead(f, own, a, nearOn(a, b))) return;
  let best: { r: NameBox; cost: number } | null = null;
  for (let k = 1; k * CLEAR_STEP * line < far * HOME_SHARE; k++) for (let q = 0; q < SETTLE_DIRS; q++) {
    const r = boxOut(b, a, k * CLEAR_STEP * line, angle(q));
    if (!within(r, f.room) || onMark(f, r) || anyOther(f, i, (o) => meetWide(f, r, o)) || covers(r, a)) continue;
    const e = nearOn(a, r), reach = gapTo(a, r);
    if (reach >= far * HOME_SHARE || leadsOver(f, i, a, e) || crossesLead(f, own, a, e) || atOther(f, i, r)) continue;
    const cost = reach / line + ink.under(r) * HOME_INK;
    if (!best || cost < best.cost) best = { r, cost };
  }
  if (best) moveTo(f, i, best.r);
}

/** No leader runs through another name: its name, or the name it runs through, goes to the nearest place where none does (Sites Fig. 10). */
function unthread(f: Field, ink: Strokes): void {
  // (it may not end farther from its own point than it stood, or than a few lines: the cure is never a leader across the figure)
  const near = (k: number): Accept => (r) => {
    const p = f.anchors[k];
    return !p || gapTo(p, r) <= Math.max(gapTo(p, f.boxes[k]!), HOME_FAR_LINES * LINE_PITCH * r.f);
  };
  for (let i = 0; i < f.boxes.length; i++) {
    const a = f.anchors[i];
    if (!a || f.off.has(i) || stays(f.gs[i]!)) continue;
    const e = nearOn(a, f.boxes[i]!), across = f.boxes.findIndex((o, j) => j !== i && !f.off.has(j) && through(a, e, o));
    if (across < 0) continue;
    const noInkier: Accept = (r) => near(i)(r) && ink.under(r) <= ink.under(f.boxes[i]!);
    const tries = [{ k: i, to: clearSpot(f, i, 2, noInkier, FAR_LINES) }, { k: across, to: clearSpot(f, across, 2, near(across), FAR_LINES) }];
    const mover = tries.flatMap(({ k, to }) => (to ? [{ k, to }] : [])).sort((p, q) => p.to.cost - q.to.cost)[0];
    if (mover) move(f, mover.k, mover.to);
  }
}

/** The cheapest place for a box of `dims` round name i's own point, within OWN_LINES of it, clear of everything and nearer no stranger's point; or null. */
function ownPlace(f: Field, ink: Strokes, i: number, dims: NameBox, accept: Accept = () => true): { r: NameBox; cost: number } | null {
  const a = f.anchors[i]!, line = LINE_PITCH * dims.f, own = ownEnd(f, i);
  // (nor may another name's leader, straight from its point, run through where it would stand)
  const crossed = (r: NameBox): boolean => f.anchors.some((p, j) => !!p && j !== i && !f.off.has(j) && through(p, nearOn(p, f.boxes[j]!), r));
  let best: { r: NameBox; cost: number } | null = null;
  for (let k = 0; k * CLEAR_STEP <= OWN_LINES; k++) for (let q = 0; q < SETTLE_DIRS; q++) {
    const r = boxOut(dims, a, k * CLEAR_STEP * line, angle(q));
    if (!within(r, f.room) || !accept(r) || onMark(f, r) || anyOther(f, i, (o) => meetWide(f, r, o)) || readsAsOther(f, i, r) || covers(r, a)) continue;
    const e = nearOn(a, r);
    if (leadsOver(f, i, a, e) || crossesLead(f, own, a, e) || crossed(r) || atOther(f, i, r)) continue;
    // (dearer the farther its middle stands from the point: a long name beside a corner reaches the centre; and a little for each stroke cell it covers)
    const cost = Math.hypot(r.x + r.w / 2 - a.x, r.y + r.h / 2 - a.y) / line + ink.under(r) * OWN_INK;
    if (!best || cost < best.cost) best = { r, cost };
  }
  return best;
}
/** Name i's break in two lines at a run's start (names-marks.ts breakOf), narrower than it stands; null where it was already set in two. */
const twoOf = (f: Field, i: number): ReturnType<typeof breakOf> => (f.twoLines.has(i) ? null : breakOf(f.gs[i]!, f.boxes[i]!, f.boxes[i]!.w - 1));
/** Sets name i in the two lines of `two`. */
function setInTwo(f: Field, i: number, two: NonNullable<ReturnType<typeof breakOf>>): void {
  breakApply(f.gs[i]!, { ...f.boxes[i]! }, two);
  f.twoLines.add(i);
  Object.assign(f.boxes[i]!, two.box);
}

/** A name nearer another name's point than its own is set again round its own; two lines where one finds no place, or one TWO_COST dearer (Sites Fig. 10). */
function nearOwnPoint(f: Field, ink: Strokes): void {
  for (let round = 0; round < 2; round++) for (let i = 0; i < f.boxes.length; i++) {
    // (only a name that reads as another's: Circulation Fig. 3's long names, each clear on its short leader, were set down on the veins)
    if (!f.anchors[i] || f.off.has(i) || stays(f.gs[i]!) || !readsAsOther(f, i, f.boxes[i]!)) continue;
    const one = ownPlace(f, ink, i, { ...f.boxes[i]! }), two = twoOf(f, i), pair = two ? ownPlace(f, ink, i, two.box) : null;
    if (two && pair && (!one || pair.cost + TWO_COST < one.cost)) { setInTwo(f, i, two); moveTo(f, i, pair.r); }
    else if (one) moveTo(f, i, one.r);
  }
}

/** A one-line name still across a vessel is set in two lines where none lies under it, on the side of its point it stood and no farther (Sites Fig. 14b, Varices Fig. 7). */
function offAcross(f: Field, ink: Strokes, over: readonly number[]): void {
  for (const i of over) {
    const a = f.anchors[i];
    if (!a || f.off.has(i) || stays(f.gs[i]!) || f.twoLines.has(i) || ink.under(f.boxes[i]!) < ACROSS_CELLS) continue;
    const b0 = { ...f.boxes[i]! }, two = twoOf(f, i), slack = ACROSS_SLACK * LINE_PITCH * b0.f;
    const sameSide = (r: NameBox): boolean => (b0.x + b0.w / 2 - a.x) * (r.x + r.w / 2 - a.x) + (b0.y + b0.h / 2 - a.y) * (r.y + r.h / 2 - a.y) > 0;
    const at = two ? ownPlace(f, ink, i, two.box, (r) => ink.under(r) < STROKE_CELLS && sameSide(r) && gapTo(a, r) <= gapTo(a, b0) + slack) : null;
    if (!two || !at) continue;
    setInTwo(f, i, two);
    moveTo(f, i, at.r);
  }
}

/** No name's words touch a vessel: with ink close by and none under it, a name moves straight away from its point, up to TOUCH_LINES (Sites Fig. 14b). */
function offTouching(f: Field, ink: Strokes): void {
  for (let i = 0; i < f.boxes.length; i++) {
    const a = f.anchors[i], b = f.boxes[i]!;
    if (!a || f.off.has(i) || stays(f.gs[i]!) || ink.under(b) >= STROKE_CELLS || !ink.touching(b)) continue;
    const line = LINE_PITCH * b.f, e = nearOn(a, b), alongX = Math.abs(e.x - a.x) >= Math.abs(e.y - a.y), own = ownEnd(f, i);
    const sx = Math.sign(b.x + b.w / 2 - a.x) || 1, sy = Math.sign(b.y + b.h / 2 - a.y) || 1;
    for (let k = 1; k <= TOUCH_LINES / CLEAR_STEP; k++) {
      const r = { ...b, x: b.x + (alongX ? sx * k * CLEAR_STEP * line : 0), y: b.y + (alongX ? 0 : sy * k * CLEAR_STEP * line) }, q = nearOn(a, r);
      if (!within(r, f.room) || onMark(f, r) || ink.under(r) >= STROKE_CELLS || anyOther(f, i, (o) => meetWide(f, r, o)) || readsAsOther(f, i, r)) continue;
      if (ink.touching(r) || leadsOver(f, i, a, q) || crossesLead(f, own, a, q)) continue;
      moveTo(f, i, r);
      break;
    }
  }
}

/** A name with a point or a leader still on a vessel at the end looks LEAVE_LINES for calm ground, never into the panel's letter. */
function leaveVessels(f: Field, ink: Strokes): void {
  const inLetter = (r: NameBox): boolean => !!f.letter && r.x < f.room.x0 + f.letter.w && r.y < f.room.y0 + f.letter.h;
  const still = f.boxes.map((b, i) => [i, ink.under(b)] as const)
    .filter(([i, n]) => n >= STROKE_CELLS && !f.off.has(i) && !stays(f.gs[i]!) && !besideMark(f, f.boxes[i]!) && (!!f.anchors[i] || !!leadOf(f, i)))
    .sort((p, q) => q[1] - p[1]);
  for (const [i] of still) {
    const to = clearSpot(f, i, 2, (r) => ink.under(r) < STROKE_CELLS && !fouls(f, i, r) && !inLetter(r), LEAVE_LINES);
    if (to) moveHomed(f, i, to);
  }
}

/** Every pass that settles a figure's names, in order. */
export function settleNames(f: Field): void {
  settlePairs(f);
  const ink = strokesOf(f), over = namesOnInk(f, ink);
  relieve(f, ink, offVessels(f, ink, over));
  f.boxes.forEach((_, i) => bringHome(f, ink, i));
  unthread(f, ink);
  nearOwnPoint(f, ink);
  if (!ink.bare) { offAcross(f, ink, over); offTouching(f, ink); }
  if (!ink.bare || f.marks.length) leaveVessels(f, ink);
}
