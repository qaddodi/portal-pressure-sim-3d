// One picture of the screen as it stands, for the slide pass (capture-all.ts) and the case pass (capture-cases.ts): the screen drawn at the device's sharpness, its encoding
// started at once (the encoder
// takes its own copy and works off this thread while the next picture is reached), a small copy for a contact sheet, and the page's state record. Nothing here waits for the
// page to be still: the caller does.
import { drawScreen, type Drawn } from '../../capture/capture.ts';
import { collageLayout } from '../../capture/capture-model.ts';
import { blobOf, bytesOf } from './capture-settle.ts';
import { clock } from '../../../clock/frame.ts';
import { pageSizeOf, type ShotPools } from '../../../debug/snapshot/static/framebuffer.ts';

export interface Shot {
  /** the picture's bytes when its encoding ends (null if the encoder gave none) */
  encoded: Promise<Uint8Array | null>;
  /** a copy of twice the contact sheet's cell (a sharp one when the sheet is zoomed); 1 px when `thumb` is off */
  thumb: HTMLCanvasElement;
  /** the picture's size in px */
  shape: { w: number; h: number };
  record: Drawn['record'];
  /** pictures of the page that would not load and are left out of this one */
  missing: string[];
  /** real ms of each part (a `timed` draw): the state record, the figure's GPU draw and its read back, the cards' boxes and styles read, the pictures loaded, the 2D paint, the thumbnail */
  ms?: { state: number; draw: number; readback: number; read: number; masks: number; paint: number; thumb: number; pre: number; alloc: number; take_other: number; enc_start: number; screen: number };
  /** real ms the encoder took, once the bytes are in (it works off this thread: the next picture is reached meanwhile) */
  encodeMs: Promise<number>;
}

/** Draw the screen. `ratio`: its pixel ratio; `png`: a PNG (the promotion set) and not a JPEG; `thumb`: also a small copy for a contact sheet. Null when the page cannot be drawn. */
export interface ShotAsk {
  ratio: number;
  png?: boolean;
  thumb?: boolean;
  /** each part timed, and the live figure not drawn again at its resting size (the fast capture) */
  fast?: boolean;
  /** with `fast`: wait for the GPU's finish after the figure's draw (`&finish=1`) */
  finish?: boolean;
  /** the static renderer's fixed-size page canvas, made once and reused for the whole batch (default off: a new canvas per shot, as before) */
  pools?: ShotPools;
}
export async function drawShot(o: ShotAsk): Promise<Shot | null> {
  const pools = o.pools;
  const into = pools ? (w: number, h: number) => pools.page.get(pageSizeOf(w, h, pools.size)) : undefined;
  const s0 = clock.nowReal();
  const drawn = await drawScreen(new Date(), { ratio: o.ratio, timed: !!o.fast, keepFigure: !!o.fast, finish: !!o.finish, ...(into ? { into } : {}) });
  if (!drawn) return null;
  const e0 = clock.nowReal(), shotMs = drawn.ms ? e0 - s0 : 0;
  const encoded = (o.png ? blobOf(drawn.canvas, 'image/png') : blobOf(drawn.canvas, 'image/jpeg', 0.85)).then(async (b) => (b ? bytesOf(b) : null));
  const encodeMs = encoded.then(() => Math.round((clock.nowReal() - e0) * 10) / 10);
  const shape = { w: drawn.canvas.width, h: drawn.canvas.height };
  const L = collageLayout(1, shape), thumb = document.createElement('canvas');
  const small = o.thumb !== false, th0 = clock.nowReal();
  thumb.width = small ? L.cellW * 2 : 1; thumb.height = small ? L.cellH * 2 : 1;
  if (small) thumb.getContext('2d')?.drawImage(drawn.canvas, 0, 0, thumb.width, thumb.height);
  // (let the big picture go before the next)
  if (!pools) { drawn.canvas.width = 0; drawn.canvas.height = 0; }  // (a pooled canvas stays: the encoder has its copy already, the next shot draws over it)
  const end = clock.nowReal(), thumbMs = Math.round((end - th0) * 10) / 10, encStart = Math.round((th0 - e0) * 10) / 10;
  const ms = drawn.ms ? { ...drawn.ms, thumb: thumbMs, enc_start: encStart, screen: Math.round(shotMs * 10) / 10 } : undefined;
  return { encoded, encodeMs, thumb, shape, record: drawn.record, missing: drawn.missing, ...(ms ? { ms } : {}) };
}
