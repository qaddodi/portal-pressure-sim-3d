// A place at the introduction service, kept there: it comes back by itself when the service or the network drops, and a line already up between computer and phone stays up meanwhile.
import { clock, type TimerId } from '../../../clock/frame.ts';

/** The first try again, and the longest wait between tries: each one that fails doubles it (a network with no internet is not knocked on every 3 s). */
const RETRY_MS = 3000, RETRY_MAX_MS = 15000;
/** What is used here of the library's peer (remote-peer.ts). */
export interface PlacePeer {
  readonly destroyed: boolean;
  on(k: 'open' | 'disconnected', f: () => void): unknown;
  on(k: 'error', f: (e: { type: string }) => void): unknown;
  destroy(): void;
  reconnect(): void;
}
export interface Place<P> { peer(): P; close(): void }

export function keepPlace<P extends PlacePeer>(newPeer: () => P, ready: (up: boolean) => void): Place<P> {
  let again: TimerId | null = null, done = false, peer: P, wait = RETRY_MS;
  const later = (run: () => void): void => {
    clock.cancel(again);
    again = clock.afterReal(() => { wait = Math.min(2 * wait, RETRY_MAX_MS); run(); }, wait, 'remote');
  };
  const make = (): void => {
    const p = peer = newPeer();
    let opened = false;
    p.on('open', () => { opened = true; wait = RETRY_MS; ready(true); });
    p.on('disconnected', () => { if (done || p !== peer || p.destroyed) return; ready(false); later(() => { if (p.destroyed) make(); else p.reconnect(); }); });
    p.on('error', (e) => {
      // (the other side not being there yet is no fault of this place: the caller tries again)
      if (e.type === 'peer-unavailable' || e.type === 'webrtc' || done || p !== peer) return;
      // (once let in, an error only takes the peer off the service, 'disconnected' above; to destroy it would close the working line too)
      if (opened) return;
      ready(false); p.destroy(); later(make);
    });
  };
  make();
  return { peer: () => peer, close: () => { done = true; clock.cancel(again); peer.destroy(); } };
}
