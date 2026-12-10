// The lobule vessels' lens colours in a worker (ink-fill.ts InkClient): the page sends each build's parts once and a small table per lens state, and gets every vertex's colour back with its
// buffers moved, so a model step or a lens change never colours 138 000 vertices inside a drawn frame. Pure: it reads no page.
import { fillAll, type InkAsk, type InkPart, type InkReply } from './ink-fill.ts';

let id = -1, parts: InkPart[] = [];
self.onmessage = (e: MessageEvent<InkAsk>) => {
  const m = e.data, post = (r: InkReply, t: Transferable[] = []) => (self as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage(r, t);
  if (m.type === 'parts') { id = m.id; parts = m.parts; return; }
  if (m.id !== id) { post({ id: m.id, seq: m.seq, cols: null }); return; }
  try {
    const cols = fillAll(parts, m.lut);
    post({ id: m.id, seq: m.seq, cols }, cols.map((c) => c.buffer));
  } catch { post({ id: m.id, seq: m.seq, cols: null }); }
};
