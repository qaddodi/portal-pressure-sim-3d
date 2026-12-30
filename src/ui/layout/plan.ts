// Room first: where each card goes on each kind of screen, and the room the cards leave free for the figure.
// Pure numbers in, numbers out (no DOM): the cards measure their own height and hand it in, the scene's camera takes `free`
// and frames the subject there by shifting its projection (docs/look-and-feel.md section 8).
//
// The places are these (owner, 19 Nov 2026: iPhone, iPhone on its side, iPad and Mac "should all be the same if not better"); the numbers are in
// card-rules.ts and tests/card-rules-parity.test.ts holds them to them:
//   Mac, iPad on its side (wide, short): the words' card at the top left, the data card UNDER it at the same width, a gap of 0.6 margin; a pair a little too
//     tall rises into the top margin (never closer than 4 px). Where it still does not fit the pair stays stacked (the data card's blocks shrink;
//     here nothing shrinks, so the words page). The Back / Next pill stands at the lower right of the screen.
//   iPhone upright, iPad upright (stack, tab): the data card on top, the figure between, the words' card at the foot (the pill stands inside it, at its lower right), planned from measured heights
//     (phonePlan, then the shared column): both cards are always up; the figure keeps its floor, the data card keeps what the words leave (never under 40% of the column); a slide whose words
//     are still taller is cut into more slides (no card pages, SPLIT_PAGES). A card standing alone is capped at its room too, never drawn past the screen.
//   iPhone on its side (Mohammad, 23 Nov 2026, docs/approved/landscape-phone.md): ONE card column at the left, the words centred top to bottom and the instrument under it, bleeding off the foot
//     (a swipe up slides both until the instrument is centred); the figure has the rest of the screen to the right. The pill stands at the foot of the figure's column; the credit stands in the foot
//     of the words' card. A card with no neighbour stands as tall as the safe band allows (loneCap). (The wallet and the two side columns are gone.)

import type { DeviceClass, Rect, Viewport } from './device.ts';
import { deviceClass } from './device.ts';
import { NARROW_STAGE, halfFor } from '../../scene/camera/shots.ts';
import {
  layoutOf, isSideways, margin, wideEdge, cardWidth, sideColW, pairGap, FIG_MIN, figFloorOf, phonePlan, GRIP, type Layout,
} from './card-rules.ts';
import { COL_SHARE, PHONE_EDGE } from './column.ts';

export type CardId = 'title' | 'case' | 'teach' | 'ladder' | 'table' | 'check' | 'visual';
/** `words` is the left or top card (title, case, teaching line, quick check); `data` is the card of numbers. */
export type Slot = 'words' | 'data';

// lint-ok long-line: as it stood, one word changed
export interface Need { id: CardId; slot: Slot; /** a `visual` card's flat visual (table, plane, walls…): its width is that kind's */ visual?: string; /** natural height at this plan's width for it (px); 0 until measured */ h: number; /** a data card whose instrument was held to its room: the height it would stand at with every picture at the height it wants (Plan 43); absent: its own h */ want?: number; /** a data card whose content cannot go smaller (its fit is spent and it still stands taller than its room): it keeps its measured height and the words page instead (Mohammad's rule: nothing clipped; Variceal bleed 14, stress capture c0d955e1) */ hold?: boolean; /** a data card that keeps its own size on every slide (cards/keeps-size.ts): it is never boxed under its content; the figure gives up the room it lacks, down to FIG_GIVE of its floor, then the card is held as a `hold` card is */ keeps?: boolean }
export interface Placed { id: CardId; slot: Slot; rect: Rect }
export interface Strip { id: CardId; slot: Slot; rect: Rect }
export interface Plan {
  device: DeviceClass;
  layout: Layout;
  sideways: boolean;
  cards: Placed[];
  /** The data card's edge while the reader has docked it (a phone or an upright iPad): a GRIP-px strip at the top. Null otherwise (there is no wallet on a sideways phone now). */
  strip: Strip | null;
  /** Always false now (Plan 42): a phone never closes a card on its own; the wallet (an iPhone on its side) and the reader's dock are the only strips. Kept so callers read one shape. */
  shut: boolean;
  /** The reader put the data card away (swipe it up, tap its edge to bring it back): it stands as a GRIP-px edge at the top and the figure gets the room (phone or upright iPad, both cards up). */
  docked: boolean;
  /** Where the data card stands in its own place while it is docked (it stays up, slid away to its edge by a translate: ui/cards/dock.ts), so a drag brings it back from there. */
  tucked: Rect | null;
  /** A phone on its side (docs/approved/landscape-phone.md): the two cards stand in one left column, the words centred and the instrument below it, bleeding off the screen's foot. `scrolled`: the reader has
   *  moved the column up, so the instrument is the one centred and the words bleed off the top (the same rects, both slid up by `scrollDy`). */
  scrolled: boolean;
  /** How far the column slides up to put the instrument card in the middle (px; a phone on its side with both cards, else 0). */
  scrollDy: number;
  /** The largest empty rectangle the cards leave: the figure's room. */
  free: Rect;
  /** Cards taller than the room they have; the card pages itself (never shrinks, never scrolls). */
  overflow: CardId[];
  /** Largest height a card of each slot may have here. */
  maxH: Record<Slot, number>;
  /** The data card's instrument was held short by its room (what it wants is more than the card may be): the pair is judged too tall, so the title steps first (Plan 43). */
  short: boolean;
  /** Where the presenter bar stands. */
  bar: BarPlace;
  /** The pill and, on a wide screen, the lens key beside it (keyReach px to its left) as one box: what the camera's room, the names, the scope lens and the © keep off (review 3 Dec P-04). */
  pillKey: Rect;
}

const GAP = 16;       // room kept between a card and the figure's free rectangle
/** The Back / Next pill (.pz-bar): 44 px tall; back, the count, next, the settings and Exit (an iPhone on its side: the count, the settings and Exit). */
export const BAR_H = 44;
/** Where the figure's room starts at the top in a talk (the shell's top bar is away, data-mode="deck"): the camera's own room (`free`) and every writer of words on the figure start
 *  here, so a station the camera frames near the top keeps a spot for its name above it (review 3 Dec P-03: a fixed 56 px band, the hidden top bar's, was kept off while the camera framed into it).
 *  A wide screen keeps 8 px under the safe area; a phone, an upright iPad and a sideways phone start at the safe area. Free play's top is the top bar's foot (ui/layout/figure-top.ts). */
export const talkTop = (vp: Viewport): number => {
  const l = layoutOf(vp.w, vp.h);
  return l === 'stack' || l === 'tab' || isSideways(vp.w, vp.h) ? vp.safe.top : vp.safe.top + 8;
};
export const PILL_W = 272;
/** An iPad on its side (under 1280 px wide): five cells of 52 px, 10 px narrower, so First pass's one-line key keeps its full 14 px ends before the cards' column (Mohammad, 3 Dec, option B). */
export const PILL_W_TIGHT = 262;
/** An iPhone's pill (Mohammad, 20 Nov: smaller, in the card's lower right corner): 44 px tall (23 Nov: was 32), every button its own 44 px box (deck-ui.css), five even cells. */
export const BAR_H_PHONE = 44, PILL_CORNER = 14;
/** The room a stacked words card keeps in its foot for the pill that stands in it (a phone, an upright iPad): the pill's corner inset, its height and 4 px between the words and the pill's top.
 *  One number for the planner and the stylesheet (slide-scale.ts writes it as --pill-room; deck-ui.css reads it) (4 Dec UI review, L-02: the stylesheet kept its own pad + 50). */
export const PILL_WORDS_GAP = 4;
export const pillRoom = (): number => PILL_CORNER + BAR_H_PHONE + PILL_WORDS_GAP;
/** An iPhone's pill is five even cells and its 1 px border each side (deck-ui.css), narrower on the narrower
 * phones so the key stands beside it with the room its words need (Mohammad, 3 Dec: "on iPhone the key stays beside
 *  the pill ... just make icons and spacing smaller to fit"; his word over the 44 px cell width, the 44 px
 * tap height stays): 40 px on a large phone down to 30 px at 320 pt, with the icons 14 px under 36 px (the least width at
 *  which Velocity's key stands in two lines beside the pill, tests/pill-key-fit.test.ts). */
export const PHONE_CELL = 40;
export const phoneCell = (vp: Pick<Viewport, 'w' | 'h'>): number => {
  if (isSideways(vp.w, vp.h)) return PHONE_CELL;
  const m = Math.min(vp.w, vp.h);
  return m < 340 ? 30 : m < 380 ? 32 : m < 392 ? 35 : m < 396 ? 36 : m < 420 ? 38 : PHONE_CELL;
};
/** The width an iPhone's pill is drawn at, px: ONE source (the planner's rect, PresenterBar's drawing and the key dock all read it; review 3 Dec P-20: the planner used a fixed 202). */
export const phonePillW = (vp: Pick<Viewport, 'w' | 'h'>): number => 5 * phoneCell(vp) + 2;
/** The largest phone's pill width (a Pro Max upright, and every sideways phone): 5 x 40 + 2. */
export const PILL_W_PHONE = 5 * PHONE_CELL + 2;
export const PILL_W_SIDE = PILL_W_PHONE;   // (iPhone on its side: the phone's own pill, Back, the count, Next, the settings and Exit)
/** How much wider the pill stands while a recording's Stop is in it, px: one more 44 px cell on a wide screen, one more phone cell on a phone (review 3 Dec P-14: the pill, the key dock and
 *  the labels each had their own number; the phone pill stayed five cells wide while the key moved 44 px). */
export const pillExtra = (vp: Pick<Viewport, 'w' | 'h'>, recording: boolean): number => {
  if (!recording) return 0;
  const l = layoutOf(vp.w, vp.h);
  return l === 'stack' || isSideways(vp.w, vp.h) ? phoneCell(vp) : 44;
};
/** Figure mode names its keys beside the gear: the pill's glass then reaches this much further left (docs/approved/figure-mode.md). */
export const FIGURE_EXTRA = 312;
/** How far it does reach: 0 on a phone or an upright iPad, and wherever the keys' names would push the glass or the colour key (`keyW` wide) over a card at the foot.
 *  There the pill says only "Figure" and "Done", in the room Back, the count and Next leave. */
export function figureGrow(vp: Viewport, cards: readonly (Rect | null)[], keyW: number, more = 0): number {
  const l = layoutOf(vp.w, vp.h);
  if (l === 'stack' || l === 'tab' || isSideways(vp.w, vp.h)) return 0;
  const bar = barOf(vp).rect, left = bar.x - more - FIGURE_EXTRA - keyW;
  return left >= 0 && !cards.some((c) => c && c.y + c.h > bar.y && c.x + c.w > left + 2) ? FIGURE_EXTRA : 0;
}
/** An iPhone's credit has its own row at the foot of the words card (app-05 `.pz-cred`: "no bare spot at 12 px on most slides, 15 Oct"), so words never run under it: the row is part of the foot,
 *  the pill and the key stand this much higher, and the card's foot padding (deck-ui.css) is this much deeper. A short phone (600 px tall or less) has no room for the row: there the credit floats (shell/Credit.tsx). */
export const CRED_ROW = 20;
export const credRow = (vp: Viewport): number => ((layoutOf(vp.w, vp.h) === 'stack' || layoutOf(vp.w, vp.h) === 'tab') && vp.h > 600 ? CRED_ROW : 0);   // (an upright iPad too: its floating credit hunted across vessels where a card reached its foot band, capture af1c51a0)
/** An iPhone screen's own corner by its width, pt (`_displayCornerRadius`, github.com/kylebshr/ScreenCorners, screens.guide): 62 on the 402, 420 and 440 wide screens. */
const screenCorner = (w: number): number => (w === 402 || w === 420 || w >= 440 ? 62 : w <= 376 ? 44 : w <= 390 ? 47 : 55);
/** The corner radius of an iPhone's own screen (a phone whose page reaches the home-bar inset has rounded corners; the older models, whose page has no bottom inset, are square). */
export const screenRadius = (vp: Viewport): number => (layoutOf(vp.w, vp.h) === 'stack' && vp.safe.bottom > 0 ? screenCorner(vp.w) : 0);
/** The gap an iPhone's bottom card keeps from the screen's edge on its three sides: its corners are the screen's own, inset by this (concentric). */
export const CARD_INSET = 8;
/** The bottom corners of the words card on a rounded iPhone: the screen's radius less the inset it keeps, so the card's corners and the screen's run parallel (null: the card's usual radius). */
export const footRadius = (vp: Viewport): number | null => { const r = screenRadius(vp); return r > 0 ? r - CARD_INSET : null; };
/** An iPhone or an upright iPad with "Teaching card on top": the words' card at the top with the slide controls in it, the instrument card at the foot with the credit, tucked downward. */
export const wordsOnTop = (vp: Viewport): boolean => !!vp.wordsTop && !isSideways(vp.w, vp.h) && (layoutOf(vp.w, vp.h) === 'stack' || layoutOf(vp.w, vp.h) === 'tab');
/** Where the screen's cards may start under the pill that stands at the head (0 where it does not). */
export const headFoot = (vp: Viewport): number => (wordsOnTop(vp) ? vp.safe.top + CARD_GAP : 0);
/** The least top of a card that stands alone in the middle there: under the controls, which keep their place on every slide. */
export const headClear = (vp: Viewport): number => (wordsOnTop(vp) ? barOf(vp).rect.y + BAR_H + PANEL_PILL_CLEAR : 0);
/** Where the row of the credit that floats at a stacked screen's foot starts (words on top, no instrument card down there): the figure, its names and its key end above it. */
export const credTop = (vp: Viewport): number => vp.h - Math.max(vp.safe.bottom, 0) - CARD_GAP - CRED_ROW;
/** The room under a stacked screen's words card: its margin, and on an iPhone with rounded corners only that margin (the card reaches down to the corner, the home bar over it; the text keeps its own clear foot), else the safe area too. */
export const footReserve = (vp: Viewport) => (screenRadius(vp) > 0 ? CARD_INSET : Math.max(vp.safe.bottom, 0) + 8);

/** ONE geometry for the gaps between cards, strips, the pill and the screen's edges (Plan 37: several literals for one gap, some ignoring the safe areas, put the words over the data strip,
 *  the data card over the words strip, the pill on the strip and a card under the home bar). Every top is `topEdge`, every bottom `footEdge`; the strip's lift and the cards' caps derive from them. */
export const CARD_GAP = 8;   // least room between two cards, or a card and a strip
/** The least room between a centred panel's foot and the pill under it (a phone's panel is 8 px from the top; its room ends this far over the pill's top). */
export const PANEL_PILL_CLEAR = 4;
export const topEdge = (vp: Viewport, m: number): number => Math.max(m, vp.safe.top);

/** A phone held sideways: where the one card column stands (docs/approved/landscape-phone.md). The column is at the left safe edge, `sideColW` wide; the words card is centred top to bottom, the instrument card
 *  stands under it (SIDE_GAP between) and bleeds off the screen's foot; a swipe up slides both up until the instrument is the one centred. A card is never taller than the room that leaves its neighbour's
 *  PEEK px showing at the edge it bleeds off (that edge is what tells the reader the other card is there). The figure has the rest of the screen to the right. */
export const SIDE_GAP = 12, PEEK = 36, SIDE_PILL_GAP = 10;
export function sideBox(vp: Viewport) {
  const w = sideColW(vp.w);
  const left = Math.max(vp.safe.left, 10), right = vp.w - Math.max(vp.safe.right, 10);
  const maxH = Math.round(vp.h - 2 * (PEEK + SIDE_GAP));
  const colR = left + w;
  const top = topEdge(vp, SIDE_GAP), foot = vp.h - Math.max(SIDE_GAP, vp.safe.bottom + 9);
  // (figL: where the lens key on the pill may reach to, SIDE_PILL_GAP off the column; figX: where the figure's own room starts, GAP off the column as planLayout's free room)
  return { w, left, right, maxH, colR, figL: colR + SIDE_PILL_GAP, figX: colR + GAP, top, foot, room: foot - top };
}
/** Where the card column stands for these two heights, and how far it slides to bring the instrument to the middle. */
export function columnOf(vp: Viewport, wordsH: number, dataH: number) {
  const b = sideBox(vp), wordsY = Math.round((vp.h - wordsH) / 2), dataY = wordsY + wordsH + SIDE_GAP, dataMidY = Math.round((vp.h - dataH) / 2);
  return { wordsY, dataY, scrollDy: Math.max(0, dataY - dataMidY), x: b.left, w: b.w };
}
/** The middle of the figure's column, where the pill stands: between the card column and the screen's right safe edge, on every slide. */
// (centred on the figure's room, colR + GAP, not on the key's reach, colR + SIDE_PILL_GAP: it stood 3 px left of the room's middle, 4 Dec UI review L-11)
export const sidePillCentre = (vp: Viewport): number => { const b = sideBox(vp); return (b.figX + b.right) / 2; };

export interface BarPlace { edge: 'foot' | 'card' | 'head'; rect: Rect }
/** A sideways phone's pill: at the foot of the figure's column, centred in it, at the phone's own width. */
function sideBar(vp: Viewport): BarPlace {
  const b = sideBox(vp), w = phonePillW(vp);
  return { edge: 'foot', rect: { x: Math.round(sidePillCentre(vp) - w / 2), y: b.foot - BAR_H_PHONE, w, h: BAR_H_PHONE } };
}
/** The tallest a card with no neighbour stands on a sideways phone: the safe band, top to foot (docs/approved/landscape-phone.md: "as tall as the screen allows"; review 3 Dec P-12: a lone
 *  card was held to the pair's height, which leaves a peek for a neighbour it does not have). One number for a centred panel and a lone card. */
export function loneCap(vp: Viewport): { room: number; top: number } {
  const foot = Math.max(SIDE_GAP, vp.safe.bottom + 9), room = Math.round(vp.h - 2 * foot);
  return { room, top: Math.round((vp.h - room) / 2) };
}

/** The words card's column on a phone and an upright iPad, where the pill stands in the card's foot: its left edge and width (an upright iPad's card is 70% of the screen, centred). */
export function cardColumn(vp: Viewport): { left: number; w: number } {
  const tab = layoutOf(vp.w, vp.h) === 'tab', w = Math.round(vp.w * (tab ? COL_SHARE : 1) - (tab ? 0 : 2 * PHONE_EDGE));
  return { left: tab ? Math.round((vp.w - w) / 2) : Math.max(PHONE_EDGE, vp.safe.left), w };
}
/** The controls in the teaching card's top line: how far their 44 px boxes reach over its top edge, so the icons stand level with the tab, and an upright iPad's width for them. */
export const HEAD_OVER = 6, HEAD_BAR_W = 240;
/** Where the pill stands: lower right of a wide screen (`pzb-pill`), at the lower right of the words' card on a phone and an upright iPad,
 *  at the foot of the figure's column on a sideways phone. */
export function barOf(vp: Viewport): BarPlace {
  const { safe } = vp;
  const layout = layoutOf(vp.w, vp.h);
  // ("Teaching card on top": the controls stand in the words' card's top line, at one place on every slide: Mohammad's pick, 22 Dec, docs/decisions.md)
  if (wordsOnTop(vp)) {
    const phone = layout === 'stack', bw = phone ? phonePillW(vp) : HEAD_BAR_W, { left, w } = cardColumn(vp);
    return { edge: 'head', rect: { x: left + w - (phone ? 4 : 0) - bw, y: safe.top + CARD_GAP - HEAD_OVER, w: bw, h: BAR_H } };
  }
  if (layout === 'stack' || layout === 'tab') {
    const cardBottom = vp.h - footReserve(vp) + 0;
    // (one corner inset, PILL_CORNER, on a phone and an upright iPad, right and below: L-02, 4 Dec; the iPad's was 13 and 12)
    const phone = layout === 'stack', bh = phone ? BAR_H_PHONE : BAR_H, bw = phone ? phonePillW(vp) : PILL_W, inset = PILL_CORNER;
    const y = cardBottom - PILL_CORNER - bh - credRow(vp);
    const { left, w } = cardColumn(vp);
    // the lower right corner of the words card, inside it (an iPhone, as an upright iPad: Mohammad, 20 Nov)
    return { edge: 'card', rect: { x: left + w - inset - bw, y, w: bw, h: bh } };
  }
  const sideways = isSideways(vp.w, vp.h);
  if (sideways) {
    // a phone on its side: the phone's pill at the foot of the figure's column, level with the cards' foot (its open place; sidePillCentre says how far it moves when the instrument is tucked)
    return sideBar(vp);
  }
  const cm = margin(vp.w, vp.h, layout), w = vp.w < 1280 ? PILL_W_TIGHT : PILL_W;
  const x = vp.w - Math.max(safe.right, cm) - w, y = vp.h - Math.max(cm, safe.bottom + 8) - BAR_H;
  return { edge: 'foot', rect: { x, y, w, h: BAR_H } };
}

/** The cards that stand alone in the middle of the screen (the outline's and the quick check's `.pz-panel`, a case's `.pz-case`): no data card stands beside them and the page behind them is veiled.
 *  Measures are its own CSS (styles app-04-presenter.css .pz-panel, .pz-case; app-05 .pz.stack .pz-panel), worked out from the screen. */
export type CentredKind = 'panel' | 'case';
export const centredKind = (id: CardId): CentredKind | null => (id === 'title' || id === 'check' || id === 'visual' ? 'panel' : id === 'case' ? 'case' : null);
const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** `--pzh`: 1vh, and on a portrait screen 700 px or wider the smaller of 1vh and .75vw. */
export const pzhOf = (vp: Viewport) => (vp.h > vp.w && vp.w >= 700 ? Math.min(vp.h / 100, (0.75 * vp.w) / 100) : vp.h / 100);
/** The visual a centred panel is (its width is that kind's): the outline, the quick check, or a visual slide's own. */
export const panelVisual = (n: { id: CardId; visual?: string }): string => (n.id === 'title' ? 'outline' : n.id === 'check' ? (n.visual === 'take' ? 'check-take' : 'check') : n.visual || 'table');
/** The closing check stands enlarged on a wide screen (Mohammad, 22 Dec: "make it default zoomed in"): at most this many times its old size. */
export const CHECK_BIG = 1.32;
/** The width the take-home code takes beside the check's questions, before the enlargement: its 150 px and the 32 px gap. */
export const TAKE_W = 182;
/** Whether this screen's centred check is enlarged: not a phone or an upright iPad, not a phone on its side. */
const wideCheck = (vp: Viewport) => { const l = layoutOf(vp.w, vp.h); return l !== 'stack' && l !== 'tab' && !isSideways(vp.w, vp.h); };
/** The closing check on a wide screen: its width and how many times its old size it stands (CardFrame's fit starts there and comes down where the screen is short). */
export function checkSize(vp: Viewport, take: boolean): { w: number; k: number } | null {
  if (!wideCheck(vp)) return null;
  const B = clampN(2.311 * pzhOf(vp), 17, 28), max = vp.w - 2 * Math.max(clampN(0.03 * vp.w, 16, 64), vp.safe.left, vp.safe.right);
  // (its old width: 82% of the 82% its box was given)
  const base = 0.82 * Math.min(42 * B, 0.82 * vp.w) + (take ? TAKE_W : 0);
  const k = Math.max(1, Math.min(CHECK_BIG, max / base));
  return { w: Math.round(Math.min(base * k, max)), k };
}
/** A centred card's box: its width, its tallest, the top of its room, the room's height and `foot`, the lowest its foot may stand (above the pill where the card's column meets it). */
export interface CentredBox { w: number; maxH: number; top: number; room: number; foot: number }
/** The least a words card at its fit floor may take from the figure's floor on a stacked screen (px): 24, about a seventh of that floor (162 px on a 736 px phone).
 *  A card that lacks more takes up to what is left of FIG_GIVE (Mohammad, 12 Dec, "Figure gives up room", "any card already at 12 px"):
 *  the figure never gives more than FIG_GIVE of its floor to the two cards together. */
export const WORDS_SPARE = 24;
/** The most of the figure's floor a data card that keeps its size may take on a stacked screen (a share): the Fluid balance card on a 440 x 736 phone needs 65 px of a 157 px floor. */
export const FIG_GIVE = 0.45;
/** The lowest a centred card `w` wide may reach on a wide screen: the pill's top less the pair's 8 px where the card's column meets the pill's (review 3 Dec P-01: a tall table, outline,
 *  quick check, chart or the six ladders ran 26 to 267 px under the Back / Next pill on a Mac), else the screen's foot margin. */
function wideFoot(vp: Viewport, w: number, low: number): number {
  const bar = barOf(vp).rect, x = (vp.w - w) / 2;
  return x + w > bar.x - 12 ? Math.min(low, bar.y - 8) : low;
}
export function centredBox(vp: Viewport, kind: CentredKind, visual = 'outline'): CentredBox {
  const layout = layoutOf(vp.w, vp.h), pzh = pzhOf(vp), { safe } = vp;
  const stack = layout === 'stack' || layout === 'tab';
  if (isSideways(vp.w, vp.h)) {
    // a phone on its side: every slide uses the card column (docs/approved/landscape-phone.md, Mohammad 23 Nov: "make every slide use the stacked column"): a card with no neighbour stands in it at the
    // column's width, centred top to bottom, as tall as the screen allows (no neighbour to leave room for); the figure stays in view to its right, unveiled
    const b = sideBox(vp), { room, top } = loneCap(vp);
    return { w: b.w, maxH: room, top, room, foot: top + room };
  }
  const head = headClear(vp);
  if (kind === 'case') {
    // (a phone's case card stands at the one phone edge, as every other card there: 4 Dec 2026 UI review L-05; it stood 16 px in)
    const side = layout === 'stack' ? 2 * PHONE_EDGE : 32;
    const w = Math.round(layout === 'tab' ? COL_SHARE * vp.w : Math.min(vp.w - side - 2 * Math.max(safe.left, safe.right), 920)), edge = Math.max(84, 0.11 * vp.h);
    // (a case is centred on the screen; where its column meets the pill its foot stays above it, as a panel's does)
    const foot = stack ? Math.round(vp.h - edge) : Math.round(wideFoot(vp, w, vp.h - edge));
    return { w, maxH: Math.min(Math.round(vp.h - 2 * edge), Math.round(foot - Math.max(edge, head))), top: 0, room: vp.h, foot };
  }
  if (stack) {
    // a phone's panel: under the safe top (topEdge, 8 px where there is none; 4 Dec UI review L-01: it stood 8 px from the screen's top, 54 px under the island of an iPhone 18 Pro), 64 px (and the
    // home bar) clear at the foot, centred between; an upright iPad's is 70% wide
    // (and never past the pill: it stands at the screen's foot over the panel's room, so a screen with no home-bar inset, whose 72 px left the card's foot 22 px under the pill, gets the room above the pill instead:
    //  Circuit 11 on a 390 x 844 capture. A phone with the inset keeps its 72 + inset, which already ends above the pill: the same number as before.)
    const sb = Math.max(safe.bottom, 0), w = layout === 'tab' ? COL_SHARE * vp.w : vp.w - 2 * PHONE_EDGE;
    // (under the controls at the head the foot keeps only the screen's margin and the floating credit's row)
    const top = head || topEdge(vp, 8);
    const room = head ? vp.h - top - footReserve(vp) - CRED_ROW - CARD_GAP : Math.min(vp.h - top - 64 - sb, Math.round(barOf(vp).rect.y - PANEL_PILL_CLEAR - top));
    return { w: Math.round(w), maxH: room, top, room, foot: top + room };
  }
  const m = clampN(4 * pzh, 16, 56);
  let w = Math.min(1560, vp.w - 2 * Math.max(clampN(0.03 * vp.w, 16, 64), safe.left, safe.right));
  if (!isSideways(vp.w, vp.h)) {
    // a wide screen's reading widths (app-09 .pz-rw-*): the outline, the table, the quick check, a chart, a plane, in the teaching card's body size B
    const B = clampN(2.311 * pzh, 17, 28), at = (n: number, share: number) => Math.min(n * B, share * vp.w);
    // (the six ladders, `.pz-panel.fill`, keep the screen's width: every other panel is a reading width)
    if (visual !== 'ladders') w = visual === 'outline' ? at(50, 0.82) : visual === 'plane' || visual === 'ranked' ? at(48, 0.74) : at(54, 0.82);
    if (visual === 'check' || visual === 'check-take') w = checkSize(vp, visual === 'check-take')?.w ?? w;
  }
  const top = Math.max(m, safe.top), foot = Math.round(wideFoot(vp, Math.round(w), vp.h - Math.max(m, safe.bottom)));
  return { w: Math.round(w), maxH: Math.round(Math.min(vp.h - 2 * m, foot - top)), top: m, room: vp.h - 2 * m, foot };
}

/** How many widths a card may take on this screen: one. A phone on its side has the one side column (the title steps down, then the words page, instead of widening the card). */
export function stepsFor(_vp: Viewport, _pair: boolean): number { return 1; }

/** The width of every card on this screen (px): one width for both cards (a phone on its side: its side column). `step` is kept for callers; there is one width. */
export function widthOf(vp: Viewport, _pair = false, _step = 0): number {
  return Math.round(cardWidth(vp.w, vp.h, layoutOf(vp.w, vp.h)));
}

/** The top of a group of cards `total` px tall (the words, the gap and the data card, or one card) on a screen `H` tall: the group is centred top to bottom as ONE, so the room above it equals the room below
 *  (presenter-ladders.js, "the stacked pair shorter than the screen is centred top to bottom as one (equal room above and below, never closer than one margin to the top or the controls)":
 *  `max(0, min((H - stackH) / 2 - top0, foot - top0 - stackH))`). `top0` is the least room above, `foot` the lowest the group may reach (the screen's margin, or the pill's top when the column runs over it). A group too
 *  tall for that stays at `top0` (the caller lets it rise into the margin). Root of "the stack sits high with a big gap below" (Mohammad, 20 Nov): the planner used to start every wide pair at the top margin. */
export const pairTop = (H: number, total: number, top0: number, foot: number): number => top0 + Math.max(0, Math.min((H - total) / 2 - top0, foot - top0 - total));

/** Where the cards go. `active` is the wallet's showing card (iPhone: the other becomes the strip). `step` is the wallet's step on its side. */
/** `keyReach`: how far left of the pill the slide's widest lens key reaches on a wide screen (scene/labels/deck-link.ts keyReachAt), px. */
/** `keyOn`: the lens key's size where it stands on a sideways phone's pill (scene/labels/deck-link.ts keyOnPillAt), null for none. */
/** The Lecture notes' figure frame (ui/deck/figures/frame-child.ts, owner 13 Dec 2026): no card stands, and the figure's room is the whole box, so the camera frames the subject in all of it
 *  and the names keep off nothing but the box's edge. Set once, by that frame, before its talk opens; never on a page a person uses. */
let bareRoom = false;
export const setBareRoom = (on: boolean): void => { bareRoom = on; };
export const bareRoomOn = (): boolean => bareRoom;
/** The plan of the notes' figure frame: no card, no strip, the room the whole safe box, the pill's keep-out an empty box past the corner (the pill is not drawn there). */
export function barePlan(vp: Viewport): Plan {
  const { safe } = vp, free = { x: safe.left, y: safe.top, w: Math.max(0, vp.w - safe.left - safe.right), h: Math.max(0, vp.h - safe.top - safe.bottom) };
  return { device: deviceClass(vp.w, vp.h), layout: layoutOf(vp.w, vp.h), sideways: isSideways(vp.w, vp.h), cards: [], strip: null, shut: false, docked: false, tucked: null,
    scrolled: false, scrollDy: 0, free, overflow: [], maxH: { words: 0, data: 0 }, short: false, bar: barOf(vp), pillKey: { x: vp.w, y: vp.h, w: 0, h: 0 } };
}

export function planLayout(
  vp: Viewport, needs: Need[], active: Slot = 'words', step = 0, dock = false, aspect = FIGURE_ASPECT, keyReach = 0, keyOn: { w: number; h: number } | null = null,
): Plan {
  if (bareRoom) return barePlan(vp);
  const device = deviceClass(vp.w, vp.h);
  const layout = layoutOf(vp.w, vp.h);
  const sideways = isSideways(vp.w, vp.h);
  const { safe } = vp;
  const words = needs.find((n) => n.slot === 'words') ?? null;
  const data = needs.find((n) => n.slot === 'data') ?? null;
  const placed: Placed[] = [];
  let bar = barOf(vp);
  let strip: Strip | null = null, docked = false, tucked: Rect | null = null, short = false, scrolled = false, scrollDy = 0;
  const maxH: Record<Slot, number> = { words: 0, data: 0 };
  let bounds: Rect;
  const extra: Rect[] = [];
  let wide = false;

  const alone = words && !data ? centredKind(words.id) : null;
  if (alone) {
    // the outline, the quick check and a case: one card in the middle, as tall as its words need (never past its room), the figure framed whole behind the veil
    const c = centredBox(vp, alone, panelVisual(words!)), h = Math.min(words!.h, c.maxH);
    maxH.words = maxH.data = c.maxH;
    const x = sideways ? Math.round(sideBox(vp).left) : Math.round((vp.w - c.w) / 2), y = Math.round(c.top + (c.room - h) / 2);
    // (centred in its room, and never past its foot: above the pill where its column meets it)
    const y0 = alone === 'case' || sideways ? Math.round((vp.h - h) / 2) : y;
    placed.push({ id: words!.id, slot: 'words', rect: { x, y: Math.max(headClear(vp), Math.min(y0, c.foot - h)), w: c.w, h } });
    bounds = { x: safe.left, y: safe.top, w: vp.w - safe.left - safe.right, h: vp.h - safe.top - safe.bottom };
    if (sideways) bar = sideBar(vp);
    return { device, layout, sideways, cards: placed, strip: null, shut: false, docked: false, tucked: null, scrolled: false, scrollDy: 0,
      free: sideways ? glassOf(largestFreeRect(bounds, placed.map((q) => q.rect), GAP, aspect), withKey(bar.rect, vp, keyReach, keyOn)) : bounds,
      overflow: words!.h > c.maxH + 0.5 ? [words!.id] : [], maxH, short: false, bar, pillKey: withKey(bar.rect, vp, keyReach, keyOn) };
  } else if (sideways) {
    // One card column at the left (docs/approved/landscape-phone.md, Mohammad 23 Nov: "yes, good. let's do it"): the words centred top to bottom, the instrument under it and bleeding off the foot; the reader's swipe
    // up slides both up until the instrument is centred and the words bleed off the top (`scrolled`, `scrollDy`), a swipe down brings them back. Neither card is taller than leaves the other PEEK px showing.
    const b = sideBox(vp);
    maxH.words = maxH.data = b.maxH;
    if (words && data) {
      const wh = Math.min(words.h, b.maxH), dh = Math.min(data.h, b.maxH), c = columnOf(vp, wh, dh);
      scrolled = dock; scrollDy = c.scrollDy;
      placed.push({ id: words.id, slot: 'words', rect: { x: c.x, y: c.wordsY, w: c.w, h: wh } }, { id: data.id, slot: 'data', rect: { x: c.x, y: c.dataY, w: c.w, h: dh } });
    } else if (words || data) {
      // (a card with no neighbour: no peek to leave, so it stands as tall as the safe band allows, as a centred panel does)
      const only = (words ?? data)!, cap = loneCap(vp).room, h = Math.min(only.h, cap);
      maxH.words = maxH.data = cap;
      placed.push({ id: only.id, slot: only.slot, rect: { x: b.left, y: Math.round((vp.h - h) / 2), w: b.w, h } });
    }
    bar = sideBar(vp);
    bounds = { x: safe.left, y: safe.top, w: vp.w - safe.left - safe.right, h: vp.h - safe.top - safe.bottom };
    // (the pill stands over the figure's foot, glass on the picture: the figure keeps the screen's whole height beside the column)
  } else if (layout === 'stack' || layout === 'tab') {
    const w = widthOf(vp), x = layout === 'tab' ? Math.round((vp.w - w) / 2) : Math.max(8, safe.left);
    const foot = footReserve(vp);
    const dtop = safe.top + 8;
    const bottom = vp.h - foot;
    const room = vp.h - foot - 16;
    const wh = words?.h ?? 0, dh = data?.h ?? 0;
    // (with the words on top the controls stand in them, and the instrument card at the foot holds the credit's row: its caps carry it)
    const low = wordsOnTop(vp), pad = low ? credRow(vp) : 0, htop = low ? headFoot(vp) : dtop;
    const dmax = Math.round(0.42 * vp.h) + pad;
    let figGive = 0;
    const plan = phonePlan({ room, dtop, data: dh, dmax, lip: 0, regular: wh, mine: Math.round(0.62 * vp.h), grip: GRIP, figMin: FIG_MIN(vp.h), figFloor: figFloorOf(vp.h), gone: !data, hasData: !!data });
    // A phone never closes a card on its own (Plan 42, Mohammad 23 Nov: "a card is supposed to be up"). With both cards the column between the data card's top and the words card's foot
    // (the figure keeps its floor) is shared: the data card keeps what the words leave, never under 40% of the column; the words take the rest and page when they are taller.
    // `shut` and the strip stay for the wallet (an iPhone on its side) and the reader's own dock only.
    // (the column the two cards share: what is left of the screen once the figure has its floor)
    const col = bottom - htop - figFloorOf(vp.h) - 2 * CARD_GAP;
    if (words && data) {
      const dataFloor = Math.round(0.4 * (col - pad)) + pad;
      maxH.data = Math.round(Math.min(dmax, Math.max(col - wh, dataFloor)));
      // (a card that cannot go smaller keeps its content's height, whatever the 42% cap says, as long as the words keep their 40% of the column and page)
      if (data.hold) maxH.data = Math.max(maxH.data, Math.round(Math.min(dh, col - dataFloor)));
      // (a card that keeps its size is whole: the words keep their 40% of the column, and what the card still lacks comes off the figure's floor,
      //  never past FIG_GIVE of it: Mohammad, 12 Dec, "Figure gives up room". A held card, its fit spent with its words at the 12 px floor, is the same: his 12 Dec
      //  pick "any card already at 12 px", Variceal bleed 18's Baveno VIII path stood 351 px in a 325 px box at 440 x 736)
      if (data.keeps || data.hold) { figGive = Math.round(Math.min(Math.max(0, dh - maxH.data), FIG_GIVE * figFloorOf(vp.h))); maxH.data += figGive; }
      // (a card that keeps its size leaves the words what the column has after it: what the words still lack at full type comes off the same give, never past FIG_GIVE in all;
      //  Mohammad 16 Dec, text never shrinks, the slide is cut instead: a part's words with one sentence still stood 32 px over beside a trial card at 402 x 736)
      if (data.keeps) {
        const lack = Math.max(0, wh - (col - Math.min(dh, maxH.data) + figGive));
        figGive += Math.round(Math.min(lack, Math.max(0, FIG_GIVE * figFloorOf(vp.h) - figGive)));
      }
      maxH.words = Math.round(col - Math.min(dh, maxH.data) + figGive);
    } else {
      // (a card standing alone: the words never take the figure's floor, whatever their own height asks; phonePlan's cap follows the words' height when there is no data card)
      maxH.words = Math.round(Math.min(plan.cap, bottom - htop - figFloorOf(vp.h) - CARD_GAP - pad));
      maxH.data = dmax;
    }
    short = !!data && !!words && (data.want ?? 0) > maxH.data + 0.5;   // (the instrument was held short by this room: the title steps first, Plan 43)
    // the dock: the reader's choice (kept from slide to slide) puts the data card away to its edge at the top; the words stay where they are
    docked = dock && !!data && !!words;
    // Two cards never stand on each other, and the figure never gives up its floor (Stiffness 12 page 2, capture 572259fd: a words card of 645 px under a 240 px instrument on a 894 px phone;
    // Variceal bleed 14 and TIPS complete 4, capture 49141fb9: an instrument as tall as 547 px left the figure a speck). The figure's floor holds first: when the two cards together are taller
    // than the shared column, the instrument keeps what the words leave (never under 40% of the column, never over its own cap) and the words take the rest, which they report as an overflow,
    // so the card layer pages the words and zooms or holds the instrument instead of the planner taking the figure's room.
    let dh2 = dh, wh2 = wh;
    if (words && data && !docked && wh + dh > col) {
      dh2 = Math.round(Math.min(dh, maxH.data));
      wh2 = Math.round(Math.min(wh, col + figGive - dh2));
      maxH.data = Math.min(maxH.data, dh2); maxH.words = Math.min(maxH.words, wh2);
    }
    // The words' own last step (their fit is at its 12 px floor and they still stand taller than what the instrument leaves them: capture 3c89c597, an iPhone at 440 x 736, Ascites 21 and
    // Carvedilol 5: the card stood 9 to 10 px short and the pill covered the last line): the words keep their height and the figure gives up that much of its floor, never more than WORDS_SPARE.
    // (`hold` on the words need is set by the card layer once the fit has been made and the card was measured at it; a card that fits is never touched.)
    if (words && data && words.hold && wh > wh2 && wh + dh > col) {
      // (what is left of the figure's give once the instrument has taken its share: NCPH 11 and Pregnancy 5 at 440 x 736,
      //  the words 6.5 and 4 px short of their room, the 24 px not enough)
      const spare = Math.min(wh - wh2, Math.max(WORDS_SPARE, Math.round(FIG_GIVE * figFloorOf(vp.h)) - figGive));
      wh2 += spare; maxH.words += spare;
    }
    // A card standing alone is held to its room as well (review 3 Dec P-02: a lone table 1200 px tall ran to y 1270 on a 956 px phone and left the figure a 4 px strip; a lone words card's
    // title stood above the screen). The plan reports it in `overflow` from its measured height, as for a pair.
    if (!(words && data)) { dh2 = Math.round(Math.min(dh, maxH.data)); wh2 = Math.round(Math.min(wh, maxH.words)); }
    const dataY = (h: number) => (low ? Math.round(bottom - h) : dtop);
    if (data && !docked) placed.push({ id: data.id, slot: 'data', rect: { x, y: dataY(dh2), w, h: dh2 } });
    // (a closed data card: its GRIP px edge, at the top, or at the screen's foot under the pill; it stays up beyond it)
    if (data && docked) { strip = { id: data.id, slot: 'data', rect: { x, y: low ? vp.h - GRIP : dtop, w, h: GRIP } }; tucked = { x, y: dataY(dh), w, h: dh }; }
    if (words) placed.push({ id: words.id, slot: 'words', rect: { x, y: low ? htop : Math.round(bottom - wh2), w, h: wh2 } });
    // (with no card at the foot the credit floats there: a name placed on its row is hidden with its arrow, Circulation 6's central vein, 22 Dec)
    bounds = { x: safe.left, y: talkTop(vp), w: vp.w - safe.left - safe.right, h: (low && !data ? credTop(vp) : bottom) - talkTop(vp) };
    // (where the card that holds the pill is not up, the pill stands on the figure: the camera's room keeps off it, review 3 Dec P-15)
    if (!words) extra.push(bar.rect);
  } else {
    // Mac, iPad on its side: words top left, the data card under it at the same width.
    const cm = margin(vp.w, vp.h, layout);
    const w = widthOf(vp);
    const x = wideEdge(safe.left);   // (the one left edge of a wide screen, free play's too: card-rules.ts WIDE_EDGE; the top, foot and pair gap keep the margin)
    const top0 = Math.max(cm, safe.top + 8);
    const limit = vp.h - Math.max(cm, safe.bottom);
    const gap = pairGap(vp.w, vp.h, layout);
    const wh = words?.h ?? 0, dh = data?.h ?? 0;
    const overBar = x + w > bar.rect.x - 12;   // the column reaches the pill: the pair ends above it
    const foot = overBar ? bar.rect.y - 8 : limit;
    const total = wh + dh + (words && data ? gap : 0);
    // a pair a little too tall rises into the top margin (never nearer than 4 px) when that makes it fit; a pair the rise cannot fit keeps its margin and the plan reports the overflow
    // (its words are cut into more slides), so the stack stays centred (review 3 Dec P-16: every pair that overflowed by any amount was pinned 4 px from the top, 37 px over the foot)
    const over = top0 + total - foot, riseMax = top0 - topEdge(vp, 4), rise = over > 0 && over <= riseMax ? over : 0;
    const y0 = rise > 0 ? top0 - rise : pairTop(vp.h, total, top0, foot);
    // The room a card has is what the pair could take standing at its highest (the top margin, or where it rose to), NOT where it stands now: the pair is centred by its own height, so
    // a cap measured from the centred top shrank with the data card (a chart that had drawn its small map left less room, which kept it the small map: the algorithm cards showed the iPhone
    // map on a Mac, 21 Nov). the cap is `foot - top0 - the other card`, whatever the pair's height.
    const capTop = rise > 0 ? y0 : top0;
    maxH.words = Math.round(foot - capTop - (data ? gap + dh : 0));
    maxH.data = Math.round(foot - capTop - (words ? gap + wh : 0));
    // (a data card that cannot go smaller keeps its content's height while the words keep 40% of the room, and page)
    if (data?.hold && words) maxH.data = Math.max(maxH.data, Math.round(Math.min(dh, 0.6 * (foot - capTop - gap))));
    // the instrument was held short by this room: what the card would stand at with it at its wanted height is more than the card may be (Plan 43)
    short = !!data && (data.want ?? 0) > maxH.data + 0.5;
    // The pair is never drawn past the screen (the stacked branch's rule, for a wide screen): a card taller than the room it has stands at that room, and
    // the plan says so in `overflow` (which reads the measured
    // height, not the drawn one), so the layer pages it, steps it or fits it. The instrument keeps what the words leave (never under 40% of the room), the words take the rest.
    const both = !!words && !!data, pairGap0 = both ? gap : 0, avail = foot - capTop - pairGap0;
    const dh2 = both && wh + dh > avail ? Math.round(Math.min(dh, Math.max(avail - wh, (data?.hold ? 0.6 : 0.4) * avail))) : both ? dh : Math.min(dh, avail);
    const wh2 = both ? (wh + dh2 > avail ? Math.round(Math.max(avail - dh2, 0)) : wh) : Math.min(wh, avail);
    const total2 = wh2 + dh2 + pairGap0;
    const y1 = total2 < total ? Math.max(capTop, Math.min(pairTop(vp.h, total2, top0, foot), foot - total2)) : y0;
    if (words) placed.push({ id: words.id, slot: 'words', rect: { x, y: Math.round(y1), w, h: wh2 } });
    if (data) placed.push({ id: data.id, slot: 'data', rect: { x, y: Math.round(y1 + wh2 + (words ? gap : 0)), w, h: dh2 } });
    bounds = { x: safe.left, y: talkTop(vp), w: vp.w - safe.left - safe.right, h: vp.h - talkTop(vp) };
    // THE FIGURE FILLS THE ROOM RIGHT OF THE CARDS (Mohammad, 4 Dec, "Figure fills the free room"; a 1913 x 1019 Mac, Variceal bleed 3): the pill and its lens key stand in that room's
    // lower right corner, and as a blocker they cut the room to one of two rectangles, the column left of the pill (taken by every subject taller than about 1.4 wide) or the band above it, so
    // the subject was centred 300 px left of the room's middle and the right 600 px stood empty. The room is the whole of it now; the pill and key are glass on it, as on a phone on its side,
    // which every labelled station keeps off; the subject stays centred at full size and may pass behind it (his pick 4 Dec: "Centred, full size, behind glass"; glassWide).
    wide = true;
  }

  const blockers = placed.map((p) => p.rect).concat(strip ? [strip.rect] : [], extra);
  // (a card's own height, not the room it stands in: a pair's two cards stand the room's whole height whatever their words need)
  const need = (p: Placed) => needs.find((n) => n.slot === p.slot)?.h ?? p.rect.h;
  const overflow = placed.filter((p) => need(p) > maxH[p.slot] + 0.5).map((p) => p.id);
  return { device, layout, sideways, cards: placed, strip, shut: false, docked, tucked, scrolled, scrollDy,
    free: sideways
      ? glassOf(largestFreeRect(bounds, blockers, GAP, aspect), withKey(bar.rect, vp, keyReach, keyOn))
      : wide ? glassWide(largestFreeRect(bounds, blockers, GAP, aspect), withKey(bar.rect, vp, keyReach, keyOn))
        : largestFreeRect(bounds, blockers, layout === 'stack' || layout === 'tab' ? 4 : GAP, aspect),
    overflow, maxH, short, bar, pillKey: withKey(bar.rect, vp, keyReach, keyOn) };
}

/** How far above the pill and its key a labelled station stands at least, and how far either side of them the glass reaches, px (the approved mock's numbers). */
export const GLASS_AIR = { above: 16, side: 40 } as const;
/** A sideways phone's room with its glass (Mohammad, 4 Dec, mock D "Nudge up", /mnt/project-files/mocks/2026-12-04-sideways-glass/; camera/room.ts glassRoom): the pill and the lens key
 *  on it (`pillKey`) stand over the figure's foot, glass on the picture (docs/approved/landscape-phone.md: the figure keeps the screen's whole height beside the column), so the room stays whole
 *  and the camera pans the picture up only as far as a labelled station under them needs. */
function glassOf(free: Rect, pk: Rect): Rect & { glass: { x0: number; x1: number; y0: number } } {
  return { ...free, glass: { x0: pk.x - GLASS_AIR.side, x1: pk.x + pk.w + GLASS_AIR.side, y0: pk.y - GLASS_AIR.above } };
}
/** A wide screen's room (a Mac, an iPad on its side) with its glass: the pill and the lens key beside it with the phone's air (GLASS_AIR). The subject stands centred at full size and its
 *  unnamed parts may pass behind the frosted pill; a labelled station never does (camera/room.ts glassRoom, the phone's nudge). Mohammad, 4 Dec: "Centred, full size, behind glass". */
function glassWide(free: Rect, pk: Rect): Rect & { glass: { x0: number; x1: number; y0: number } } {
  return glassOf(free, pk);
}
/** The pill with the lens key's reach to its left (a wide screen), or the key standing on it (a sideways phone);
 *  on a phone or an upright iPad the key stands in the words card and the pill alone is the box. */
function withKey(r: Rect, vp: Viewport, reach: number, on: { w: number; h: number } | null = null): Rect {
  const l = layoutOf(vp.w, vp.h);
  // (a sideways phone: the key stands on the pill, right-aligned, joined to its top (key-dock.ts dockKey); the pill and it are one box, L-03)
  if (isSideways(vp.w, vp.h)) return on && on.w > 0 && on.h > 0 ? { x: Math.min(r.x, r.x + r.w - on.w), y: r.y - on.h, w: Math.max(r.w, on.w), h: r.h + on.h } : r;
  if (reach <= 0 || l === 'stack' || l === 'tab') return r;
  return { x: r.x - reach, y: r.y, w: r.w + reach, h: r.h };
}

/** The width over height of the figure's box (the whole body plate is taller than wide): a free rectangle is judged by the tallest figure it holds. */
export const FIGURE_ASPECT = 0.62;
/** The lobule's own bounds, width over height (the corners and the tract glow reach 1.12 R either side and 0.98 R up and down;
 *  scene/lobule/shots.ts FIT_BOUNDS, pinned by tests/lobule-fills-free-room.test.ts). */
export const LOBULE_ASPECT = 1.12 / 0.98;
/** The sinusoid's stretch, width over height, lying across a landscape stage (shots.ts sinusoidShot: 3.4 along by 1.9 across);
 *  a portrait stage turns it a quarter, so it is the inverse. */
export const SINUSOID_ASPECT = 3.4 / 1.9;
/** The aspect of the figure a view frames, for the free room's choice.
 *  Root cause of the lobule filling half its room (Mohammad, 27 Nov, "fit the lobule to the free space"): every view was given the room that holds the tallest
 *  BODY figure (0.62), so beside the cards a narrow tall column won over the wider room above the dock, and the lobule
 *  (wider than tall) was fitted to its width alone, about half its height. */
export function figureAspect(view: string | undefined, vp: Pick<Viewport, 'w' | 'h'>, shot?: SubjectShot): number {
  if (view === 'lobule') return LOBULE_ASPECT;
  if (view === 'sinusoid') return vp.w < vp.h * 0.95 ? 1 / SINUSOID_ASPECT : SINUSOID_ASPECT;
  // a body slide's room is chosen for the shape of what it frames (its shot's half extents, the ones the camera fits), not the whole plate's: judged by the plate's 0.62, a wide
  // subject (the liver, the varices) took the tall column beside the card and was drawn up to 1.57 times smaller than the room could hold it (camera audit D2, 3 Dec)
  if (shot && (view === undefined || view === 'body')) {
    // (the room is not chosen yet: a phone's, either way up, is narrow, F-07)
    const half = halfFor(shot, Math.min(vp.w, vp.h) < NARROW_STAGE ? 0 : Infinity);
    if (half[0] > 0 && half[1] > 0) return Math.min(SUBJECT_ASPECT_MAX, Math.max(SUBJECT_ASPECT_MIN, half[0] / half[1]));
  }
  return FIGURE_ASPECT;
}
/** The part of a shot the room is chosen for: its half extents (and the narrower ones a phone upright fits). */
export type SubjectShot = { half: readonly [number, number] | [number, number]; halfNarrow?: readonly [number, number] | [number, number] };
/** A subject's shape is held between these when the room is chosen (a vein along its length is still judged with some height). */
export const SUBJECT_ASPECT_MIN = 0.3, SUBJECT_ASPECT_MAX = 3;

/** The free rectangle inside `bounds` that touches no blocker (each grown by `gap`) and holds the tallest figure of `aspect` (width over height); a wide
 *  sliver under a card holds less than the column between two cards. Few blockers, so every grid rectangle is tried. */
export function largestFreeRect(bounds: Rect, blockers: Rect[], gap = 0, aspect = FIGURE_ASPECT): Rect {
  const bx1 = bounds.x + bounds.w, by1 = bounds.y + bounds.h;
  const grown = blockers.map((r) => ({ x0: r.x - gap, y0: r.y - gap, x1: r.x + r.w + gap, y1: r.y + r.h + gap }));
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const xs = [...new Set([bounds.x, bx1, ...grown.flatMap((g) => [g.x0, g.x1])].map((v) => clamp(v, bounds.x, bx1)))].sort((a, b) => a - b);
  const ys = [...new Set([bounds.y, by1, ...grown.flatMap((g) => [g.y0, g.y1])].map((v) => clamp(v, bounds.y, by1)))].sort((a, b) => a - b);
  let best: Rect = { x: bounds.x, y: bounds.y, w: 0, h: 0 }, score = -1, area = -1;
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) for (let k = 0; k < ys.length; k++) for (let l = k + 1; l < ys.length; l++) {
    const x0 = xs[i], x1 = xs[j], y0 = ys[k], y1 = ys[l];
    if (grown.some((g) => g.x0 < x1 && g.x1 > x0 && g.y0 < y1 && g.y1 > y0)) continue;
    const w = x1 - x0, h = y1 - y0, a = w * h, sc = Math.min(h, w / aspect);
    if (sc > score + 0.5 || (Math.abs(sc - score) <= 0.5 && a > area)) { score = sc; area = a; best = { x: x0, y: y0, w, h }; }
  }
  return best;
}

/** Where a note (the toast, the figure's note, the error note: shell.css) stands in a talk: on the foot of the figure's free room, centred on it and no wider than it, so it never covers a card
 *  or the pill (4 Dec UI review, L-04: in a talk the notes stood at free play's dock height, --bot-occ, over the cards). `foot` is measured from the bottom safe area up, as --bot-occ is. */
export function noteRoom(plan: Pick<Plan, 'free' | 'pillKey'>, vp: Viewport): { foot: number; cx: number; cy: number; w: number } {
  const f = plan.free, cx = Math.round(f.x + f.w / 2), w = Math.max(0, Math.round(f.w - 24)), half = Math.min(440, w) / 2, k = plan.pillKey;
  // (a pill on the figure, a sideways phone's, under the note's band: the note stands over it)
  const overPill = k && k.x < cx + half && k.x + k.w > cx - half ? k.y : Infinity;
  return { foot: Math.max(0, Math.round(vp.h - vp.safe.bottom - Math.min(f.y + f.h, overPill))), cx, cy: Math.round(f.y + f.h / 2), w };
}
