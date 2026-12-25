// The iPhone remote's wire (docs/approved/lecture-remote.md): the code in the join card's QR, the hello by which each side proves it holds that code, and every message's shape.
// Pure of the page, so a Node test drives it.
export const PROTOCOL = 2;
export const REMOTE_QUERY = 'remote';
const ROOM = /^[0-9a-z]{16}$/, KEY = /^[A-Za-z0-9_-]{43}$/;

/** One Mac talk tab's code: the room the two meet in and the key only the QR carries. */
export interface Code { room: string; key: string }

const bytes = (n: number): Uint8Array<ArrayBuffer> => crypto.getRandomValues(new Uint8Array(n));
const b64 = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const randomId = (n = 16): string => Array.from(bytes(n), (b) => (b % 36).toString(36)).join('');
export const newCode = (): Code => ({ room: randomId(16), key: b64(bytes(32)) });

/** The address the QR carries. The code rides after the #, which a browser never sends to the site. */
export function remoteUrl(base: string, c: Code): string {
  return `${base.split(/[?#]/)[0]}?${REMOTE_QUERY}#${c.room}.${c.key}`;
}
export function codeOf(hash: string): Code | null {
  const [room = '', key = '', more] = hash.replace(/^#/, '').split('.');
  return more === undefined && ROOM.test(room) && KEY.test(key) ? { room, key } : null;
}

const keyOf = (c: Code) => crypto.subtle.importKey('raw', unb64(c.key), 'AES-GCM', false, ['encrypt', 'decrypt']);
/** A value sealed with the code: only a holder of the code can read it or make one. */
export async function seal(c: Code, value: unknown): Promise<string> {
  const iv = bytes(12), body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(c), new TextEncoder().encode(JSON.stringify(value)));
  return `${b64(iv)}.${b64(new Uint8Array(body))}`;
}
/** The value sealed with this code, or null (another code, a changed or a broken message). */
export async function unseal(c: Code, text: unknown): Promise<unknown> {
  if (typeof text !== 'string') return null;
  try {
    const [iv = '', body = ''] = text.split('.');
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await keyOf(c), unb64(body));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch { return null; }
}

/** The certificate fingerprint a connection's description names. */
export const fingerprintOf = (sdp: string): string => /^a=fingerprint:\S+ (\S+)/m.exec(sdp)?.[1]?.toUpperCase() ?? '';
export interface Hello { side: 'mac' | 'phone'; v: number; who: string; fp: string }
/** The other side's hello, or null: sealed with this code and naming the certificate this very connection shows, so nothing standing between the two can pass for either. */
export async function helloFrom(c: Code, side: Hello['side'], proof: unknown, fp: string): Promise<Hello | null> {
  const h = (await unseal(c, proof)) as Partial<Hello> | null;
  const ok = !!h && !!fp && h.side === side && h.fp === fp && typeof h.v === 'number' && typeof h.who === 'string';
  return ok ? (h as Hello) : null;
}

/** The one button for a slide's time-lapse or procedure: what it does now. */
export type Act = 'play' | 'step' | 'pause' | 'resume' | 'replay';
export const ACT_WORDS: Record<Act, string> = { play: 'Play', step: 'Next step', pause: 'Pause', resume: 'Resume', replay: 'Replay' };
const isAct = (v: unknown): v is Act => typeof v === 'string' && Object.hasOwn(ACT_WORDS, v);

/** What a phone may ask; places are parts of the computer's window. `pt` points, `tap` enlarges, `turn` turns the figure, `two` zooms and slides it, `fit` puts it back.
 *  `ink` draws; `n` numbers the hold: a place from a lifted one is late. */
export type PhoneMsg =
  | { t: 'hello'; proof: string }
  | { t: 'next' | 'prev' | 'black' | 'ping' }
  /** `home`: back to the slide a question was asked on; `finish`: the talk ends */
  | { t: 'home' | 'finish' }
  /** what he looks for, and the row he chose of the answer `n` */
  | { t: 'find'; q: string; n: number } | { t: 'pick'; n: number; id: number }
  /** the slide's own controls, as state `c` listed them: button i of set g, a slider's value, a button held down */
  | { t: 'press'; c: number; g: number; i: number } | { t: 'set'; c: number; g: number; v: number } | { t: 'hold'; c: number; g: number; on: boolean }
  | { t: 'go'; i: number }
  | { t: 'act'; a: Act }
  | { t: 'pt'; x: number; y: number; n: number }
  | { t: 'lift'; n: number } | { t: 'tap'; x: number; y: number }
  | { t: 'turn'; x: number; y: number; k: number }
  | { t: 'two'; x: number; y: number; dx: number; dy: number; k: number } | { t: 'fit' } | { t: 'wipe' }
  | { t: 'ink'; x: number; y: number; s: boolean }
  /** the moving picture of this number is on the phone: the next may come */
  | { t: 'seen'; id: number };

const str = (v: unknown): v is string => typeof v === 'string';
const int = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const unit = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1;
const span = (v: unknown, most: number): v is number => typeof v === 'number' && v >= -most && v <= most;
export function phoneMsg(m: unknown): PhoneMsg | null {
  if (!m || typeof m !== 'object') return null;
  const o = m as { t?: unknown; a?: unknown; i?: unknown; x?: unknown; y?: unknown; dx?: unknown; dy?: unknown; k?: unknown; s?: unknown; n?: unknown; id?: unknown; proof?: unknown;
    q?: unknown; c?: unknown; g?: unknown; v?: unknown; on?: unknown };
  if (o.t === 'hello') return typeof o.proof === 'string' ? { t: 'hello', proof: o.proof } : null;
  if (o.t === 'next' || o.t === 'prev' || o.t === 'black' || o.t === 'ping') return { t: o.t };
  if (o.t === 'home' || o.t === 'finish') return { t: o.t };
  if (o.t === 'find') return str(o.q) && o.q.length <= QUERY && int(o.n) ? { t: 'find', q: o.q, n: o.n } : null;
  if (o.t === 'pick') return int(o.n) && int(o.id) ? { t: 'pick', n: o.n, id: o.id } : null;
  if (int(o.c) && int(o.g)) {
    if (o.t === 'press') return int(o.i) ? { t: 'press', c: o.c, g: o.g, i: o.i } : null;
    if (o.t === 'set') return typeof o.v === 'number' && Number.isFinite(o.v) ? { t: 'set', c: o.c, g: o.g, v: o.v } : null;
    if (o.t === 'hold') return { t: 'hold', c: o.c, g: o.g, on: o.on === true };
  }
  if (o.t === 'go') return int(o.i) && o.i < 10000 ? { t: 'go', i: o.i } : null;
  if (o.t === 'act') return isAct(o.a) ? { t: 'act', a: o.a } : null;
  if (o.t === 'pt') return unit(o.x) && unit(o.y) && int(o.n) ? { t: 'pt', x: o.x, y: o.y, n: o.n } : null;
  if (o.t === 'lift') return int(o.n) ? { t: 'lift', n: o.n } : null;
  if (o.t === 'seen') return int(o.id) ? { t: 'seen', id: o.id } : null;
  if (o.t === 'turn') return span(o.x, 2) && span(o.y, 2) && span(o.k, 5) && o.k > 0.2 ? { t: 'turn', x: o.x, y: o.y, k: o.k } : null;
  if (o.t === 'two' && unit(o.x) && unit(o.y) && span(o.dx, 2) && span(o.dy, 2) && span(o.k, 5) && o.k > 0.2) {
    return { t: 'two', x: o.x, y: o.y, dx: o.dx, dy: o.dy, k: o.k };
  }
  if (o.t === 'fit' || o.t === 'wipe') return { t: o.t };
  if (o.t === 'ink') return unit(o.x) && unit(o.y) ? { t: 'ink', x: o.x, y: o.y, s: o.s === true } : null;
  if (o.t === 'tap') return unit(o.x) && unit(o.y) ? { t: 'tap', x: o.x, y: o.y } : null;
  return null;
}

/** The longest thing he may look for. */
export const QUERY = 120;

/** One of the slide's own controls: a row of buttons (`rows`: long answers, one under the other; `asks`: the closing questions, each opening its answer),
 *  a slider, or a button that works while it is held. */
export type Knob =
  | { k: 'pick' | 'rows' | 'asks'; head: string; opts: { t: string; on: boolean }[] }
  | { k: 'slide'; head: string; min: number; max: number; step: number; v: number; say: string }
  | { k: 'hold'; head: string };
/** In an aside: the slide it was asked on, whether Next goes on from here (a talk's own slide), and the readings before and after. */
export interface AsideState { title: string; on: boolean; rows: { name: string; was: string | null; now: string }[] }
export interface FoundRow { id: number; head: string; title: string; sub: string }

/** The talk as the phone shows it. `ms` is how long the talk has run when this was sent: the two clocks are never compared. */
export interface TalkState {
  n: number; i: number; beat: number; beats: number; minutes: number; ms: number;
  title: string; say: string; ask: string; next: string | null; black: boolean; act?: Act | '';
  /** a Next from here ends the talk */
  end: boolean;
  /** the slide's own controls, and the number of this set of them */
  knobs: Knob[]; c: number;
  /** `i` is then the slide the question was asked on */
  aside: AsideState | null;
}
/** `pic` is the sharp picture of a screen at rest, `live` a small one of a screen that moves. */
export interface PicturePiece { t: 'pic' | 'live'; id: number; i: number; n: number; d: string; at?: number }
export interface SlideName { title: string; kicker: string }
export type MacMsg =
  | { t: 'talk'; s: TalkState }
  | { t: 'list'; name: string; items: SlideName[] }
  | { t: 'found'; n: number; rows: FoundRow[] }
  /** what came of a chosen row: '' when it opened, else why not, in words */
  | { t: 'picked'; why: string }
  | PicturePiece
  | { t: 'hello'; proof: string }
  | { t: 'busy' | 'old' | 'end' | 'ping' };

function talkState(s: unknown): s is TalkState {
  if (!s || typeof s !== 'object') return false;
  const o = s as Record<string, unknown>;
  return int(o.n) && int(o.i) && o.i < (o.n as number) && int(o.beat) && int(o.beats) && typeof o.minutes === 'number' && typeof o.ms === 'number'
    && str(o.title) && str(o.say) && str(o.ask) && (o.next === null || str(o.next)) && typeof o.black === 'boolean'
    && (o.act === undefined || o.act === '' || isAct(o.act)) && typeof o.end === 'boolean' && int(o.c)
    && Array.isArray(o.knobs) && o.knobs.every(isKnob) && (o.aside === null || isAside(o.aside));
}
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function isKnob(k: Record<string, unknown> | null): boolean {
  if (!k || !str(k.head)) return false;
  if (k.k === 'pick' || k.k === 'rows' || k.k === 'asks') return Array.isArray(k.opts) && k.opts.every((x) => !!x && str(x.t) && typeof x.on === 'boolean');
  if (k.k === 'slide') return [k.min, k.max, k.step, k.v].every(num) && str(k.say);
  return k.k === 'hold';
}
function isAside(a: unknown): boolean {
  const o = a as Partial<AsideState> | undefined;
  return !!o && str(o.title) && typeof o.on === 'boolean' && Array.isArray(o.rows) && o.rows.every((r) => !!r && str(r.name) && (r.was === null || str(r.was)) && str(r.now));
}
/** A message from the Mac, checked (a tab of another build sends another shape: it is not shown and changes nothing). */
export function macMsg(m: unknown): MacMsg | null {
  if (!m || typeof m !== 'object') return null;
  const o = m as Record<string, unknown>;
  if (o.t === 'end' || o.t === 'ping' || o.t === 'busy' || o.t === 'old') return { t: o.t };
  if (o.t === 'hello') return str(o.proof) ? { t: 'hello', proof: o.proof } : null;
  if (o.t === 'talk') return talkState(o.s) ? { t: 'talk', s: o.s } : null;
  if (o.t === 'list') {
    const ok = str(o.name) && Array.isArray(o.items) && o.items.every((x: SlideName) => !!x && str(x.title) && str(x.kicker));
    return ok ? { t: 'list', name: o.name as string, items: o.items as SlideName[] } : null;
  }
  if (o.t === 'picked') return str(o.why) ? { t: 'picked', why: o.why } : null;
  if (o.t === 'found') {
    const ok = int(o.n) && Array.isArray(o.rows) && o.rows.every((r: FoundRow) => !!r && int(r.id) && str(r.head) && str(r.title) && str(r.sub));
    return ok ? { t: 'found', n: o.n as number, rows: o.rows as FoundRow[] } : null;
  }
  if (o.t === 'pic' || o.t === 'live') {
    const ok = int(o.id) && int(o.i) && int(o.n) && o.n <= 400 && o.i < o.n && str(o.d);
    return ok ? { t: o.t, id: o.id as number, i: o.i as number, n: o.n as number, d: o.d as string, ...(int(o.at) ? { at: o.at } : {}) } : null;
  }
  return null;
}

/** A picture cut into messages small enough for every browser's data channel. `at`: the slide it shows, when it surely shows one. */
export const PIECE = 15000;
export function pieces(id: number, data: string, at?: number, t: PicturePiece['t'] = 'pic'): PicturePiece[] {
  const n = Math.max(1, Math.ceil(data.length / PIECE));
  return Array.from({ length: n }, (_, i): PicturePiece => ({ t, id, i, n, d: data.slice(i * PIECE, (i + 1) * PIECE), ...(at === undefined ? {} : { at }) }));
}
/** Puts the pieces back together (they arrive in order, on the ordered channel); a newer picture drops an unfinished one. */
export function joiner(): (m: PicturePiece) => string | null {
  let id = -1, got: string[] = [];
  return (m) => {
    if (m.id !== id) { id = m.id; got = []; }
    if (m.i !== got.length) { got = []; return null; }
    got.push(m.d);
    return got.length === m.n ? got.join('') : null;
  };
}

/** Where a finger stands on the picture of the Mac's window, 0 to 1 each way, held inside it. */
export function picturePoint(box: { left: number; top: number; width: number; height: number }, x: number, y: number): { x: number; y: number } {
  const unitOf = (v: number, size: number) => (size > 0 ? Math.round(Math.max(0, Math.min(1, v / size)) * 10000) / 10000 : 0);
  return { x: unitOf(x - box.left, box.width), y: unitOf(y - box.top, box.height) };
}

/** The full-screen notice the phone shows instead of the talk, if any. A talk left on the computer is said as ended even when the phone never had it. */
export function noticeOf(coded: boolean, state: string, talk: boolean, ended: boolean): 'code' | 'old' | 'busy' | 'ended' | 'failed' | 'connecting' | null {
  if (!coded) return 'code';
  if (state === 'old' || state === 'busy') return state;
  if (ended) return 'ended';
  if (talk) return null;
  return state === 'failed' || state === 'lost' ? 'failed' : 'connecting';
}

/** Where the picture itself stands in its frame (object-fit: contain), so a finger is measured on the picture, not on the bars a wider or taller screen leaves. */
export function containBox(frame: { left: number; top: number; width: number; height: number }, ratio: number): { left: number; top: number; width: number; height: number } {
  if (!(ratio > 0) || !(frame.width > 0) || !(frame.height > 0)) return frame;
  const width = Math.min(frame.width, frame.height * ratio), height = width / ratio;
  return { left: frame.left + (frame.width - width) / 2, top: frame.top + (frame.height - height) / 2, width, height };
}

/** How long a line that has called has to prove it holds the code, and how many may be waiting to at once: the rest are closed. */
export const HELLO_MS = 10000, WAITING_MAX = 4;
export function createDoor<L extends { close(): void }>(after: (run: () => void) => () => void) {
  const waiting = new Map<L, () => void>();
  return {
    /** False when too many are already waiting: this one is closed at once. */
    knock(l: L): boolean {
      if (waiting.size >= WAITING_MAX) { l.close(); return false; }
      waiting.set(l, after(() => { waiting.delete(l); l.close(); }));
      return true;
    },
    /** It proved itself, or left: no longer waited on. */
    done(l: L): void { waiting.get(l)?.(); waiting.delete(l); },
  };
}

/** The computer's name at the meeting service. */
export const hostId = (room: string): string => `pps-${room}`;

/** The first phone in keeps the talk (his card, 22 Dec). `before` had it until a reload: it comes back by itself, and another takes its place while the code shows. */
export function createSeat(before: string | null = null) {
  let holder: string | null = null;
  const seat = (who: string, showing = false): boolean => {
    if (holder !== null && holder !== who && !(showing && holder === before)) return false;
    holder = who;
    return true;
  };
  /** The phone that has the talk is the one from before the reload. */
  seat.returned = (): boolean => holder !== null && holder === before;
  return seat;
}
