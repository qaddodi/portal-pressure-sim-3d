// The the original's card rules, ported as pure functions (owner, 19 Nov 2026: how cards are laid out and behave on iPhone, landscape iPhone, iPad and Mac
// must be the same as the original app, or better). Sources, in qaddodi/portal-pressure-simulator at the commit tests/fixtures/card-rules-baseline.json names:
//   src/ui/util.js (the media queries), src/ui/card-scale.js (the type roles), src/ui/card-type.js (the steps, phonePlan, figFloorOf),
//   src/ui/card-shuffle.js (the wallet's numbers), styles/app-04-presenter.css (--pz-b, --pz-cm, --pz-cp, --pz-cw), app-05-presenter-cards.css (the stack).
// tests/card-rules-parity.test.ts runs these against the original modules and the stylesheet's own formulas for every device size.
// Nothing here reads a page. Where the 3D app does better than the original one (the words never take a smaller size; a pair that cannot stack goes beside), it says so.
import { rolePx } from '../type-roles.ts';
import { COL_SHARE } from './column.ts';
import { clamp } from '../num.ts';
export { clamp };

export type Layout = 'wide' | 'short' | 'stack' | 'tab';


// ── which layout a screen gets (util.js: STACK_MQ, SHORT_SIDE_MQ, TABLET_UP_MQ, SIDEWAYS_MQ; presenter-ladders.js: phone(), short) ──
export const SHORT_H = 860;           // a wider screen this tall or less takes the compact layout (.pz.short)
export const SIDEWAYS_MAX_H = 500;    // a screen this short on its side is a phone held sideways: the wallet
export const GRIP = 34;               // a closed data card's edge on a phone (presenter-zoom.js)

/** CSS `orientation: portrait` is height ≥ width. */
const portraitOf = (w: number, h: number) => h >= w;
/** (max-width: 767px), (max-width: 1100px) and portrait. */
export const isStackMQ = (w: number, h: number) => w <= 767 || (w <= 1100 && portraitOf(w, h));
/** (orientation: landscape) and (max-height: 500px). */
export const isShortSide = (w: number, h: number) => !portraitOf(w, h) && h <= SIDEWAYS_MAX_H;
/** (min-width: 700px) and (max-width: 1100px) and portrait. */
export const isTabletUp = (w: number, h: number) => w >= 700 && w <= 1100 && portraitOf(w, h);
/** A phone held sideways: the wallet column (the original app gives it the Mac and iPad landscape layout, the compact one, and a wallet for a pair). */
export const isSideways = (w: number, h: number) => isShortSide(w, h) && w <= 1023;

/** What kind of screen this is, named once for the whole app (W2, UI production audit, 2 Dec): `phone` held upright (and any narrow window), `phone-side` a phone held sideways (the wallet),
 *  `tablet-tall` an iPad held upright, `wide` a laptop, a desktop or an iPad on its side. The four cells tile every width and height,
 *  so each screen is in exactly one. `data-layout` on the root holds it (layout/layout-class.ts) and every reader of "what screen is this"
 *  (surface mode, device class, the thumb dock, the bar's fit, the stylesheets) asks it and nothing else. */
export type LayoutClass = 'phone' | 'phone-side' | 'tablet-tall' | 'wide';
export const LAYOUT_CLASSES: readonly LayoutClass[] = ['phone', 'phone-side', 'tablet-tall', 'wide'];

/** The one rule: sideways first (it is the short side, whatever its width), then the upright tablet, then every other narrow or upright screen, and the rest is wide. */
export function layoutClassOf(w: number, h: number): LayoutClass {
  if (isSideways(w, h)) return 'phone-side';
  if (isTabletUp(w, h)) return 'tablet-tall';
  return isStackMQ(w, h) ? 'phone' : 'wide';
}

/** phone() in presenter-zoom.js: the stacked layouts; every other screen floats its cards (short under 860 px tall).
 *  The planner's name for the screen class: stack is `phone`, tab is `tablet-tall`. */
export function layoutOf(w: number, h: number): Layout {
  const c = layoutClassOf(w, h);
  if (c === 'phone') return 'stack';
  if (c === 'tablet-tall') return 'tab';
  return h <= SHORT_H ? 'short' : 'wide';
}

/** --pzh in px (app-01-chrome.css): 1vh, and on an upright tablet the smaller of that and .75vw. */
export function pzh(vw: number, vh: number): number { return vw >= 700 && vh >= vw ? Math.min(vh / 100, 0.75 * vw / 100) : vh / 100; }

/** --pz-b (app-04-presenter.css): the teaching card's body on a wide screen; the cards' geometry follows it. */
export const bodyB = (vw: number, vh: number, ts = 1) => clamp(2.311 * pzh(vw, vh), 17, 28) * ts;

// ── the card geometry of a floating card (wide, short; sideways takes the phone's own margins) ──
export function margin(vw: number, vh: number, layout: Layout, ts = 1): number {
  if (layout === 'stack' || layout === 'tab') return 8;
  if (isSideways(vw, vh)) return 10;
  return clamp(Math.min(0.026 * vw, 1.8 * bodyB(vw, vh, ts)), 16, 60);
}
/** The one left edge of a wide or short screen (Mac, iPad on its side), px from the safe edge.
 *  Free play's left column (panel-place.ts PANEL_GAP) and a talk's words card both stand here, level with the top bar's mark
 *  (Mohammad, 4 Dec 2026, review L-18, option B "Talk takes the 12 px", docs/approved/left-edge.md).
 *  It was `margin()` for a talk (31 to 45 px), so the left column jumped sideways when a talk started. */
export const WIDE_EDGE = 12;
export const wideEdge = (safeLeft: number): number => safeLeft + WIDE_EDGE;
export function padding(vw: number, vh: number, layout: Layout, ts = 1): number {
  if (isSideways(vw, vh)) return 14;
  return clamp(1.4 * bodyB(vw, vh, ts), 18, 40);
}
/** A phone held sideways: the two cards stand in ONE column at the left, the figure beside it (docs/approved/landscape-phone.md).
 *  One column width for both: 38 % of the screen (321 px at 844, 354 at 932), never under 290 nor over 360 (Mohammad, 24 Nov 2026: "the landscape iphone card can afford to be wider, like the deck slide cards"; it was 32 %, 250 to 310). */
export const sideColW = (vw: number): number => clamp(Math.round(0.38 * vw), 290, 360);
/** One card width: about 40 characters of body text (--pz-cw); a phone on its side, its side column (sideColW); stacked, the screen less its margins (an upright iPad, 70 %). */
export function cardWidth(vw: number, vh: number, layout: Layout, ts = 1): number {
  if (layout === 'stack') return vw - 16;
  if (layout === 'tab') return vw * COL_SHARE;
  if (isSideways(vw, vh)) return sideColW(vw);
  return Math.min(clamp(Math.min(0.38 * vw, 23.5 * bodyB(vw, vh, ts)), 340, 640), 0.42 * vw);
}
/** The corner of every card, on every device: tokens.css `--r-card`, held equal by tests/card-corner.test.ts. Was the original clamp(16, 2.2 vh, 28) floating and 18 stacked (review 3 Dec, 8). */
export const CARD_R = 16;
/** The gap between the words' card and the data card under it: 0.6 of the margin (presenter-ladders.js). */
export const pairGap = (vw: number, vh: number, layout: Layout, ts = 1) => Math.round(0.6 * margin(vw, vh, layout, ts));

// ── the type roles (card-scale.js) ──
type Role = 'cap' | 'lab' | 'body' | 'val' | 'big' | 'title';
export type Roles = Record<Role, number> & { sm: number; num: number; chCap: number; chLab: number; fs12: number; fs14: number };
const ROLE: Record<Role, [number, number, number]> = { cap: [12, 1.733, 21], lab: [14, 2.022, 24.5], body: [17, 2.311, 28], val: [20, 3.178, 38.5], big: [28, 4.622, 56], title: [32, 6.356, 77] };
const NAMES = Object.keys(ROLE) as Role[];
// (the --t-* clamps, read from the one table, type-roles.ts)
const T: Record<Role, (m: number) => number> = {
  cap: (m) => rolePx('cap', m), lab: (m) => rolePx('lab', m), body: (m) => rolePx('body', m), val: (m) => rolePx('val', m), big: (m) => rolePx('big', m), title: (m) => rolePx('title', m),
};
type Rec = Record<Role, number>;
const wide = (h: number, ts: number, pk = 1, k = 1): Rec => { const o = {} as Rec; for (const n of NAMES) { const [lo, a, hi] = ROLE[n]; o[n] = clamp(a * h, lo, hi) * ts * pk * k; } return o; };
const tok = (m: number, ts: number, pk = 1): Rec => { const o = {} as Rec; for (const n of NAMES) o[n] = T[n](m) * ts * pk; return o; };
const pick = <K extends Role>(o: Rec, ks: K[]): Pick<Rec, K> => { const r = {} as Pick<Rec, K>; for (const k of ks) r[k] = o[k]; return r; };
const shortRoles = (m: number, ts: number, base: Rec): Rec => ({ ...base, ...pick(tok(m, ts), ['cap', 'body', 'val', 'big']), lab: Math.max(12, T.lab(m) * ts) });

export interface ScaleIn {
  vw: number; vh: number; layout: Layout; part: 'text' | 'panel' | 'data' | 'table' | 'grid' | 'cell'; card?: boolean; ts?: number; bk?: number; tk?: number;
}

/** The window heights over which the compact (short) type grows into the wide type, so a Mac window resized across 860 px never makes the data card jump
 *  (owner, 4 Dec 2026, "B: smooth 800 to 900"; docs/approved/type-smooth.md). At or under BAND_FROM the compact sizes, at or over BAND_TO the wide ones, a straight line between. */
export const BAND_FROM = 800, BAND_TO = 900;
/** 0 = the compact sizes, 1 = the wide ones; a floating layout only (a stacked phone or iPad, and a phone on its side, are not in the band). */
export function bandK(vw: number, vh: number): number {
  const l = layoutOf(vw, vh);
  if ((l !== 'short' && l !== 'wide') || isSideways(vw, vh)) return l === 'wide' ? 1 : 0;
  return clamp((vh - BAND_FROM) / (BAND_TO - BAND_FROM), 0, 1);
}

/** The card's sizes at this place, px: the same numbers the stylesheet computes (its --s-cap … --s-title), with the compact and wide sizes blended across the band (bandK). */
export function cardScale(inp: ScaleIn): Roles {
  const k = bandK(inp.vw, inp.vh);
  if (!(inp.layout === 'short' || inp.layout === 'wide') || k <= 0 || k >= 1) return scaleAt(inp);
  const a = scaleAt({ ...inp, layout: 'short' }), b = scaleAt({ ...inp, layout: 'wide' });
  const o = {} as Record<string, number>;
  for (const key of Object.keys(a) as (keyof Roles)[]) o[key] = a[key] + (b[key] - a[key]) * k;
  return o as Roles;
}

/** The the original's own sizes, step at 860 and all (the parity test reads them; the app reads cardScale). */
export function scaleAt(inp: ScaleIn): Roles {
  const { vw, vh, part, layout } = inp;
  const card = inp.card ?? false, ts = inp.ts ?? 1, bk = inp.bk ?? 1, tk = inp.tk ?? 1;
  const h = pzh(vw, vh), m = Math.min(vw, vh);
  const stack = layout === 'stack' || layout === 'tab', short = layout === 'short';
  const landSmall = vw > vh && vh <= 500;
  const tp = stack ? (layout === 'tab' ? 1.39 : 1.45) : landSmall ? 1.3 : 1;   // --pk on the words and the panel
  let r: Rec;
  if (part === 'text') {
    if (stack) r = tok(m, ts, tp);
    else if (card) { r = wide(h, ts, tp, bk); r.cap = Math.max(12, r.cap); r.title = clamp(5.546 * h, 32, 67) * ts * tp * tk; }
    else r = wide(h, ts, tp);
  } else if (part === 'panel') r = stack ? tok(m, ts, tp) : short ? shortRoles(m, ts, wide(h, ts, tp)) : wide(h, ts, tp);
  else if (part === 'table') {
    if (stack) r = tok(m, ts);
    else if (landSmall) r = { ...wide(h, ts, tp), ...pick(wide(h, ts), ['cap', 'lab', 'body', 'val']) };
    else r = short ? shortRoles(m, ts, wide(h, ts, tp)) : wide(h, ts, tp);
  } else if (part === 'grid' || part === 'cell') {
    r = stack ? { ...tok(m, ts, 1.15), title: tok(m, ts).title } : short ? shortRoles(m, ts, wide(h, ts, tp)) : wide(h, ts, tp);
  } else if (stack) { r = tok(m, ts); const k = layout === 'tab' ? 1.3 : 1.15; r.cap *= k; r.lab *= k; }
  else r = short ? shortRoles(m, ts, wide(h, ts)) : wide(h, ts);
  const sm = stack ? r.cap : Math.max(12, r.cap * 0.74);
  const chCap = stack ? r.cap : Math.max(12, r.cap * 0.74);
  return { ...r, sm, num: r.val * 1.08, chCap, chLab: stack ? r.lab : chCap * 1.5, fs12: Math.max(r.cap, 12), fs14: Math.max(r.cap * 1.12, 12.5) };
}

// ── card-type.js ──
/** A title stays clearly a title: at least this many times the words. */
export const TITLE_RATIO = 1.4;
export const WIDE = { title: 0.8, words: 0.88, tight: 0.62 } as const;
export const titleFloorK = (titlePx: number, bodyPx: number) => (titlePx > 0 && bodyPx > 0 ? Math.min(1, Math.max(WIDE.tight, TITLE_RATIO * bodyPx / titlePx)) : WIDE.tight);
export const dkFloorOf = (labelPx: number) => (labelPx > 12 ? 12 / labelPx : 1);

/** The figure's usual share of a phone's height, between the data card and the words (presenter-ladders.js). */
export const FIG_MIN = (H: number) => Math.round(Math.max(170, 0.3 * H));
/** The least a phone's figure gives way to. */
export const figFloorOf = (H: number) => Math.min(Math.round(Math.max(150, 0.22 * H)), Math.round(Math.max(170, 0.3 * H)));

export interface PhonePlanIn { room: number; dtop: number; data: number; dmax?: number; lip?: number; regular: number; mine: number; grip: number; figMin: number; figFloor: number; gone?: boolean; hasData?: boolean }
/** A phone's stack, planned from measured heights: the words keep Regular; the figure's share gives way first, then the data card comes in closed. */
export function phonePlan({ room, dtop, data, dmax = Infinity, lip = 0, regular, mine, grip, figMin, figFloor, gone = false, hasData = true }: PhonePlanIn) {
  let both = room - dtop - figMin, fig = figMin;
  const short = regular - (both - data);
  if (!gone && short > 0 && short <= figMin - figFloor) { both += short; fig = figMin - short; }
  const shut = !gone && hasData && (both - data < regular || data - lip > dmax + 0.5);
  const cap = shut
    ? Math.min(room - grip, Math.max(Math.min(mine, room - dtop - Math.min(data, dmax + lip)), regular))
    : Math.min(room - dtop - data, Math.max(Math.min(mine, both - data), regular));
  return { cap: Math.max(120, cap), shut, fig };
}

// ── card-shuffle.js: the wallet ──
export const SHUF = Object.freeze({
  strip: 48, gapTight: 6, colsUsual: 3, edge: 14, gap: 14,
  /** the wallet's card widths: min(px, share of the screen's width), narrowest first; a slide that needs more height takes the next (fewer lines of the same type) */
  cols: [[400, 0.62], [460, 0.62], [520, 0.62], [580, 0.72], [640, 0.76], [720, 0.84], [800, 0.92]] as ReadonlyArray<readonly [number, number]>,
});
export const shufCol = (i: number, vw: number) => { const [px, share] = SHUF.cols[Math.max(0, Math.min(SHUF.cols.length - 1, i))]; return Math.min(px, share * vw); };
/** The tallest a card in front can be: centred, with the strip and its gap below it (and the same above, so it stays centred). */
export const shufMaxH = (H: number, room = 0) => Math.max(0, room >= 2 ? H - SHUF.edge - SHUF.strip - SHUF.gapTight : H - 2 * (SHUF.strip + (room === 1 ? SHUF.gapTight : SHUF.gap)));
/** Where a card h tall stands (top): centred, and where too tall to be centred it stands as high as `edge`, its foot always above the strip. */
export const shufTop = (H: number, h: number, edge: number = SHUF.edge, k = 1) => Math.max(edge, Math.min((H - h) / 2, H - (SHUF.strip + SHUF.gapTight) * k - h));

/** The wallet's search order (presenter-ladders.js): the first three widths in each of the two tighter rooms, every width in the last. A slide takes the first step where the words alone and the data card fit. */
export const WALLET_STEPS: ReadonlyArray<{ room: number; col: number }> = [0, 1, 2].flatMap((room) => Array.from({ length: room < 2 ? SHUF.colsUsual : SHUF.cols.length }, (_, col) => ({ room, col })));

/** A card's inner padding (px): the original app's --pz-cp on a floating card; a stacked card's words stand 13 px in, its data card 10 by 12. */
export function cardPad(vw: number, vh: number): { x: number; y: number } {
  const layout = layoutOf(vw, vh);
  if (layout === 'stack' || layout === 'tab') return { x: 14, y: 12 };
  const p = Math.round(padding(vw, vh, layout));
  return { x: p, y: p };
}
