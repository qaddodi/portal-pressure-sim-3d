// The catheter's readings on the figure: a tag (words with a halo, "FHVP 8.1 mmHg" on one line, the station labels' own look) with a leader and a dot to the point
// it was taken at (FHVP at the tip, WHVP ahead of it), then, when the result is in, the two readings stacked with a bracket joining them, the HVPG they give beside
// it, and a thin leader from each reading to where it was taken (the 2D app's stage-cath.js, cath-pill.js, cath-place.js; app.css .cath-sum). There is no card, no
// glass and no pointer: 2D's speech-bubble outline is not copied here at all (Mohammad, 22 and 23 Nov).
//
// Nothing here is a number of this file's own. The sizes, gaps, bracket, leader, delays and curves are LABEL_STYLE (names.copied.ts, read from the 2D source by
// the retired copy script); the places of the readings are the 2D app's own code, copied whole (cath2d/*.copied.js). What is written here is the sums that
// join them to a screen of the 3D figure: how big a tag is (worked out from the text's width, so node can judge it), where the stack's rows stand, and the leaders'
// paths. Pure: no DOM, no three.js.
import { easeMove, easeArrive } from '../../clock/tween.ts';
import { LS, fontPx, rolePx, type Vp } from './type.ts';
import { DEVICE_TOKENS } from '../procedures/copied/device-tokens.copied.ts';
import type { Box } from './geometry.ts';
import { PILL_GAP, placePillsInto, pillsClear } from './cath2d/cath-pill.copied.js';
import { placeBeside } from './cath2d/cath-place.copied.js';
import { planStack } from './cath2d/cath-leads.copied.js';
import { segsCross, segHitsBox } from './cath2d/seg-hits.copied.js';
import { clamp } from '../../shared/num.ts';

const C = LS.CATH;
export { PILL_GAP };

export type CalloutKind = 'f' | 'w' | 's';
/** The reading's colour: the free vein's blue, the wedged vein's, the portal vein's (the EUS needle's), or the band the HVPG falls in. */
export type Tone = 'free' | 'wedge' | 'pv' | 'ivc' | 'ok' | 'caution' | 'danger';
export interface Reading { kicker: string; value: string; unit: string; tone: Tone }
export interface Rect { x: number; y: number; w: number; h: number }
export type Measure = (text: string, size: number, weight: number, trackPx?: number) => number;
export type Pt = readonly [number, number];

const ceil2 = (n: number) => Math.ceil(n * 100) / 100;

// ── the type and the tag ──

/** The air round a tag's words in its box, px (a mark's, 2D's own MARK_AIR). */
export const TAG_AIR = 2;
/** A reading's type at this screen: the station labels' own roles (a name, a number, a unit), so "FHVP 8.1 mmHg" reads as "Varices 17.7" does. */
export interface TagType { name: number; num: number; unit: number; /** the portal blood's split headline only (the 2D 'big' role) */ big: number; /** name to number, number to unit, px */ gapVal: number; gapUnit: number; air: number; /** the tag's line, px */ line: number }
export function tagType(vp: Vp): TagType {
  const k = LS.LABEL_K, name = fontPx(LS.NAME.size, vp), num = fontPx(LS.VALUE.size, vp), unit = fontPx(LS.UNIT.size, vp);
  return { name, num, unit, big: rolePx('big', vp), gapVal: LS.NAME_TO_VALUE * k, gapUnit: LS.UNIT.gap * k, air: TAG_AIR, line: Math.max(name, num, unit) * LS.LINE_H };
}

/** The custom properties a layer carries so the stylesheet holds no number of its own for these tags (the leader's and the bracket's strokes; the tags' own type is the station labels': typeVars). */
export function cathVars(vp: Vp): Record<string, string> {
  void vp;
  return {
    '--cl-air': `${TAG_AIR}px`, '--cl-lead-w': String(C.LEAD.stroke), '--cl-dot-w': String(C.LEAD.dotStroke), '--cl-brace-w': String(C.BRACE.stroke),
    '--cl-caution-mix': `${C.CAUTION_MIX}%`,
  };
}

/** How far each reading's colour steps toward the text colour in its ink, per look (tokens.css: :root, [data-theme="soft"], and the dark looks, which keep the trace colour). A reading is
 *  words with a halo now,
 *  with no card behind it, so each ink is held to 4.5:1 (WCAG AA) against its halo over the worst the figure can put under it, black or white (tests/no-bubble-callouts.test.ts computes
 *  every one): the amber, green
 *  and red of the light looks stepped further toward the text than they did on a card (62, 88 and 70 were measured at 4.2 to 4.4 over black). `tr` is the blue and teal traces, `wedge` the
 *  amber one. */
const INK = {
  light: { tr: 60, wedge: 56, pv: 60, ok: 82, caution: 62, danger: 82 },
  soft: { tr: 54, wedge: 44, pv: 54, ok: 80, caution: 70, danger: 80 },
  dark: { tr: 100, wedge: 100, pv: 92, ok: 88, caution: 70, danger: 88 },
} as const;
const inkVars = (look: string): Record<string, string> => {
  const k = INK[look === 'light' || look === 'soft' ? look : 'dark'], mix = (c: string, n: number) => (n >= 100 ? `var(${c})` : `color-mix(in srgb, var(${c}) ${n}%, var(--cl-text))`);
  return { '--cl-hv-ink': mix('--cl-hv', k.tr), '--cl-wedge-ink': mix('--cl-wedge', k.wedge), '--cl-pv-ink': mix('--cl-pv', k.pv), '--cl-ivc-ink': mix('--cl-ivc', k.tr), '--cl-ok-ink': mix('--cl-ok', k.ok), '--cl-caution-ink': mix('--cl-caution', k.caution), '--cl-danger-ink': mix('--cl-danger', k.danger) };
};

/** The ink of a look for these tags (the look's own tokens, copied): the free and wedged tones, the bands, the text and the surface a leader's dot is ringed with. */
export function cathLook(look: string): Record<string, string> {
  const t = (LS.LOOKS as Record<string, Record<string, string>>)[look];
  if (!t) throw new Error(`no label ink for the look "${look}"`);
  return {
    '--cl-hv': t['tr-hv'], '--cl-wedge': t['tr-wedge'], '--cl-pv': (DEVICE_TOKENS as Record<string, { trPv: string }>)[look]?.trPv ?? t['tr-wedge'], '--cl-ivc': (DEVICE_TOKENS as Record<string, { trIvc: string }>)[look]?.trIvc ?? t['tr-hv'], '--cl-ok': t['ok'], '--cl-caution': t['caution'], '--cl-danger': t['danger'],
    '--cl-text': t['text'], '--cl-text3': t['text-3'], '--cl-surface': t['surface'],
    // the words' ink: the colour a step toward the text colour so it clears 4.5:1 (tokens.css --tr-hv-ink, --ok-ink… per look)
    ...inkVars(look),
  };
}

/** A reading's size (its box): the name, the number and the unit on one line, as the station labels set them, and a breath of air round. A number counts every digit as one width (the figures are
 *  tabular), so a value counting up keeps its box. A name alone (a caliper's "7.3 mm", a bracket's "PPG 6.2") is the same tag without a number. */
export function tagSize(t: TagType, r: Reading, measure: Measure): { w: number; h: number } {
  const wName = r.kicker ? measure(r.kicker, t.name, LS.NAME.weight, 0) : 0;
  const wNum = r.value ? measure(r.value.replace(/\d/g, '0'), t.num, LS.VALUE.weight) : 0;
  const wUnit = r.unit ? measure(r.unit, t.unit, LS.UNIT.weight) : 0;
  let w = wName;
  if (wNum) w += (w ? t.gapVal : 0) + wNum;
  if (wUnit) w += (w ? t.gapUnit : 0) + wUnit;
  return { w: ceil2(w + 2 * t.air), h: ceil2(t.line + 2 * t.air) };
}

// ── where the readings stand ──

/** The room the readings stand in, canvas px: the figure's view (under the top bar, inside the safe areas). */
export type Band = Box;
export interface Side { above: boolean; dx: number }
export interface PillIn { id: string; x: number; y: number; w: number; h: number; /** the side it prefers: the free reading above its point, the wedged one below */ prefer: boolean; was: Side | null }
export interface PillOut {
  id: string; side: Side;
  /** the card's corner, canvas px */ x0: number; y0: number;
  /** the tag stands above its point (else below it) */ above: boolean;
  /** the tag and its leader's run to the point, a box a station's name keeps clear of */ box: Box;
}

const shiftBox = (b: Box, dx: number): Box => ({ x0: b.x0 - dx, y0: b.y0, x1: b.x1 - dx, y1: b.y1 });

/** The two readings' places, together (cath-pill.js placePillsInto, the 2D app's own): above or below their points and slid sideways so neither stands on a
 *  card, the stage's edge or the other. A reading keeps its place while it stays clear (cath-pill.js pillsClear), and only then; the tag is kept in the band
 *  with its leader on the point (stage-cath.js cathLabels). */
export function placePills(items: readonly PillIn[], band: Band, blockers: readonly Box[], bands: readonly VesselBand[] = []): PillOut[] {
  if (!items.length) return [];
  const W = band.x1 - band.x0, top = band.y0 + C.BAND.top, lim = band.y1 - C.BAND.bottom;
  const recs = items.map((i) => ({ x: i.x - band.x0, y: i.y, w: i.w, h: i.h, prefer: i.prefer, was: i.was }));
  const q = { pills: recs, W, top, lim, blockers: blockers.map((b) => shiftBox(b, band.x0)) };
  const sides: Side[] = recs.map(() => ({ above: true, dx: 0 }));
  if (items.some((i) => !i.was) || !pillsClear(q)) placePillsInto(q, sides);
  else items.forEach((i, n) => { sides[n].above = i.was!.above; sides[n].dx = i.was!.dx; });
  // (a tag never stands across a vessel's wall: where the usual place does, it moves to the nearest
  //  place clear of every vessel, its leader running on to the point; capture 94f3447 S1, HVPG 3, Mac:
  //  "FHVP 5.2 mmHg" straddled the hepatic vein's wall. The pills already placed are kept clear of too.)
  const placed: Box[] = [];
  return items.map((it, n) => {
    const side = { above: sides[n].above, dx: sides[n].dx }, r = recs[n], half = r.w / 2;
    // kept inside the stage: the box moves in and its leader stays on the point; and inside the band the cards leave
    const bTop = band.y0 + C.BAND.top, bBot = Math.max(bTop, band.y1 - C.BAND.bottom - r.h);
    const lo = Math.min(half + 8, W / 2), hi = Math.max(W - half - 8, W / 2);
    const at = (above: boolean, dx: number, ex = 0) => {
      const cx = clamp(r.x + dx, lo, hi), cy = clamp(above ? r.y - PILL_GAP - ex - r.h : r.y + PILL_GAP + ex, bTop, bBot);
      return { cx, cy, rect: { x0: cx - half + band.x0, y0: cy, x1: cx + half + band.x0, y1: cy + r.h } };
    };
    let cur = at(side.above, side.dx);
    if (bands.length && (tagOnVessel(cur.rect, bands) || placed.some((b) => boxesMeet(b, cur.rect)))) {
      let best: { above: boolean; dx: number; cost: number; cur: ReturnType<typeof at> } | null = null;
      // (sideways first, then farther from the point along its leader: a wide vein that runs across the tag is cleared by standing further off)
      for (const above of [side.above, !side.above]) for (const ex of [0, 10, 20, 32, 46, 62]) {
        for (let k = 0; k <= 40; k++) for (const sgn of k ? [1, -1] : [1]) {
          const dx = side.dx + sgn * k * 6, c = at(above, dx, ex);
          // (the clamp may have pulled it back onto the place it was asked to leave: that is no place at all)
          if (Math.abs(c.cx - (r.x + dx)) > 0.5 || (ex && Math.abs(c.cy - (above ? r.y - PILL_GAP - ex - r.h : r.y + PILL_GAP + ex)) > 0.5)) continue;
          const local = { x0: c.rect.x0 - band.x0, y0: c.rect.y0, x1: c.rect.x1 - band.x0, y1: c.rect.y1 };
          if (tagOnVessel(c.rect, bands) || placed.some((b) => boxesMeet(b, c.rect))) continue;
          if (blockers.some((b) => boxesMeet(shiftBox(b, band.x0), local))) continue;
          const cost = k * 6 + ex * 1.5 + (above === side.above ? 0 : 40);
          if (!best || cost < best.cost) best = { above, dx, cost, cur: c };
        }
      }
      if (best) { side.above = best.above; side.dx = best.dx; cur = best.cur; }
    }
    const { cx, cy } = cur;
    const above = cy + r.h / 2 < r.y;
    const x0 = cx - half + band.x0;
    const box = above ? { x0, y0: cy, x1: x0 + r.w, y1: Math.max(r.y, cy + r.h) } : { x0, y0: Math.min(r.y, cy), x1: x0 + r.w, y1: cy + r.h };
    placed.push(cur.rect);
    return { id: it.id, side: { above: side.above, dx: side.dx }, x0, y0: cy, above, box };
  });
}

/** A vessel on the canvas as its course and half width: x0, y0, x1, y1 of a segment of the course and the vessel's half width there, px (vessel-lines.ts vesselBands). */
export type VesselBand = readonly [number, number, number, number, number];
/** The clear air a tag keeps between its edge and a vessel's wall, px. */
export const TAG_WALL_AIR = 4;
/** One band against a tag's box: the band's box first, then points along it every 3 px. */
const bandOnBox = ([ax, ay, bx, by, hw]: VesselBand, r: Box): boolean => {
  const g = hw + TAG_WALL_AIR;
  if (Math.max(ax, bx) < r.x0 - g || Math.min(ax, bx) > r.x1 + g || Math.max(ay, by) < r.y0 - g || Math.min(ay, by) > r.y1 + g) return false;
  const len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(len / 3));
  for (let i = 0; i <= steps; i++) {
    const x = ax + ((bx - ax) * i) / steps, y = ay + ((by - ay) * i) / steps;
    if (x > r.x0 - g && x < r.x1 + g && y > r.y0 - g && y < r.y1 + g) return true;
  }
  return false;
};
/** Every band against a box, in order: the reference the grid below must agree with. */
export const tagOnVesselScan = (r: Box, bands: readonly VesselBand[]): boolean => { for (const b of bands) if (bandOnBox(b, r)) return true; return false; };

// A tag's search tries up to 972 places, each asked of every band (1,000 on a phone, 8 to 14 ms in node): bands are filed once by the cells
// their box covers, and a place asks only its cells (the same answer, tests/cath-tag-clear-of-wall.test.ts).
const CELL = 24, SPREAD = 40, LIMIT = 8000, FILE_AT = 48;
interface BandFile { cells: Map<number, number[]>; wide: number[]; seen: Int32Array; pass: number }
const files = new WeakMap<readonly VesselBand[], BandFile>();
const cellKey = (cx: number, cy: number): number => (cx + 8192) * 16384 + (cy + 8192);
function fileOf(bands: readonly VesselBand[]): BandFile {
  let f = files.get(bands);
  if (f) return f;
  f = { cells: new Map(), wide: [], seen: new Int32Array(bands.length), pass: 0 };
  for (let i = 0; i < bands.length; i++) {
    const [ax, ay, bx, by, hw] = bands[i]!, g = hw + TAG_WALL_AIR;
    const c0 = Math.floor((Math.min(ax, bx) - g) / CELL), c1 = Math.floor((Math.max(ax, bx) + g) / CELL);
    const r0 = Math.floor((Math.min(ay, by) - g) / CELL), r1 = Math.floor((Math.max(ay, by) + g) / CELL);
    if (!(Math.abs(c0) < LIMIT && Math.abs(c1) < LIMIT && Math.abs(r0) < LIMIT && Math.abs(r1) < LIMIT) || (c1 - c0 + 1) * (r1 - r0 + 1) > SPREAD) { f.wide.push(i); continue; }
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const k = cellKey(cx, cy), list = f.cells.get(k);
      if (list) list.push(i); else f.cells.set(k, [i]);
    }
  }
  files.set(bands, f);
  return f;
}
/** Whether a tag's box touches a vessel: any point of a course's segment within its half width (and the air) of the box. */
export function tagOnVessel(r: Box, bands: readonly VesselBand[]): boolean {
  if (bands.length < FILE_AT) return tagOnVesselScan(r, bands);
  const f = fileOf(bands), stamp = ++f.pass;
  for (const i of f.wide) if (bandOnBox(bands[i]!, r)) return true;
  const c0 = Math.floor(r.x0 / CELL), c1 = Math.floor(r.x1 / CELL), r0 = Math.floor(r.y0 / CELL), r1 = Math.floor(r.y1 / CELL);
  if (!(Math.abs(c0) < LIMIT && Math.abs(c1) < LIMIT && Math.abs(r0) < LIMIT && Math.abs(r1) < LIMIT) || !((c1 - c0 + 1) * (r1 - r0 + 1) <= 4096)) return tagOnVesselScan(r, bands);
  for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
    const list = f.cells.get(cellKey(cx, cy));
    if (!list) continue;
    for (const i of list) { if (f.seen[i] === stamp) continue; f.seen[i] = stamp; if (bandOnBox(bands[i]!, r)) return true; }
  }
  return false;
}
const boxesMeet = (a: Box, b: Box): boolean => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** The stack's rows, whichever order they stand in: the lower point's reading is the lower row (stage-cath.js). A near tie keeps the order it had. */
export const swapOf = (tipY: number, aheadY: number, was: boolean): boolean => {
  const dy = aheadY - tipY, s = C.STACK.swapDy;
  return dy > s ? true : dy < -s ? false : was;
};
/** Whether the stack keeps each reading to one line: a short free band takes them on one line each so the stack fits beside the vein. */
export const tightFor = (band: Band): boolean => band.y1 - stackTop(band) < C.STACK.tightBelow;
const stackTop = (band: Band) => Math.max(C.STACK.top, band.y0 + C.STACK.topPad);

export interface SumGeom {
  /** the box round the stack, its bracket and the HVPG */ w: number; h: number;
  /** the two readings' rows, in the order they were given (WHVP, FHVP), and the HVPG's card, in the box's own frame */ rows: [Rect, Rect]; calc: Rect;
  brace: { x: number; w: number; h: number; d: string };
  tight: boolean; swap: boolean;
}

/** The stack box's least height, px. The 2D app draws the bracket as an `<svg>` with no height until it has measured the box, and an svg with no height is
 *  150 px tall (the replaced-element default), so its box (`.cath-sum-box`, items centred) is never shorter than that: on a phone the two one-line
 *  readings (about 75 px) stand centred in a 150 px box, which is what the placing and the leaders' room are worked from. Copied, not corrected. */
export const STACK_MIN_H = 150;

/** The stack: two readings in a column (stretched to the widest), the bracket, then the HVPG, centred on the column's height. */
export function sumLayout(t: TagType, rows: readonly [Reading, Reading], calc: Reading, measure: Measure, tight: boolean, swap: boolean): SumGeom {
  const S = C.STACK, gap = tight ? S.tightGap : S.gap;
  const sz = [tagSize(t, rows[0], measure), tagSize(t, rows[1], measure)], cs = tagSize(t, calc, measure);
  const colW = Math.max(sz[0].w, sz[1].w), colH = sz[0].h + sz[1].h + gap, h = Math.max(colH, cs.h, STACK_MIN_H);
  const R: [Rect, Rect] = [{ x: 0, y: 0, w: colW, h: sz[0].h }, { x: 0, y: 0, w: colW, h: sz[1].h }];
  let y = (h - colH) / 2;
  for (const j of swap ? [1, 0] : [0, 1]) { R[j].y = y; y += sz[j].h + gap; }
  const B = C.BRACE, braceX = colW + S.beside, calcX = braceX + B.width + S.beside;
  const m0 = R[0].y + R[0].h / 2, m1 = R[1].y + R[1].h / 2, ys0 = Math.min(m0, m1), ys1 = Math.max(m0, m1);
  const f = (n: number) => +n.toFixed(2);
  return {
    w: ceil2(calcX + cs.w), h: ceil2(h), rows: R, calc: { x: calcX, y: (h - cs.h) / 2, w: cs.w, h: cs.h },
    brace: { x: braceX, w: B.width, h: ceil2(h), d: `M${B.x0} ${f(ys0)} H${B.x1} V${f(ys1)} H${B.x2} M${B.x3} ${f((ys0 + ys1) / 2)} H${B.x4}` },
    tight, swap,
  };
}

/** The stack's top-left (cath-place.js placeBeside, the 2D app's own): beside the points, above or below them, clear of the cards and of the vein between the
 *  points, whichever covers least. Canvas px in and out. */
export function placeStack(tip: Pt, ahead: Pt, bw: number, bh: number, band: Band, blockers: readonly Box[], mid = false): { x: number; y: number } {
  if (mid) return placeMid(tip, ahead, bw, bh, band, blockers);
  const S = C.STACK, W = band.x1 - band.x0, top = stackTop(band), lim = band.y1;
  const A = { tip: [tip[0] - band.x0, tip[1]], ahead: [ahead[0] - band.x0, ahead[1]] };
  const seg = (x0: number, y0: number, x1: number, y1: number) => ({ x0: x0 - 8, y0: y0 - 8, x1: x1 + 8, y1: y1 + 8 });
  // the two points and the stretch of vein between them: the stack never stands on it
  const keep = [seg(Math.min(A.tip[0], A.ahead[0]), Math.min(A.tip[1], A.ahead[1]), Math.max(A.tip[0], A.ahead[0]), Math.max(A.tip[1], A.ahead[1])), seg(A.ahead[0], A.ahead[1], A.ahead[0], A.ahead[1])];
  const p = placeBeside({ A, bw, bh, W, top, lim, off: S.off, blockers: blockers.map((b) => shiftBox(b, band.x0)), keep });
  return { x: p.x + band.x0, y: p.y };
}

/** The EUS-PPG's stack (2D `mid`): midway between its two points, which stand far apart (the hepatic vein's and the portal vein's), so its leaders are short. It stands beside them (right,
 *  else left, whichever
 *  covers less of a card), centred on the middle of the two, kept in the band. The 2D placing keeps clear of the whole stretch between the points and so sent it to the top of the screen
 *  (Mohammad, 23 Nov). */
export function placeMid(tip: Pt, ahead: Pt, bw: number, bh: number, band: Band, blockers: readonly Box[]): { x: number; y: number } {
  const S = C.STACK, top = stackTop(band), lim = band.y1, yMax = Math.max(top, lim - bh - 12);
  const my = (tip[1] + ahead[1]) / 2, y = clamp(my - bh / 2, top, yMax);
  const xMin = band.x0 + 28, xMax = Math.max(xMin, band.x1 - bw - 12);
  const right = Math.max(tip[0], ahead[0]) + S.off, left = Math.min(tip[0], ahead[0]) - S.off - bw;
  const cover = (x: number) => blockers.reduce((n, b) => n + Math.max(0, Math.min(x + bw, b.x1) - Math.max(x, b.x0)) * Math.max(0, Math.min(y + bh, b.y1) - Math.max(y, b.y0)), 0);
  const xr = clamp(right, xMin, xMax), xl = clamp(left, xMin, xMax);
  return { x: cover(xl) < cover(xr) ? xl : xr, y };
}

/** A leader from each reading's row to its point (stage-cath.js): beside the points, straight out of the row's left edge; else the nearer row from its edge and the
 *  other round the stack's side. Paths in the box's own frame, with the points the dots stand on. */
export function leadersOf(boxAt: Pt, geom: SumGeom, points: readonly [Pt, Pt], tip: Pt, ahead: Pt): { d: [string, string]; dots: [Pt, Pt] } {
  const [x, y] = boxAt, R = geom.rows, bh = geom.h;
  const below = (tip[1] + ahead[1]) / 2 > y + bh / 2;
  const rTop = R[1].y < R[0].y ? 1 : 0, rBot = R[1].y > R[0].y ? 1 : 0, near = below ? rBot : rTop;
  const colTop = y + R[rTop].y, colBot = y + R[rBot].y + R[rBot].h;
  const beside = x >= Math.max(tip[0], ahead[0]) + C.STACK.besideAt;
  const f = (n: number) => (n - 0).toFixed(1);
  const d = ['', ''] as [string, string];
  for (let j = 0; j < 2; j++) {
    const [px, py] = points[j];
    const rx0 = x + R[j].x, ry0 = y + R[j].y, rx1 = rx0 + R[j].w, ry1 = ry0 + R[j].h, my = (ry0 + ry1) / 2;
    const ox = (n: number) => f(n - x), oy = (n: number) => f(n - y);
    if (beside) d[j] = `M${ox(rx0)} ${oy(my)} L${ox(px)} ${oy(py)}`;
    else if (j === near) d[j] = `M${ox(clamp(px, rx0 + 12, rx1 - 12))} ${oy(below ? ry1 : ry0)} L${ox(px)} ${oy(py)}`;
    else { const ex = rx0 - 12, ey = below ? colBot + 14 : colTop - 14; d[j] = `M${ox(rx0)} ${oy(my)} H${ox(ex)} V${oy(ey)} L${ox(px)} ${oy(py)}`; }
  }
  return { d, dots: [[points[0][0] - x, points[0][1] - y], [points[1][0] - x, points[1][1] - y]] };
}

/** The stack's order of rows and its leaders as the 2D app plans them (cath-leads.js, copied): the order that follows the points (the reading whose point stands lower is
 *  the lower row; a near tie keeps `kept`), the other order only when the first crosses its leaders or runs one through the other row and the other does not.
 *  The rows' sizes come from `geom`, whatever order it was laid out in; the leaders leave straight out of their rows (beside the points), from the edge that faces
 *  them, or round the column's far end. Paths in the box's own frame, with the dots on the points; `swap` is the order to lay the rows out in, `clean` whether nothing crosses. */
export function planLeaders(boxAt: Pt, geom: SumGeom, points: readonly [Pt, Pt], kept: boolean): { swap: boolean; clean: boolean; d: [string, string]; dots: [Pt, Pt] } {
  const [x, y] = boxAt, R = geom.rows.map((r) => [r.x, r.y, r.w, r.h]);
  const S = planStack(points.map((p) => [p[0], p[1]]), R, x, y, geom.w, geom.h, kept, false);
  // Every leader is ONE straight line from its row to its point (Mohammad, 24 Nov: "should be straight line not zigzag"). The 2D planner's other row ran its leader out of its left edge, down the side of the
  // column and back (four points) so that it never crossed; here the order of the rows is chosen so that two straight lines do not cross and neither runs through the other row, and a leader that cannot
  // avoid it stays straight all the same.
  type Rect = { x: number; y: number; w: number; h: number };
  const top = S.top as number, bot = S.bot as number;
  const mine = (): Rect[] => [0, 1].map((j) => ({ x: (S.rect[j] as Float64Array)[0]!, y: (S.rect[j] as Float64Array)[1]!, w: (S.rect[j] as Float64Array)[2]!, h: (S.rect[j] as Float64Array)[3]! }));
  const cur = mine();
  // the other order: the two rows exchange their places in the column (the gap between them is kept)
  const alt = cur.map((r) => ({ ...r })), y0 = cur[top]!.y, gap = cur[bot]!.y - (cur[top]!.y + cur[top]!.h);
  alt[bot]!.y = y0; alt[top]!.y = y0 + cur[bot]!.h + gap;
  // Text the leaders must never cross (Mohammad, 24 Nov: "they shouldn't intersect text"): both rows, the bracket and the HVPG's card, in the page's frame.
  const B = C.BRACE, br = geom.brace, bm = geom.rows.map((r) => r.y + r.h / 2);
  const brace: Rect = { x: x + br.x, y: y + Math.min(bm[0]!, bm[1]!) - 2, w: B.width, h: Math.abs(bm[0]! - bm[1]!) + 4 };
  const calc: Rect = { x: x + geom.calc.x, y: y + geom.calc.y, w: geom.calc.w, h: geom.calc.h };
  const box = (r: Rect) => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h });
  type Seg = [number, number, number, number];
  // A leader is a straight line from any edge of its row but the right (the shortest that touches no text wins). Where none can (the point stands below the column and a row is in the way), the leader
  // makes ANGULAR turns, never rounded (Mohammad, 24 Nov): out of the row's left edge, down the column's side clear of every row, then straight on to the point.
  type Line = { pts: [number, number][]; n: number; len: number };
  const straight = (r: Rect): [number, number][] => {
    const o: [number, number][] = [];
    for (const k of [0.5, 0.25, 0.75]) o.push([r.x, r.y + r.h * k]);
    for (const k of [0.5, 0.2, 0.35, 0.65, 0.8]) { o.push([r.x + r.w * k, r.y]); o.push([r.x + r.w * k, r.y + r.h]); }
    return o;
  };
  const segs = (pts: [number, number][]): Seg[] => pts.slice(1).map((q, i) => [pts[i]![0], pts[i]![1], q[0], q[1]] as Seg);
  // text keeps a margin: a near miss is a crossing too (Mohammad, 24 Nov: the leader grazed the FHVP words)
  const MARGIN = 8, hits = (L: Seg, r: Rect, pad = MARGIN): boolean => segHitsBox({ x0: L[0], y0: L[1], x1: L[2], y1: L[3] }, box(r), pad);
  const lines = (rs: Rect[], j: number): Line[] => {
    const o = rs[1 - j]!, r = rs[j]!, own = { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }, P: [number, number] = [points[j]![0], points[j]![1]];
    const colTop = Math.min(rs[0]!.y, rs[1]!.y), colBot = Math.max(rs[0]!.y + rs[0]!.h, rs[1]!.y + rs[1]!.h), ex = Math.min(rs[0]!.x, rs[1]!.x) - 12;
    const cands: { pts: [number, number][]; extra: number }[] = straight(r).map((a) => ({ pts: [a, P], extra: 0 }));
    for (const ey of [colTop - 14, colBot + 14]) cands.push({ pts: [[r.x, r.y + r.h / 2], [ex, r.y + r.h / 2], [ex, ey], P], extra: 40 });
    return cands.map((c) => {
      const S2 = segs(c.pts);
      let n = 0, len = c.extra;
      S2.forEach((q, i) => { len += Math.hypot(q[2] - q[0], q[3] - q[1]); for (const b of [o, calc, brace]) if (hits(q, b)) n++; if (i && hits(q, own, 0)) n++; else if (!i && hits(q, own, 0)) n++; });
      return { pts: c.pts, n, len };
    });
  };
  const plan = (rs: Rect[]): { L: Line[]; n: number; len: number } => {
    let out: { L: Line[]; n: number; len: number } | null = null;
    const A = lines(rs, 0), Bs = lines(rs, 1);
    for (const a of A) for (const b of Bs) {
      let n = a.n + b.n;
      for (const p of segs(a.pts)) for (const q of segs(b.pts)) if (segsCross(p, q)) n++;
      const len = a.len + b.len;
      if (!out || n < out.n || (n === out.n && len < out.len)) out = { L: [a, b], n, len };
    }
    return out!;
  };
  const P1 = plan(cur), P2 = plan(alt), useAlt = P2.n < P1.n, P = useAlt ? P2 : P1, L = P.L;
  const f1 = P1.n, f2 = P2.n;
  const f = (n: number) => n.toFixed(1), d = ['', ''] as [string, string];
  for (let j = 0; j < 2; j++) d[j] = L[j]!.pts.map((q, i) => `${i ? 'L' : 'M'}${f(q[0] - x)} ${f(q[1] - y)}`).join(' ');
  return { swap: useAlt ? !(S.swap as boolean) : (S.swap as boolean), clean: Math.min(f1, f2) === 0, d, dots: [[points[0][0] - x, points[0][1] - y], [points[1][0] - x, points[1][1] - y]] };
}

/** Where the stack stands so that its leaders touch no text: the usual place when its straight leaders are clean there; else the nearest place (beside the points, above them, below them, level
 *  with them, on either side) that is clean, clear of the cards and of the points; the usual place when none is. A leader never runs through the stack's own rows, bracket or HVPG, so the
 *  stack must stand where every point can be reached round them (Mohammad, 24 Nov). */
export function placeClean(at: { x: number; y: number }, geom: SumGeom, points: readonly [Pt, Pt], kept: boolean, band: Band, blockers: readonly Box[]): { x: number; y: number; plan: ReturnType<typeof planLeaders> } {
  const first = planLeaders([at.x, at.y], geom, points, kept);
  if (first.clean) return { ...at, plan: first };
  const S = C.STACK, top = stackTop(band), yMax = Math.max(top, band.y1 - geom.h - 12), xMin = band.x0 + 12, xMax = Math.max(xMin, band.x1 - geom.w - 12);
  const xs = Math.min(points[0][0], points[1][0]), xe = Math.max(points[0][0], points[1][0]), ys = Math.min(points[0][1], points[1][1]), ye = Math.max(points[0][1], points[1][1]);
  const cx = (xs + xe) / 2 - geom.w / 2, cy = (ys + ye) / 2 - geom.h / 2;
  const X = [xe + S.off, xs - S.off - geom.w, cx, xe + S.off * 2.5, xs - S.off * 2.5 - geom.w], Y = [ys - geom.h - S.off, ye + S.off, cy, ys - geom.h * 1.6, ye + geom.h * 0.6 + S.off];
  const cover = (x: number, y: number) => blockers.reduce((n, b) => n + Math.max(0, Math.min(x + geom.w, b.x1) - Math.max(x, b.x0)) * Math.max(0, Math.min(y + geom.h, b.y1) - Math.max(y, b.y0)), 0);
  // the stack never stands on a point
  const onPoint = (x: number, y: number) => points.some((q) => q[0] > x - 6 && q[0] < x + geom.w + 6 && q[1] > y - 6 && q[1] < y + geom.h + 6);
  let best: { x: number; y: number; plan: ReturnType<typeof planLeaders>; c: number } | null = null;
  for (const px of X) for (const py of Y) {
    const x = clamp(px, xMin, xMax), y = clamp(py, top, yMax);
    if (onPoint(x, y)) continue;
    const plan = planLeaders([x, y], geom, points, kept);
    if (!plan.clean) continue;
    const c = cover(x, y) * 1e3 + Math.hypot(x - at.x, y - at.y);
    if (!best || c < best.c) best = { x, y, plan, c };
  }
  return best ? { x: best.x, y: best.y, plan: best.plan } : { ...at, plan: first };
}

/** Where the numbered stack stands (no leaders: the rows and the points carry the numbers 1 and 2). Its box is 150 px tall (STACK_MIN_H, the 2D svg default) round readings that fill about
 *  half of that,
 *  so a place is judged by what is drawn (the rows, the bracket, the HVPG), not by the empty box: the stack never stands on a point or on the vein between them, with the air a number
 *  beside a point needs
 *  (NUMBER_AIR), and not under a card. The place nearest the points that is clear wins; the usual place stays when it is clear. Null when the usual place is already clear. Canvas px in and out
 *  (13 Dec audit capture, Ten years 7 at 440 x 736 with both cards up: the HVPG card stood on the balloon and on the numbers). */
export const NUMBER_AIR = 16;
export function placeNumbered(at: { x: number; y: number }, geom: SumGeom, points: readonly [Pt, Pt], band: Band, blockers: readonly Box[]): { x: number; y: number } | null {
  const R = geom.rows, c = geom.calc;
  const cy0 = Math.min(R[0].y, R[1].y, c.y), cy1 = Math.max(R[0].y + R[0].h, R[1].y + R[1].h, c.y + c.h);
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const keep = { x0: Math.min(...xs) - NUMBER_AIR, x1: Math.max(...xs) + NUMBER_AIR, y0: Math.min(...ys) - NUMBER_AIR, y1: Math.max(...ys) + NUMBER_AIR };
  const drawn = (x: number, y: number): Box => ({ x0: x, y0: y + cy0, x1: x + geom.w, y1: y + cy1 });
  const meet = (a: Box, b: Box): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  // (what stands on the points counts far more than what stands under a card: a number on its point cannot be read, a card's edge over the stack's air is only a card)
  const cost = (x: number, y: number): number => {
    const r = drawn(x, y), under = blockers.reduce((n, b) => n + meet(r, b), 0);
    return meet(r, keep) * 50 + under * 1e3 + Math.hypot((r.x0 + r.x1 - keep.x0 - keep.x1) / 2, (r.y0 + r.y1 - keep.y0 - keep.y1) / 2);
  };
  const here = drawn(at.x, at.y);
  if (meet(here, keep) === 0 && blockers.every((b) => meet(here, b) === 0)) return null;
  const xMin = band.x0 + 12, xMax = Math.max(xMin, band.x1 - geom.w - 12), yLo = stackTop(band) - cy0, yHi = Math.max(yLo, band.y1 - 8 - cy1);
  let best = { x: at.x, y: at.y, c: cost(at.x, at.y) };
  for (let y = yLo; y <= yHi + 0.01; y += 4) for (let x = xMin; x <= xMax + 0.01; x += 6) { const c2 = cost(x, y); if (c2 < best.c) best = { x, y, c: c2 }; }
  return { x: best.x, y: best.y };
}

/** The stack when no place keeps its leaders off its text (a close-up room only about 170 px high, capture 3c89c597, Carvedilol 5; his pick 9 Dec, "numbers with a key"): no leaders are drawn;
 *  each reading's row begins with its number, and the same number stands beside its point. The free reading is 1 and the wedged 2, whatever the order of the rows. */
export const NUMBERS = { f: '1', w: '2' } as const;
export const numberRows = (rows: readonly [Reading, Reading]): [Reading, Reading] => [
  { ...rows[0], kicker: `${NUMBERS.w} ${rows[0].kicker}` }, { ...rows[1], kicker: `${NUMBERS.f} ${rows[1].kicker}` },
];

// ── how they come ──

/** A CSS cubic-bezier, solved: the 2D app's own curves (tokens.css --ease-move, --ease-arrive). */
export function bezier([x1, y1, x2, y2]: readonly number[]): (t: number) => number {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t: number) => ((ax * t + bx) * t + cx) * t, Y = (t: number) => ((ay * t + by) * t + cy) * t;
  return (u: number) => {
    if (u <= 0) return 0; if (u >= 1) return 1;
    let lo = 0, hi = 1, t = u;
    for (let i = 0; i < 24; i++) { const x = X(t); if (Math.abs(x - u) < 1e-5) break; if (x < u) lo = t; else hi = t; t = (lo + hi) / 2; }
    return Y(t);
  };
}
// (the same two curves as tokens.css --ease-move and --ease-arrive, taken from the one TS copy, clock/tween.ts: review CH-08, no third bezier solve of them)
export { easeMove, easeArrive };

/** How the summary comes, `u` ms after the result arrives (app.css `.cath-sum`, cath-flip.js): the readings travel from where their cards stood into their rows over a
 *  surface step (a result with no cards before it rises 6 px and fades in instead); the bracket and the leaders follow after 650 ms and the HVPG, with a small rise, after 750. */
export const SUM_MS = { travel: C.MS.surface, brace: C.MS.braceDelay, calc: C.MS.calcDelay, total: C.MS.calcDelay + C.MS.surface } as const;
export interface Flow { /** what is left of the travel, 1 → 0 */ flip: number; /** the stack's own rise (no travel), px */ rise: number; lead: number; calc: number; calcRise: number }
export function sumFlow(u: number, travels: boolean): Flow {
  const k = (a: number, b: number) => clamp((u - a) / b, 0, 1);
  const calc = easeArrive(k(SUM_MS.calc, SUM_MS.travel));
  return {
    flip: travels ? 1 - easeMove(k(0, SUM_MS.travel)) : 0,
    rise: travels ? 0 : C.RISE * (1 - easeArrive(k(0, SUM_MS.travel))),
    lead: easeArrive(k(SUM_MS.brace, SUM_MS.travel)), calc, calcRise: C.RISE * (1 - calc),
  };
}
