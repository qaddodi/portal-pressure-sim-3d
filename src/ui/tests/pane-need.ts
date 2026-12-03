// The least a pane's content needs inside the Tests sheet, so the Half stop can grow to hold it (B11 on short phones: no pane's content clips at Half). The sheet's stops are a share of the screen
// (place.ts HALF_SHARE); a pane whose words and picture cannot fit in that share would run out of the card's foot, and nothing scrolls inside a card. So a pane that knows its least says it here and
// Half is never under it, but never within FULL_CLEAR px of Full (Half and Full stay two stops). Where even that cannot hold the pane's optional
// words (a note under a chart), they step aside, as 2D's do in a short window (app-08-cards.css, `.ctl-sub`): the picture and the readings stay. Pure; tests/sheet-content-fits.test.ts judges it.
import { FIBRO_MAP_MIN } from '../shell/metrics.ts';
import { stiffLayout, stiffNote } from '../charts/stiff/model.ts';
import { wrapWords } from '../charts/trial/model.ts';
import { measure } from '../charts/measure.ts';
import { toolType } from '../charts/type.ts';
import { halfCap, testsPlace, HEAD_H, type PlaceOpts, type TestsPlace } from './place.ts';
import type { Viewport, DeviceClass } from '../layout/device.ts';
import type { PaneId } from './panes.ts';

/** What stands round a pane's picture in the sheet's body (2D's stylesheets, as measured on the iPhone capture 0bc14020): the dock pane's
 *  10 px over and 12 px under, its 10 px gap under the Liver / Spleen switch (30 px high) and the view's 8 px gap over the bar. The bar has no margin of its own since the
 *  one instrument layout (docs/approved/instrument-layout.md, 3 Dec 2026: the bar straight under the screen). */
export const AROUND = { pad: 10 + 12, switch: 30, paneGap: 10, viewGap: 8, barMargin: 0 } as const;
export interface NeedIn { w: number; h: number; organ: 'liver' | 'spleen'; /** the optional note under the pane's chart is shown */ note: boolean }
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
 *  scrolls inside the card by 2D's own rule (`.dock-pane { overflow: hidden auto }`), so it never clips: it needs no more than its head. */
export type PaneFit = { kind: 'fixed'; body: (i: NeedIn) => number } | { kind: 'scrolls'; why: string };

/** The picture's floor in every pane that flexes one: 2D's phone-sheet rule `.chart-box { flex: 1 1 0; min-height: 130px }` (app-08-cards.css, the @container ws block). */
export const CHART_MIN = 130;
/** The scope's disc at its floor (endo.css: `max(100px, …)` on the disc, `--endo-chrome + 100px` on its room). */
export const SCOPE_MIN = 100;
/** The rows that stand round a picture, in px, from 2D's own rules (font size x line height, button and chip heights) and checked
 *  against the rows of the iPhone capture 0bc14020 (390 x 844, Half 439): a row that wraps is counted at the lines it has at 375 px. */
const ROW = {
  /** the switch under the head (Liver / Spleen, Measure / TIPS, Esophagus / Stomach):
   *  the figure the captures were checked against (the Seg is --hit + 6, 42 on a mouse, 50 on touch: the chart box under it takes the difference), and the dock pane's 10 px gap under it */
  switch: 30 + 10,
  /** the view's gap between its parts (.instrument-view { gap: 8px }) */
  gap: 8,
  /** Pressure: the legend row (12 px type, one line) and the strip of three readings (label 12/1.3, value 24/1.15, note 15 + two 1 px gaps) */
  legend: 18, strip: 16 + 28 + 15 + 2,
  /** Doppler: the mode row (34), and the report under the spectrum: direction and pattern, the speed row, three rows of numbers (24 each).
   *  As the switch above: the figure the captures were checked against. The head is now the display's Seg (--hit + 6, 50 on touch) and the figures 8 + 3 x 24 = 80 (the strip stands in the
   *  monitor), 8 px more than these in all: the spectrum under it takes the difference (its floor is 100 px in a short pane, app-09-tests.css), so the sheet's stops do not move
   *  (instrument-layout.md: the Doppler is unchanged; tests/sheet-detents.test.ts). */
  mode: 34, report: 88,
  /** Scope (docs/approved/instrument-layout.md, endo.css --endo-chrome): its head (the Seg, 44 + 6 on touch, and the 12 px gap under it), the screen round the disc (8, the grade line 20,
   *  8 | 8, the position line 16, 8), the 12 px part gap, the two 24 px figure rows, 12, the action row (44) */
  scopeHead: 50 + 12, scopeScreen: 68, partGap: 12, figures: 48, buttons: 44,
  /** Ascites, the one instrument layout (docs/approved/instrument-layout.md, tests/abdomen/abdomen.css): the belly at its 96 px floor, and round it the screen's 8 px over and under, the two 24 px
   *  figure rows, the four settings rows at --hit + 6 (the Diuretics row 57 with its doses on two lines), Drain at --hit and the three 12 px gaps between the parts (16 + 48 + 207 + 44 + 36) */
  belly: 96, abdomenRows: 351,
} as const;
/** IR, in the one instrument layout (docs/approved/instrument-layout.md; tests/ir/ir.css): the head (the Seg, --hit + 6), the figures (four ruled rows of 29 px in one
 *  column on a phone, where the HVPG carries its rating word; two rows of two columns on a wider card), the Watch row (--hit + 8 and its hairline), the line (up to four
 *  lines of 12/1.45: the wedge step's sentence on a phone), the action (--hit), and the 12 px between the parts. On a phone --hit is 44. The screen is the part that
 *  gives way, down to 120 px (the monitor's grid, trace and words still read; under the common 130 so the pane fits an iPhone 18 Pro's Half while a case plays). */
const IR = { head: 44 + 6, screen: 120, fig: 29, row: 44 + 8 + 1, line: 4 * 17.5, foot: 44, gap: 12 } as const;
const irFigs = (w: number) => (w < 460 ? 4 : 2) * IR.fig;

/** The least each pane's content needs, one entry per Tests pane (tests/sheet-content-fits.test.ts fails for a pane with none). */
export const NEEDS: Record<PaneId, PaneFit> = {
  // the pane's padding, the picture at its floor, the legend, the strip of readings (Along the circuit has no switch)
  profile: { kind: 'fixed', body: () => AROUND.pad + CHART_MIN + ROW.gap + ROW.legend + ROW.gap + ROW.strip },
  // the head, the screen at its floor, the figures, the Watch row and the action, and the line where there is room for it
  hvpg: { kind: 'fixed', body: (i) => AROUND.pad + IR.head + IR.screen + irFigs(i.w) + IR.row + IR.foot + 4 * IR.gap + (i.note ? IR.gap + IR.line : 0) },
  doppler: { kind: 'fixed', body: () => AROUND.pad + ROW.mode + ROW.gap + CHART_MIN + ROW.gap + ROW.report },
  // the head, the screen with the disc at its floor, the figures, the action (the disc gives way, never the rows: endo.css)
  endoscopy: { kind: 'fixed', body: () => AROUND.pad + ROW.scopeHead + ROW.scopeScreen + SCOPE_MIN + ROW.partGap + ROW.figures + ROW.partGap + ROW.buttons },
  abdomen: { kind: 'fixed', body: () => AROUND.pad + ROW.belly + ROW.abdomenRows },
  // the map at its floor over the stiffness bar's words (the bar draws no note), and the line under the bar where there is room for it (docs/approved/instrument-layout.md, FibroScan)
  fibroscan: { kind: 'fixed', body: (i) => sumAround + FIBRO_MAP_MIN + stiffWordsH(i.w, i.h, i.organ, false) + (i.note ? fibroLineH(i.w, i.organ) : 0) },
  readouts: { kind: 'scrolls', why: 'the tiles are a list of groups that scrolls in the card' },
  trials: { kind: 'scrolls', why: 'the trials are a list that scrolls in the card' },
};

/** The least body height of a pane, or 0 when it scrolls. */
export const paneNeed = (pane: PaneId, i: NeedIn): number => { const f = NEEDS[pane]; return f.kind === 'fixed' ? f.body(i) : 0; };

/** The need to give the sheet, and whether the pane's optional note steps aside: the note stays while Half can hold the pane with it,
 *  otherwise it goes and the pane is held without it. `headH` is the card's head row. */
export function resolveNeed(pane: PaneId, i: Omit<NeedIn, 'note'>, half: number, R: number, headH: number): { needH: number; noteAside: boolean } {
  const withNote = paneNeed(pane, { ...i, note: true });
  if (!withNote) return { needH: 0, noteAside: false };
  const cap = halfCap(half, R);
  if (headH + withNote <= cap) return { needH: headH + withNote, noteAside: false };
  const without = paneNeed(pane, { ...i, note: false });
  // (a pane with no optional note has nothing to step aside)
  return { needH: headH + without, noteAside: without < withNote };
}

/** The Tests card's place with the open pane's least content held: the one composition TestsLayer and the tests read. A side card (no Half) is placed as it is.
 *  `scrollMin` is the fallback for a pane whose least still does not fit the sheet as it stands (Half grown as far as it may, or Full): the pane's view keeps that height (its body less the card's
 *  padding) and the pane scrolls inside the card, by 2D's own `.dock-pane { overflow: hidden auto }`, instead of clipping its last rows. 0 when the pane fits. */
export function fitPlace(
  vp: Viewport, device: DeviceClass, o: PlaceOpts, pane: PaneId, organ: 'liver' | 'spleen',
): { place: TestsPlace; noteAside: boolean; scrollMin: number } {
  const base = testsPlace(vp, device, o);
  if (base.kind !== 'sheet' || !base.stops) return { place: base, noteAside: false, scrollMin: 0 };
  const { needH, noteAside } = resolveNeed(pane, { w: vp.w, h: vp.h, organ }, base.stops[0], base.stops[1], HEAD_H);
  const place = needH ? testsPlace(vp, device, { ...o, needH }) : base;
  const short = needH > place.rect.h && o.sheetSize !== 2;
  return { place, noteAside, scrollMin: short ? needH - HEAD_H - AROUND.pad : 0 };
}
