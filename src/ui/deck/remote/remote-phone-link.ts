// The iPhone's side of the line to the computer (docs/approved/lecture-remote.md): it calls until the computer answers with the code's proof, and again when the line goes quiet.
import { clock } from '../../../clock/frame.ts';
import { seal, helloFrom, macMsg, randomId, hostId, PROTOCOL, type Code, type MacMsg, type PhoneMsg } from './remote-wire.ts';
import type { station, Line } from './remote-peer.ts';

export type LinkState = 'connecting' | 'failed' | 'busy' | 'old' | 'removed' | 'on' | 'lost';
const PING_MS = 2000, QUIET_MS = 6000;
/** Unreached this long, the phone says so and what to do, and goes on calling. */
const FAIL_MS = 10000;
/** A call not answered is made again after this; one that is opening is given longer (a slow computer was otherwise called again for ever). */
const UNANSWERED_MS = 8000, OPENING_MS = 15000;   // lint-ok motion-literal: waits on the network, not a motion

/** This phone, kept so the computer takes it back at once after a reload or a second scan. */
function phoneId(): string {
  try {
    const had = localStorage.getItem('pps-remote-phone');
    if (had) return had;
    const made = randomId(12);
    localStorage.setItem('pps-remote-phone', made);
    return made;
  } catch { return randomId(12); }
}

/** Which of the two this is, for the computer's card. (An iPad's Safari calls itself a Mac with a touch screen.) */
const isPad = (): boolean => {
  const n = globalThis.navigator;
  return !!n && (/iPad/.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1));
};
/** The computer's answers after which this page stops calling. */
const refused = (s: LinkState): boolean => s === 'busy' || s === 'old' || s === 'removed';

export interface PhoneLink { send(m: PhoneMsg): void; fast(m: PhoneMsg): void; retry(): void }
export function phoneLink(code: Code, tell: (s: LinkState) => void, got: (m: MacMsg) => void, reach: typeof station): PhoneLink {
  const who = phoneId();
  let line: Line | null = null, giveUp = (): void => {}, open = false, up = false, was = false, heard = 0, tried = 0, ringing = 0, pinged = 0, attempt = 0;
  let since = clock.now(), last: LinkState = 'connecting';
  const say = (s: LinkState): void => { if (s !== last) { last = s; tell(s); } };
  // (the line is let go of first: hanging up says "gone", which would otherwise put "lost" over the computer's refusal)
  const drop = (): void => { attempt++; const had = line; line = null; open = false; ringing = 0; giveUp(); had?.close(); };

  /** The line that was up is gone: the wait to say so starts now. */
  const lose = (): void => { since = clock.now(); say('lost'); };

  function call(): void {
    drop(); tried = clock.now();
    const o = attempt;
    giveUp = place.dial(hostId(code.room), (l) => {
      if (o === attempt) { line = l; ringing = clock.now(); } else l.close();
      void seal(code, { side: 'phone', v: PROTOCOL, who, fp: l.local() }).then((proof) => l.send({ t: 'hello', proof, ...(isPad() ? { pad: true } : {}) }));
      return {
        got: (raw) => { if (line === l) void take(l, raw); },
        gone: () => { if (line !== l) return; line = null; open = false; ringing = 0; if (was) lose(); },
      };
    });
  }

  async function take(l: Line, raw: unknown): Promise<void> {
    const m = macMsg(raw);
    if (!m) return;
    if (m.t === 'busy' || m.t === 'old' || m.t === 'removed') { say(m.t); drop(); return; }
    if (m.t === 'hello') {
      // (only a Mac that holds the code, on this very connection, is obeyed or shown)
      if (!(await helloFrom(code, 'mac', m.proof, l.remote())) || line !== l) return;
      open = was = true; heard = pinged = clock.now(); say('on'); l.send({ t: 'ping' });
      return;
    }
    if (!open) return;
    heard = clock.now(); got(m);
  }

  // (a refusal is final: a phone left waiting would take the talk the moment the computer's page was reloaded)
  const seat = () => reach(`pps-p-${code.room}-${randomId(8)}`, (ready) => { up = ready; if (ready && !line && !refused(last)) call(); });
  let place = seat();

  function tick(): void {
    const now = clock.now();
    if (open) {
      if (now - heard > QUIET_MS) { drop(); lose(); if (up) call(); return; }
      if (now - pinged >= PING_MS) { pinged = now; line?.send({ t: 'ping' }); }
      return;
    }
    if (refused(last)) return;
    if (up && (ringing ? now - ringing >= OPENING_MS : now - tried >= UNANSWERED_MS)) call();
    if ((last === 'connecting' || last === 'lost') && now - since >= FAIL_MS) say('failed');
  }
  clock.every(tick, 500, 'remote-line');
  // (a phone that was locked or in another app: its line is often dead, so call at once)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && open && clock.now() - heard > PING_MS * 2 && up) call(); });

  return {
    send: (m) => { if (open) line?.send(m); },
    fast: (m) => { if (open) line?.fast(m); },
    // (a new place at the service: the phone may have changed networks since the last one was made)
    retry: () => { drop(); place.close(); up = false; since = clock.now(); say('connecting'); place = seat(); },
  };
}
