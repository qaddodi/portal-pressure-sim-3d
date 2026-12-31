// The least a pane's content needs inside the Tests sheet, so the Half stop can grow to hold it (B11 on short phones: no pane's content clips at Half). The sheet's stops are a share of the screen
// (place.ts HALF_SHARE); a pane whose words and picture cannot fit in that share would run out of the card's foot, and nothing scrolls inside a card. So a pane that knows its least says it here and
// Half is never under it, but never within FULL_CLEAR px of Full (Half and Full stay two stops). Where even that cannot hold the pane's optional
// words (a note under a chart), they step aside, as they do in a short window (app-08-cards.css, `.ctl-sub`): the picture and the readings stay. Pure; tests/sheet-content-fits.test.ts judges it.
import { FIBRO_MAP_MIN } from '../shell/metrics.ts';
import { stiffLayout, stiffNote } from '../charts/stiff/model.ts';
import { wrapWords } from '../charts/trial/model.ts';
import { measure } from '../charts/measure.ts';
import { toolType } from '../charts/type.ts';
import { wantCap, testsPlace, HEAD_H, type PlaceOpts, type TestsPlace } from './place.ts';
import type { Viewport, DeviceClass } from '../layout/device.ts';
import type { PaneId } from './panes.ts';
import { COL_SHARE } from '../layout/column.ts';

/** An instrument's Seg on touch, where every sheet is: --hit (44) and its 3 px padding over and under (surface/button.css .ui-seg). The pane's rows are counted at it, never at the old
 *  30 px switch and 34 px mode row (4 Dec bug hunt S7: the least was 8 to 20 px short on touch, so a picture stood under its floor at Half). */
export const SEG_H = 44 + 6;
/** What stands round a pane's picture in the sheet's body (as measured on the iPhone capture 0bc14020): the dock pane's
 *  10 px over and 12 px under, its 10 px gap under the Liver / Spleen switch (a Seg, SEG_H) and the view's 8 px gap over the bar. The bar has no margin of its own since the
 *  one instrument layout (docs/approved/instrument-layout.md, 3 Dec 2026: the bar straight under the screen). */
export const AROUND = { pad: 10 + 12, switch: SEG_H, paneGap: 10, viewGap: 8, barMargin: 0 } as const;
export interface NeedIn {
  w: number; h: number; organ: 'liver' | 'spleen'; /** the optional note under the pane's chart is shown */ note: boolean;
  /** the pane's rows stand at the tap size and its parts a spacing step closer (a pane with settings rows: Ascites); unset, as built */ tight?: boolean;
}
const sumAround = AROUND.pad + AROUND.switch + AROUND.paneGap + AROUND.viewGap + AROUND.barMargin;

/** The tallest the stiffness bar's words are in any state of one organ (the liver's three-line indeterminate note with the platelets,
 *  the congested and vascular notes; the spleen's), with or without the note. */
export function stiffWordsH(w: number, h: number, organ: 'liver' | 'spleen', note: boolean): number {
  const f = toolType(w, h).sm, W = w - 2 * 8 - 2 * 16;
  const ins = organ === 'spleen'
    ? [{ lsm: 64, plt: null, organ }, { lsm: 30, plt: null, organ }]
    : [{ lsm: 20, plt: 148, organ }, { lsm: 20, plt: 90, organ }, { lsm: 18, plt: 140, organ, ctx: 'congested' as const }, { lsm: 22, plt: 100, organ, ctx: 'vascular' as const }];
  return Math.max(...ins.map((i) => stiffLayout(W, f, measure, { ...i, note }).H));
}

/** FibroScan's line (docs/approved/instrument-layout.md, part 5; Mohammad, 3 Dec 2026: the bar's notes are FibroScan's line): one quiet sentence at 13 px, line height 1.45, under the bar
 *  (fibro.css .fibroscan-line), after the view's 8 px gap. Counted at its tallest for the organ: the rule of five, the 15 to 25 kPa note and the congested and vascular notes (the liver's), the
 *  100 Hz probe's and the congested note (the spleen's), each wrapped at the pane's width as Inter sets it. */
export const FIBRO_LINE = { size: 13, lh: 1.45, weight: 400 } as const;
export function fibroLineH(w: number, organ: 'liver' | 'spleen'): number {
  const W = w - 2 * 8 - 2 * 16;
  const notes = organ === 'spleen' ? [stiffNote(30, 'spleen'), stiffNote(30, 'spleen', 'congested')]
    : [stiffNote(8), stiffNote(20), stiffNote(18, 'liver', 'congested'), stiffNote(22, 'liver', 'vascular')];
  const lines = Math.max(...notes.map((t) => wrapWords(t, W, FIBRO_LINE.size, FIBRO_LINE.weight, measure, 99).length));
  return AROUND.viewGap + Math.ceil(lines * FIBRO_LINE.size * FIBRO_LINE.lh);
}

/** How a pane meets the sheet's height. 'fixed': its content has a least height (a picture at its floor and the rows that stand round it) and Half grows to hold it. 'scrolls': the pane is a list that
 *  scrolls inside the card by the rule (`.dock-pane { overflow: hidden auto }`), so it never clips: it needs no more than its head. */
export type PaneFit = {
  kind: 'fixed'; body: (i: NeedIn) => number;
  /** the body with its picture at the size the pane wants (Ascites: the belly as large as it stood beside the dial), where that is more than its floor: resolveNeed takes the pane's steps to keep it
   *  before the picture gives way, and grows Half to hold it as far as Half may */
  want?: (i: NeedIn) => number;
  /** the body on a phone held sideways (the Tests card beside the figure, 325 to 363 px tall on an iPhone 18 Pro and Pro Max), where the pane stands in two columns (the picture at the left, the
   *  figures, rows and action at the right: 4 Dec 2026 bug hunt S6), `cw` the card's width; unset, the pane keeps its one column there */
  side?: (i: NeedIn, cw: number) => number;
  /** the sideways layout has no place for the note: it steps aside there by its own fade (IR's line) */
  sideNoNote?: true;
} | { kind: 'scrolls'; why: string };

/** The picture's floor in every pane that flexes one: the phone-sheet rule `.chart-box { flex: 1 1 0; min-height: 130px }` (app-08-cards.css, the @container ws block). */
export const CHART_MIN = 130;
/** The scope's disc at its floor (endo.css: `max(100px, …)` on the disc, `--endo-chrome + 100px` on its room). */
export const SCOPE_MIN = 100;
/** The disc a phone's Half grows toward (Mohammad, 3 Dec 2026: "the scope card should be really big scope"): the screen's full width, the screen less the sheet's insets (2 x 8), the
 *  pane's padding (2 x 14) and the screen's own (2 x 12). An upright iPad's sheet (wider than 600) keeps its Half: its disc is large there already. */
export const scopeWant = (w: number): number => (w > 600 ? 0 : Math.max(SCOPE_MIN, w - 2 * 8 - 2 * 14 - 2 * 12));
/** The rows that stand round a picture, in px, from the rules (font size x line height, button and chip heights) and checked
 *  against the rows of the iPhone capture 0bc14020 (390 x 844, Half 439): a row that wraps is counted at the lines it has at 375 px. */
const ROW = {
  /** the view's gap between its parts (.instrument-view { gap: 8px }) */
  gap: 8,
  /** Pressure: the legend row (12 px type, one line) and the strip of three readings (label 12/1.3, value 24/1.15, note 15 + two 1 px gaps) */
  legend: 18, strip: 16 + 28 + 15 + 2,
  /** Doppler: the head row, the display's Seg (SEG_H), and the figures under the spectrum, 8 + 3 x 24 (the strip stands in the monitor). Counted as they stand since the 4 Dec bug hunt S7
   *  (they were the old 34 px mode row and an 88 px report). */
  mode: SEG_H, report: 8 + 3 * 24,
  /** Scope (docs/approved/instrument-layout.md, endo.css --endo-chrome): its head (the Seg, 44 + 6 on touch, and the 12 px gap under it), the screen round the disc (8, the grade line 20,
   *  8 | 8, the position line 16, 8), the 12 px part gap, the two 24 px figure rows, 12, the action row (44) */
  scopeHead: 50 + 12, scopeScreen: 68, partGap: 12, figures: 48, buttons: 44,
  /** the screen round the disc on a phone on its side (endo.css, data-side): 8, the grade and red signs on two lines of 15/1.25, 4, the disc, 4, the position line (16), 8 */
  scopeScreenSide: Math.ceil(8 + 2 * 15 * 1.25 + 4 + 4 + 16 + 8),
} as const;
/** IR, in the one instrument layout (docs/approved/instrument-layout.md; tests/ir/ir.css): the head (the Seg, --hit + 6), the figures (four ruled rows of 29 px in one
 *  column on a phone, where the HVPG carries its rating word; two rows of two columns on a wider card), the Watch row (--hit + 8 and its hairline), the line (up to four
 *  lines of 12/1.45: the wedge step's sentence on a phone), the action (--hit), and the 12 px between the parts. On a phone --hit is 44. The screen is the part that
 *  gives way, down to 120 px (the monitor's grid, trace and words still read; under the common 130 so the pane fits an iPhone 18 Pro's Half while a case plays). */
const IR = { head: 44 + 6, screen: 120, fig: 29, row: 44 + 8 + 1, line: 4 * 17.5, foot: 44, gap: 12 } as const;
const irFigs = (w: number) => (w < 460 ? 4 : 2) * IR.fig;
/** Ascites, the one instrument layout (docs/approved/instrument-layout.md; tests/abdomen/abdomen.css sets the same steps): the belly at its 96 px floor; round it the screen's padding
 *  (8 px over and under on a phone, 16 on an iPad's sheet, whose instrument is 441 px or wider), the two 24 px figure rows, the four settings rows (--hit + 6 on a phone, + 10 wider;
 *  the Diuretics row 7 px more on a phone, where its doses take two lines), Drain at --hit and the three 12 px gaps between the parts. Where the sheet is short the rows tighten to
 *  the tap size and the gaps to 8 px (`tight`), and then the rows' small lines step aside (`note`), the doses with them: never the belly's floor, a figure, a row or the type.
 *  On touch --hit is 44. */
const AB = { belly: 96, figs: 48, hit: 44, gap: 12, tightGap: 8 } as const;
/** The belly's size beside the dial (abdomen.css --ab-want: 45.5 % of the instrument's width less 14 px, the share that leaves the pressure dial its room at the belly's left, as
 *  before the one layout;
 *  Mohammad, 3 Dec 2026: "need it bigger, it looked better earlier with the gauge for IAP"), capped at 250 px on an iPad's sheet (640 px or wider) and 340 below. The instrument is the sheet's width
 *  (the screen less its 8 px margins on a phone, 70 % of an upright iPad) less the dock pane's 14 px sides. */
export function abBellyWant(w: number): number {
  const sheet = w > 600 ? Math.round(w * COL_SHARE) : w - 16, inst = sheet - 2 * 14;
  return Math.max(AB.belly, Math.min(inst >= 640 ? 250 : 340, Math.floor(0.455 * inst - 14)));
}
/** The Fluid balance view's screen (Mohammad, 10 Dec 2026, the head's second view; docs/approved/ascites-fluid-view.md): the slides' day card with its forces (charts/fluid, no title line) between the
 *  screen's 12 px over and under. The card's height by the width it is laid at (the sheet less the pane's 2 x 14 and the screen's 2 x 16): 345 on a phone (382 under 316 px, where the
 *  wordings wrap), and, where the card's type grows with the width (fluidRowPx, a thirtieth of it from 390 px, u = W / 390), 324 x u;
 *  tests/ascites-fluid-view.test.ts holds each at or over the frame's own. */
export const AB_FLUID = { card: 345, narrow: 382, narrowUnder: 316, perUnit: 324, tablet: 446, padY: 24, sides: 2 * 14 + 2 * 16 } as const;
export function abFluidH(w: number): number {
  // (an upright iPad's card is laid in the tablet's larger type: 446 px on a mini and an Air, then taller with the column, 546 on a 13 inch Pro:
  //  the pane is sized for the first, and the larger cards scroll in their screen at Half, as the Half the sheet shares holds no more than 100 px under Full)
  if (w > 600) return AB_FLUID.tablet + AB_FLUID.padY;
  const W = w - 16 - AB_FLUID.sides;
  return (W < AB_FLUID.narrowUnder ? AB_FLUID.narrow : Math.max(AB_FLUID.card, Math.ceil(AB_FLUID.perUnit * W / 390))) + AB_FLUID.padY;
}
/** The Abdomen view's parts under the head (the Seg, SEG_H, and a gap), or, where it is the taller, the Fluid balance view's screen: the two stand in one place, so the pane is the taller's height. */
function abdomenView(i: NeedIn, belly: number = AB.belly): number {
  const wide = i.w > 600, tight = !!i.tight, hit = AB.hit;
  const row = tight ? hit : hit + (wide ? 10 : 6);
  // (the Diuretics row's doses on two lines: 57 px on a phone; one line on an iPad's sheet, inside the row)
  const two = wide || !i.note ? 0 : 57 - row;
  // (at the last step, the lines aside, the head's track pokes 4 px over and under into the gaps: 8 px less, which a Pro holds the pane with while a case's bar is up)
  const head = (i.note ? SEG_H : SEG_H - 8) + (tight ? AB.tightGap : AB.gap);
  return AROUND.pad + head + belly + 2 * (wide ? 16 : 8) + AB.figs + 4 * row + two + hit + 3 * (tight ? AB.tightGap : AB.gap);
}
function abdomenBody(i: NeedIn, belly: number = AB.belly): number {
  const head = (i.note ? SEG_H : SEG_H - 8) + (i.tight ? AB.tightGap : AB.gap);
  return Math.max(abdomenView(i, belly), AROUND.pad + head + abFluidH(i.w));
}

/** A phone on its side: the Tests card's pane padding (app-06-plate.css, phone-side: --sp-3, 12 px all round) and the gaps of the two-column layouts (the pane sheets' data-side rules:
 *  8 px between rows, 16 between the columns). */
export const SIDE = { padY: 12 + 12, padX: 12, rowGap: 8, colGap: 16 } as const;
/** One column's width in the two-column layout of a sideways card `cw` px wide. */
export const sideCol = (cw: number): number => (cw - 2 * SIDE.padX - SIDE.colGap) / 2;
const G = SIDE.rowGap;
/** Ascites on a phone on its side (abdomen.css, data-side): the head across the top, then the left column (the screen round the belly, 8 over and under; 8; the figures, 3 x 24; 8;
 *  Drain) and the right column (two stepper rows: hairline, 4, the name 14/1.25, 4, the stepper, 4; two switch rows at the tap size and their hairline). The Fluid balance view's screen is
 *  the card's own height there and runs past the pane's foot: the pane scrolls to it by the dock's own overflow (abdomen.css), so it is not counted here. */
const abSide = {
  // (the head, the Seg, stands across the top of both columns, Mohammad's pick 3A, 10 Dec 2026: in the left column alone its Seg ran past it, over the right column's first row)
  left: (belly: number) => SEG_H + 8 + belly + 2 * 8 + 8 + 3 * 24 + 8 + AB.hit,
  right: SEG_H + 8 + 2 * (1 + 4 + 14 * 1.25 + 4 + AB.hit + 4) + 2 * (1 + AB.hit),
} as const;
/** The belly sideways: as large as the left column's width leaves it beside the dial (the dial is 76/128 of it, 6 px off its left side) and the card's height leaves the column, never under
 *  its floor. */
export function abSideBelly(cw: number, room: number): number {
  const byW = (sideCol(cw) - 6) / (1 + 76 / 128), byH = room - abSide.left(0);
  return Math.max(AB.belly, Math.floor(Math.min(byW, byH)));
}
const scopeBody = (disc: number): number => AROUND.pad + ROW.scopeHead + ROW.scopeScreen + disc + ROW.partGap + ROW.figures + ROW.partGap + ROW.buttons;


/** Kidney (kidney/kidney.css; round 19 picks Blood B, Sodium A, Fluid B, 9 Dec 2026): the pane's padding, the head (a Seg), then three 12 px gaps between head, view, row and line. The views
 *  stand in one cell at one height, 316: Blood's screen (12, the IAP line 40, the picture at its fixed 216, Renal blood flow's foot 44, 4), Sodium's screen over 12 and Renin's row (36) and
 *  Fluid's screen all fill it (14 px under the 304 the round 14 views took, the room the iPhone 18 Pro's one Half has over the pane: the sheet does not move). Sideways the screen is the
 *  upright one at half its size (352 x 316 shown at 176 x 158, kidney.css data-side). The Diuretics row (--hit + 6 or + 10, its doses on two lines on a phone, 57) and the line (12 px on
 *  1.45, one line) over its rule. At the sheet's steps (tight, the line aside) the view is 304 (kidney.css data-fit), so the Pro's one Half (509, IR's) holds the pane as before. */
export const KIDNEY = { view: 316, viewTight: 304, sideScreen: 158, fig: 24, gap: 12 } as const;
/** `note` false: the line and the doses have stepped aside (the row at --hit + 6 or + 10); `tight`: the parts 8 px apart (kidney.css data-fit). */
export function kidneyBody(w: number, note = true, tight = false): number {
  const phone = w <= 440 + 2 * 14 + 16, row = note ? (phone ? 57 : 44 + 10) : 44 + (phone ? 6 : 10), line = note ? 8 + 18 : 0;
  const step = tight || !note, gap = step ? 8 : KIDNEY.gap;
  return AROUND.pad + SEG_H + (step ? KIDNEY.viewTight : KIDNEY.view) + row + line + 3 * gap;
}

/** Graft (graft/graft.css): the pane's padding, the head (a Seg), 12, the view (368: four rulers over three 34 px rows; the seven options at the tap size under
 *  their heads; the answer over its curve), and the line, two lines of 12/1.45 over its rule. Sideways each view stands in two columns (graft.css, data-side). */
export const GRAFT = { view: 368, side: 180 } as const;
const graftBody = (note: boolean): number => AROUND.pad + SEG_H + 12 + GRAFT.view + (note ? 12 + 9 + 2 * 17.4 : 0);

/** The least each pane's content needs, one entry per Tests pane (tests/sheet-content-fits.test.ts fails for a pane with none). */
export const NEEDS: Record<PaneId, PaneFit> = {
  // the pane's padding, the picture at its floor, the legend, the strip of readings (Along the circuit has no switch)
  profile: { kind: 'fixed', body: () => AROUND.pad + CHART_MIN + ROW.gap + ROW.legend + ROW.gap + ROW.strip },
  // the head, the screen at its floor, the figures, the Watch row and the action, and the line where there is room for it
  hvpg: { kind: 'fixed', body: (i) => AROUND.pad + IR.head + IR.screen + irFigs(i.w) + IR.row + IR.foot + 4 * IR.gap + (i.note ? IR.gap + IR.line : 0),
    // sideways: the head and the action across the top, the screen beside the figures (one column of four rows), the Watch row across the foot, no line (ir.css, phone-side)
    side: () => IR.head + G + Math.max(IR.screen, 4 * IR.fig) + G + IR.row, sideNoNote: true },
  doppler: { kind: 'fixed', body: () => AROUND.pad + ROW.mode + ROW.gap + CHART_MIN + ROW.gap + ROW.report,
    // sideways: its own layout since 23 Nov (doppler-card.css, phone-side): the monitor at the left at its floor in a short pane, the figures in a column beside it
    side: () => ROW.mode + ROW.gap + Math.max(SCOPE_MIN, ROW.report) },
  // the head, the screen with the disc at its floor, the figures, the action (the disc gives way, never the rows: endo.css)
  // on a phone Half grows toward the disc at the sheet's full width (scopeWant), up to Half's cap; the least, and so any scroll, stays the disc's floor
  endoscopy: { kind: 'fixed', body: () => scopeBody(SCOPE_MIN), want: (i) => (scopeWant(i.w) ? scopeBody(scopeWant(i.w)) : 0),
    // sideways (endo.css, data-side): at the left the switch, then the screen with the disc; at the right, from the top, the figures (one column of four rows) and, at the foot, the
    // action's two buttons one above the other
    side: () => Math.max(SEG_H + G + ROW.scopeScreenSide + SCOPE_MIN, 4 * 24 + G + 2 * ROW.buttons + G) },
  // the belly at its floor, the figures, the four settings rows and Drain; the rows tighten, then their small lines step aside, where the sheet has no room
  abdomen: { kind: 'fixed', body: (i) => abdomenBody(i), want: (i) => abdomenBody(i, abBellyWant(i.w)),
    // sideways (abdomen.css, data-side): at the left the screen (the belly at abSideBelly, the dial beside it), the three figures in one column and Drain; at the right the four rows at the
    // tap size, each stepper under its name, their small lines aside
    side: (i) => Math.max(abSide.left(AB.belly), abSide.right), sideNoNote: true },
  // the map at its floor over the stiffness bar's words (the bar draws no note), and the line under the bar where there is room for it (docs/approved/instrument-layout.md, FibroScan)
  fibroscan: { kind: 'fixed', body: (i) => sumAround + FIBRO_MAP_MIN + stiffWordsH(i.w, i.h, i.organ, false) + (i.note ? fibroLineH(i.w, i.organ) : 0),
    // sideways: the head (Liver | Spleen) across the top, then the map at the left and the stiffness bar over its line at the right (fibro.css, phone-side). The bar's and line's widths are
    // one column's, given here as the screen width the measure takes off its margins (stiffWordsH and fibroLineH take 2 x 8 + 2 x 16 off)
    side: (i, cw) => {
      const w = sideCol(cw) + 2 * 8 + 2 * 16;
      return AROUND.switch + 12 + Math.max(FIBRO_MAP_MIN, stiffWordsH(w, i.h, i.organ, false) + (i.note ? fibroLineH(w, i.organ) : 0));
    } },
  // the head, the taller view (Sodium: its screen and Renin; Fluid: its screen), the Diuretics row and the line (kidney.css; both views stand in one cell, so the card is the taller's height)
  kidney: { kind: 'fixed', body: (i) => kidneyBody(i.w, i.note, !!i.tight),
    // sideways (kidney.css, data-side): at the left the head over the screen, at the right the figures in one column, the Diuretics row (doses on two lines) and the line (two lines)
    side: () => Math.max(SEG_H + G + KIDNEY.sideScreen, KIDNEY.fig + G + 57 + G + 8 + 2 * 18) },
  graft: { kind: 'fixed', body: (i) => Math.ceil(graftBody(i.note)), side: () => SEG_H + G + GRAFT.side, sideNoNote: true },
  readouts: { kind: 'scrolls', why: 'the tiles are a list of groups that scrolls in the card' },
  trials: { kind: 'scrolls', why: 'the trials are a list that scrolls in the card' },
};

/** The least body height of a pane, or 0 when it scrolls. */
export const paneNeed = (pane: PaneId, i: NeedIn): number => { const f = NEEDS[pane]; return f.kind === 'fixed' ? f.body(i) : 0; };

/** The steps a pane takes to meet the sheet, in order: as built, its rows tightened to the tap size (`tight`, a pane with settings rows), then its optional note or small lines aside
 *  (`noteAside`). A pane with no rows to tighten, or no note, has that step to skip. */
function stepsOf(f: Extract<PaneFit, { kind: 'fixed' }>, i: Omit<NeedIn, 'note' | 'tight'>): { note: boolean; tight: boolean }[] {
  const at = (note: boolean, tight: boolean): number => f.body({ ...i, note, tight });
  const full = at(true, false), tight = at(true, true) < full, kept = tight ? at(true, true) : full;
  const steps: { note: boolean; tight: boolean }[] = [{ note: true, tight: false }];
  if (tight) steps.push({ note: true, tight: true });
  if (at(false, tight) < kept) steps.push({ note: false, tight });
  return steps;
}

/** The Half one pane asks of the sheet, and the step it is held at. Half grows to hold the pane, but only to WANT_CLEAR under Full (Mohammad, 4 Dec 2026: "Half stops 100 px under
 *  Full"), the pane taking its steps first (4 Dec bug hunt S2: the IR pane kept its note and stood Half 51 px under Full): the first step whose least, and whose picture's want, fit WANT_CLEAR
 *  under Full is taken; else the pane is held at its last step, its picture as large as the want cap lets it (Ascites' belly), and only its least may lift Half past the want cap, so
 *  nothing scrolls (his pick, 4 Dec 2026: "Nothing scrolls, smaller gap"). Judged against Half's caps, never the stop the sheet is at, so nothing comes or goes as the sheet
 *  is dragged between Half and Full. `headH` is the card's head row. */
export function resolveNeed(pane: PaneId, i: Omit<NeedIn, 'note' | 'tight'>, half: number, R: number, headH: number): { needH: number; leastH: number; noteAside: boolean; tight: boolean } {
  const f = NEEDS[pane];
  if (f.kind !== 'fixed') return { needH: 0, leastH: 0, noteAside: false, tight: false };
  const at = (s: { note: boolean; tight: boolean }): number => headH + f.body({ ...i, ...s });
  const wants = (s: { note: boolean; tight: boolean }): number => Math.max(at(s), headH + (f.want?.({ ...i, ...s }) ?? 0));
  const capW = wantCap(half, R), steps = stepsOf(f, i);
  const held = (s: { note: boolean; tight: boolean }, needH: number) => ({ needH, leastH: at(s), noteAside: !s.note, tight: s.tight });
  for (const s of steps) if (at(s) <= capW && wants(s) <= capW) return held(s, wants(s));
  // (no step holds the pane, its picture at its want, WANT_CLEAR under Full: every step is taken, so the picture is as large as the want cap lets it and Half no higher than the pane's least
  //  needs. That least alone may lift Half past the want cap, toward FULL_CLEAR under Full, so nothing scrolls: Mohammad, 4 Dec 2026, his pick "Nothing scrolls, smaller gap" (the IR pane on
  //  an iPhone 18 Pro); testsPlace holds it FULL_CLEAR under Full, and only past that does the pane scroll)
  const last = steps[steps.length - 1]!;
  return held(last, Math.max(at(last), Math.min(capW, wants(last))));
}

/** The step a pane is held at in a sheet whose Half is `halfH` (the sheet's one Half, sheetHalf): the first that holds the pane with its picture at its want, else the last, which gives the
 *  picture all the room there is (and scrolls, only where even its least does not fit). */
export function stepAt(pane: PaneId, i: Omit<NeedIn, 'note' | 'tight'>, halfH: number, headH: number): { leastH: number; noteAside: boolean; tight: boolean } {
  const f = NEEDS[pane];
  if (f.kind !== 'fixed') return { leastH: 0, noteAside: false, tight: false };
  const at = (s: { note: boolean; tight: boolean }): number => headH + f.body({ ...i, ...s });
  const wants = (s: { note: boolean; tight: boolean }): number => Math.max(at(s), headH + (f.want?.({ ...i, ...s }) ?? 0));
  const steps = stepsOf(f, i);
  const s = steps.find((x) => wants(x) <= halfH) ?? steps[steps.length - 1]!;
  return { leastH: at(s), noteAside: !s.note, tight: s.tight };
}

/** The organs a pane is asked with (only FibroScan's least differs between them). */
const ORGANS = ['liver', 'spleen'] as const;
/** The Tests sheet's one Half on this screen (Mohammad, 4 Dec 2026, his pick "One Half for the sheet", bug hunt S3: "the Tests sheet keeps one Half height, the tallest tab's, 100 px under
 *  Full, so switching tabs or tapping a vessel never resizes the open sheet"): the tallest Half any pane asks, for either organ (resolveNeed). `half` and `R` are the sheet's base Half and Full. */
export function sheetHalf(i: Pick<NeedIn, 'w' | 'h'>, half: number, R: number, headH: number): number {
  let need = 0;
  for (const pane of Object.keys(NEEDS) as PaneId[]) for (const organ of ORGANS) need = Math.max(need, resolveNeed(pane, { ...i, organ }, half, R, headH).needH);
  return need;
}

/** The Tests card's place with the open pane's least content held: the one composition TestsLayer and the tests read. A side card (no Half) is placed as it is.
 *  `scrollMin` is the fallback for a pane whose least still does not fit the sheet as it stands (Half grown as far as it may, or Full): the pane's view keeps that height (its body less the card's
 *  padding) and the pane scrolls inside the card, by `.dock-pane { overflow: hidden auto }`, instead of clipping its last rows. 0 when the pane fits. */
export function fitPlace(
  vp: Viewport, device: DeviceClass, o: PlaceOpts, pane: PaneId, organ: 'liver' | 'spleen',
): { place: TestsPlace; noteAside: boolean; tight: boolean; scrollMin: number; side?: boolean; over?: number; belly?: number } {
  // (a vessel's card above never moves the sheet's Half: his pick, 4 Dec 2026, bug hunt S3)
  o = { ...o, vesselCard: false };
  const base = testsPlace(vp, device, o);
  if (base.kind === 'side' && device === 'phone-landscape' && !base.focus) return sideFit(base, vp, pane, organ);
  if (base.kind !== 'sheet' || !base.stops) return { place: base, noteAside: false, tight: false, scrollMin: 0 };
  // (one Half for the sheet, whatever pane or organ is open: sheetHalf; the open pane is held at the step that Half allows)
  const needH = sheetHalf({ w: vp.w, h: vp.h }, base.stops[0], base.stops[1], HEAD_H);
  const place = needH ? testsPlace(vp, device, { ...o, needH }) : base;
  const { leastH, noteAside, tight } = stepAt(pane, { w: vp.w, h: vp.h, organ }, place.stops![0], HEAD_H);
  // (the pane scrolls only where its least, not the size its picture wants, does not fit: a picture larger than its floor gives way first)
  const short = leastH > place.rect.h && o.sheetSize !== 2;
  return { place, noteAside, tight, scrollMin: short ? leastH - HEAD_H - AROUND.pad : 0 };
}

/** A phone held sideways (4 Dec 2026 bug hunt S6): the card beside the figure is 325 to 363 px tall, under every tall pane's one-column least, so each tall pane stands in two columns there
 *  (NEEDS[pane].side) and takes its steps (rows tighten, then the note goes) against the card's own height; only where even its last step does not fit does it keep that least and scroll. */
function sideFit(
  place: TestsPlace, vp: Viewport, pane: PaneId, organ: 'liver' | 'spleen',
): { place: TestsPlace; noteAside: boolean; tight: boolean; scrollMin: number; side: boolean; over: number; belly?: number } {
  const f = NEEDS[pane];
  if (f.kind !== 'fixed') return { place, noteAside: false, tight: false, scrollMin: 0, side: false, over: 0 };
  // (the pane is measured at the card's width: the screen's would read a sideways phone as an iPad's sheet)
  const cw = place.rect.w, room = place.rect.h - HEAD_H - SIDE.padY, i = { w: Math.round(cw), h: vp.h, organ };
  const at = (s: { note: boolean; tight: boolean }) => (f.side ? f.side({ ...i, ...s }, cw) : f.body({ ...i, ...s }) - AROUND.pad);
  const steps = stepsOf(f, i), s = steps.find((x) => at(x) <= room) ?? steps[steps.length - 1]!;
  // (`side`: the pane stands in its two columns (data-side on its root); `over`: how far its body still runs past the card, where it scrolls in the card by the dock pane's own
  //  overflow; a side card publishes no floor, scrollMin stays 0: tests/abdomen-own-look.test.ts)
  const out = { place, noteAside: !s.note || !!f.sideNoNote, tight: s.tight, scrollMin: 0, side: !!f.side, over: Math.max(0, at(s) - room) };
  // (Ascites' belly: as large as its column leaves it, handed to the pane as --ab-sb)
  return pane === 'abdomen' ? { ...out, belly: abSideBelly(cw, room) } : out;
}

/** Whether the open pane's top instrument fills the room its card has over the pane's own least.
 *  Mohammad, 4 Dec 2026: "When this test card goes from semi to full on phone the top section should scale up to fill as much as possible".
 *  Mohammad, 5 Dec 2026, the same on a Mac: the Ascites card on a Mac's side card left the instrument at its Half size, an empty band under Drain.
 *  The root cause was a gate that named one place (an upright phone's sheet at Full) for a rule that is general: a card's height is the content's only at
 *  Half (and Peek shows no body), so wherever the card is taller than that (a sheet at Full on any device, and every side card, whose height is the room
 *  the screen gives it) the picture takes the free room. The pane gets `data-fill` on its root and its own sheet grows its picture: Ascites' screen takes
 *  the free height and the belly and dial grow in it to the width the centred pair leaves (abdomen.css, abFullBelly); IR's monitor grows taller (ir.css).
 *  The others already fill: Along the circuit's and the Doppler's charts flex, the scope's disc grows to the card's width; FibroScan's map is at the
 *  full width already. A pane in two columns (`side`) never fills. */
export const fillsRoom = (kind: TestsPlace['kind'], sheetSize: number): boolean => kind === 'side' || sheetSize === 1;

/** Ascites' belly where the card has free room (abdomen.css .ab[data-fill]): the dial (76/128 of the belly) and its 6 px gap beside it, the pair centred with
 *  12 px each side in the instrument's width (`inst`: a phone's sheet, the screen less its 16 px and the pane's 2 x 14; a Mac's card, the card less the pane's
 *  2 x 20), and the screen's free height (`screenH`, its content box); never under the size it has at Half, never over the cap. */
export const AB_FILL = { side: 12, gap: 6, max: 340 } as const;
export function abFullBelly(inst: number, screenH: number, halfBelly: number): number {
  const byW = (inst - 2 * AB_FILL.side - AB_FILL.gap) * 128 / (128 + 76);
  return Math.max(halfBelly, Math.min(byW, screenH, AB_FILL.max));
}
export { abdomenBody, abdomenView };
