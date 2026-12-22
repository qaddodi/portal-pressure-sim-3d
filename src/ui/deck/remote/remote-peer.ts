// How the computer and the phone reach each other: the PeerJS library and its project's free service, which introduces the two; then WebRTC, straight between them and encrypted.
// There is no relay: a network that keeps devices apart is met by the phone's hotspot (docs/approved/lecture-remote.md). Browser only.
import { Peer, type DataConnection } from 'peerjs';
import { clock, type TimerId } from '../../../clock/frame.ts';
import { fingerprintOf } from './remote-wire.ts';

const RETRY_MS = 3000;
/** Set here, not left to the library: the relay hosts its own list names no longer exist (checked 22 Dec), and a dead one only slows the call. */
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }], sdpSemantics: 'unified-plan' };
export const hostId = (room: string): string => `pps-${room}`;

/** An open line between the two. `send` arrives whole and in order (presses, words, pictures); `fast` carries the finger, where only the newest place matters. */
export interface Line {
  send(m: unknown): void;
  fast(m: unknown): void;
  close(): void;
  /** this side's certificate fingerprint and the other's, as this connection shows them */
  local(): string; remote(): string;
}
export interface Heard { got(m: unknown): void; gone(): void }

function lineUp(conn: DataConnection, hear: (l: Line) => Heard): void {
  const pc = conn.peerConnection;
  // (a second channel beside the library's own, made on both sides under one number, so nothing is asked again of the service)
  const quick = pc.createDataChannel('fast', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 });
  let shut = false;
  const put = (c: { send(s: string): unknown }, m: unknown): void => { try { c.send(JSON.stringify(m)); } catch { /* (the line is closing) */ } };
  const line: Line = {
    send: (m) => { if (!shut && conn.open) put(conn, m); },
    fast: (m) => { if (!shut && quick.readyState === 'open') put(quick, m); },
    close: () => { shut = true; conn.close(); },
    local: () => fingerprintOf(pc.localDescription?.sdp ?? ''),
    remote: () => fingerprintOf(pc.remoteDescription?.sdp ?? ''),
  };
  const heard = hear(line);
  const lost = (): void => { if (shut) return; shut = true; conn.close(); heard.gone(); };
  const read = (data: unknown): void => { let m: unknown; try { m = JSON.parse(String(data)); } catch { return; } if (!shut) heard.got(m); };
  conn.on('data', read);
  quick.onmessage = (e) => read(e.data);
  conn.on('close', lost);
  conn.on('error', lost);
  pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') lost(); });
}

export interface Station {
  /** Calls another station; `hear` runs when the line is up. Returns the way to give the call up. */
  dial(to: string, hear: (l: Line) => Heard): () => void;
  close(): void;
}
/** A place under `id` at the service, kept there: it comes back by itself when the service or the network drops. `arrives` hears the calls made to it. */
export function station(id: string, ready: (up: boolean) => void, arrives?: (l: Line) => Heard): Station {
  let peer: Peer | null = null, again: TimerId | null = null, done = false;
  const later = (run: () => void): void => { clock.cancel(again); again = clock.afterReal(run, RETRY_MS, 'remote'); };
  const make = (): void => {
    const p = peer = new Peer(id, { debug: 0, config: ICE });
    p.on('open', () => ready(true));
    p.on('connection', (conn) => { if (arrives) conn.on('open', () => lineUp(conn, arrives)); else conn.close(); });
    p.on('disconnected', () => { if (done || p !== peer || p.destroyed) return; ready(false); later(() => { if (p.destroyed) make(); else p.reconnect(); }); });
    p.on('error', (e) => {
      // (the other side not being there yet is no fault of this place: the caller tries again)
      if (e.type === 'peer-unavailable' || e.type === 'webrtc' || done || p !== peer) return;
      ready(false); p.destroy(); later(make);
    });
  };
  make();
  return {
    dial(to, hear) {
      if (!peer?.open) return () => {};
      const conn = peer.connect(to, { serialization: 'raw', reliable: true });
      conn.on('open', () => lineUp(conn, hear));
      return () => conn.close();
    },
    close: () => { done = true; clock.cancel(again); peer?.destroy(); },
  };
}
