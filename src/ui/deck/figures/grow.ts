// The figures' names at a print size (the two outside reviews, 13 Dec: names printed at 2.5 to 3.9 pt, "no label under 8 pt"). The app sets its names in screen pixels for the screen
// it is on, so a Mac's stage printed 100 mm wide prints them at a third of their screen size. svg.ts keeps each name (its words, its value and its unit, a chip's ground) as one group
// with its box; on paper each group is grown about its own middle toward NAME_PT, as far as it can without meeting another name, leaving the figure or reaching the words beside it.
// Pure: node tests it (tests/notes-figures.test.ts); notes-pages.ts reads the printed widths and lays the result on the groups.

/** A name's box on the stage and the size of its smallest letters, in the svg's units. */
export interface NameBox { x: number; y: number; w: number; h: number; f: number; /** the size it prints at, pt: NAME_PT, an organ's caption PRINT_CAPTION_PT */ pt?: number }
/** How a name is laid on paper: grown `k` times about its middle, then moved by `dx`, `dy` (svg units). */
export interface Grow { k: number; dx: number; dy: number }

/** The size a name's smallest letters are grown toward on paper, pt: the one printed type scale's (PRINT_NAME_PT, design lead 15 Dec 2026), never a second size, */
const PT_MM = 25.4 / 72;
/** 8 pt, the caption's own size (TYPE.note): a label in a figure is never smaller than the words under it (owner, 16 Dec 2026: "bigger font for those please", HVPG Figs 2, 3 and 5). */
export const NAME_PT = 8;
/** A name within this share of NAME_PT is at size and is not grown: an organ's caption set at PRINT_CAPTION_PT keeps it. */
const AT_SIZE = 1.08;
/** The growth that takes a name `f` units high, printed at `unitMm` mm a unit, to NAME_PT: 1 for a name already at its size on the type scale, never past GROW_MAX. */
const toSize = (f: number, unitMm: number, pt = NAME_PT): number => { const k = (pt * PT_MM) / (f * unitMm); return k <= AT_SIZE ? 1 : Math.min(GROW_MAX, k); };
/** and the most a name is grown (a Mac's stage prints its names at a third of their size). */
export const GROW_MAX = 3;
/** The air kept round a grown name, mm. */
export const NAME_AIR_MM = 0.6;
/**
 * Each name's growth on a figure `stage` units big printed at `unitMm` mm a unit. `right(y0, y1)` is how far right a name may reach between those heights (the words' edge beside a plate),
 * the stage's width by default; `left(y0, y1)` how far left (a plate at the right of the page), 0 by default. A name that met another name on the screen is held as it was against
 * that one only; one that cannot grow at all keeps its size. `crowd` is kept for its callers: on the type scale no name is made smaller.
 * `inset` keeps every name that far inside the stage's edges (the fade at a picture's own edge: placeNames).
 */
export function growNames(names: readonly NameBox[], stage: { w: number; h: number }, unitMm: number, right: (y0: number, y1: number) => number = () => stage.w,
  left: (y0: number, y1: number) => number = () => 0, inset = 0, crowd = true): Grow[] {
  if (!(unitMm > 0)) return names.map(() => ({ k: 1, dx: 0, dy: 0 }));
  const k = names.map((b) => toSize(b.f, unitMm, b.pt));
  const boxOf = (i: number): { x: number; y: number; w: number; h: number; dx: number; dy: number } => {
    const b = names[i]!, w = b.w * k[i]!, h = b.h * k[i]!, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let x = cx - w / 2, y = cy - h / 2;
    y = Math.max(inset, Math.min(stage.h - inset - h, y));
    const r = Math.min(stage.w - inset, right(y, y + h)), l = Math.max(inset, left(y, y + h));
    x = Math.max(l, Math.min(r - w, x));
    return { x, y, w, h, dx: x - (cx - w / 2), dy: y - (cy - h / 2) };
  };
  // (on the one type scale nothing is made smaller to fit its room or to clear another name (design lead, 15 Dec 2026): a name that then meets another is slid or left off, names-dom.ts unfit)
  void crowd;
  return names.map((_, i) => { const o = boxOf(i); return { k: Math.round(k[i]! * 1000) / 1000, dx: Math.round(o.dx * 10) / 10, dy: Math.round(o.dy * 10) / 10 }; });
}

/** A group's `transform`: grown about its middle, then moved. */
export const growTransform = (b: NameBox, g: Grow): string => {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = (v: number): string => String(Math.round(v * 100) / 100);
  return `translate(${r(g.dx + cx)} ${r(g.dy + cy)}) scale(${g.k}) translate(${r(-cx)} ${r(-cy)})`;
};

/** A name's box as svg.ts keeps it on its group (`data-name`: x y w h f), or null. */
export function parseName(attr: string | null | undefined): NameBox | null {
  const v = (attr ?? '').trim().split(/\s+/).map(Number);
  return v.length === 5 && v.every(Number.isFinite) && v[2]! > 0 && v[3]! > 0 && v[4]! > 0 ? { x: v[0]!, y: v[1]!, w: v[2]!, h: v[3]!, f: v[4]! } : null;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Names off the ink (owner's rules, 13 Dec 2026, ruled on the design samples, for every figure of every talk and custom deck). The design harness that made the approved samples measured
// in the units of an 818-unit-wide figure; each of its lengths is kept here as a share of the figure's width, so a figure captured at another size keeps the same proportions.
// 1. A name never sits on a vessel stroke: once grown it slides to the nearest spot within REACH where its box and INK_AIR round it cover no strong ink (wrap.ts inkGrid, `data-ink`) and no
//    other name. A name already clear stays put.
// 2. A name with no clear ground in one line is tried in two (its words, then its value and unit, left-aligned); it keeps whichever covers less ink.
// 3. Names stay inside what is shown: never in the fade at the picture's own edge (`inset`, from wrap.ts FEATHER).
// 4. Three or more names whose leaders end within EDGE_SHARE of one side leave the drawing for a tidy column beside it, each with an elbow leader to its own dot (edgeColumns).

/** The design harness's figure width, units: its lengths below are shares of it. */
const REF_W = 818;
/** How far a name may slide off the ink, the air kept round it from the ink and from another name, and the search steps (shares of the figure's width). */
export const REACH = 60 / REF_W, INK_AIR = 5 / REF_W, NAME_AIR = 3 / REF_W;
/** Two names keep this share of the shorter one's height clear between them, so two names never read as one name's lines (design lead, 14 Dec 2026: "Sinusoids 17.7" set right over
 *  "Portal vein 20.7", the portal vein's name right over the left gastric vein's). */
export const NAME_SEP = 0.4;
/** The air two names keep between them, units: NAME_SEP of the shorter's height, never less than half NAME_AIR of the picture. */
export const nameAir = (a: Rect, b: Rect, picW: number): number => Math.max(NAME_AIR * picW * 0.5, NAME_SEP * Math.min(a.h, b.h));
/** How many times REACH a name may go to find clear ground when none is within REACH (it then keeps a leader to where it stood). */
export const FAR_REACH = 3;
const STEP_X = 4 / REF_W, STEP_Y = 3 / REF_W;

/** A picture's strong ink over its W x H units, as wrap.ts parseInkAttr reads it back: `w` x `h` cells, 1 where a name may not stand. */
export interface Ink { w: number; h: number; grid: Uint8Array }
export interface Rect { x: number; y: number; w: number; h: number }

/** The ink's summed-area table, (w + 1) x (h + 1): any box's count of ink cells at four reads. */
export function inkSums(ink: Ink): Float64Array {
  const W = ink.w + 1, s = new Float64Array(W * (ink.h + 1));
  for (let y = 0; y < ink.h; y++) {
    let row = 0;
    for (let x = 0; x < ink.w; x++) { row += ink.grid[y * ink.w + x]!; s[(y + 1) * W + x + 1] = s[y * W + x + 1]! + row; }
  }
  return s;
}

/** How much ink a box on a `pic` units picture covers: the mean of its box with `air` round it, three times the mean of the box itself, and a little more for any ink in the box at all
 *  (the harness's measure: a name on a stroke costs far more than a stroke in its air). A box wholly off the picture costs 1. */
export function inkCost(ink: Ink, sums: Float64Array, b: Rect, pic: { w: number; h: number }, air: number): number {
  const sx = ink.w / pic.w, sy = ink.h / pic.h, W = ink.w + 1;
  const cells = (x0: number, y0: number, x1: number, y1: number): { n: number; s: number } => {
    const c0 = Math.max(0, Math.floor(x0 * sx)), c1 = Math.min(ink.w, Math.floor(x1 * sx) + 1), r0 = Math.max(0, Math.floor(y0 * sy)), r1 = Math.min(ink.h, Math.floor(y1 * sy) + 1);
    if (c1 <= c0 || r1 <= r0) return { n: 0, s: 0 };
    return { n: (c1 - c0) * (r1 - r0), s: sums[r1 * W + c1]! - sums[r0 * W + c1]! - sums[r1 * W + c0]! + sums[r0 * W + c0]! };
  };
  const a = cells(b.x - air, b.y - air, b.x + b.w + air, b.y + b.h + air), o = cells(b.x, b.y, b.x + b.w, b.y + b.h);
  if (!a.n) return 1;
  return a.s / a.n + 3 * (o.n ? o.s / o.n : 0) + (o.s > 0 ? 0.02 : 0);
}

const meets = (a: Rect, b: Rect, pad: number): boolean => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/**
 * The nearest place for a box clear of ink and of `others`, within REACH of where it is: each spot is judged 20 times its cost (inkCost, plus 1 for each name it meets) and 0.4 more when
 * the cost is not nought, plus 0.004 a reference unit of the way moved; the lowest wins. `room(x, y)` puts a spot back inside where a name may stand. A box already clear stays where it is.
 */
export function slideOff(b: Rect, o: { ink: Ink; sums: Float64Array; pic: { w: number; h: number }; others: readonly Rect[]; room: (x: number, y: number) => { x: number; y: number };
  /** a figure with no column to send its names to (a panel of a group): clear ground anywhere in the picture, with a leader back */ anywhere?: boolean;
  /** within REACH only: a name with nothing to point a leader at (placeNames) */ near?: boolean }):
  { x: number; y: number; cost: number; far: boolean } {
  const s = o.pic.w, air = INK_AIR * s, pad = NAME_AIR * s;
  const cost = (x: number, y: number): number => {
    const at = { x, y, w: b.w, h: b.h };
    let c = inkCost(o.ink, o.sums, at, o.pic, air);
    for (const t of o.others) if (meets(at, t, Math.max(pad, NAME_SEP * Math.min(b.h, t.h)))) c += 1;
    return c;
  };
  const here = cost(b.x, b.y);
  if (here === 0) return { x: b.x, y: b.y, cost: 0, far: false };
  let best = { t: Infinity, x: b.x, y: b.y, cost: here };
  const search = (reach: number, sx: number, sy: number): void => {
    for (let dy = -reach; dy <= reach + 1e-9; dy += sy) {
      for (let dx = -reach; dx <= reach + 1e-9; dx += sx) {
        const p = o.room(b.x + dx, b.y + dy), c = cost(p.x, p.y);
        const t = 20 * c + (c > 0 ? 0.4 : 0) + (0.004 * Math.hypot(p.x - b.x, p.y - b.y) * REF_W) / s;
        if (t < best.t - 1e-12) best = { t, x: p.x, y: p.y, cost: c };
      }
    }
  };
  search(REACH * s, STEP_X * s, STEP_Y * s);
  // (no clear ground within reach, as on a figure where a wide vein runs under every name beside it: the search goes FAR_REACH times as far, and a name that stands beyond REACH
  // keeps a leader to where it was (names-dom.ts layNames), as a journal's figure labels a crowded part from clear paper)
  if (best.cost > 0 && !o.near) search(FAR_REACH * REACH * s, 2 * STEP_X * s, 2 * STEP_Y * s);
  if (best.cost > 0 && o.anywhere && !o.near) search(Math.max(o.pic.w, o.pic.h), 3 * STEP_X * s, 3 * STEP_Y * s);
  const far = Math.max(Math.abs(best.x - b.x), Math.abs(best.y - b.y)) > REACH * s + 1e-9;
  return { x: best.x, y: best.y, cost: best.cost, far };
}

/** A name as the notes lay it: its box, and the same name set in two lines when it has a value to put on the second (stackOf), or null. */
export interface NameIn { box: NameBox; two?: Stack | null;
  /** the point the name's label names (its vessel's: figures/svg.ts anchorAttr): a name that moves away from it is joined to it by a leader that ends there */ anchor?: Pt | null;
  /** the name already hangs on a leader the app drew (linkLeaders): its leader follows it, so it may go as far as it must */ led?: boolean }
/** How a name is laid: grown and moved as Grow says about the middle of its box, or of its two-line box when `two`. */
export interface Laid extends Grow {
  two: boolean;
  /** the point the name's label names (its anchor) when the name went beyond REACH, or a few lines, to find clear ground: a leader joins it to there */
  from?: { x: number; y: number };
  /** how much ink the name still covers where it stands (slideOff's cost): 0 is clear ground */
  cost?: number;
}

/** A name on a plate (tissue to its frame, clipped whole) stands this share of the plate's width inside the frame, as a textbook's label stands off the edge of its box. */
export const PLATE_AIR = 0.012;

/** The fade at a picture's own edge, units, that a name stays out of (wrap.ts paperAlpha: SEAM cells of paper, then FEATHER of its shorter side). */
export const fadeInset = (pic: { w: number; h: number }, seamCells: number, gridW: number, feather: number): number =>
  (seamCells * pic.w) / gridW + Math.max((2 * pic.w) / gridW, feather * Math.min(pic.w, pic.h));

/**
 * Each name's place on paper: grown toward NAME_PT (growNames), then, when the picture's ink is known, slid off the ink and off the other names (slideOff), trying a name in two lines where
 * one line finds no clear ground. `inset` keeps every name that far inside the picture (its faded edge); `right`/`left` as for growNames.
 */
export function placeNames(names: readonly NameIn[], pic: { w: number; h: number }, unitMm: number, o: { right?: (y0: number, y1: number) => number;
  left?: (y0: number, y1: number) => number; ink?: Ink | null; inset?: number; anywhere?: boolean } = {}): Laid[] {
  const right = o.right ?? ((): number => pic.w), left = o.left ?? ((): number => 0), inset = o.inset ?? 0;
  const g = growNames(names.map((n) => n.box), pic, unitMm, right, left, inset, !o.ink);
  if (!o.ink || !(unitMm > 0)) return g.map((x) => ({ ...x, two: false }));
  const ink = o.ink, sums = inkSums(ink);
  const room = (w: number, h: number) => (x: number, y: number): { x: number; y: number } => {
    const yy = Math.max(inset, Math.min(pic.h - inset - h, y));
    const lo = Math.max(inset, left(yy, yy + h)), hi = Math.min(pic.w - inset, right(yy, yy + h)) - w;
    return { x: Math.max(lo, Math.min(hi, x)), y: yy };
  };
  const grown = (b: NameBox, k: number, dx = 0, dy = 0): Rect => ({ x: b.x + b.w / 2 - (b.w * k) / 2 + dx, y: b.y + b.h / 2 - (b.h * k) / 2 + dy, w: b.w * k, h: b.h * k });
  const cur = names.map((n, i) => grown(n.box, g[i]!.k, g[i]!.dx, g[i]!.dy));
  // (two names that met on the screen are held as they were against each other, as growNames holds them)
  // (a panel of a group, with clear ground anywhere, parts them instead)
  const was = names.map((a, i) => names.map((b, j) => i !== j && !o.anywhere && meets(a.box, b.box, 0)));
  const out: Laid[] = g.map((x) => ({ ...x, two: false }));
  names.forEach((n, i) => {
    const k = g[i]!.k, others = cur.filter((_, j) => j !== i && !was[i]![j]);
    const one = cur[i]!, base = { ink, sums, pic, anywhere: o.anywhere };
    // (a name whose label does not say what point it names (no anchor) stays where the app set it, only grown: moved, its leader could only be guessed, and a guessed leader pointed at the
    // wrong structure in every figure (Mohammad, 14 Dec 2026, Sites Fig. 6: "that is NOT the central vein"). The names round it give way, or the least of them is left off)
    if (!n.anchor) { out[i] = { ...out[i]!, cost: inkCost(ink, sums, one, pic, 0) }; return; }
    let box = n.box, at = slideOff(one, { ...base, others, room: room(one.w, one.h) }), two = false;
    if (n.two && at.cost > 0) {
      // (the harness's choice: each version at its own best spot judged on the ink alone, and the two lines kept only when they stand clearer)
      const alone = slideOff(one, { ...base, others: [], room: room(one.w, one.h) }).cost;
      const t0 = grown(n.two.box, k), t = { ...t0, ...room(t0.w, t0.h)(t0.x, t0.y) };
      if (alone > 0 && slideOff(t, { ...base, others: [], room: room(t.w, t.h) }).cost < alone) {
        box = n.two.box; two = true;
        at = slideOff(t, { ...base, others, room: room(t.w, t.h) });
      }
    }
    let r = grown(box, k);
    // (a name that stands off its place, far or a few lines away, is joined by a leader to the point its label names (its anchor): a label floating away from its structure says nothing,
    // and a leader back to where the name stood ended in empty tissue (design lead, 14 Dec 2026: "a leader always joins its name to its anchor"). A name with no anchor and no leader of its
    // own has nothing to point at: it stays where the app set it, grown, and the names round it give way or the least of them is left off (names-dom.ts unfit))
    const gone = Math.hypot(at.x + r.w / 2 - (n.box.x + n.box.w / 2), at.y + r.h / 2 - (n.box.y + n.box.h / 2)) > STRAY_LINES * r.h;
    let from: { from?: Pt } = {};
    if ((at.far || gone) && !n.led) from = { from: { ...n.anchor } };
    cur[i] = { x: at.x, y: at.y, w: r.w, h: r.h };
    out[i] = { k, dx: Math.round((at.x - r.x) * 10) / 10, dy: Math.round((at.y - r.y) * 10) / 10, two, cost: at.cost, ...from };
  });
  // (names that still meet after every one has slid are made smaller, a little at a time, down to SHRINK_FLOOR of their size: a name is moved before it is shrunk, so a figure's names stay one size)
  const k0 = out.map((x) => x.k), bases = out.map((x, i) => (x.two && names[i]!.two ? names[i]!.two!.box : names[i]!.box));
  for (let round = 0; round < 40; round++) {
    let moved = false;
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        if (was[i]![j] || !meets(cur[i]!, cur[j]!, nameAir(cur[i]!, cur[j]!, pic.w))) continue;
        for (const m of [i, j]) {
          if (out[m]!.k <= SHRINK_FLOOR * k0[m]!) continue;
          const c = cur[m]!, f = 0.96, cx = c.x + c.w / 2, cy = c.y + c.h / 2;
          cur[m] = { x: cx - (c.w * f) / 2, y: cy - (c.h * f) / 2, w: c.w * f, h: c.h * f };
          out[m]!.k = Math.round(out[m]!.k * f * 1000) / 1000;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  out.forEach((x, i) => {
    const b = bases[i]!, c = cur[i]!;
    x.dx = Math.round((c.x + c.w / 2 - (b.x + b.w / 2)) * 10) / 10;
    x.dy = Math.round((c.y + c.h / 2 - (b.y + b.h / 2)) * 10) / 10;
  });
  return out;
}

/** A name that moved more than this many of its own heights from where it stood is joined to that place by a leader. */
const STRAY_LINES = 2.2;
/** The smallest share of its size a name is made by the last resort of meeting another (placeNames): none, on the one type scale nothing shrinks (design lead, 15 Dec 2026). */
const SHRINK_FLOOR = 1;

/** The sizes a crowded figure's names are tried at, as shares of NAME_PT: the one, on the type scale a name is never set smaller to fit (design lead, 15 Dec 2026); a crowded figure leaves
 *  its least important name off instead (names-dom.ts unfit). */
export const FIT_SCALES = [1] as const;

/**
 * placeNames at the largest size (of FIT_SCALES) where every name stands on clear ground: a figure whose names cannot all be clear at 8 pt is set once, all its names together, a step
 * smaller (so a figure's names stay one size), and only when no size clears them all does the one that leaves the least ink under them stand. `scale` is the share of 8 pt chosen.
 */
export function placeFit(names: readonly NameIn[], pic: { w: number; h: number }, unitMm: number,
  o: { right?: (y0: number, y1: number) => number; left?: (y0: number, y1: number) => number; ink?: Ink | null; inset?: number; anywhere?: boolean } = {}): { laid: Laid[]; scale: number } {
  if (!o.ink || !(unitMm > 0)) return { laid: placeNames(names, pic, unitMm, o), scale: 1 };
  let best: { laid: Laid[]; scale: number; t: number } | null = null;
  for (const scale of FIT_SCALES) {
    const laid = placeNames(names, pic, unitMm / scale, o);
    const rest = laid.reduce((a, l) => a + (l.cost ?? 0), 0), left = laid.filter((l) => (l.cost ?? 0) > 0).length;
    const t = rest + 0.2 * left + 0.05 * (1 - scale);
    if (!best || t < best.t) best = { laid, scale, t };
    if (!left) break;
  }
  return { laid: best!.laid, scale: best!.scale };
}

// --- a name in two lines -------------------------------------------------------------------------------------------------------------------------------------------------------
/** A text of a name group as the notes read it: its left, its middle line and its letters' size (svg.ts writes each with dominant-baseline central). */
export interface NameText { x: number; y: number; size: number; /** the text is where the name's value begins (evenName marked it: its size no longer shows it) */ val?: boolean }
/** The size a figure is guessed to print at before the notes are laid out, mm wide (a hero figure is about two thirds of the text): the columns are made for the names grown that much. */
export const PRINT_GUESS_MM = 100;
/** The sizes a figure's strays are judged at: the guess and a smaller print (a smaller print gives the names less ground). */
export const PRINT_GUESSES_MM = [PRINT_GUESS_MM, 70] as const;

/**
 * The names no ground in the picture holds, judged at the guessed print size (owner, 14 Dec 2026: "names must never sit on vessels or overlap each other"): each still on strong ink where
 * placeNames leaves it, or meeting a name that stands before it. Where the figure already has a column beside it they join it, with a leader to where they stood (edgeColumns `extra`).
 */
export function strayNames(names: readonly NameIn[], pic: { w: number; h: number }, unitMm: number, o: { ink?: Ink | null; inset?: number } = {}): number[] {
  if (!o.ink || !(unitMm > 0)) return [];
  const laid = placeFit(names, pic, unitMm, { ink: o.ink, inset: o.inset ?? 0 }).laid;
  const rect = (i: number): Rect => {
    const n = names[i]!, g = laid[i]!, b = g.two && n.two ? n.two.box : n.box, w = b.w * g.k, h = b.h * g.k;
    return { x: b.x + b.w / 2 - w / 2 + g.dx, y: b.y + b.h / 2 - h / 2 + g.dy, w, h };
  };
  const rs = names.map((_, i) => rect(i)), out = new Set<number>();
  laid.forEach((g, i) => { if ((g.cost ?? 0) > 0) out.add(i); });
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) if (!out.has(i) && !out.has(j) && meets(rs[i]!, rs[j]!, nameAir(rs[i]!, rs[j]!, pic.w))) out.add(j);
  }
  return [...out].sort((a, b) => a - b);
}

// --- one size for a name -----------------------------------------------------------------------------------------------------------------------------------------------------
/** The space the app sets between a name's words, as a share of the letters' size. */
const SPACE_EM = 0.3;
/** A name's texts reset at one size: where each starts (by its old start, which a text and its halo share) and the name's new box. `val` is the old start of its value. */
export interface Even { at: Map<number, number>; size: number; box: NameBox; val: number | null }

/**
 * A name on paper is set in one size, as a textbook atlas sets its labels (owner, 14 Dec 2026: "about 8 pt"): the app sets a reading's value (and its unit) larger than the words
 * ("Portal vein" 13.6, "9.5" 20.8), and grown to 8 pt the words stay small beside a number twice their size, and the box is wide enough to meet its neighbours. The texts of a single-line name
 * that differ in size are all set to the size of its words, each starting where the one before it now ends (each width scaled with its size, the space the app set between them kept as a
 * share of the size). Null for a name already at one size, or one on two lines.
 */
export function evenName(box: NameBox, texts: readonly NameText[]): Even | null {
  if (texts.length < 2) return null;
  const sizes = texts.map((t) => t.size), lo = Math.min(...sizes), hi = Math.max(...sizes);
  if (hi < 1.12 * lo) return null;
  const ys = texts.map((t) => t.y);
  if (Math.max(...ys) - Math.min(...ys) > 0.35 * hi) return null;
  const size = texts.reduce((a, t) => (t.x < a.x ? t : a)).size;
  const xs = [...new Set(texts.map((t) => t.x))].sort((a, b) => a - b), at = new Map<number, number>();
  const sizeAt = (x: number): number => texts.find((t) => t.x === x)!.size;
  let cursor = box.x, val: number | null = null, gap = 0;
  xs.forEach((x, i) => {
    const s = sizeAt(x), width = (i + 1 < xs.length ? xs[i + 1]! - x - SPACE_EM * s : box.x + box.w - x);
    at.set(x, cursor);
    if (val == null && s >= VALUE_GAIN * size) val = x;
    // (a value's bold digits run wider than the app's semibold ones, and its unit keeps a clear space from it)
    const bold = val != null && x >= val;
    gap = (bold ? 0.45 : SPACE_EM) * size;
    cursor += Math.max(0.2 * size, (width * size * (bold ? 1.06 : 1)) / s) + gap;
  });
  const cy = box.y + box.h / 2, h = 1.25 * size;
  return { at, size, val, box: { x: box.x, y: cy - h / 2, w: Math.max(1, cursor - gap - box.x), h, f: size } };
}

/** A name set in two lines: its box, the width of its words (line 1) and of its value and unit (line 2), line 1's height, and where its value begins on line 1 of the screen. */
export interface Stack { box: NameBox; w1: number; w2: number; l1: number; vx: number }
/** A value is set at least this much larger than the words it follows (the app's names: words 13.6 px, value 20.8 to 22.9 px). */
const VALUE_GAIN = 1.25;

/** The name in two lines (owner's rule 2): its words on line 1, its value and unit on line 2, both from its left. Null when it has no larger value after words (nothing to put on line 2). */
export function stackOf(box: NameBox, texts: readonly NameText[]): Stack | null {
  if (!texts.length) return null;
  // (a name the app already set on two lines, its words with a "+17.0 vs healthy" under them, is left as the app set it: stacking would put the second line above its value)
  if (Math.max(...texts.map((t) => t.y)) - Math.min(...texts.map((t) => t.y)) > 0.5 * Math.min(...texts.map((t) => t.size))) return null;
  const marked = texts.filter((t) => t.val);
  const big = Math.max(...texts.map((t) => t.size));
  const vx = marked.length ? Math.min(...marked.map((t) => t.x)) : Math.min(...texts.filter((t) => t.size >= big - 0.05).map((t) => t.x));
  const words = texts.filter((t) => t.x < vx - 0.5);
  // (a name evenName set at one size marks where its value begins; one the app set has its value larger than its words)
  if (!words.length || (!marked.length && big < VALUE_GAIN * Math.min(...words.map((t) => t.size)))) return null;
  const f1 = Math.max(...words.map((t) => t.size)), l1 = 1.25 * f1;
  // (the words end where the value began less the space the app set between them, about a third of the words' size)
  const w1 = Math.max(1, vx - box.x - 0.37 * f1), w2 = box.x + box.w - vx;
  return { box: { x: box.x, y: box.y, w: Math.max(w1, w2), h: l1 + box.h, f: box.f }, w1, w2, l1, vx };
}

/** Where a text of the name stands in two lines: line 1 at the box's top line, line 2 under it (each keeps its own rise against the value), aligned to the box's left (`l`) or right (`r`). */
export function stackedAt(s: Stack, t: NameText, align: 'l' | 'r' = 'l'): { x: number; y: number } {
  const W = s.box.w;
  if (t.x >= s.vx - 0.5) return { x: t.x - s.vx + s.box.x + (align === 'r' ? W - s.w2 : 0), y: t.y + s.l1 };
  return { x: t.x + (align === 'r' ? W - s.w1 : 0), y: s.box.y + s.l1 / 2 };
}

// --- crowded edge columns ------------------------------------------------------------------------------------------------------------------------------------------------------
/** A leader's dot (the 6.1 x 6.1 rounded rect the app draws at the vessel end of a leader) is within this of the leader's end, and its name within LINK_NAME of the other end (units at REF_W). */
const LINK_DOT = 6, LINK_NAME = 10;
/** The share of the width at either side whose dots count as at the edge; how many make a column; the gap between the drawing and the column, the column's own margin, the least
 *  vertical air between two names in it, and how wide a name with a value must be to break in two there (the harness's numbers on an 818-unit figure). */
export const EDGE_SHARE = 0.12, MIN_COLUMN = 3;
const COL_GAP = 26 / REF_W, COL_PAD = 16 / REF_W, COL_AIR = 10 / REF_W, SPLIT_W = 150 / REF_W;
/** The leader ends this short of the column (units at REF_W), and turns this far before its end. */
const LEAD_END = 6 / REF_W, LEAD_ELBOW = 10 / REF_W;

export interface Pt { x: number; y: number }
/** Which name hangs on which dot by which leader: `lead` indexes the leaders, `at` is the leader's end at the dot (0 its first point, 1 its second). */
export interface Link { name: number; dot: Pt; lead: number; at: 0 | 1 }

/** The links between dots, leaders (each its two ends) and names: a leader with one end on a dot belongs to the name its other end reaches. */
export function linkLeaders(names: readonly NameBox[], dots: readonly Pt[], leads: readonly (readonly [Pt, Pt])[], picW: number, anchors: readonly (Pt | null | undefined)[] = [],
  trueOnly = false): Link[] {
  const s = picW / REF_W, out = new Map<number, Link>(), used = new Set<number>();
  const d2 = (p: Pt, b: NameBox): number => Math.max(b.x - p.x, 0, p.x - b.x - b.w) ** 2 + Math.max(b.y - p.y, 0, p.y - b.y - b.h) ** 2;
  const nearest = (p: Pt): number => { let best = 0; names.forEach((b, i) => { if (d2(p, b) < d2(p, names[best]!)) best = i; }); return best; };
  if (!names.length) return [];
  // (first by the point each label names (its anchor, read off the app's label: figures/svg.ts anchorAttr): a leader with an end there is that name's, whoever stands nearer its other end)
  leads.forEach((l, li) => {
    for (const at of [0, 1] as const) {
      const i = anchors.findIndex((a) => !!a && Math.hypot(a.x - l[at].x, a.y - l[at].y) < LINK_DOT * s);
      if (i < 0 || out.has(i) || used.has(li)) continue;
      out.set(i, { name: i, dot: { ...anchors[i]! }, lead: li, at });
      used.add(li);
    }
  });
  // (a leader the notes may move is only one known to end at the point its name names: `trueOnly`, design lead 14 Dec 2026; the guesses below are for leaving a name off with its leader)
  if (trueOnly) return [...out.values()];
  // (then a leader with one end on a dot belongs to the name its other end reaches)
  leads.forEach((l, li) => {
    if (used.has(li)) return;
    for (const at of [0, 1] as const) {
      const end = l[at], other = l[1 - at]!, dot = dots.find((p) => Math.hypot(p.x - end.x, p.y - end.y) < LINK_DOT * s);
      if (!dot) continue;
      const best = nearest(other);
      if (!out.has(best) && d2(other, names[best]!) < (LINK_NAME * s) ** 2) { out.set(best, { name: best, dot, lead: li, at }); used.add(li); }
    }
  });
  // (and a leader the app drew with no dot (a name beside its vessel, a dot faded out) belongs to the name one end reaches when its other end reaches none: that end is where it points.
  // Unlinked, the name moved and left its leader pointing at nothing, in nearly every talk, design lead 14 Dec 2026)
  leads.forEach((l, li) => {
    if (used.has(li)) return;
    for (const at of [0, 1] as const) {
      const end = l[at], other = l[1 - at]!, best = nearest(other);
      if (out.has(best) || d2(other, names[best]!) >= (LINK_NAME * s) ** 2 || d2(end, names[nearest(end)]!) < (LINK_NAME * s) ** 2) continue;
      out.set(best, { name: best, dot: { ...end }, lead: li, at });
      used.add(li);
      break;
    }
  });
  return [...out.values()];
}

/** A name moved into a column: its box at the column (unscaled), the point it grows about (the column's edge at its middle), whether it breaks in two lines, its leader's elbow path, and the
 *  leader it replaces. */
export interface Columned { name: number; side: 'l' | 'r'; box: NameBox; two: boolean; about: Pt; path: readonly [Pt, Pt, Pt]; lead: number }
/** The columns a figure's crowded edges make, and how far its view is widened on each side to hold them (units). */
export interface Columns { names: Columned[]; ext: { l: number; r: number } }

/**
 * Crowded edge columns (owner's rule 4): MIN_COLUMN or more names whose dots lie within EDGE_SHARE of one side leave the drawing for a column in clear space beside it, right-aligned on the left
 * and left-aligned on the right, in their dots' order down the figure, packed with COL_AIR between them and centred on their dots, each with an elbow leader (its dot, a point LEAD_ELBOW before
 * the column, the column) to its own dot. A name with a value wider than SPLIT_W breaks in two lines. The column is laid for names grown `k` times (the most they grow on paper), so it holds them.
 */
export function edgeColumns(names: readonly NameIn[], links: readonly Link[], pic: { w: number; h: number }, k = GROW_MAX, extra: readonly Link[] = []): Columns {
  const s = pic.w, out: Columned[] = [], ext = { l: 0, r: 0 };
  const edges = { l: links.filter((l) => l.dot.x < EDGE_SHARE * s), r: links.filter((l) => l.dot.x > (1 - EDGE_SHARE) * s) };
  const has = { l: edges.l.length >= MIN_COLUMN, r: edges.r.length >= MIN_COLUMN };
  const wide = { l: Math.max(0, ...edges.l.map((l) => names[l.name]!.box.w)), r: Math.max(0, ...edges.r.map((l) => names[l.name]!.box.w)) };
  // (a name no ground holds joins a column the figure already has, the nearer one, when it is no wider than that column: the figure grows no wider for it)
  const home = (l: Link): 'l' | 'r' | null => {
    const n = names[l.name]!, w = Math.min(n.box.w, n.two ? n.two.box.w : Infinity);
    const sides = (['l', 'r'] as const).filter((c) => has[c] && w <= 1.1 * wide[c] && !edges[c].some((e) => e.name === l.name));
    return sides.length ? sides.reduce((a, b) => ((a === 'l' ? l.dot.x : s - l.dot.x) <= (b === 'l' ? l.dot.x : s - l.dot.x) ? a : b)) : null;
  };
  for (const side of ['l', 'r'] as const) {
    const edge = has[side] ? edges[side] : [];
    if (!edge.length) continue;
    const on = [...edge, ...extra.filter((l) => home(l) === side && !(['l', 'r'] as const).some((c) => has[c] && edges[c].some((e) => e.name === l.name)))];
    const cs = [...on].sort((a, b) => Math.round(a.dot.y) - Math.round(b.dot.y) || (side === 'l' ? a.dot.x - b.dot.x : b.dot.x - a.dot.x)).map((l) => {
      // (a name that joined the column in two lines because its one line is wider than the column breaks there)
      const n = names[l.name]!, two = !!n.two && (n.box.w > SPLIT_W * s || (extra.includes(l) && n.box.w > 1.1 * wide[side]));
      return { l, two, box: two ? n.two!.box : n.box };
    });
    const wMax = Math.max(...cs.map((c) => c.box.w * k));
    ext[side] = wMax + (COL_GAP + COL_PAD) * s;
    // (in the dots' order, each at its dot's height but never nearer the one above than COL_AIR, then all moved together so they centre on their dots, and kept inside the figure's height)
    const ys: number[] = [];
    cs.forEach((c, i) => {
      const h = c.box.h * k, prev = i ? { y: ys[i - 1]!, h: cs[i - 1]!.box.h * k } : null;
      ys.push(prev ? Math.max(c.l.dot.y, prev.y + prev.h / 2 + h / 2 + COL_AIR * s) : c.l.dot.y);
    });
    const shift = (cs.reduce((a, c) => a + c.l.dot.y, 0) - ys.reduce((a, y) => a + y, 0)) / ys.length;
    const top = ys[0]! + shift - (cs[0]!.box.h * k) / 2, bottom = ys.at(-1)! + shift + (cs.at(-1)!.box.h * k) / 2, pad = COL_PAD * s;
    const fit = top < pad ? pad - top : bottom > pic.h - pad ? Math.max(pad - top, pic.h - pad - bottom) : 0;
    const col = side === 'l' ? -COL_GAP * s : pic.w + COL_GAP * s, sign = side === 'l' ? 1 : -1;
    cs.forEach((c, i) => {
      const y = ys[i]! + shift + fit, b = c.box, end = col + sign * LEAD_END * s;
      out.push({ name: c.l.name, side, two: c.two, lead: c.l.lead, about: { x: col, y },
        box: { x: side === 'l' ? col - b.w : col, y: y - b.h / 2, w: b.w, h: b.h, f: b.f },
        path: [c.l.dot, { x: end + sign * LEAD_ELBOW * s, y }, { x: end, y }] });
    });
  }
  return { names: out, ext };
}

/** The outline the notes lay their words against (wrap.ts wrapRows, `rows`: where the figure ends from its left; `left`: from its right), once the view is widened by `ext` and the columns'
 *  names and leaders, `spans` (picture units: x0 x1 y0 y1), stand beside the picture. */
export function widenRows(rows: readonly number[], pic: { w: number; h: number }, ext: { l: number; r: number }, spans: readonly [number, number, number, number][], fromRight: boolean): number[] {
  const W = pic.w + ext.l + ext.r, n = rows.length;
  return rows.map((v, i) => {
    let e = v > 0 ? ((fromRight ? ext.r : ext.l) + v * pic.w) / W : 0;
    const y0 = (i / n) * pic.h, y1 = ((i + 1) / n) * pic.h;
    for (const [a, b, t, u] of spans) if (u > y0 && t < y1) e = Math.max(e, fromRight ? 1 - (ext.l + a) / W : (ext.l + b) / W);
    return Math.round(Math.min(1, e) * 100) / 100;
  });
}

/** A column name's `transform` on paper: grown `k` times about the column's edge at its middle, so it stays aligned to the column and on its leader. */
export const aboutTransform = (p: Pt, k: number): string => {
  const r = (v: number): string => String(Math.round(v * 100) / 100);
  return `translate(${r(p.x)} ${r(p.y)}) scale(${k}) translate(${r(-p.x)} ${r(-p.y)})`;
};
/** The growth of a name in a column: toward NAME_PT, never past GROW_MAX (what the column was laid for). */
export const columnK = (f: number, unitMm: number, pt = NAME_PT): number => (unitMm > 0 ? Math.round(toSize(f, unitMm, pt) * 1000) / 1000 : 1);


// --- one printed type scale ----------------------------------------------------------------------------------------------------------------------------------------------------
/**
 * One type scale for every printed figure (design lead, 15 Dec 2026, on Mohammad's Circulation PDF: Fig. 5 printed "IVC 2 mmHg drop" big and bold beside "Right hepatic vein" and "Sinusoids"
 * at about 3 pt; Fig. 8 "Portal venule 9.1" huge beside small neighbours). The app sets each name in screen pixels for the screen it was on, and a name's size on paper followed the
 * figure's print width and how far each name could grow: so names of one figure printed at many sizes. On paper every name and its value print at PRINT_NAME_PT, whatever the figure's
 * width; an organ's caption at PRINT_CAPTION_PT in tracked capitals. Nothing grows to fill space and nothing shrinks to fit: a name that then meets another is slid along its leader or
 * left off (names-dom.ts clearNames).
 */
export const PRINT_NAME_PT = NAME_PT, PRINT_CAPTION_PT = 7.6;
/** A numbered marker (the figure's step numbers, and the same in the words: handout.ts `.mk`) on paper: a disc this wide, mm, its numeral this size, pt (notes-type.ts TYPE.micro). */
export const MARK_MM = 3.6, MARK_PT = 6.4;
/** A caption's tracking, a share of its size, and the pitch of a name's lines, in its size. */
export const CAPTION_TRACK = 0.08, LINE_PITCH = 1.25;
/** The weights on paper: a value's numeral medium, its unit lighter, at the name's size (the name keeps the app's weight). */
export const VALUE_WEIGHT = '500', UNIT_WEIGHT = '400';
/** A space set between two texts of a line, in their size (names-dom.ts oneTextPerLine sets a real space). */
const SPACE_W = 0.27;
/** The advance of a text in Inter's semibold, in ems: a close estimate (the notes never measure a text, they are laid before the page's fonts set it). */
export function emOf(said: string): number {
  let w = 0;
  for (const c of said) w += /[A-Z]/.test(c) ? (/[MW]/.test(c) ? 0.9 : /[IJ]/.test(c) ? 0.32 : 0.7) : /[0-9]/.test(c) ? 0.62 : /[mw]/.test(c) ? 0.86 : /[iljtfr.,:;'!|]/.test(c) ? 0.32
    : /\s/.test(c) ? SPACE_W : /[a-z]/.test(c) ? 0.57 : 0.6;
  return w;
}
/** A text of a name as the type scale reads it: `key` is shared by a text and its halo copy. */
export interface TypeText { key: string; x: number; y: number; size: number; said: string; glue: boolean }
/** What a text of a name is: its words (the app's weight), a value's numeral (medium) or the unit after it (lighter). */
export type TypeRole = 'name' | 'value' | 'unit';
/** A name set at one printed size: each text's place and role, by key, and the name's new box. */
export interface TypeSet { at: Map<string, { x: number; y: number; role: TypeRole }>; box: NameBox; size: number; track: number }
const NUMERAL = /^[+\u2212\u2013-]?\d[\d.,]*%?$/;

/**
 * A name's texts set at `size` (svg units), line by line as the app set them, each line from its left at LINE_PITCH, each text where the one before it ends. The name keeps the side that
 * faces the point it names (its anchor: the edge its leader meets), or its middle where the anchor is under it, so its leader still meets it. `caption`: an organ's caption, tracked.
 */
export function typeSet(texts: readonly TypeText[], size: number, anchor: Pt | null, caption = false): TypeSet | null {
  const one = [...new Map(texts.map((t) => [t.key, t] as const)).values()];
  if (!one.length || !(size > 0)) return null;
  // (a line: texts whose heights overlap; the app sets a value larger than its words, its middle a few units higher)
  const lines: TypeText[][] = [];
  for (const t of [...one].sort((a, b) => a.y - b.y)) {
    const line = lines.find((l) => l.some((o) => Math.abs(o.y - t.y) < 0.4 * Math.min(o.size, t.size)));
    if (line) line.push(t); else lines.push([t]);
  }
  for (const l of lines) l.sort((a, b) => a.x - b.x);
  const track = caption ? CAPTION_TRACK * size : 0;
  // (where the name stood: from its texts, each as wide as its letters at its own size)
  const was = {
    x0: Math.min(...one.map((t) => t.x)), x1: Math.max(...one.map((t) => t.x + emOf(t.said) * t.size + (caption ? CAPTION_TRACK * t.size * [...t.said].length : 0))),
    y0: Math.min(...one.map((t) => t.y - 0.625 * t.size)), y1: Math.max(...one.map((t) => t.y + 0.625 * t.size)),
  };
  const widths = lines.map((l) => l.reduce((w, t, k) => w + (k > 0 && !t.glue ? SPACE_W * size : 0) + emOf(t.said) * size + track * [...t.said].length, 0));
  const w = Math.max(...widths), h = lines.length * LINE_PITCH * size;
  const a = anchor;
  const x = !a || (a.x >= was.x0 && a.x <= was.x1) ? (was.x0 + was.x1) / 2 - w / 2 : a.x < was.x0 ? was.x0 : was.x1 - w;
  const y = !a || (a.y >= was.y0 && a.y <= was.y1) ? (was.y0 + was.y1) / 2 - h / 2 : a.y < was.y0 ? was.y0 : was.y1 - h;
  const at = new Map<string, { x: number; y: number; role: TypeRole }>();
  lines.forEach((l, i) => {
    let cx = x, seenValue = false;
    const cy = y + (i + 0.5) * LINE_PITCH * size;
    l.forEach((t, k) => {
      if (k > 0 && !t.glue) cx += SPACE_W * size;
      const said = t.said.trim(), value = NUMERAL.test(said), role: TypeRole = value ? 'value' : seenValue && !/\d/.test(said) ? 'unit' : 'name';
      if (value) seenValue = true;
      at.set(t.key, { x: cx, y: cy, role });
      cx += emOf(t.said) * size + track * [...t.said].length;
    });
  });
  return { at, box: { x, y, w, h, f: size }, size, track };
}

/**
 * A name wider than the room its picture gives it, broken in two lines at a run's start (owner, 15 Dec 2026: "text clipping"): a picture is clipped to its box, so "LPV 19 mmHg +10 mmHg vs
 * healthy flow reversed", 918 units in a figure 818 wide, printed "...flow rever". The break goes before the text that leaves both lines the shortest (the second line starts at that text's own
 * left, the first ends a space short of it); null where the name already fits `maxW`, where it is not on one line of texts, or where no break leaves both lines within `maxW`. Pure.
 */
export function breakWide(box: NameBox, texts: readonly NameText[], maxW: number): { at: number; box: NameBox; l1: number; x1: number } | null {
  if (box.w <= maxW + 1e-9 || texts.length < 2) return null;
  if (Math.max(...texts.map((t) => t.y)) - Math.min(...texts.map((t) => t.y)) > 0.5 * Math.min(...texts.map((t) => t.size))) return null;
  const f = Math.max(...texts.map((t) => t.size)), l1 = 1.25 * f, order = texts.map((t, i) => [t, i] as const).sort((a, b) => a[0].x - b[0].x);
  let best: { at: number; w: number; x1: number } | null = null;
  for (const [t, i] of order.slice(1)) {
    const w1 = t.x - box.x - 0.37 * f, w2 = box.x + box.w - t.x, w = Math.max(w1, w2);
    if (w1 > 0 && w <= maxW && (!best || w < best.w)) best = { at: i, w, x1: t.x };
  }
  return best ? { at: best.at, box: { ...box, w: best.w, h: box.h + l1 }, l1, x1: best.x1 } : null;
}
