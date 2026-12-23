// The phone's moving picture (docs/approved/lecture-remote.md): while the big screen moves, a small copy of the frame it has just drawn, with the cards laid over it.
// It asks the clock for no frame and draws the figure no second time, so the big screen keeps its pace; the sharp picture follows once the screen rests.
import { clock } from '../../../clock/frame.ts';
import { renderer } from '../../../shared/gl-ref.ts';
import { inOrder, readLayers, paintScreen } from '../../capture/capture-dom.ts';
import { pictureEncoder, pageEncode } from '../../capture/picture-encoder.ts';
import { readBox, readStyle } from '../../layout-snap.ts';

export const LIVE_W = 480, LIVE_Q = 0.5;
/** The least time between two pictures, how long an unanswered one holds the next back, how often a new slide's cards are read while they come in, and after. */
export const LIVE_MS = 100, UNSEEN_MS = 2000, CARD_IN_MS = 900, CARDS_MS = 2000;   // lint-ok motion-literal: how often a picture is sent, not a motion

/** One picture on its way at a time: the next waits for the phone's word that it has shown the last, so a slow line gets fewer pictures, never older ones. */
export function createPace() {
  let sent = -Infinity, waiting = 0;
  return {
    due: (now: number): boolean => now - sent >= (waiting ? UNSEEN_MS : LIVE_MS),
    sent(id: number, now: number): void { waiting = id; sent = now; },
    seen(id: number): void { if (id === waiting) waiting = 0; },
    reset(): void { waiting = 0; sent = -Infinity; },
    get last(): number { return sent; },
  };
}

export interface LivePicture {
  /** After a drawn frame, in its own task (the canvas is blank in a later one): the picture's bytes, or null when it could not be made. */
  take(slide: string): Promise<Uint8Array | null>;
}
export function createLivePicture(): LivePicture {
  const small = document.createElement('canvas'), cards = document.createElement('canvas');
  let slide = '', readAt = -Infinity, reads = 0, ground = '', stage = { x: 0, y: 0, w: 0, h: 0 }, s = 0;
  const size = (c: HTMLCanvasElement, w: number, h: number): void => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } };

  /** Where the figure stands, and the cards as they are now. The figure's own labels are left out: they are most of the page's boxes, and too small to read here. */
  function readPage(canvas: HTMLCanvasElement, withCards: boolean): boolean {
    const root = document.getElementById('root') ?? document.body, rb = readBox(root);
    if (rb.width <= 0 || rb.height <= 0) return false;
    s = Math.min(1, LIVE_W / rb.width);
    const w = Math.round(rb.width * s), h = Math.round(rb.height * s), r = readBox(canvas);
    size(small, w, h); size(cards, w, h);
    stage = { x: (r.left - rb.left) * s, y: (r.top - rb.top) * s, w: r.width * s, h: r.height * s };
    ground = readStyle(document.documentElement).getPropertyValue('--bg').trim();
    const g = cards.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    if (withCards) {
      g.setTransform(s, 0, 0, s, -rb.left * s, -rb.top * s);
      paintScreen(g, readLayers(inOrder(root.children).filter((el) => !el.contains(canvas) && !el.matches('.lb-layer:not(.lb-key-layer)'))), s);
    }
    return true;
  }

  return {
    async take(at) {
      const canvas = renderer()?.getContext().canvas as HTMLCanvasElement | undefined, now = clock.now();
      if (!canvas) return null;
      // (a new slide's figure is shown alone at first: the last slide's card is leaving and the new one is not in yet)
      const fresh = at !== slide;
      if (fresh || now - readAt >= (reads < 3 ? CARD_IN_MS : CARDS_MS)) { if (!readPage(canvas, !fresh)) return null; slide = at; readAt = now; reads = fresh ? 1 : reads + 1; }
      const g = small.getContext('2d')!;
      g.fillStyle = ground;
      g.fillRect(0, 0, small.width, small.height);
      g.imageSmoothingQuality = 'medium';
      g.drawImage(canvas, stage.x, stage.y, stage.w, stage.h);
      g.drawImage(cards, 0, 0);
      return (await pictureEncoder.encode(small, 'image/jpeg', LIVE_Q).bytes) ?? pageEncode(small, 'image/jpeg', LIVE_Q);
    },
  };
}
