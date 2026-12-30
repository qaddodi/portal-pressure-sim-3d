// @ts-check

// Presenter view, the talk's side (N1): publishes the slide on show to a second window over a BroadcastChannel and takes Next, Back and
// jump from it. The window (presenter-view-page.js) draws text only, so it costs the main window no GPU. Nothing here touches the figure.

// One talk, one notes window (R06, external production review, 15 Nov 2026): the channel was one fixed name, `pps-presenter-view`, and its commands carried no
// identity, so a second talk (a second tab, or main and the preview, which share an origin) took the first one's Next and Back. Each presentation host now mints a
// session id; the channel and the window are named for it, the notes window's address carries it (?presenter-view=<id>), and every message carries the protocol
// version and the id. A message of another shape, version or session, or a command that is not one of the three, is dropped.
/** @import { Msg, Command, NotesSlide } from './presenter-types.d.ts' */
export const CHANNEL = 'pps-presenter-view';
export const VIEW_QUERY = 'presenter-view';
export const PROTOCOL = 1;
export const COMMANDS = Object.freeze(['next', 'prev', 'go', 'key']);
export const BEAT_MS = 2000;       // (the talk's heartbeat while a notes window is open: a window that hears nothing for STALE_MS says it is disconnected)
export const STALE_MS = 3 * BEAT_MS + 500;
const SID = /^[0-9a-z]{12,64}$/;
export const validSession = (/** @type {unknown} */ sid) => typeof sid === 'string' && SID.test(/** @type {string} */ (sid));
/** A fresh session id: 20 random lower-case letters and digits. */
export function newSession() {
  const a = new Uint8Array(20);
  try { crypto.getRandomValues(a); } catch { for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 256) | 0; }
  return Array.from(a, (b) => (b % 36).toString(36)).join('');
}
/** The channel (and window) name of a session. */
export const channelOf = (/** @type {string} */ sid) => `${CHANNEL}:${sid}`;
/** What a notes window may ask: the message it sent, checked. Returns the command ({ c, i? }) or null. */
export function commandOf(/** @type {Msg | null | undefined} */ m, /** @type {string} */ sid) {
  if (!m || typeof m !== 'object' || m.v !== PROTOCOL || m.sid !== sid || m.t !== 'cmd' || 
    !COMMANDS.includes(/** @type {string} */ (m.c))) return null;
  if (m.c === 'go') return Number.isInteger(m.i) && /** @type {number} */ (m.i) >= 0 && /** @type {number} */ (m.i) < 10000 ? { c: 'go', i: /** @type {number} */ (m.i) } : null;
  // (a clicker key pressed while the notes window has the focus, 1 Dec 2026: B, a number and Enter, G and L reach the talk as they would in its own window; the talk's clicker.ts decides what each does)
  if (m.c === 'key') return typeof m.k === 'string' && /^[\w .,=+-]{1,12}$/.test(m.k) && (m.code == null || (typeof m.code === 'string' && /^\w{0,24}$/.test(m.code))) ? { c: 'key', k: m.k, code: m.code ?? '', shift: m.shift === true } : null;
  return { c: m.c };
}
/** Whether a message from the talk is one this notes window follows. */
export const fromTalk = (/** @type {Msg | null | undefined} */ m, /** @type {string} */ sid) => !!m && typeof m === 'object' && m.v === PROTOCOL && m.sid === sid && 
  ['state', 'end', 'beat'].includes(/** @type {string} */ (m.t));

/** Whether a talk's `state` message has every field the notes window reads, of the right kind (12 Dec 2026 outside review M8): a message from a talk tab of another build,
 *  or a damaged one, is not shown and changes nothing (the window keeps its last notes and its heartbeat). Only the fields the window uses are checked; extra ones ride along unread. */
export const stateOk = (/** @type {Msg | null | undefined} */ m) => {
  const str = (/** @type {unknown} */ x) => typeof x === 'string';
  const isInt = Number.isInteger;
  return !!m && m.t === 'state' && !!m.deck && typeof m.deck === 'object' && str(m.deck.title) && isInt(m.deck.n) && /** @type {number} */ (m.deck.n) > 0
    && (m.deck.minutes == null || Number.isFinite(m.deck.minutes))
    && isInt(m.i) && /** @type {number} */ (m.i) >= 0 && /** @type {number} */ (m.i) < /** @type {number} */ (m.deck.n) && isInt(m.beat) && isInt(m.beats)
    && /** @type {number} */ (m.beat) >= 0 && /** @type {number} */ (m.beat) < /** @type {number} */ (m.beats)
    && !!m.cur && typeof m.cur === 'object' && str(m.cur.title) && (m.cur.say == null || str(m.cur.say))
    && (m.cur.ask == null || (Array.isArray(m.cur.ask) && str(m.cur.ask[0])))
    && (m.next == null || (typeof m.next === 'object' && str(m.next.title)))
    && Number.isFinite(m.talk0);
};

// (A slide's words as plain text: the markup of its terms and values ([label](term), {term}, **bold**) comes off.)
export const plain = (/** @type {unknown} */ t) => String(t ?? '').replace(/\[([^\]]+)\]\([\w:]+\)/g, '$1').replace(/\{([^}]+)\}/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

/** What the notes window prints for a slide. say(text): the slide's words with the values filled in ({hvpg} as its number, as the handout prints them,
 *  bible review 19 Nov, CRD-10: the window printed "the HVPG is hvpg"); without it the markup only comes off. */
export function slideView(/** @type {NotesSlide | null | undefined} */ s, /** @type {(t: unknown) => string} */ say = plain) {
  if (!s) return null;
  const [q, a] = Array.isArray(s.ask) ? s.ask : s.ask ? [s.ask] : [];
  return {
    kicker: say(s.kicker), title: say(s.title), line: say(s.line), say: String(s.say ?? '').trim(), notes: String(s.notes ?? '').trim(), ask: q ? [say(q), a ? say(a) : ''] : null,
    // (the 3D notes model's own fields, notes-model.ts: what to press, the sources, the question's label)
    do: String(s.do ?? '').trim(), sources: String(s.sources ?? '').trim(), askLabel: String(s.askLabel ?? '').trim(),
  };
}

/** @param {{ onCmd?: (c: Command) => void, onBlocked?: () => void, sid?: string, beatMs?: number }} [opts] */
export function createPresenterLink({ onCmd, onBlocked, sid = newSession(), beatMs = BEAT_MS } = {}) {
  /** @type {ReturnType<typeof setInterval> | 0} */
  let beat = 0;
  let ch = /** @type {BroadcastChannel | null} */ (null), win = /** @type {Window | null} */ (null), last = /** @type {object | null} */ (null),
    deckId = /** @type {string | null} */ (null), talk0 = 0, slide0 = 0, at = -1;
  try { ch = typeof BroadcastChannel === 'function' ? new BroadcastChannel(channelOf(sid)) : null; } catch { ch = null; }
  const post = (/** @type {object} */ m) => { try { ch?.postMessage({ ...m, v: PROTOCOL, sid }); } catch { /* a closed channel: nothing to tell */ } };
  // (The heartbeat runs only while the notes window is open, so a talk with none has no timer.)
  const stopBeat = () => { if (beat) { clearInterval(beat); beat = 0; } };
  const startBeat = () => { if (!beat) beat = setInterval(() => { if (!win || win.closed) { stopBeat(); return; } post({ t: 'beat' }); }, beatMs); };
  if (ch) ch.onmessage = (/** @type {MessageEvent} */ e) => {
    const m = e.data;
    if (!m || typeof m !== 'object' || m.v !== PROTOCOL || m.sid !== sid) return;   // (another talk's, an older page's, or no message at all)
    if (m.t === 'hello') { if (last) post(last); else post({ t: 'end' }); return; }
    const c = commandOf(m, sid);
    if (c) onCmd?.(/** @type {Command} */ (c));
  };
  return {
    sid,
    // The slide on show (called as the bar is painted: a slide, a beat, a jump). The talk clock starts with the deck, the slide clock with the slide.
    /** @param {(i: number) => (t: unknown) => string} [sayFor] */
    publish(/** @type {{ id: string, title?: string, minutes?: number }} */ deck, /** @type {NotesSlide[]} */ slides,
      /** @type {number} */ i, beat = 0, beats = 1, sayFor = () => plain) {
      if (!deck || !slides[i]) return;
      const now = Date.now();
      if (deck.id !== deckId) { deckId = deck.id; talk0 = now; at = -1; }
      if (i !== at) { at = i; slide0 = now; }
      last = { t: 'state', deck: { id: deck.id, title: plain(deck.title), n: slides.length, minutes: Number(deck.minutes) || 0 }, i, beat, beats, cur: slideView(slides[i], sayFor(i)), next: slideView(slides[i + 1], sayFor(i + 1)), talk0, slide0 };
      post(last);
    },
    end() { last = null; deckId = null; at = -1; post({ t: 'end' }); },
    // Opens (or brings forward) the window; call it inside a key press or a tap so the browser lets it open.
    open() {
      try {
        // (one window name for every talk, 1 Dec 2026: a talk restarted after a reload takes over the notes window still open from before, instead of leaving it "Disconnected" and opening a second one)
        if (!win || win.closed) win = window.open(new URL(`?${VIEW_QUERY}=${sid}`, location.href.split('#')[0]).href, CHANNEL, 'popup=yes,width=1000,height=680');
        else win.focus();
      } catch { win = null; }
      if (!win) onBlocked?.(); else startBeat();
      return !!win;
    },
    last: () => last,
    close() { stopBeat(); try { ch?.close(); } catch { /* already closed */ } ch = null; },
  };
}
