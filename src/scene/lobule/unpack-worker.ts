// Unpacks a kept picture when it is taken (pack-pixels.ts), off the page's thread and beside the plate worker, which may be painting for seconds.
import { unpackPicture } from './pack-pixels.ts';
import type { PicturePixels } from './mip-chain.ts';

export interface UnpackAsk { id: number; pics: PicturePixels[] }
export interface UnpackReply { id: number; pics?: PicturePixels[]; error?: string }

// (the options form is the one both a window's and a worker's postMessage take)
const post = (m: UnpackReply, transfer: Transferable[] = []) => self.postMessage(m, { transfer });
self.onmessage = (e: MessageEvent<UnpackAsk>) => {
  try {
    const pics = e.data.pics.map(unpackPicture), tr: Transferable[] = [];
    for (const p of pics) { tr.push(p.data.buffer as ArrayBuffer); for (const l of p.levels ?? []) tr.push(l.data.buffer as ArrayBuffer); }
    post({ id: e.data.id, pics }, tr);
  } catch (err) { post({ id: e.data.id, error: String(err) }); }
};
