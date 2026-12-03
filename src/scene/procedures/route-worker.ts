// The route worker (route-client.ts): lays every catheter route's rounded corners (route3d.ts: smoothBends and limitBend, 16 to 660 ms each in node) off the page's thread, and posts
// each back as it is done. The same code as the page runs, so the same numbers; the page takes one only when its digest is that of the route's inputs there.
import { route3d, bentOf, type RouteBent } from './route3d.ts';
import { setSmoothJoins } from '../vessels/join-mode.ts';

export interface RouteAsk { kinds: readonly string[]; mode: boolean }

self.onmessage = (e: MessageEvent<RouteAsk>) => {
  setSmoothJoins(e.data.mode);
  const post = (m: unknown, t: Transferable[] = []): void => (self as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage(m, t);
  for (const kind of e.data.kinds) {
    let b: RouteBent | null = null;
    try { if (route3d(kind)) b = bentOf(kind); } catch { b = null; }
    if (b) post(b, [b.z.buffer, b.offX.buffer, b.offY.buffer]);
  }
  post({ done: true });
};
