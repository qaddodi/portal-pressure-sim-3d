// Print notes' figures, drawn by the reader's own running app (13 Dec 2026, Mohammad: "I need figures in the notes as you mocked"). The app walks the talk behind the notes' sheet (run.ts)
// the way Settings > Capture walks it on his iPhone, slide after slide with no crash: to each slide asked for, stepped to its end as the room last sees it, then still (capture-jump.ts
// stepToEnd, capture-settle.ts stillPage, at the capture's clock speed). Each figure is the room the cards leave (the plan's free rectangle), as the mock was: the figure drawn by the
// device's own GPU at the capture's pixel ratio (scene/figure-shot.ts) and cropped to the room, with the app's own names read off the label layers as real text (capture-dom.ts readLayers, svg.ts).
// Why here and not in a frame: a frame is a second whole app (its GL, its engine) beside the reader's, and an iPhone let the page go twice (13 Dec: in the page, then in a tab of its own).
// One app draws everything; what the walk changed (the talk and where it was, the look, the flow marks, the clock's speed) is put back when it ends, stopped or not.
import { clock } from '../../../clock/frame.ts';
import { nextTask } from '../../../clock/idle.ts';
import { useUi } from '../../ui-store.ts';
import { talkId } from '../../../state/deck.ts';
import { startTalk, leaveTalk } from '../../shell/talk.ts';
import { useShell } from '../../shell/store.ts';
import { useSettings } from '../../../state/settings.ts';
import { useBlood } from '../../../scene/blood/options.ts';
import { sceneApi } from '../../../scene/api.ts';
import { figureShot } from '../../../scene/figure-shot.ts';
import { arteryInRoom } from '../../../scene/artery-shot.ts';
import { readLayers } from '../../capture/capture-dom.ts';
import { readStyle } from '../../layout-snap.ts';
import type { Item } from '../../shell/figure-image.ts';
import { caseOf, type Deck } from '../../../decks/schema.ts';
import { LOOKS, type LookChoice } from '../../../looks/looks.ts';
import { MICRO_RATIO, MICRO_QUALITY, isMicroscope, widenOf, type FigureAsk } from './blocks.ts';
import { notesCamera } from '../camera-ask.ts';
import { notesFrame } from '../../../scene/camera/notes-frame.ts';
import { aloneInBlock, frameInset } from './fit.ts';
import { notesNames } from '../../../scene/labels/notes-names.ts';
import { tagArtery, tagPanel, tagView } from './group.ts';
import { useLens } from '../../../scene/lenses/store.ts';
import { labelForm, labelOf, sliderOf, type Setting } from './slider-stops.ts';
import { settingHere } from './slider-step.ts';
import { stampStep } from './proc-steps.ts';
import { leaveRest, reachRest } from './lapse-rest.ts';
import { walkOrder } from './timeline.ts';
import { chartsAscites, foldAlike, foldButtons, foldRepeat, foldSliders, keepsFor } from './pair-alike.ts';
import { figureSvg, figureWords, paperWedge } from './svg.ts';
import { hasTenthsPair } from '../../text/tokens.ts';
import { GRID_W, INK_W, ISLAND_W, MICRO_FEATHER, ROWS, WHOLE_FEATHER, bakedAlpha, collagenKeep, edged, figureAlpha, groundFaults, inkAttr, inkBox, inkCrop,
  inkGrid, inkWithBody, isPlate, islandSoft, nameRects, stainCut, parseColour, whitenGround, wrapRows,
  wrapRowsLeft, type Rect } from './wrap.ts';
import type { WalkHooks } from './run.ts';

/** The page clock's speed for the walk: every glide and fade lands in a few frames (the capture's speed mode). */
const SPEED = 20;
/** The figure's pixel ratio: the capture's own (capture-all.ts, his iPhone captures), at most 2. */
const RATIO_CAP = 2;
/** The JPEG's quality (the figure is the only raster on the page); a microscope figure's is blocks.ts MICRO_QUALITY. */
const QUALITY = 0.85;
/** The longest the talk may take to open, and one figure to be drawn, ms of real time; past it the figure prints without a picture. */
const OPEN_WAIT_MS = 30000, FIGURE_MS = 45000;

const waitReal = (ms: number): Promise<void> => new Promise((ok) => { clock.afterReal(ok, ms, 'notes-figure'); });
async function untilReal(cond: () => boolean, ms: number): Promise<boolean> {
  const t0 = clock.nowReal();
  while (!cond()) { if (clock.nowReal() - t0 > ms) return false; await waitReal(30); }
  return true;
}
/** The stop of a slide by its id, or -1. */
const stopOf = (slide: string): number => useUi.getState().stops.findIndex((st) => st.kind === 'slide' && st.slide.id === slide);
/** A canvas let go at once (iOS Safari holds a canvas's pixels until it is collected unless it is made 0 x 0). */
const free = (c: HTMLCanvasElement): void => { c.width = 0; c.height = 0; };

/** The room the cards leave, where it meets the stage, page CSS px (the whole stage when no card stands). */
export function roomOf(stage: { x: number; y: number; w: number; h: number }, room: { x: number; y: number; w: number; h: number } | null | undefined): { x: number; y: number; w: number; h: number } {
  if (!room || room.w <= 0 || room.h <= 0) return stage;
  const x = Math.max(stage.x, room.x), y = Math.max(stage.y, room.y);
  const r = Math.min(stage.x + stage.w, room.x + room.w), b = Math.min(stage.y + stage.h, room.y + room.h);
  return r - x < 40 || b - y < 40 ? stage : { x, y, w: r - x, h: b - y };
}

/** The wrap design's alpha for the picture on `out` (wrap.ts): a small copy is read, the figure's own alpha and its outline are worked out in node-tested code, and the alpha is kept as a small PNG
 *  (white, the alpha in its alpha channel) that the page stretches over the figure. Null where the copy cannot be read: the figure then prints as a plain picture on its own ground. */
/** A copy of `out` `w` cells wide, read back (null where the canvas may not be read). */
function readCopy(out: HTMLCanvasElement, w: number): { data: Uint8ClampedArray; w: number; h: number } | null {
  const h = Math.max(8, Math.round((out.height * w) / out.width)), c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  try {
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.imageSmoothingQuality = 'high';
    g.drawImage(out, 0, 0, w, h);
    return { data: g.getImageData(0, 0, w, h).data, w, h };
  } catch { return null; } finally { free(c); }
}
/** An alpha (w x h, 0..1) as the PNG the page stretches over the picture: white, the alpha in its alpha channel. */
function alphaPng(alpha: Float32Array, w: number, h: number): string {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  try {
    const g = c.getContext('2d');
    if (!g) return '';
    const m = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { m.data[i * 4] = m.data[i * 4 + 1] = m.data[i * 4 + 2] = 255; m.data[i * 4 + 3] = Math.round(alpha[i]! * 255); }
    g.putImageData(m, 0, 0);
    return c.toDataURL('image/png');
  } finally { free(c); }
}
/** `island`: the outline the words are laid against; `soft`: the island's own shape on the coarse copy it was found on, which the picture is cut with at full size (wrap.ts bakedAlpha). */
type Wrap = {
  id: string; mask: string; rows: number[]; left: number[]; plate?: boolean; field?: boolean; island?: Float32Array;
  soft?: { data: Float32Array; w: number; h: number }; body?: { data: Float32Array; w: number; h: number };
  /** the fade at the picture's frame where it is not wrap.ts FEATHER (a figure cropped to its subject: WHOLE_FEATHER) */
  feather?: number;
};

/** An island's ink grid with its whole body set (wrap.ts inkWithBody); any other figure's grid as it is. */
function bodied(grid: Uint8Array, px: { w: number; h: number }, wrap: Wrap | null | undefined): Uint8Array {
  const b = wrap?.body ?? wrap?.soft;
  return b ? inkWithBody(grid, px.w, px.h, b.data, b.w, b.h) : grid;
}
function wrapOf(out: HTMLCanvasElement, ground: string, names: readonly Rect[], id: string, feather?: number, wash = false): Wrap | null {
  const w = GRID_W, h = Math.max(8, Math.round((out.height * w) / out.width));
  const small = Object.assign(document.createElement('canvas'), { width: w, height: h });
  try {
    const g = small.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.imageSmoothingQuality = 'high';
    g.drawImage(out, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h);
    // (the ground the picture was laid on; its corner when the browser hands the colour back in a form this does not read)
    const rgb = parseColour(ground) ?? [px.data[0]!, px.data[1]!, px.data[2]!] as const;
    // (a picture filled to its edges prints whole, a plate with rounded corners: its outline is its box)
    const plate = isPlate({ data: px.data, w, h }, rgb), big = readCopy(out, ISLAND_W);
    // (a plate that is a drawing on one flat field, the trichrome stain's lobule on its pink, is cut to the drawing like an island, the field turned to paper; tissue to its frame stays a plate)
    const stain = plate && big ? stainCut(big) : null;
    if (plate && !stain) { const box = Array.from({ length: ROWS }, () => 1); return { id, mask: '', rows: box, left: box, plate: true }; }
    // (a drawing standing as one island on the ground is cut to its own shape, at ISLAND_W cells: no wash, glow or streak of the stage's ground round it; its outline is that shape)
    const soft = stain ? stain.soft : big ? islandSoft(big, rgb, false, wash) : null;
    if (big && soft) {
      // (the shape the words keep clear of holds the tract's collar too: the picture's own cut, `soft`, does not, so the collar is never cut by it)
      const body = stain ? soft : islandSoft(big, rgb, true, wash) ?? soft;
      const cut = edged(body, big.w, big.h, feather), rows = wrapRows(cut, big.w, big.h, names), left = wrapRowsLeft(cut, big.w, big.h, names);
      if (rows.some((v) => v > 0)) {
        const size = { w: big.w, h: big.h };
        return { id, mask: '', rows, left, island: cut, soft: { data: soft, ...size }, body: { data: body, ...size }, ...(stain ? { field: true } : {}), ...(feather != null ? { feather } : {}) };
      }
    }
    const alpha = figureAlpha({ data: px.data, w, h }, rgb, feather), rows = wrapRows(alpha, w, h, names), left = wrapRowsLeft(alpha, w, h, names);
    if (!rows.some((v) => v > 0)) return null;
    // (the outline is read from the wash round what is drawn; the picture itself wears only the fade at its own edge, baked into its pixels: wrap.ts bakedAlpha)
    return { id, mask: '', rows, left, ...(feather != null ? { feather } : {}) };
  } finally { free(small); }
}

/** The print copy laid on paper, in place and at its full size (nothing is left for a mask to do on the page): the stage's ground turned to paper white (wrap.ts whitenGround), then the figure's
 *  own cut baked in (wrap.ts bakedAlpha: an island cut to its shape with a clean edge, any other figure faded at its own frame). Left as drawn where the canvas cannot be read. */
function paperPicture(out: HTMLCanvasElement, ground: string, wrap: Wrap): void {
  const g = out.getContext('2d', { willReadFrequently: true }), rgb = parseColour(ground);
  if (!g || !rgb) return;
  try {
    const px = g.getImageData(0, 0, out.width, out.height), d = px.data;
    // (the tract's collar is told from the ground's own shading by its hue against the ground, so it is read before the ground turns to paper)
    const keep = wrap.soft && !wrap.field ? collagenKeep({ data: d, w: out.width, h: out.height }, rgb) : undefined;
    // (a drawing on its own field is cut by its shape alone: whitening the field's colour would hollow the drawing's own pink)
    if (!wrap.field) whitenGround(d, rgb);
    const alpha = bakedAlpha(wrap.soft ?? null, out.width, out.height, wrap.feather, keep);
    for (let i = 0, n = out.width * out.height; i < n; i++) {
      const a = alpha[i]!;
      if (a >= 1) continue;
      for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.round(255 + (d[i * 4 + c]! - 255) * a);
    }
    g.putImageData(px, 0, 0);
  } catch { /* a canvas the page may not read: the figure keeps its ground */ }
}

/** What is wrong with the figure as it prints (wrap.ts groundFaults), read on an ISLAND_W copy of the print picture, which already lies on paper. */
function printFaults(out: HTMLCanvasElement, wrap: Wrap): string[] {
  const px = readCopy(out, ISLAND_W);
  if (!px) return [];
  return groundFaults({ data: px.data, w: px.w, h: px.h }, { island: !!wrap.soft, plate: !!wrap.plate, ...(wrap.feather != null ? { feather: wrap.feather } : {}) });
}

/** The figure's picture cut down to its subject (wrap.ts inkCrop): the drawn box, the names and 3% of it, found on a GRID_W copy of `out`; the new canvas and room, or null where the
 *  drawing touches the frame (the room cuts it, tissue to the frame), the crop would not be worth it, or the picture cannot be read.
 *  `from` is the canvas the picture was cut from, at `k` canvas px per page px. */
type Box = { x: number; y: number; w: number; h: number };
function cropTo(out: HTMLCanvasElement, ground: string, names: readonly Rect[], room: Box, from: { canvas: HTMLCanvasElement; css: { x: number; y: number } }, k: number,
  g: CanvasRenderingContext2D): { out: HTMLCanvasElement; room: { x: number; y: number; w: number; h: number } } | null {
  const px = readCopy(out, GRID_W), rgb = parseColour(ground);
  if (!px || !rgb) return null;
  const c = inkCrop(inkBox({ data: px.data, w: px.w, h: px.h }, rgb), names, px.w, px.h);
  if (!c) return null;
  const next = { x: room.x + c[0] * room.w, y: room.y + c[1] * room.h, w: (c[2] - c[0]) * room.w, h: (c[3] - c[1]) * room.h };
  const made = Object.assign(document.createElement('canvas'), { width: Math.round(next.w * k), height: Math.round(next.h * k) });
  const h = made.getContext('2d');
  if (!h || made.width < 8 || made.height < 8) { free(made); return null; }
  h.fillStyle = g.fillStyle;
  h.fillRect(0, 0, made.width, made.height);
  h.drawImage(from.canvas, (next.x - from.css.x) * k, (next.y - from.css.y) * k, next.w * k, next.h * k, 0, 0, made.width, made.height);
  return { out: made, room: next };
}

/** The figure in its room now, with its names: one SVG, or the reason it could not be made. `id` names the figure on the notes page (its mask is found by it). */
export async function drawFigure(label: string, ratio: number, id: string, setting?: Setting, quality = QUALITY, tight = false): Promise<{ svg: string } | { why: string }> {
  // (the renderer is set to the picture's ratio once, at the first figure, and kept there for the walk: no resize down and back up, and no second full draw, per figure.
  // walkInApp puts the resting ratio back once, when it ends; the sheet covers the page, so its picture is never seen at the other size)
  const shot = figureShot.take(ratio, { keepSize: true, restore: false });
  if (!shot) return { why: 'the figure couldn\u2019t be drawn' };
  let room = roomOf(shot.css, useUi.getState().boxes.free);
  const k = shot.canvas.width / shot.css.w;
  // (the artery the scene drew in the room, read as the picture was drawn: a printed scale key names it, handout.ts figKeyHTML)
  // (the view the picture is of, read as it is drawn: the legend says what is drawn, legend.ts)
  const view = sceneApi.figureView;
  const artery = arteryInRoom(sceneApi.arteryCourses(), { x: room.x - shot.css.x, y: room.y - shot.css.y, w: room.w, h: room.h });
  let out = Object.assign(document.createElement('canvas'), { width: Math.round(room.w * k), height: Math.round(room.h * k) });
  try {
    const g = out.getContext('2d');
    if (!g) return { why: 'no canvas to lay the figure on' };
    // (the stage's own ground under the figure, as the page shows it: a JPEG keeps no transparency)
    const bg = readStyle(document.body).backgroundColor;
    g.fillStyle = !bg || bg === 'transparent' || /,\s*0\)$/.test(bg) ? readStyle(document.documentElement).getPropertyValue('--bg').trim() || LOOKS.light.bg : bg;
    const ground = String(g.fillStyle);
    g.fillRect(0, 0, out.width, out.height);
    g.drawImage(shot.canvas, (room.x - shot.css.x) * k, (room.y - shot.css.y) * k, room.w * k, room.h * k, 0, 0, out.width, out.height);
    const items = readLayers([...document.querySelectorAll('.lb-layer:not(.lb-key-layer)')])
      .filter((i): i is Item => i.k === 'text' || i.k === 'line' || i.k === 'path' || i.k === 'box');
    // (what follows reads only the picture and the names already read: each pixel pass is a task of its own, so the app round the notes keeps drawing and hearing taps while a figure is
    //  made; owner, 15 Dec: "the app freezes while the printing is preparing?", clock/slice.ts)
    await nextTask();
    // (the tile cropped to its subject: a drawing that lies wholly inside the picture is cut down to its box, its names and 3% (wrap.ts inkCrop),
    //  and its fade narrows to the paper's edge; one the room cuts is left. Only a figure alone in its block: the panels of a group share one stage and one scale, group.ts)
    const cut = tight ? cropTo(out, ground, nameRects(items, room), room, shot, k, g) : null;
    let feather: number | undefined;
    if (cut) { free(out); out = cut.out; room = cut.room; feather = WHOLE_FEATHER; } else if (quality === MICRO_QUALITY) feather = MICRO_FEATHER;
    await nextTask();
    // (the wrap design: the picture's alpha and outline, from the picture before it is encoded; the names count as part of the figure's outline)
    const wrap = wrapOf(out, ground, nameRects(items, room), id, feather, view === 'lobule' && !sceneApi.lobuleUnitDrawn);
    await nextTask();
    // (then the print copy's ground turned to paper white, so the fade softens only the drawing's cut edges: critique rec 8; the alpha above was read from the picture as drawn)
    if (wrap && !wrap.plate) { paperPicture(out, ground, wrap); await nextTask(); }
    // (the figure judged as it prints: the ground bleeding round an island, a scene's frame not fading to paper, near-black areas; named on the figure and in the console, never hidden)
    const faults = wrap ? printFaults(out, wrap) : [];
    await nextTask();
    // (where a name may not stand on paper: the strong ink of the picture as it prints)
    const inkPx = readCopy(out, INK_W), ink = inkPx
      ? inkAttr(bodied(inkGrid(inkPx, undefined, wrap?.plate ? parseColour(ground) ?? undefined : undefined), inkPx, wrap), inkPx.w, inkPx.h)
      : undefined;
    if (faults.length) console.warn(`[notes] ${id}: ${faults.join('; ')}`);
    const blob = await new Promise<Blob | null>((ok) => out.toBlob(ok, 'image/jpeg', quality));
    if (!blob) return { why: 'the figure couldn\u2019t be encoded' };
    const picture = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
    const words = figureWords(items, room);
    const { island: _cut, soft: _soft, field: _field, feather: _feather, ...kept } = wrap ?? { island: undefined, soft: undefined };
    const named = words ? `${label}: ${words}` : label;
    const wrapped = wrap ? { wrap: { ...(kept as Omit<Wrap, 'island' | 'soft' | 'field' | 'feather'>), ...(feather != null ? { whole: true } : {}) } } : {};
    const svg = figureSvg({ stage: room, picture, items, label: named, ...wrapped, faults, ...(ink ? { ink } : {}), ...(setting ? { setting } : {}) });
    return { svg: tagView(tagArtery(svg, artery), view, useLens.getState().lens) };
  } finally { free(out); free(shot.canvas); }
}

/** Whether a slide is the one before or after a slide whose line sets the WHVP beside the Sinusoids pressure: its figure shows the same reading, so it prints the same tenth (svg.ts paperWedge). */
export const nearPair = (slides: readonly { id: string; line?: string }[], id: string): boolean => {
  const i = slides.findIndex((x) => x.id === id);
  return i >= 0 && [i - 1, i, i + 1].some((j) => hasTenthsPair(slides[j]?.line ?? ''));
};

/** One figure: its slide stepped to its end and still, then drawn; a slide whose own state did not arrive prints none (never a wrong picture). */
async function takeOne(a: FigureAsk, title: string, live: () => boolean, ratio: number, deck: Deck, quality = QUALITY, tight = false): Promise<string | null> {
  const [k, j] = await Promise.all([import('../../debug/audit/capture-settle.ts'), import('../../debug/audit/capture-jump.ts')]);
  const real = (ms: number): number => ms * SPEED;
  const kit = { cardUp: () => true };
  const still = async (): Promise<string> => (await k.stillPage(real, false, false, kit)).moving;
  // (a compare button's figure is the snapshot method's (snap-walk.ts presses the button); this walk prints the slide's own state only)
  if (a.button && !a.button.own) return null;
  // (a procedure's earlier steps are the snapshot method's too: this walk draws the slide's end, the procedure done, which is the last step)
  if (a.at.k === 'step' && a.at.n < a.at.of - 1) return null;
  const at = stopOf(a.slide);
  if (at < 0 || !live()) return null;
  const store = useUi.getState, stops = store().stops.length;
  // (a timeline's figure: the slide's days at day 0 or done, shown by the app's own rest, no day played; lapse-rest.ts)
  if (a.at.k === 'rest') {
    if (!(await reachRest(at, a.at.rest, live))) { console.warn(`[notes] ${a.slide} printed without a picture: its days would not show ${a.at.rest}`); return null; }
    const moved = await still();
    if (!live()) return null;
    if (moved && k.STATE_WAIT.test(moved)) { console.warn(`[notes] ${a.slide} printed without a picture: ${moved}`); return null; }
    const shot = await drawFigure(title, ratio, a.block);
    if ('why' in shot) { console.warn(`[notes] ${a.slide} printed without a picture: ${shot.why}`); return null; }
    return shot.svg;
  }
  // (a slide's second figure goes on from where its first left the talk; the first goes to the slide)
  if (store().pos.stop !== at) {
    if (j.needsBackJump(store().pos.stop, at, stops)) store().go(stops - 1);
    store().go(at);
  }
  const walker = { stop: () => store().pos.stop, beat: () => store().pos.beat, move: (m: 'next' | 'back') => store().move(m), still: async () => { await still(); } };
  if (a.at.k === 'view') {
    // (one of the slide's camera views: its own, or the beat after it; a card in front of the slide, its case or question, is a beat of its own)
    const s = store().stops[at];
    const front = s?.kind === 'slide' && caseOf(s.slide) ? 1 : 0;
    if (await j.stepToBeat(walker, at, front + a.at.n) !== 'there') return null;
  } else await j.stepToEnd(walker, at);
  if (store().pos.stop !== at) store().go(at);
  let moving = await still();
  // (a figure along a slide's slider: the slide's state at the slider's value is worked out and the model sent to it,
  //  as a finger's drag does it, and the page waited for until it has reached the slide)
  const i = a.at.k === 'slider' ? deck.slides.findIndex((x) => x.id === a.slide) : -1, w = i >= 0 ? sliderOf(deck.slides[i]!) : null;
  if (a.at.k === 'slider' && w) {
    const [{ setWhatIfSettled }, { pressWaiting }] = await Promise.all([import('../../talk/controls-run.ts'), import('../../talk/press-pending.ts')]);
    await setWhatIfSettled(deck, i, w.paths, a.at.x);
    await untilReal(() => !pressWaiting(), FIGURE_MS / 2);
    moving = await still();
  }
  if (!live()) return null;
  if (moving && k.STATE_WAIT.test(moving)) { console.warn(`[notes] ${a.slide} printed without a picture: ${moving}`); return null; }
  const setting = w ? await settingHere(deck, deck.slides[i]!, (a.at as { x: number }).x) : null;
  const made = await drawFigure(title, ratio, a.block, setting ?? undefined, quality, tight);
  if ('why' in made) { console.warn(`[notes] ${a.slide} printed without a picture: ${made.why}`); return null; }
  return setting ? tagPanel(made.svg, { label: labelOf(setting, labelForm(deck.slides[i]!)), lens: a.lens }) : made.svg;
}

/** Walks `deck` in this app and hands each figure over as it is drawn; puts back what it changed when it ends (all drawn, stopped, or failed). Rejects when the talk would not open. */
export async function walkInApp(deck: Deck, asks: readonly FigureAsk[], on: WalkHooks, ratio = Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, RATIO_CAP)): Promise<void> {
  const u = useUi.getState(), was = { talk: talkId(), stop: u.pos.stop };
  const s = useSettings.getState(), look = { look: s.look, lookChosen: s.lookChosen, autoDetail: s.autoDetail };
  const b = useBlood.getState(), marks = { chevrons: b.chevrons, keyChevrons: b.keyChevrons };
  let speedBack: (() => void) | null = null;
  try {
    // the look the notes print in (Light), the flow marks off and the figure's own detail pinned: in memory only, and put back below
    s.setUnsaved({ look: 'light' as LookChoice, lookChosen: true, autoDetail: false });
    notesCamera.still = true;
    notesFrame.inset = frameInset;
    notesNames.on = true;
    if (marks.chevrons) { b.setUnsaved({ chevrons: false, keyChevrons: false }); sceneApi.setBlood({}); }
    const k = await import('../../debug/audit/capture-settle.ts');
    speedBack = k.startCaptureClock(SPEED, false);
    // (the menu Print notes was tapped in is closed, as opening a talk closes it: Present)
    useShell.getState().closeAll();
    if (talkId() !== deck.id && !startTalk(deck.id, 0)) throw new Error(`the talk ${deck.id} would not open`);
    if (!(await untilReal(() => talkId() === deck.id && useUi.getState().stops.length > 0, OPEN_WAIT_MS))) throw new Error('the talk did not open');
    const restOf = keepsFor(asks), kept = new Map<number, string>(), recent: { block: string; svg: string }[] = [];
    const keptButtons = new Map<number, string>(), foldedButtons = new Map<number, string[]>();
    const keptSliders = new Map<number, string>(), foldedSliders = new Map<number, string[]>();
    for (const i of walkOrder(asks)) {
      if (on.stopped()) break;
      const a = asks[i]!;
      on.at(i);
      notesCamera.stationWiden = widenOf(asks, a);
      paperWedge.tenths = nearPair(deck.slides, a.slide);
      const slide = deck.slides.find((x) => x.id === a.slide), title = slide?.title ?? a.slide;
      // (a microscope figure is drawn at least at MICRO_RATIO whatever the device's own, and kept finer: its lines are one pixel wide, and it is printed large)
      const micro = !!slide && isMicroscope(slide);
      // (a figure that takes too long prints without a picture; the walk goes on to the next)
      let live = true;
      const drawn = takeOne(a, title, () => live, micro ? Math.max(ratio, MICRO_RATIO) : ratio, deck, micro ? MICRO_QUALITY : QUALITY, aloneInBlock(asks, a)).catch((): null => null);
      const svg = await Promise.race([drawn, waitReal(FIGURE_MS).then((): null => null)]);
      live = false;
      // (a figure of a group with a name of its own, the lobule's views: its label and lens go on it as a panel, group.ts tagPanel; a button's is marked by states.ts)
      let out = svg && a.label && !a.button ? stampStep(tagPanel(svg, { label: a.label, lens: a.lens }), a) : svg;
      // (a timeline whose two pictures look alike prints the days done once, with a note: pair-alike.ts)
      if (restOf.has(a.of) && out) {
        const apart = chartsAscites(deck.id, a.slide);
        out = await foldAlike(asks, i, out, kept, on.took, apart);
        if (out?.startsWith('<svg') && !out.startsWith('<svg data-same')) kept.set(i, out);
      }
      // (a compare button whose picture looks like another button's of its slide is kept as a mark of it, with a note on the one that prints: pair-alike.ts foldButtons)
      out = await foldButtons(asks, i, out, keptButtons, foldedButtons, on.took);
      // (a slider's stop whose picture looks like a stop already kept is kept as a mark of it, with a note on the one that prints: pair-alike.ts foldSliders)
      out = await foldSliders(asks, i, out, keptSliders, foldedSliders, on.took);
      // (a block's one picture that only repeats an earlier block's, the same picture with names it already has: kept as a mark of that figure, never printed twice)
      out = await foldRepeat(asks, i, out, recent);
      on.took(i, out);
    }
  } finally {
    notesCamera.still = false;
    notesCamera.stationWiden = 1;
    paperWedge.tenths = false;
    notesFrame.inset = null;
    notesNames.on = false;
    leaveRest();
    figureShot.release();
    speedBack?.();
    useSettings.getState().setUnsaved(look);
    if (marks.chevrons) { useBlood.getState().setUnsaved(marks); sceneApi.setBlood({}); }
    // (the reader is put back where they were: their talk at its stop, or no talk)
    if (!was.talk) leaveTalk();
    else {
      if (talkId() !== was.talk) { startTalk(was.talk, 0); await untilReal(() => talkId() === was.talk && useUi.getState().stops.length > 0, OPEN_WAIT_MS); }
      if (talkId() === was.talk) useUi.getState().go(was.stop);
    }
  }
}
