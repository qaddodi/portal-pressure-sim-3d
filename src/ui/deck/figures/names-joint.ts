// Names that meet, or stand on one another's points, placed together, not one at a time (names-clear.ts asks for a set; the limits are JOINT_* in names-rules.ts):
// which names may move, every place each may stand, then the nearest set of places that stand apart.
import { LINE_PITCH, type NameBox } from './grow.ts';
import { organCaption } from './names-marks.ts';
import { CLEAR_LINES, FAR_LINES, JOINT_BYSTANDER, JOINT_DIRS, JOINT_MAX, JOINT_NODES, within } from './names-rules.ts';
import {
  CLEAR_STEP, covers, crosses, drift, fouled, fouls, leaderThrough, meet, moveTo, nearOn, ownEnd, through, type Field
} from './names-field.ts';

/** A place a name may stand, how far it is from where the type scale set it (in its lines), and its number among all the places of the search. */
interface Place { r: NameBox; cost: number; id: number }
/** The levels of reach the places are looked for at, nearest first. */
const REACHES = [1, CLEAR_LINES, 4, 6, FAR_LINES] as const;
const lineOf = (f: Field, i: number): number => LINE_PITCH * f.boxes[i]!.f;

/** The two names of a pair and every name in the way of one already in the set, JOINT_MAX at most. */
export function crowdOf(f: Field, pair: readonly [number, number]): number[] {
  const set = new Set<number>(pair);
  for (let grew = true; grew && set.size < JOINT_MAX;) {
    grew = false;
    for (const k of [...set]) f.boxes.forEach((o, j) => {
      if (set.has(j) || f.off.has(j) || set.size >= JOINT_MAX) return;
      if (meet(f, f.boxes[k]!, o) || fouled(f, k, f.boxes[k]!).includes(j) || fouled(f, j, o).includes(k)) { set.add(j); grew = true; }
    });
  }
  return [...set];
}

/** The names that may move: those of `seed` and, nearest first, the ones around them that could make room; a name with no point is never moved. */
function movableOf(f: Field, seed: readonly number[]): number[] {
  const gap = (a: NameBox, b: NameBox): number => Math.hypot(Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w), Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h));
  const movable = seed.filter((i) => !!f.anchors[i] && !f.off.has(i));
  const near = f.boxes.map((b, i) => [i, Math.min(...seed.map((k) => gap(b, f.boxes[k]!)))] as const)
    .filter(([i, d]) => !!f.anchors[i] && !f.off.has(i) && !seed.includes(i) && d <= CLEAR_LINES * lineOf(f, i) && !organCaption(f.gs[i]!))
    .sort((p, q) => p[1] - q[1]);
  for (const [i] of near) if (movable.length < JOINT_MAX) movable.push(i);
  return movable;
}

/** Whether name i may stand at r whatever the other movable names do: in the room, off its own point, clear of every name, leader and point that stays. */
function standsAlone(f: Field, i: number, r: NameBox, free: ReadonlySet<number>, freeEnds: ReadonlySet<number>): boolean {
  const a = f.anchors[i]!;
  if (!within(r, f.room) || covers(r, a)) return false;
  const staying = (test: (o: NameBox) => boolean): boolean => f.boxes.some((o, j) => j !== i && !free.has(j) && !f.off.has(j) && test(o));
  if (staying((o) => meet(f, r, o))) return false;
  const e = nearOn(a, r);
  if (f.ends.some((l, j) => !freeEnds.has(j) && crosses(a, e, l[0], l[1]))) return false;
  if (staying((o) => through(a, e, o))) return false;
  return !leaderThrough(f, i, r, free) && !fouls(f, i, r);
}

/** Every place name i may stand alone within `reach` lines of where the type scale set it, nearest first; numbered from `id`. */
function placesOf(f: Field, i: number, reach: number, id: number, alone: (r: NameBox) => boolean): Place[] {
  const b = f.origin[i]!, a = f.anchors[i]!, line = lineOf(f, i), cx = b.x + b.w / 2, cy = b.y + b.h / 2, len = Math.hypot(cx - a.x, cy - a.y);
  const dirs: [number, number][] = [];
  for (let q = 0; q < JOINT_DIRS; q++) dirs.push([Math.cos((q * 2 * Math.PI) / JOINT_DIRS), Math.sin((q * 2 * Math.PI) / JOINT_DIRS)]);
  if (len > 0.5 * b.h) dirs.unshift([(cx - a.x) / len, (cy - a.y) / len], [-(cx - a.x) / len, -(cy - a.y) / len]);
  // (past CLEAR_LINES, half the directions and every second step)
  const farDirs = dirs.filter((_, q) => q % 2 === 0 || q < 2);
  const out: Place[] = [], seen = new Set<string>();
  const add = (r: NameBox): void => {
    const key = `${Math.round(r.x * 10)} ${Math.round(r.y * 10)}`;
    if (seen.has(key) || !alone(r)) return;
    seen.add(key);
    out.push({ r, cost: drift(f, i, r), id: id + out.length });
  };
  add({ ...b });
  add({ ...f.boxes[i]! });
  for (let k = 1; k * CLEAR_STEP <= reach + 1e-9; k += k * CLEAR_STEP >= CLEAR_LINES ? 2 : 1) {
    const d = k * CLEAR_STEP * line;
    for (const [ux, uy] of k * CLEAR_STEP > CLEAR_LINES ? farDirs : dirs) add({ ...b, x: b.x + ux * d, y: b.y + uy * d });
  }
  return out.sort((p, q) => p.cost - q.cost);
}

/** Whether two of the names placed together stand apart: clear of each other, their leaders crossing nothing and passing through neither name. */
function apart(f: Field, i: number, r: NameBox, j: number, o: NameBox): boolean {
  if (meet(f, r, o)) return false;
  const a = f.anchors[i]!, p = f.anchors[j]!, e = nearOn(a, r), q = nearOn(p, o);
  return !crosses(a, e, p, q) && !through(a, e, o) && !through(p, q, r);
}
/** `apart` for two places, each pair of places judged once. */
function apartOnce(f: Field): (i: number, c: Place, j: number, d: Place) => boolean {
  const memo = new Map<number, boolean>();
  return (i, c, j, d) => {
    const key = c.id < d.id ? c.id * 65536 + d.id : d.id * 65536 + c.id;
    let ok = memo.get(key);
    if (ok === undefined) { ok = apart(f, i, c.r, j, d.r); memo.set(key, ok); }
    return ok;
  };
}

/** The cheapest place for each name of `order`, all apart, the names of `seed` within `reach`; null where the search (JOINT_NODES tries) finds none. */
function cheapest(order: readonly number[], places: ReadonlyMap<number, readonly Place[]>, seed: readonly number[], reach: number,
  compatible: ReturnType<typeof apartOnce>): Place[] | null {
  let best: Place[] | null = null, bestCost = Infinity, nodes = 0;
  const pick: Place[] = [];
  const go = (n: number, cost: number): void => {
    if (cost >= bestCost || nodes > JOINT_NODES) return;
    if (n === order.length) { best = [...pick]; bestCost = cost; return; }
    // (a name that was not in the way is dear to move, and goes no further than CLEAR_LINES)
    const i = order[n]!, inWay = seed.includes(i), lim = inWay ? reach : Math.min(reach, CLEAR_LINES);
    for (const c of places.get(i)!) {
      if (c.cost > lim + 1e-9) break;
      nodes++;
      const add = c.cost * (inWay ? 1 : JOINT_BYSTANDER);
      if (cost + add >= bestCost) break;
      if (pick.every((d, m) => compatible(i, c, order[m]!, d))) { pick[n] = c; go(n + 1, cost + add); pick.length = n; }
    }
  };
  go(0, 0);
  return best;
}

/** Places the names of `seed`, and those around them that could make room, together; false (nothing moved) where no set of places holds them. */
export function placeTogether(f: Field, seed: readonly number[]): boolean {
  const movable = movableOf(f, seed);
  if (!movable.length) return false;
  const free = new Set(movable), freeEnds = new Set(movable.map((i) => ownEnd(f, i)).filter((e) => e !== undefined));
  const places = new Map<number, Place[]>();
  let id = 0;
  for (const i of movable) {
    const found = placesOf(f, i, seed.includes(i) ? FAR_LINES : CLEAR_LINES, id, (r) => standsAlone(f, i, r, free, freeEnds));
    places.set(i, found);
    id += found.length;
  }
  const order = [...movable].sort((p, q) => places.get(p)!.length - places.get(q)!.length), compatible = apartOnce(f);
  for (const reach of REACHES) {
    const best = cheapest(order, places, seed, reach, compatible);
    if (!best) continue;
    order.forEach((i, n) => {
      const r = best[n]!.r, b = f.boxes[i]!;
      if (Math.abs(r.x - b.x) > 0.01 || Math.abs(r.y - b.y) > 0.01) moveTo(f, i, r);
    });
    return true;
  }
  return false;
}
