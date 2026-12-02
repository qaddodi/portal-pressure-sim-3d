// Where a slide's lens key stands: beside the slide pill, joined to it as one island, on every screen (Mohammad, 2 Dec 2026, option B of the lens key study;
// docs/approved/lens-key.md). One rule, no ladder:
//   - Mac, iPad on its side, iPad upright and iPhone upright: the key's right edge is the pill's left edge, its top and height the pill's; the two share one glass.
//   - iPhone on its side: on top of the pill, right-aligned with it and joined to its top edge (the room beside the pill is the card column's).
// The key's form is the screen's, never what happens to fit (key.ts keyForm): one line on a wide screen, two short lines on a phone, an upright iPad and a
// sideways phone. It never gives up its unit or its name, so the reading labels' unit never depends on where the key landed (unit-rule.ts).
// Root cause this replaces (lens key study, 2 Dec): a ladder of nine outcomes (card foot, beside the pill, above the card over the figure, over the pill) that
// measured four hidden twins of the key and let it shed its unit and name to fit, so the key moved and changed shape from slide to slide and screen to screen,
// and the labels lost their unit when it did. Pure: node judges it on every screen.
import type { Viewport } from '../../ui/layout/device.ts';
import { barOf, cardColumn, PILL_CORNER } from '../../ui/layout/plan.ts';
import { clamp, isSideways, layoutOf, pzh } from '../../ui/layout/rules2d.ts';
import { LABEL_NAMES } from './names.copied.ts';
import type { Box } from './geometry.ts';
import type { KeyModel } from './key.ts';
import { interWidth } from './inter-width.ts';

export type KeyForm = 'line' | 'stack';

export interface Dock {
  box: Box;
  /** The key's form on this screen (key.ts keyForm): drawn before it is measured, so the place never feeds back into the size. */
  form: KeyForm;
  /** The shortest it stands: the pill's height where it stands beside the pill, so the two read as one island. */
  minH: number;
  /** 'beside-pill': left of the pill, sharing its row; 'on-pill': on top of it (a phone on its side). */
  at: 'beside-pill' | 'on-pill';
  /** The widest it stands where the pill stands in the words card (a phone, an upright iPad): from the card's inner edge to the pill; null elsewhere. */
  room: number | null;
}

const K = LABEL_NAMES.LABEL_STYLE.KEY;
/** The width an iPhone's pill is drawn at (its buttons': PresenterBar gives it `width: auto`), px.
 *  plan.ts PILL_W_PHONE (190) is the planner's guess, 18 px wider (Mohammad's captures, 28 Nov, 393 px phone: the pill drawn from x 204 to 373, the planner's from 181). Two px over the measure. */
export const PHONE_PILL_DRAWN = 172;

/** The key's form on a screen: two short lines where it shares a phone's or an upright iPad's row, or stands on a sideways phone's pill; one line elsewhere. */
export function keyFormOf(vp: Pick<Viewport, 'w' | 'h'>): KeyForm {
  const l = layoutOf(vp.w, vp.h);
  return l === 'stack' || l === 'tab' || isSideways(vp.w, vp.h) ? 'stack' : 'line';
}

/** The key's type size, px: the 2D caption size at this screen (a phone's and a sideways phone's is the 12 px floor), times the key's share of it. */
export function keyFontPx(vp: Viewport, gradient: boolean): number {
  const layout = layoutOf(vp.w, vp.h);
  const cap = layout === 'stack' || layout === 'tab' || isSideways(vp.w, vp.h) ? K.CAP.floor : Math.max(K.CAP.floor, clamp(K.CAP.perPzh * pzh(vp.w, vp.h), K.CAP.floor, K.CAP.max));
  const t = gradient ? K.GRAD : K.TYPE;
  return Math.max(t.floor, cap * t.scale);
}

/** The custom properties the key element carries (its type, shell and scale sizes, all the 2D pill's). */
export function keyVars(vp: Viewport, gradient: boolean, more = 0): Record<string, string> {
  const t = gradient ? K.GRAD : K.TYPE, em = (n: number) => `${n}em`;
  return {
    '--lb-key-fs': `${Math.round(keyFontPx(vp, gradient) * 100) / 100}px`, '--lb-key-line': String(K.TYPE.line), '--lb-key-weight': String(K.TYPE.weight),
    '--lb-key-gap': em(t.gap), '--lb-key-pad': `${em(t.padTop)} ${padXOf(vp, gradient)}px ${em(t.padBottom)}`,
    '--lb-key-bar-w': em(gradient ? K.GRAD.barW : K.BAR.w), '--lb-key-bar-h': em(gradient ? K.GRAD.barH : K.BAR.h),
    '--lb-key-sw-w': em(K.SWATCH.w), '--lb-key-sw-h': em(K.SWATCH.h), '--lb-key-sw-r': em(K.SWATCH.radius),
    // (the widest it stands beside a pill in the words card, from its first frame: its size never waits on its place; `more`, a recording's Stop, narrows it)
    '--lb-key-room': ((r) => (r == null ? 'none' : `${r}px`))(keyRoom(vp, more)),
  };
}

/** The key's side padding, px: the 2D pill's on one line, a little less in the two-line form, where it shares a phone's narrow row with the pill. */
export const STACK_PAD_X = 10;
const padXOf = (vp: Pick<Viewport, 'w' | 'h'>, gradient: boolean): number => (keyFormOf(vp) === 'stack' ? STACK_PAD_X : (gradient ? K.GRAD : K.TYPE).padX);

/** The slide pill as it is drawn: the planner's place (plan.ts barOf), an iPhone's at its drawn width from its right corner, and `more` px wider to the left while a
 *  recording's Stop stands in it (PresenterBar). */
export function pillBox(vp: Viewport, more = 0): Box {
  const r = barOf(vp).rect, x1 = r.x + r.w;
  const w = layoutOf(vp.w, vp.h) === 'stack' ? PHONE_PILL_DRAWN : r.w;
  return { x0: x1 - w - more, y0: r.y, x1, y1: r.y + r.h };
}

export interface DockIn {
  vp: Viewport;
  /** The key's size as drawn (its element reports it; its form is the screen's, so this never depends on the place). */
  size: { w: number; h: number };
  /** How much wider the pill stands to the left now (a recording's Stop), px. */
  more?: number;
}

/** The widest the key stands where the pill stands in the words card (a phone, an upright iPad): from the card's inner edge (its left edge and the pill's own inset) to the
 *  pill, px. Null where the key has the screen's room (a wide screen, a phone on its side, where it stands on the pill). Pure: the screen's, never the key's. */
export function keyRoom(vp: Viewport, more = 0): number | null {
  const l = layoutOf(vp.w, vp.h);
  if ((l !== 'stack' && l !== 'tab') || isSideways(vp.w, vp.h)) return null;
  return Math.max(0, pillBox(vp, more).x0 - cardColumn(vp).left - (l === 'stack' ? PILL_CORNER : 13));
}

export function dockKey(i: DockIn): Dock {
  const { vp, size } = i, pill = pillBox(vp, i.more ?? 0), form = keyFormOf(vp), ph = pill.y1 - pill.y0;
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

/** Lays words out in lines no wider than `room`, greedily, the way the browser does: each atom is a width, `gap` the space between two on a line. */
function pack(atoms: number[], gap: number, room: number): number {
  let lines = 0, at = -1;
  for (const w of atoms) {
    if (at < 0 || at + gap + w > room) { lines += 1; at = w; } else at += gap + w;
  }
  return lines;
}

/**
 * The lines the key takes in its two-line form in a room (key-dock.ts keyRoom): its name and unit, then its scale or its swatches. Where the room is narrower than a row, the
 * row wraps (the unit under the name, the swatches in two rows, the scale's bar shorter) and the key grows taller; it never gives up a word (lens key study, 2 Dec: a key that
 * shed its unit to fit took the labels' unit with it). `named`: the key says the lens's name (key.ts keyNameShown). Pure, from Inter's own widths (inter-width.ts).
 */
export function keyLines(m: KeyWords, vp: Viewport, named: boolean, room: number): number {
  const grad = !!m.scale, px = keyFontPx(vp, grad), inner = room - 2 * padXOf(vp, grad) - 2 - FIT_SLACK, em = (n: number) => n * px;
  const head = [...(named ? m.name.split(' ').map((w) => interWidth(w, px, 600)) : []), ...(m.unit ? [interWidth(m.unit, px) + em(UNIT_GAP)] : [])];
  const headLines = pack(head, em(SPACE[600]), inner);
  if (m.scale) return headLines + 1;
  const sw = (m.swatches ?? []).map((s) => em(K.SWATCH.w) + em(0.35) + interWidth(s.short ?? s.label, px));
  return headLines + pack(sw, em(SW_GAP), inner);
}

/** The key's height in its two-line form at so many lines, px (its type, its line height, the gap between rows, its padding and its hairline). */
export function keyStackH(lines: number, vp: Viewport, gradient: boolean): number {
  const t = gradient ? K.GRAD : K.TYPE, px = keyFontPx(vp, gradient);
  return lines * px * K.TYPE.line + Math.max(0, lines - 1) * STACK_GAP * px + (t.padTop + t.padBottom) * px + 2;
}

/** How far a key may stand above the pill's top before the words card makes room for it: the card keeps 16 px between its words and the pill (deck-ui.css), and the key
 *  keeps 6 of them clear. */
export const KEY_RISE_FREE = 10;
/** The scale's least width in the two-line form: its end numbers, its middle word and a bar of 2 em (two halves of 1 em). */
export function scaleMinW(m: KeyWords, px: number): number {
  const s = m.scale;
  if (!s) return 0;
  return interWidth(s.lo, px) + interWidth(s.hi, px) + (s.mid ? interWidth(s.mid, px) + 2 * ROW_GAP * px : 0) + 2 * ROW_GAP * px + 2 * px;
}

/**
 * How much taller the words card stands so the key beside its pill never covers its words, px (0 almost always): the key's height past the pill's top, less what the card's
 * foot already keeps (KEY_RISE_FREE). Only where the pill stands in the card (keyRoom); the card adds it under its words (deck-ui.css --key-rise), before it is shown, so
 * the card never grows while it stands.
 */
export function keyRise(m: KeyWords, vp: Viewport, named: boolean): number {
  const room = keyRoom(vp);
  if (room == null) return 0;
  const h = keyStackH(keyLines(m, vp, named, room), vp, !!m.scale), pill = pillBox(vp);
  return Math.max(0, Math.ceil(h - (pill.y1 - pill.y0) - KEY_RISE_FREE));
}

/**
 * The key's size as it will be drawn, px, from Inter's own widths: one line on a wide screen, the two-line form (wrapped to its room) on a phone, an upright iPad and a
 * sideways phone. The key's element reports its real size at run time; this is the same box worked out in node, so the tests walk every slide on every screen.
 */
export function keySizeOf(m: KeyWords, vp: Viewport, named: boolean, more = 0): { w: number; h: number } {
  const grad = !!m.scale, px = keyFontPx(vp, grad), t = grad ? K.GRAD : K.TYPE, em = (n: number) => n * px, pad = 2 * padXOf(vp, grad) + 2;
  const head = (named ? interWidth(m.name, px, 600) : 0) + (named && m.unit ? em(SPACE[600]) : 0) + (m.unit ? interWidth(m.unit, px) + em(UNIT_GAP) : 0);
  const sw = (m.swatches ?? []).map((s, i, all) => em(K.SWATCH.w) + em(0.35) + interWidth(keyFormOf(vp) === 'stack' ? s.short ?? s.label : s.label, px) + (i < all.length - 1 ? em(SW_GAP) : 0));
  // (a scale's row: its words and gaps, and its bar at full length, K.GRAD.barW: two halves of half that around a middle word)
  const row = m.scale ? scaleMinW(m, px) - 2 * px + em(K.GRAD.barW) : sw.reduce((a, b) => a + b, 0);
  if (keyFormOf(vp) === 'line') {
    return { w: Math.ceil(head + (head > 0 ? em(t.gap) : 0) + row + pad), h: Math.ceil(px * K.TYPE.line + (t.padTop + t.padBottom) * px + 2) };
  }
  const room = keyRoom(vp, more);
  const lines = room == null ? (head > 0 ? 2 : 1) : keyLines(m, vp, named, room);
  const w = Math.ceil(Math.max(head, row) + pad);
  return { w: room == null ? w : Math.min(room, lines > (head > 0 ? 2 : 1) ? room : w), h: Math.ceil(keyStackH(lines, vp, grad)) };
}
