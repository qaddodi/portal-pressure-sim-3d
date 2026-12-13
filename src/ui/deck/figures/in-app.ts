// Print notes' figures, drawn by the reader's own running app (13 Dec 2026, Mohammad: "I need figures in the notes as you mocked"). The app walks the talk behind the notes' sheet (run.ts)
// the way Settings > Capture walks it on his iPhone, slide after slide with no crash: to each slide asked for, stepped to its end as the room last sees it, then still (capture-jump.ts
// stepToEnd, capture-settle.ts stillPage, at the capture's clock speed). Each figure is the room the cards leave (the plan's free rectangle), as the mock was: the figure drawn by the
// device's own GPU at the capture's pixel ratio (scene/figure-shot.ts) and cropped to the room, with the app's own names read off the label layers as real text (capture-dom.ts readLayers, svg.ts).
// Why here and not in a frame: a frame is a second whole app (its GL, its engine) beside the reader's, and an iPhone let the page go twice (13 Dec: in the page, then in a tab of its own).
// One app draws everything; what the walk changed (the talk and where it was, the look, the flow marks, the clock's speed) is put back when it ends, stopped or not.
import { clock } from '../../../clock/frame.ts';
import { useUi } from '../../ui-store.ts';
import { talkId } from '../../../state/deck.ts';
import { startTalk, leaveTalk } from '../../shell/talk.ts';
import { useShell } from '../../shell/store.ts';
import { useSettings } from '../../../state/settings.ts';
import { useBlood } from '../../../scene/blood/options.ts';
import { sceneApi } from '../../../scene/api.ts';
import { figureShot } from '../../../scene/figure-shot.ts';
import { readLayers } from '../../capture/capture-dom.ts';
import { readStyle } from '../../layout-snap.ts';
import type { Item } from '../../shell/figure-image.ts';
import type { Deck } from '../../../decks/schema.ts';
import { LOOKS, type LookChoice } from '../../../looks/looks.ts';
import type { FigureAsk } from './blocks.ts';
import { figureSvg, figureWords } from './svg.ts';
import { GRID_W, figureAlpha, nameRects, parseColour, whitenGround, wrapRows, type Rect } from './wrap.ts';
import type { WalkHooks } from './run.ts';

/** The page clock's speed for the walk: every glide and fade lands in a few frames (the capture's speed mode). */
const SPEED = 20;
/** The figure's pixel ratio: the capture's own (capture-all.ts, his iPhone captures), at most 2. */
const RATIO_CAP = 2;
/** The JPEG's quality (the figure is the only raster on the page). */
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
function wrapOf(out: HTMLCanvasElement, ground: string, names: readonly Rect[], id: string): { id: string; mask: string; rows: number[] } | null {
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
    const alpha = figureAlpha({ data: px.data, w, h }, rgb), rows = wrapRows(alpha, w, h, names);
    if (!rows.some((v) => v > 0)) return null;
    const m = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { m.data[i * 4] = m.data[i * 4 + 1] = m.data[i * 4 + 2] = 255; m.data[i * 4 + 3] = Math.round(alpha[i]! * 255); }
    g.putImageData(m, 0, 0);
    return { id, mask: small.toDataURL('image/png'), rows };
  } finally { free(small); }
}

/** The print copy's stage ground turned to paper white (wrap.ts whitenGround), in place; left as drawn where the canvas cannot be read. */
function paperGround(out: HTMLCanvasElement, ground: string): void {
  const g = out.getContext('2d', { willReadFrequently: true }), rgb = parseColour(ground);
  if (!g || !rgb) return;
  try {
    const px = g.getImageData(0, 0, out.width, out.height);
    whitenGround(px.data, rgb);
    g.putImageData(px, 0, 0);
  } catch { /* a canvas the page may not read: the figure keeps its ground */ }
}

/** The figure in its room now, with its names: one SVG, or the reason it could not be made. `id` names the figure on the notes page (its mask is found by it). */
async function drawFigure(label: string, ratio: number, id: string): Promise<{ svg: string } | { why: string }> {
  // (the renderer is set to the picture's ratio once, at the first figure, and kept there for the walk: no resize down and back up, and no second full draw, per figure.
  // walkInApp puts the resting ratio back once, when it ends; the sheet covers the page, so its picture is never seen at the other size)
  const shot = figureShot.take(ratio, { keepSize: true, restore: false });
  if (!shot) return { why: 'the figure could not be drawn' };
  const room = roomOf(shot.css, useUi.getState().boxes.free), k = shot.canvas.width / shot.css.w;
  const out = Object.assign(document.createElement('canvas'), { width: Math.round(room.w * k), height: Math.round(room.h * k) });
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
    // (the wrap design: the picture's alpha and outline, from the picture before it is encoded; the names count as part of the figure's outline)
    const wrap = wrapOf(out, ground, nameRects(items, room), id);
    // (then the print copy's ground turned to paper white, so the fade softens only the drawing's cut edges: critique rec 8; the alpha above was read from the picture as drawn)
    if (wrap) paperGround(out, ground);
    const blob = await new Promise<Blob | null>((ok) => out.toBlob(ok, 'image/jpeg', QUALITY));
    if (!blob) return { why: 'the figure could not be encoded' };
    const picture = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
    const words = figureWords(items, room);
    return { svg: figureSvg({ stage: room, picture, items, label: words ? `${label}: ${words}` : label, ...(wrap ? { wrap } : {}) }) };
  } finally { free(out); free(shot.canvas); }
}

/** One figure: its slide stepped to its end and still, then drawn; a slide whose own state did not arrive prints none (never a wrong picture). */
async function takeOne(a: FigureAsk, title: string, live: () => boolean, ratio: number): Promise<string | null> {
  const [k, j] = await Promise.all([import('../../debug/audit/capture-settle.ts'), import('../../debug/audit/capture-jump.ts')]);
  const real = (ms: number): number => ms * SPEED;
  const kit = { cardUp: () => true };
  const still = async (): Promise<string> => (await k.stillPage(real, false, false, kit)).moving;
  const at = stopOf(a.slide);
  if (at < 0 || !live()) return null;
  const store = useUi.getState, stops = store().stops.length;
  if (j.needsBackJump(store().pos.stop, at, stops)) store().go(stops - 1);
  store().go(at);
  await j.stepToEnd({ stop: () => store().pos.stop, move: (m) => store().move(m), still: async () => { await still(); } }, at);
  if (store().pos.stop !== at) store().go(at);
  const moving = await still();
  if (!live()) return null;
  if (moving && k.STATE_WAIT.test(moving)) { console.warn(`[notes] ${a.slide} printed without a picture: ${moving}`); return null; }
  const made = await drawFigure(title, ratio, a.block);
  if ('why' in made) { console.warn(`[notes] ${a.slide} printed without a picture: ${made.why}`); return null; }
  return made.svg;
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
    if (marks.chevrons) { b.setUnsaved({ chevrons: false, keyChevrons: false }); sceneApi.setBlood({}); }
    const k = await import('../../debug/audit/capture-settle.ts');
    speedBack = k.startCaptureClock(SPEED, false);
    // (the menu Print notes was tapped in is closed, as opening a talk closes it: Present)
    useShell.getState().closeAll();
    if (talkId() !== deck.id && !startTalk(deck.id, 0)) throw new Error(`the talk ${deck.id} would not open`);
    if (!(await untilReal(() => talkId() === deck.id && useUi.getState().stops.length > 0, OPEN_WAIT_MS))) throw new Error('the talk did not open');
    for (let i = 0; i < asks.length && !on.stopped(); i++) {
      const a = asks[i]!;
      on.at(i);
      const title = deck.slides.find((x) => x.id === a.slide)?.title ?? a.slide;
      // (a figure that takes too long prints without a picture; the walk goes on to the next)
      let live = true;
      const svg = await Promise.race([takeOne(a, title, () => live, ratio).catch((): null => null), waitReal(FIGURE_MS).then((): null => null)]);
      live = false;
      on.took(i, svg);
    }
  } finally {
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
