// Where a slide's lens key stands: beside the slide pill, joined to it as one island, on every screen (Mohammad, 2 Dec 2026, option B of the lens key study;
// docs/approved/lens-key.md). One rule, no ladder:
//   - Mac, iPad on its side, iPad upright and iPhone upright: the key's right edge is the pill's left edge, its top and height the pill's; the two share one glass.
//   - "Teaching card on top": bare on the figure, lower left (22 Dec).
//   - iPhone on its side: on top of the pill, right-aligned with it and joined to its top edge (the room beside the pill is the card column's).
// The key's form is the screen's, never what happens to fit (key.ts keyForm): one line on a wide screen, two short lines on a phone, an upright iPad and a
// sideways phone. It never gives up its unit or its name, so the reading labels' unit never depends on where the key landed (unit-rule.ts).
// Root cause this replaces (lens key study, 2 Dec): a ladder of nine outcomes (card foot, beside the pill, above the card over the figure, over the pill) that
// measured four hidden twins of the key and let it shed its unit and name to fit, so key and labels changed. Pure: node judges it.
import type { Viewport } from '../../shared/layout/device.ts';
import { clock } from '../../clock/frame.ts';
// lint-ok scene-imports-ui: the planner's pure screen geometry, as barOf
import { barOf, wordsOnTop, cardColumn, sideBox, CARD_GAP, credTop, PILL_CORNER, PHONE_CELL, phoneCell, phonePillW } from '../../ui/layout/plan.ts';
import { clamp, isSideways, layoutOf, pzh } from '../../shared/layout/card-rules.ts';
import { LABEL_NAMES } from './names.ts';
import type { Box } from './geometry.ts';
import type { KeyModel } from './key.ts';
import { interWidth } from './inter-width.ts';
/** A width as the key draws it: Inter, with the tabular digits the label layer sets (labels.css; UI review 4 Dec, B-16). */
const keyW = (t: string, px: number, weight: 400 | 600 = 400): number => interWidth(t, px, weight, true);
import { D_SMALL } from '../../shared/motion.ts';
import { rolePx } from '../../shared/type-roles.ts';

export type KeyForm = 'line' | 'stack';

export interface Dock {
  box: Box;
  /** The key's form on this screen (key.ts keyForm): drawn before it is measured, so the place never feeds back into the size. */
  form: KeyForm;
  /** The shortest it stands: the pill's height where it stands beside the pill, so the two read as one island. */
  minH: number;
  /** 'beside-pill': left of the pill, sharing its row; 'on-pill': on top of it (a phone on its side); 'on-figure': bare on the figure (words on top). */
  at: 'beside-pill' | 'on-pill' | 'on-figure';
  /** The widest it stands where the pill stands in the words card (a phone, an upright iPad): from the card's inner edge to the pill; null elsewhere. */
  room: number | null;
}

const K = LABEL_NAMES.LABEL_STYLE.KEY;
// (the phone pill's cells and width live with the planner, one source: plan.ts phoneCell, phonePillW)
export { PHONE_CELL, phoneCell, phonePillW };
/** The pill's icons, px: 20, the bar icons' size (his pick, 4 Dec, K-20: the 38 to 40 px cells of his iPhones hold it), or 14 where the cells are under 36 px (a small phone). */
export const phoneIcon = (vp: Pick<Viewport, 'w' | 'h'>): number => (phoneCell(vp) < 36 ? 14 : 20);
/** --t-lab (tokens.css), from the one role table (type-roles.ts). */
export const tLab = (vp: Pick<Viewport, 'w' | 'h'>): number => rolePx('lab', Math.min(vp.w, vp.h));

/** The key's form on a screen: two short lines where it shares a phone's or an upright iPad's row, or stands on a sideways phone's pill; one line elsewhere. */
export function keyFormOf(vp: Pick<Viewport, 'w' | 'h'>): KeyForm {
  const l = layoutOf(vp.w, vp.h);
  return l === 'stack' || l === 'tab' || isSideways(vp.w, vp.h) ? 'stack' : 'line';
}

/** The pill's own type (app-05-presenter-cards.css `.pz-bar.pzb-pill .pzb-n`: clamp(14px, 1.6 pzh, 17px), weight 600): the key in the pill speaks at the pill's size,
 *  so its name and the slide count share one type and one baseline (Mohammad, 2 Dec: the key "looks out of place"; it was 12 px against the count's 14.4 on a Mac). */
export const PILL_TYPE = { min: 14, perPzh: 1.6, max: 17 } as const;
/** The key's type size, px: the pill's on one line; the 12 px floor in the two-line form, where two lines share the pill's 44 px. The same for a scale and for swatches. */
export function keyFontPx(vp: Viewport, _gradient = false): number {
  return keyFormOf(vp) === 'stack' ? K.CAP.floor : clamp(PILL_TYPE.perPzh * pzh(vp.w, vp.h), PILL_TYPE.min, PILL_TYPE.max);
}

/** The key's padding in the pill: t and b in em, l and r in px. Option B (Mohammad, 3 Dec): 14 px on each side of the 1 px rule between the key and the buttons, and 14 from the key's own left end,
 *  on a wide screen; the two-line form keeps 10 on its left, the room the phone's cells were sized for (Velocity in two lines beside a 393 and a 402 pt phone's pill, docs/approved/slide-pill.md). */
export const KEY_PAD = { line: { t: 0, l: 14, r: 14, b: 0 }, stack: { t: 0.2, l: 10, r: 14, b: 0.2 } } as const;
const padOf = (vp: Pick<Viewport, 'w' | 'h'>) => KEY_PAD[keyFormOf(vp)];
/** The key's side padding, both sides together, px. */
export const keyPadX = (vp: Pick<Viewport, 'w' | 'h'>): number => padOf(vp).l + padOf(vp).r;

/** What the first and last numbers of the one-line key's bar reach past its ends, em: each number is centred on its place (labels.css `.lb-ruled`). */
export function ruledEnds(m: Pick<KeyWords, 'scale'>): [number, number] {
  const n = m.scale?.nums ?? [], over = (t: string | undefined) => (t ? (keyW(t, 100) / 200) * K.RULED.num : 0);
  return [over(n[0]?.text), over(n.at(-1)?.text)];
}

/** The custom properties the key element carries (its type, padding and scale sizes). */
export function keyVars(vp: Viewport, gradient: boolean, more = 0): Record<string, string> {
  const p = padOf(vp), em = (n: number) => `${n}em`;
  return {
    '--lb-key-fs': `${Math.round(keyFontPx(vp, gradient) * 100) / 100}px`, '--lb-key-line': String(K.TYPE.line), '--lb-key-weight': String(K.TYPE.weight),
    '--lb-key-gap': em(K.TYPE.gap), '--lb-key-pad': `${em(p.t)} ${p.r}px ${em(p.b)} ${p.l}px`,
    '--lb-key-bar-w': em(gradient ? K.GRAD.barW : K.BAR.w), '--lb-key-bar-h': em(gradient ? K.GRAD.barH : K.BAR.h),
    '--lb-key-ruled-w': em(K.RULED.w), '--lb-key-num': em(K.RULED.num),
    '--lb-key-sw-w': em(K.SWATCH.w), '--lb-key-sw-h': em(K.SWATCH.h), '--lb-key-sw-r': em(K.SWATCH.radius),
    // (the widest it stands beside a pill in the words card, from its first frame: its size never waits on its place; `more`, a recording's Stop, narrows it)
    '--lb-key-room': ((r) => (r == null ? 'none' : `${r}px`))(keyWidthLimit(vp, more)),
  };
}

/** The slide pill as it is drawn: the planner's place (plan.ts barOf), an iPhone's at its drawn width from its right corner, and `more` px wider to the left while a
 *  recording's Stop stands in it (PresenterBar). */
export function pillBox(vp: Viewport, more = 0): Box {
  const r = barOf(vp).rect, l = layoutOf(vp.w, vp.h);
  // (a phone upright is anchored by its right edge, a phone on its side by its left: both drawn at phonePillW)
  if (isSideways(vp.w, vp.h)) return { x0: r.x - more, y0: r.y, x1: r.x + phonePillW(vp), y1: r.y + r.h };
  const x1 = r.x + r.w, w = l === 'stack' ? phonePillW(vp) : r.w;
  return { x0: x1 - w - more, y0: r.y, x1, y1: r.y + r.h };
}

/** The pill's own box as PresenterBar draws it (one source with pillBox): an iPhone's by its width, a wide screen's and an iPad's by the planner's, `more` px wider to the left. */
export function pillWidth(vp: Viewport, more = 0): number {
  const b = pillBox(vp, more);
  return b.x1 - b.x0;
}

/** Where the key is fixed: its right edge on the pill's left edge (above the pill's right edge on a sideways phone) and its bottom on the pill's foot (the pill's top, on a sideways phone). The key is
 *  drawn from this corner and grows left and up from it (labels.css, LabelLayer paint), so whatever it measures at, and whichever lens it changes to, its edge is the pill's and it never hangs
 *  over a button (Mohammad, 2 Dec, an iPhone's lens change: "Pressure drop mmHg" ran over Back; the key's left edge was a glide from the last lens's
 *  box). Independent of the key's size by construction. */
export function keyCorner(box: Box): { x: number; y: number } {
  return { x: box.x1, y: box.y1 };
}
/** The key's transform: its bottom right corner on the corner above, whatever size it is. */
export function keyTransform(box: Box, at?: Dock['at']): string {
  const px = (n: number) => Math.round(n * 100) / 100;
  // (on the figure it is held by its lower left corner and grows right)
  if (at === 'on-figure') return `translate3d(${px(box.x0)}px,${px(box.y1)}px,0) translate(0,-100%)`;
  const c = keyCorner(box);
  return `translate3d(${px(c.x)}px,${px(c.y)}px,0) translate(-100%,-100%)`;
}
/** The key's wrap, as far as placing it goes (LabelLayer's record). */
export interface KeyWrap {
  root: {
    style: { transform: string; getPropertyValue(n: string): string; setProperty(n: string, v: string): void };
    getAttribute(n: string): string | null; setAttribute(n: string, v: string): void;
  };
  tx: string;
}
/** Puts the wrap where its dock says: corner, least height (the pill's), join. A leaving key has no dock: it keeps all three and fades where it stands. */
export function placeKey(r: KeyWrap, dock: Dock | null | undefined): void {
  if (!dock) return;
  const el = r.root, tx = keyTransform(dock.box, dock.at), minh = `${dock.minH}px`;
  // (it glides with the card under it once it has stood somewhere; its first place is put, labels.css data-glide)
  if (r.tx && dock.at === 'on-figure' && el.getAttribute('data-glide') !== '') el.setAttribute('data-glide', '');
  if (tx !== r.tx) { el.style.transform = tx; r.tx = tx; }
  if (el.style.getPropertyValue('--lb-key-minh') !== minh) el.style.setProperty('--lb-key-minh', minh);
  if ((el.getAttribute('data-at') ?? '') !== dock.at) el.setAttribute('data-at', dock.at);
}

export interface DockIn {
  vp: Viewport;
  /** The key's size as drawn (its element reports it; its form is the screen's, so this never depends on the place). */
  size: { w: number; h: number };
  /** How much wider the pill stands to the left now (a recording's Stop), px. */
  more?: number;
  /** Words on top: the lowest the figure's room reaches now (keyFoot), px. */
  foot?: number;
}

/** The widest the key stands where the pill stands in the words card (a phone, an upright iPad): from the card's inner edge (its left edge and the pill's own inset) to the
 *  pill, px. Null where the key has the screen's room (a wide screen, a phone on its side, where it stands on the pill). Pure: the screen's, never the key's. */
export function keyRoom(vp: Viewport, more = 0): number | null {
  const l = layoutOf(vp.w, vp.h);
  if ((l !== 'stack' && l !== 'tab') || isSideways(vp.w, vp.h)) return null;
  // (words on top: the key stands on the figure, the cards' column wide at most)
  return Math.max(0, wordsOnTop(vp) ? cardColumn(vp).w - 2 * CARD_GAP : cardColumn(vp).w - pillWidth(vp, more) - 2 * PILL_CORNER);
}

/** The widest the key stands, px: where the pill stands in the words card, the room from the card's inner edge to the pill (keyRoom); on a phone on its side, the figure's column,
 *  from the pill's right edge back to the column's left (the key stands on the pill and never over the card column, the 28 Nov SE's 568 px: Origin's
 *  five swatches wrap in two rows). Null on a wide screen. */
export function keyWidthLimit(vp: Viewport, more = 0): number | null {
  if (!isSideways(vp.w, vp.h)) return keyRoom(vp, more);
  return Math.max(0, pillBox(vp, more).x1 - sideBox(vp).figL);
}

/** Words on top: how low the key may stand, px: over the instrument card (its top, or the figure's room while it glides), and over the floating credit's row where no card is up. */
export function keyFoot(vp: Viewport, top: number | null): number {
  const low = credTop(vp);
  return Math.min(top ?? low, low);
}

export function dockKey(i: DockIn): Dock {
  const { vp, size } = i, pill = pillBox(vp, i.more ?? 0), form = keyFormOf(vp), ph = pill.y1 - pill.y0;
  if (wordsOnTop(vp)) {
    // (its words, not its padding, stand CARD_GAP in from the cards' left edge)
    const x0 = cardColumn(vp).left + CARD_GAP - padOf(vp).l, y1 = (i.foot ?? keyFoot(vp, null)) - CARD_GAP;
    return { box: { x0, y0: y1 - size.h, x1: x0 + size.w, y1 }, form, minH: 0, at: 'on-figure', room: keyRoom(vp) };
  }
  if (isSideways(vp.w, vp.h)) {
    // (on its side the room left of the pill belongs to the card column: the key stands on the pill, right-aligned, joined to its top edge)
    return { box: { x0: pill.x1 - size.w, y0: pill.y0 - size.h, x1: pill.x1, y1: pill.y0 }, form, minH: 0, at: 'on-pill', room: null };
  }
  const h = Math.max(size.h, ph);
  return { box: { x0: pill.x0 - size.w, y0: pill.y1 - h, x1: pill.x0, y1: pill.y1 }, form, minH: ph, at: 'beside-pill', room: keyRoom(vp, i.more ?? 0) };
}

/** What the key says, as far as its size goes (key.ts KeyModel). */
export type KeyWords = Pick<KeyModel, 'name' | 'unit' | 'scale' | 'swatches'>;
/** A width a little wider than the type table gives, so a line the browser would just fit is counted as two: the reserve errs tall, never short. */
const FIT_SLACK = 4;
/** The space between words at a weight, in em (Inter's). */
const SPACE = { 400: 0.281, 600: 0.252 } as const;
const STACK_GAP = 0.2, UNIT_GAP = 0.12, ROW_GAP = 0.4, SW_GAP = 0.55;

/** Packs words into lines no wider than `room` (greedy, as the browser does) and gives each line's width. */
function packW(atoms: number[], gap: number, room: number): number[] {
  const out: number[] = [];
  for (const w of atoms) {
    const at = out.length ? out[out.length - 1]! : -1;
    if (at < 0 || at + gap + w > room) out.push(w); else out[out.length - 1] = at + gap + w;
  }
  return out;
}

/**
 * How a key with swatches stands in its two-line form (Mohammad, 3 Dec: the System key beside his Pro Max's pill "looks not good", spacing issues: the swatches wrapped
 * as they fell, Shunt alone on a third row, and the key took its whole room with an empty band before the rule). The swatches stand in a grid of even columns, as many as
 * the room takes, and the key is as wide as what it shows:
 *   - 'top': the name on its own line over the grid (one row of swatches where they fit: an upright iPad);
 *   - 'cell': the name is the grid's first cell, the swatches fill the rest in reading order, where that takes fewer lines than 'top' (System on every iPhone: two rows of two,
 *     "System, Portal / Systemic, Shunt", so the key stands inside the pill's height instead of three lines over it).
 * `cols` is the grid's columns, `rows` its rows, `w` its width, px. Pure, from Inter's own widths.
 */
export interface SwatchGrid { at: 'top' | 'cell'; cols: number; rows: number; w: number }
export function swatchGrid(m: KeyWords, vp: Viewport, named: boolean, room: number | null): SwatchGrid | null {
  if (!m.swatches || keyFormOf(vp) !== 'stack') return null;
  const px = keyFontPx(vp, false), em = (n: number) => n * px;
  const sw = m.swatches.map((s) => em(K.SWATCH.w) + em(0.35) + keyW(s.short ?? s.label, px));
  const name = named ? keyW(m.name, px, 600) : 0, inner = room == null ? Infinity : room - keyPadX(vp) - 2 - FIT_SLACK;
  // (the widest grid of these cells that fits: columns as wide as their widest cell)
  const fit = (cells: number[]): { cols: number; w: number } => {
    for (let c = cells.length; c >= 1; c--) {
      const colW = Array.from({ length: c }, (_, i) => Math.max(...cells.filter((_, j) => j % c === i)));
      const w = colW.reduce((a, b) => a + b, 0) + (c - 1) * em(SW_GAP);
      if (w <= inner || c === 1) return { cols: c, w };
    }
    return { cols: 1, w: Math.max(...cells) };
  };
  const top = fit(sw), topRows = Math.ceil(sw.length / top.cols), topLines = (named ? 1 : 0) + topRows;
  if (named) {
    const cell = fit([name, ...sw]), cellRows = Math.ceil((sw.length + 1) / cell.cols);
    // (only where the name over the grid would take three lines or more: two short lines is the form, never one long one)
    if (topLines > 2 && cellRows >= 2 && cellRows < topLines) return { at: 'cell', cols: cell.cols, rows: cellRows, w: cell.w };
  }
  return { at: 'top', cols: top.cols, rows: topRows, w: Math.max(top.w, name) };
}

/** Whether the unit stands on a line of its own under the name in the two-line form (the head is wider than its room: Congestion's "mmHg above healthy" on a phone). */
export function unitOwnLine(m: KeyWords, vp: Viewport, named: boolean, room: number | null): boolean {
  if (!named || !m.unit || room == null || keyFormOf(vp) !== 'stack') return false;
  const px = keyFontPx(vp, !!m.scale), inner = room - keyPadX(vp) - 2 - FIT_SLACK;
  return keyW(m.name, px, 600) + px * SPACE[600] + keyW(m.unit, px) + px * UNIT_GAP > inner;
}

/** The head's lines and its widest line, px, in the two-line form. */
function headOf(m: KeyWords, vp: Viewport, named: boolean, room: number): { lines: number; w: number } {
  const px = keyFontPx(vp, !!m.scale), em = (n: number) => n * px, inner = room - keyPadX(vp) - 2 - FIT_SLACK;
  if (!named && !m.unit) return { lines: 0, w: 0 };
  const unitW = m.unit ? keyW(m.unit, px) + em(UNIT_GAP) : 0;
  if (unitOwnLine(m, vp, named, room)) {
    const nameL = packW(m.name.split(' ').map((w) => keyW(w, px, 600)), em(SPACE[600]), inner);
    return { lines: nameL.length + 1, w: Math.max(...nameL, unitW) };
  }
  const head = [...(named ? m.name.split(' ').map((w) => keyW(w, px, 600)) : []), ...(m.unit ? [unitW] : [])];
  const l = packW(head, em(SPACE[600]), inner);
  return { lines: l.length, w: Math.max(...l) };
}

/**
 * The lines the key takes in its two-line form in a room (key-dock.ts keyRoom): its name and unit, then its scale or its swatches. Where the room is narrower than a row, the
 * row wraps (the unit under the name, the swatches in a grid, the scale's bar shorter) and the key grows taller; it never gives up a word (lens key study, 2 Dec: a key that
 * shed its unit to fit took the labels' unit with it). `named`: the key says the lens's name (key.ts keyNameShown). Pure, from Inter's own widths (inter-width.ts).
 */
export function keyLines(m: KeyWords, vp: Viewport, named: boolean, room: number): number {
  const g = swatchGrid(m, vp, named, room);
  if (g) return g.at === 'cell' ? g.rows : (named ? 1 : 0) + g.rows;
  const head = headOf(m, vp, named, room).lines;
  return head + (m.scale ? scaleRows(m, vp, room) : 0);
}

/** How many lines the scale takes in the two-line form: 1 where its words and a 2 em bar fit one row; 2 where they do not (an iPhone SE, 375 px: Velocity's Slow, Normal and Fast
 *  need 136 px of a 120 px row): the bar takes the row's width and the words stand under it, at its two ends and its middle; 3 where even that row is too wide (a 320 px SE, 91 px of
 *  row): the middle word stands on a line of its own under the ends. The words never shrink and are never given up (labels.css `data-under`). */
export function scaleRows(m: KeyWords, vp: Viewport, room: number | null): 1 | 2 | 3 {
  if (!m.scale || room == null || keyFormOf(vp) !== 'stack') return 1;
  const px = keyFontPx(vp, true), inner = room - keyPadX(vp) - 2;
  if (scaleMinW(m, px) + UNDER_SLACK <= inner) return 1;
  const s = m.scale, mid = s.mid ? keyW(s.mid, px) : 0, ends = Math.max(keyW(s.lo, px), keyW(s.hi, px));
  return 2 * ends + mid + px + UNDER_SLACK <= inner ? 2 : 3;
}
const UNDER_SLACK = 3;

/** The key's height in its two-line form at so many lines, px (its type, its line height, the gap between rows, its padding and its hairline). */
export function keyStackH(lines: number, vp: Viewport, gradient: boolean): number {
  const p = KEY_PAD.stack, px = keyFontPx(vp, gradient);
  return lines * px * K.TYPE.line + Math.max(0, lines - 1) * STACK_GAP * px + (p.t + p.b) * px + 2;
}

/** How far a key may stand above the pill's top before the words card makes room for it: the card's foot keeps 12 px of clear room there (measured on Lobule 7,
 *  iPhone, 17 Dec 2026), and the key keeps 6 of them clear. */
export const KEY_RISE_FREE = 6;
/** The scale's least width in the two-line form: its end numbers, its middle word and a bar of 2 em (two halves of 1 em). */
export function scaleMinW(m: KeyWords, px: number): number {
  const s = m.scale;
  if (!s) return 0;
  return keyW(s.lo, px) + keyW(s.hi, px) + (s.mid ? keyW(s.mid, px) + 2 * ROW_GAP * px : 0) + 2 * ROW_GAP * px + 2 * px;
}

/**
 * How much taller the words card stands so the key beside its pill never covers its words, px (0 almost always): the key's height past the pill's top, less what the card's
 * foot already keeps (KEY_RISE_FREE). Only where the pill stands in the card (keyRoom); the card adds it under its words (deck-ui.css --key-rise), before it is shown, so
 * the card never grows while it stands.
 */
export function keyRise(m: KeyWords, vp: Viewport, named: boolean): number {
  const room = keyRoom(vp);
  // (words on top: it stands on the figure, never in the card)
  if (room == null || wordsOnTop(vp)) return 0;
  const h = keyStackH(keyLines(m, vp, named, room), vp, !!m.scale), pill = pillBox(vp);
  return Math.max(0, Math.ceil(h - (pill.y1 - pill.y0) - KEY_RISE_FREE));
}

/**
 * The key's size as it will be drawn, px, from Inter's own widths: one line on a wide screen, the two-line form (wrapped to its room) on a phone, an upright iPad and a
 * sideways phone. The key's element reports its real size at run time; this is the same box worked out in node, so the tests walk every slide on every screen.
 */
export function keySizeOf(m: KeyWords, vp: Viewport, named: boolean, more = 0): { w: number; h: number } {
  const grad = !!m.scale, px = keyFontPx(vp, grad), em = (n: number) => n * px, pad = keyPadX(vp) + 2;
  const head = (named ? keyW(m.name, px, 600) : 0) + (named && m.unit ? em(SPACE[600]) : 0) + (m.unit ? keyW(m.unit, px) + em(UNIT_GAP) : 0);
  const sw = (m.swatches ?? []).map((s, i, all) => em(K.SWATCH.w) + em(0.35) + keyW(keyFormOf(vp) === 'stack' ? s.short ?? s.label : s.label, px) + (i < all.length - 1 ? em(SW_GAP) : 0));
  // (a scale's row: its words and gaps, and its bar at full length, K.GRAD.barW: two halves of half that around a middle word)
  const row = m.scale ? scaleMinW(m, px) - 2 * px + em(K.GRAD.barW) : sw.reduce((a, b) => a + b, 0);
  if (keyFormOf(vp) === 'line') {
    const [a, b] = ruledEnds(m), long = m.scale ? em(a + K.RULED.w + b) : row;
    return { w: Math.ceil(head + (head > 0 ? em(K.TYPE.gap) : 0) + long + pad), h: Math.ceil(px * K.TYPE.line + 2) };
  }
  const room = keyWidthLimit(vp, more);
  const lines = room == null ? (head > 0 ? 2 : 1) : keyLines(m, vp, named, room);
  // (as wide as what it shows, never its whole room with an empty band before the rule: the swatches' grid, the head's widest line; a scale whose words stand under its bar takes the room)
  const g = swatchGrid(m, vp, named, room), hd = room == null ? head : headOf(m, vp, named, room).w;
  const shown = g ? g.w : Math.max(hd, row);
  const w = Math.ceil(Math.max(g?.at === 'top' ? hd : 0, shown) + pad);
  if (room == null) return { w, h: Math.ceil(keyStackH(lines, vp, grad)) };
  return { w: Math.min(room, m.scale && scaleRows(m, vp, room) > 1 ? room : w), h: Math.ceil(keyStackH(lines, vp, grad)) };
}

/**
 * How far the slide pill's one glass reaches past its buttons to take the key in, px (Mohammad, 2 Dec: "the pill should expand to include the lens legend"): to the left by
 * the key's width beside the buttons, and up by what the key stands taller than the pill; on a sideways phone up by the key's height, and left by what it is wider than the
 * pill. The face's edge is then the key's own edge (tests/labels-key-dock.test.ts). Zero with no key: the glass draws back as the key fades out.
 */
export type Reach = { l: number; t: number };
/** How long the pill's glass takes to glide to a new reach, ms: the app's small step (deck-ui.css `--dk-face`, labels.css). */
export const GLASS_MS = D_SMALL;
/** A glass that draws back (a key leaves, or a narrower one replaces it) takes this long, ms, on the fast-start curve:
 * it leads the key's fade out, so the glass is never left wide round a faded key. */
export const CLOSE_MS = 180;
/** A key is eased up this long after it is drawn (its element stands at nothing for one frame first, so the browser has a start to fade from), and the glass starts to reach it the same moment. */
export const ARM_MS = 16;
/** How long a key takes to fade in or out, ms: the pill's own fade in a card zoom's way out (tokens.css --d-zoom-out,
 * 200), a little ahead of the glass so a key is never a faint word in a wide empty glass. */
export const KEY_FADE_MS = 200;
/**
 * The glass behind the key as the key sees it, px: how far the glass reaches left from the key's right edge (w) and up from its foot (h). The key is clipped to it
 * (labels.css `.lb-key`), and the clip glides with the glass (one duration, one curve), so a key, old or new, is never drawn where there is no glass at any frame, and a
 * glass is never left with no key in it (Mohammad, 3 Dec: "never spills and its contents perfectly inside"; "no empty lens legend with a big empty area in the pill").
 * Beside the buttons it is the reach and the pill's height plus what the key stands taller; on a sideways phone the key stands on the pill, so the glass under it is the
 * pill's width plus the reach, and the height is the reach upward.
 */
export function glassBehindKey(vp: Viewport, reach: Reach, more = 0): { w: number; h: number } {
  const pill = pillBox(vp, more), pw = pill.x1 - pill.x0, ph = pill.y1 - pill.y0;
  return isSideways(vp.w, vp.h) ? { w: pw + reach.l, h: reach.t } : { w: reach.l, h: ph + reach.t };
}

/**
 * Whether the glass draws back on its way from one reach to another (it then takes the fast curve, CLOSE_MS, and leads the key's fade; an opening takes the slow one).
 * Judged on the axis along which the key zone lies: its width beside an upright pill, its height on a sideways phone's, and on the other axis only where that one
 * does not move. A key that is narrower but taller than the last (System's two rows of two after Pressure drop's one row, 320 pt) draws the glass back along its width,
 * so the width never lags behind the old key's fade with an empty strip in it (tests/key-glide.test.ts). One source: PresenterBar and the glide test read it.
 */
export function glassCloses(vp: Pick<Viewport, 'w' | 'h'>, from: Reach, to: Reach): boolean {
  const [a0, a1, b0, b1] = isSideways(vp.w, vp.h) ? [from.t, to.t, from.l, to.l] : [from.l, to.l, from.t, to.t];
  return a1 < a0 - 1e-9 || (Math.abs(a1 - a0) <= 1e-9 && b1 < b0 - 1e-9);
}

export function pillReach(vp: Viewport, box: { w: number; h: number } | null, more = 0): { l: number; t: number } {
  if (!box || wordsOnTop(vp)) return { l: 0, t: 0 };
  const pill = pillBox(vp, more), pw = pill.x1 - pill.x0, ph = pill.y1 - pill.y0;
  return isSideways(vp.w, vp.h) ? { l: Math.max(0, box.w - pw), t: box.h } : { l: box.w, t: Math.max(0, box.h - ph) };
}

// ---- the key glass's values on the key layer (the one stateful part here; it was a file of its own, key-glass.ts, and one more module in the boot entry, tests/boot-entry.test.ts) ----
// The lens key's clip (--kg-w, --kg-h: the glass behind the key, PresenterBar) and its glide's curve and time (--glide-ease, --glide-ms), written on the key layer and nowhere above it.
// They were written on the page's root and eased on <body>: a registered length that inherits, so each frame of the glide, and each write, worked out the styles of the whole page
// again (about 1,500 elements, 25 to 140 ms each on the snapshot's software renderer, 12 Dec trace). On the layer only its keys are worked out again. The last values are kept, so a
// layer that mounts after they were written takes them up.
const last = new Map<string, string>();
/** The clip's size is written as the value the layer's rule takes up (deck-ui.css `--kg-w: var(--kg-w-to)`), never as the clip itself: written inline, it beat the jump list's rule that
 *  draws the clip back, which then needed !important (tests/css-layers.test.ts). */
const AS: Record<string, string> = { '--kg-w': '--kg-w-to', '--kg-h': '--kg-h-to' };
let layer: HTMLElement | null = null;
/** The pill's glass is changing width under the key (figure mode): the key glides to its new place with it instead of jumping (labels.css data-slide). */
export function slideKey(ms: number): () => void {
  const el = layer;
  if (!el) return () => {};
  el.setAttribute('data-slide', '');
  const id = clock.after(() => el.removeAttribute('data-slide'), ms, 'key-slide');
  return () => clock.cancel(id);
}

/** Writes the key glass's values (custom property name to value) on the key layer, and keeps them for a layer that mounts later. */
export function setKeyGlass(v: Record<string, string>): void {
  for (const [k0, x] of Object.entries(v)) { const k = AS[k0] ?? k0; last.set(k, x); layer?.style.setProperty(k, x); }
}
/** The key layer's ref (LabelLayer): the kept values are written on it as it mounts. */
export function keyGlassLayer(el: HTMLElement | null): void {
  layer = el;
  if (el) for (const [k, x] of last) el.style.setProperty(k, x);
}
