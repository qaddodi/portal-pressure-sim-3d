// One chart on screen: a canvas (the shapes) and a text layer (the words) in a box, drawn by the one clock. `show(frame)` glides from the frame now
// drawn to the new one (blend, CHART_BLEND_MS, the app's arrive curve) or sets it at once; a still chart costs nothing (no frame is asked for).
import { clock, DOM, RENDER_ORDER } from '../../clock/frame.ts';
import { easeArrive } from '../../clock/tween.ts';
import { D_SMALL } from '../motion.ts';
import { ChartGL, type Under } from './gl.ts';
import { onZoomK } from '../cards/zoom-k.ts';
import { tessellate } from './geometry.ts';
import { blend } from './morph.ts';
import { backScale } from './fit-frame.ts';
import { scaleFrame, type Frame, type Read } from './scene.ts';
import { TextLayer } from './text-layer.ts';
import { legible } from './legible.ts';
import { paletteOf } from './palette.ts';
import type { LookId } from '../../looks/looks.ts';
import { motionFor } from '../a11y/motion.ts';

/** How long a chart's new numbers take to blend in (a token, review A8-12; it read the old 280 ms card time). A blend is a change of value, so Reduce Motion keeps it (motionFor('fade')). */
export const CHART_BLEND_MS = D_SMALL;

/** Whether a frame is blended in from the one shown: asked to, something shown (Reduce Motion too: review A8-01),
 * the new frame is not one laid out on time (scene.ts `scrolls`), and it is laid out in the
 *  SAME box. A frame for a box of another size is set at once (owner, 1 Dec: the profile chart flickered as a Tests card opened full size): the box's own size change is eased by the card
 *  (figure-glide.ts), and blending shapes laid out for the old size (or for another form of the chart) into the new one moved them a second time, once per size the card passed through. */
export const glides = (shown: Frame | null, next: Frame, glide: boolean): boolean =>
  glide && !!shown && !next.scrolls && Math.abs(shown.w - next.w) < 0.5 && Math.abs(shown.h - next.h) < 0.5;

/** The values a drawn chart can be asked for, by its box: `w` is the width its places are measured in. */
const READERS = new WeakMap<Element, () => { read: Read; w: number } | null>();
export const readerOf = (box: Element): { read: Read; w: number } | null => READERS.get(box)?.() ?? null;

export class ChartPainter {
  readonly box: HTMLDivElement;
  private gl: ChartGL;
  private text: TextLayer;
  private shown: Frame | null = null;
  private from: Frame | null = null;
  private to: Frame | null = null;
  private t0 = 0;
  private ms = 0;
  private hold: { release(): void } | null = null;
  private off: (() => void) | null = null;
  private dirty = false;
  private tag: string;
  private offRender: () => void;
  private offZoom: () => void;

  constructor(tag = 'chart', doc: Document = document) {
    this.tag = tag;
    this.box = doc.createElement('div');
    READERS.set(this.box, () => this.reader);
    this.box.style.cssText = 'position:relative;width:100%;overflow:hidden;';
    const canvas = doc.createElement('canvas');
    canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;';
    canvas.setAttribute('aria-hidden', 'true');
    this.gl = new ChartGL(canvas);
    this.gl.onRestored = () => this.draw();
    this.text = new TextLayer(doc);
    this.box.append(canvas, this.text.root);
    // drawing happens in the clock's render phase, once per frame that asked, before the 3D figure is drawn (RENDER_ORDER: the hand-over would wait for the figure's frame on the GPU)
    this.offRender = clock.on('render', (f) => this.frame(f.time), RENDER_ORDER.charts, { name: 'painter' });
    // a card zoom opening or gone home (Plan 43): the canvas takes the pixels of the size it is shown at, and the picture is drawn again in the next render phase (the size changes inside that draw, so no blank frame)
    this.offZoom = onZoomK(() => { if (this.gl.rescale()) this.redraw(); });
  }

  /** The canvas's pixel ratio now (the zoom's included). */
  get ratio(): number { return this.gl.ratio; }

  /** A picture drawn under the shapes on every draw (the FibroScan's map); null takes it away. The pane asks for a frame itself when the picture moves. */
  setUnder(fn: Under | null) { this.gl.under = fn; this.dirty = true; clock.invalidate(this.tag, DOM); }
  /** Draw the frame now shown again (the picture under it moved). */
  redraw() { this.dirty = true; clock.invalidate(this.tag, DOM); }

  get frame_(): Frame | null { return this.shown; }
  get words(): string[] { return this.text.words; }

  /** The zoom the box lives under, when the chart is built at the screen's width (fit-frame.ts): every frame shown is scaled back by 1 / fit, so its words keep their size. 1: none. */
  private k = 1;
  private bw = 0;
  /** `k` the zoom, `bw` the width the chart was built at (the box's, in the screen's pixels): a frame wider than that (a family's least width) is scaled to the box instead. */
  setFit(k: number, bw = 0) { if (k > 0) { this.k = k; this.bw = bw; } }

  /** The card this chart stands in is leaving (live/standing.ts): it keeps the picture it has, whatever it is given. */
  still = false;

  private reader: { read: Read; w: number } | null = null;
  /** Show a frame. glide: blend from the one now shown (when there is one). */
  show(next: Frame, glide = true) {
    if (this.still && this.shown) return;
    next = this.legible(next);
    this.reader = next.read ? { read: next.read, w: next.w } : null;
    if (this.k !== 1) next = scaleFrame(next, backScale(this.k, this.bw, next.w));
    // (the height the chart wants, written where the card reads it with the box's real height: card-want.ts)
    if (next.want != null && next.want > next.h + 0.5) this.box.dataset.wantGap = String(Math.round(next.want - next.h)); else delete this.box.dataset.wantGap;
    this.box.style.height = `${Math.round(next.h)}px`;
    this.gl.size(next.w, next.h);
    if (glides(this.shown, next, glide)) {
      // (on the one stall rule's time line, clock.motionAt: a stalled frame pauses the blend with the rail, never jumps it; review A8-02)
      this.from = this.shown; this.to = next; this.t0 = clock.motionAt(); this.ms = motionFor('fade', CHART_BLEND_MS).ms;
      if (!this.hold) this.hold = clock.hold(this.tag, DOM);
    } else {
      this.from = this.to = null; this.shown = next; this.stopHold();
    }
    this.dirty = true;
    clock.invalidate(this.tag, DOM);
  }

  /** Every word reads at 4.5:1 on what it stands on in the look now showing (legible.ts); a chart with a picture under it is left as drawn (its backdrop is the picture's). */
  private legible(f: Frame): Frame {
    if (this.gl.under) return f;
    try {
      const look = this.box.ownerDocument.documentElement.dataset.look as LookId | undefined;
      if (!look) return f;
      const pal = paletteOf(look);
      return legible(f, pal.tok('surface'), pal.tok('text'));
    } catch { return f; }
  }

  private stopHold() { this.hold?.release(); this.hold = null; }

  private frame(now: number) {
    if (this.from && this.to) {
      const k = Math.min(1, (clock.motionAt(now) - this.t0) / this.ms);
      const f = blend(this.from, this.to, easeArrive(k));
      if (k >= 1) { this.shown = this.to; this.from = this.to = null; this.stopHold(); }
      else this.shown = f;
      this.dirty = true;
      if (k < 1) { this.drawFrame(f); this.dirty = false; return; }
    }
    if (this.dirty) { this.draw(); this.dirty = false; }
  }

  private draw() { if (this.shown) this.drawFrame(this.shown); }
  // (a slow frame in ?perf names the chart and the part, iPhone ?perf at 00e43f8b: one frame of 124 ms said only "render: painter")
  private drawFrame(f: Frame) {
    const t0 = clock.now(), mesh = tessellate(f), t1 = clock.now();
    this.gl.draw(mesh);
    const t2 = clock.now();
    this.text.sync(f.shapes);
    // ('gpu' is only the asking here: every chart of the frame is drawn and handed over together after the painters,
    // and ?perf names that "render: charts" with its draw, hand over and copy: gl.ts flushCharts)
    clock.noteParts('render', `painter ${this.tag}`, [['shapes', t1 - t0], ['gpu', t2 - t1], ['words', clock.now() - t2]]);
  }

  dispose() { this.offRender(); this.offZoom(); this.off?.(); this.stopHold(); this.gl.dispose(); this.text.dispose(); this.box.remove(); }
}
