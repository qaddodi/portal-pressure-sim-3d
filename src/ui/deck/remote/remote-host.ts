// The Mac's side of the iPhone remote (docs/approved/lecture-remote.md). Made once, at the first talk on a Mac. Once the code is asked for it waits under it, takes one phone that
// holds the code, tells it where the talk stands, sends it a picture of the screen when the screen changes, and does what the phone asks by the talk's own paths.
import { clock } from '../../../clock/frame.ts';
import { atEnd, useUi } from '../../ui-store.ts';
import { advance } from '../../cards/advance.ts';
import { tapCardAt } from '../../cards/card-zoom.ts';
import { sceneApi } from '../../../scene/api.ts';
import { lapseAct, pauseLapse, replayLapse, resumeLapse } from '../../../decks/hp/lapse.ts';
import { playProcedure } from '../procs-link.ts';
import { useProc } from '../procs-state.ts';
import { railOf } from '../../cards/proc-rail.ts';
import { drawScreen } from '../../capture/capture.ts';
import { pictureEncoder, pageEncode } from '../../capture/picture-encoder.ts';
import { readBox } from '../../layout-snap.ts';
import { watchTalk, type Talk } from '../talk-feed.ts';
import { slideLanded } from '../landing.ts';
import { stopTalk } from '../../shell/talk.ts';
import { talkLaser } from '../laser.ts';
import { NOTE_WORDS } from '../notes-model.ts';
import { listTitles } from '../presenter-views.ts';
import { newCode, codeOf, remoteUrl, seal, helloFrom,
  createSeat, hostId, createDoor, HELLO_MS, phoneMsg, pieces, PROTOCOL, type Code, type Act, type Knob, type MacMsg, type PhoneMsg, type TalkState } from './remote-wire.ts';
import { createInk } from './remote-ink.ts';
import { readKnobs, shapeOf, type Read } from './remote-knobs.ts';
import { createReadout } from './remote-read.ts';
import { createLivePicture, createPace, type LivePicture } from './remote-live.ts';
import { station, type Station, type Line, type Heard } from './remote-peer.ts';
import { useRemote, remoteHeld, type Holder, remoteNeeded, remoteAddress, remoteHeard } from './remote-store.ts';

const PICTURE_W = 1200, QUALITY = 0.78;
/** A phone unheard this long gets the bar back on the Mac; a held point unheard this long is let go. */
export const QUIET_MS = 8000, HELD_MS = 2000;
/** A button held down on a phone unheard this long is let go (it is heard every 2 s). */
const STRAIN_MS = 4000;
/** How often the screen is looked at, how still it must be for a picture, how long it moves with no picture at all before one is made mid-motion, and the second look after a change. */
const LOOK_MS = 200, STILL_MS = 300, MOVING_MS = 5000, AGAIN_MS = 3000;

/** The tab's code, kept over a reload so the phone comes back by itself. */
function keptCode(): Code {
  try { const had = codeOf(sessionStorage.getItem('pps-remote') ?? ''); if (had) return had; } catch { /* (no storage: a new code) */ }
  return keepCode(newCode());
}
function keepCode(c: Code): Code {
  try { sessionStorage.setItem('pps-remote', `${c.room}.${c.key}`); } catch { /* (the code lasts as long as the page) */ }
  return c;
}

/** The phone that has the talk, kept beside the code for the next load of this tab. */
const SEAT = 'pps-remote-seat';
type Seated = Holder & { who: string };
function keptSeat(): Seated | null {
  try {
    const k = JSON.parse(sessionStorage.getItem(SEAT) ?? 'null') as Partial<Seated> | null;
    return k && typeof k.who === 'string' && typeof k.at === 'string' ? { who: k.who, at: k.at, pad: k.pad === true } : null;
  } catch { return null; }
}
function keepSeat(s: Seated | null): void {
  try { if (s) sessionStorage.setItem(SEAT, JSON.stringify(s)); else sessionStorage.removeItem(SEAT); } catch { /* (no storage: the code is not kept either) */ }
}

let started = false;
export function hostRemote(): void {
  if (started) return;
  started = true;
  let code = keptCode(), seated = keptSeat();
  /** codes of phones he removed, so one that slept through it is told */
  const retired: Code[] = [];
  let place: Station | null = null, line: Line | null = null, who = '', open = false, heard = 0, pointed = 0, lifted = -1, talk: Talk | null = null, talk0 = 0, deckId = '';
  let turned = false, at = '', acted: Act | '' = '';
  let seat = createSeat(seated?.who);
  remoteHeld(seated);
  const door = createDoor<Line>((run) => { const id = clock.afterReal(run, HELLO_MS, 'remote-hello'); return () => clock.cancel(id); });
  const sheet = document.createElement('canvas');
  sheet.className = 'remote-ink';
  sheet.setAttribute('aria-hidden', 'true');
  document.body.append(sheet);
  const ink = createInk(sheet, () => ({ width: window.innerWidth, height: window.innerHeight }));
  const readout = createReadout(), pace = createPace();
  let livePicture: LivePicture | null = null, offLive: (() => void) | null = null, filming = false;
  /** the slide's controls as the phone last heard them, and which set of them it is */
  let knobs: Knob[] = [], shape = '', set = 0, straining: Read | null = null;
  let found: { n: number; picks: (() => Promise<string | null>)[] } | null = null, sought = 0;
  let changed = 0, shot = 0, moved = 0, again = false, busy = false, picture = 0, listed = '';

  const send = (m: MacMsg): void => { if (open) line?.send(m); };
  const live = (): boolean => open && clock.now() - heard < QUIET_MS;
  const shown = (): void => remoteHeard(live());

  /** The slide's procedure (its card's round button) or else its time-lapse. */
  function actNow(): Act | '' {
    const p = useProc.getState();
    if (!p.key || !p.steps.length) return lapseAct();
    if (railOf(p).disabled) return '';
    return p.phase === 'done' ? 'replay' : p.phase === 'play' ? 'step' : 'play';
  }
  /** Only what the phone's button said, and only while it still says so: a late press does nothing. */
  function act(a: Act): void {
    if (useUi.getState().black || a !== actNow()) return;
    if (a === 'pause') pauseLapse();
    else if (a === 'resume') resumeLapse();
    else if (a === 'replay' && !useProc.getState().key) replayLapse();
    else playProcedure();
    tell();
  }

  function state(t: Talk): TalkState {
    const say = (i: number, words: string) => t.say(i)(words);
    const cur = t.views[t.stop]!, next = t.aside?.made ? undefined : t.views[t.stop + 1], end = atEnd(useUi.getState());
    return {
      n: t.aside?.n ?? t.views.length, i: t.aside?.stop ?? t.stop, beat: t.beat, beats: t.beats, minutes: t.deck.minutes ?? 0, ms: Math.max(0, clock.now() - talk0),
      title: say(t.stop, cur.title), say: (cur.say ?? '').trim(), ask: cur.ask && cur.askLabel === NOTE_WORDS.ask ? say(t.stop, cur.ask[0]) : '',
      next: next ? say(t.stop + 1, next.title) : null, black: useUi.getState().black, act: (acted = actNow()),
      end: !t.aside && end, knobs, c: set,
      aside: t.aside ? { title: t.aside.title, on: !t.aside.made && !end, rows: [...(t.aside.made ?? [])] } : null,
    };
  }
  function tell(): void {
    if (!talk) { send({ t: 'end' }); return; }
    const t = talk;
    // (an aside is not a slide of the talk in the list: the list goes when the talk is back on its own)
    if (!t.aside && listed !== t.deck.id) {
      listed = t.deck.id;
      send({ t: 'list', name: t.say(0)(t.deck.title), items: listTitles(t.views.map((v, i) => ({ id: v.id, title: t.say(i)(v.title) })))
        .map((title, i) => ({ title, kicker: t.say(i)(t.views[i]!.kicker) })) });
    }
    send({ t: 'talk', s: state(t) });
    changed = clock.now(); again = true;
  }

  const text = (jpg: Uint8Array): string => {
    let bin = '';
    for (let i = 0; i < jpg.length; i += 32768) bin += String.fromCharCode(...jpg.subarray(i, i + 32768));
    return btoa(bin);
  };
  /** After each frame the big screen draws for itself: while it moves, a small copy of it for the phone. */
  function film(): void {
    const now = clock.now();
    if (!livePicture || !clock.figureFrame || clock.moving === 0 || filming || busy || pointed || !talk || !pace.due(now) || useUi.getState().black) return;
    const id = ++picture, stood = at;
    filming = true;
    pace.sent(id, now);
    void livePicture.take(at).then((jpg) => { if (!jpg) pace.seen(id); else for (const m of pieces(id, text(jpg), stood === at && talk && !talk.aside ? talk.stop : undefined, 'live')) send(m); })
      .catch((e: unknown) => { console.warn('[remote] the moving picture could not be made', e); }).finally(() => { filming = false; });
  }

  async function snap(): Promise<void> {
    busy = true; shot = clock.now();
    try {
      // (the phone keeps the picture for its list of slides, so it is named for a slide only if the talk stood on it from the draw to here)
      const stood = at;
      const d = await drawScreen(new Date(), { live: PICTURE_W });
      if (!d) return;
      const jpg = (await pictureEncoder.encode(d.canvas, 'image/jpeg', QUALITY).bytes) ?? (await pageEncode(d.canvas, 'image/jpeg', QUALITY));
      if (!jpg) return;
      for (const m of pieces(++picture, text(jpg), stood === at && talk && !talk.aside ? talk.stop : undefined)) send(m);
    } catch (e) { console.warn('[remote] the picture could not be made', e); } finally { busy = false; }
  }
  /** The slide's own controls, once its cards stand: the phone is told when one has changed. */
  function readControls(): void {
    if (!slideLanded()) return;
    const now = talk?.aside?.made ? [] : readKnobs().map((r) => r.knob);
    if (JSON.stringify(now) === JSON.stringify(knobs)) return;
    if (shapeOf(now) !== shape) { shape = shapeOf(now); set++; }
    knobs = now; tell();
  }
  /** A control pressed in the hand: the one the phone was shown, on the slide it was shown for. */
  function work(c: number, g: number, does: (r: Read) => void): void {
    if (c !== set || useUi.getState().black) return;
    const all = readKnobs(), r = all[g];
    if (r && shapeOf(all.map((x) => x.knob)) === shape) does(r);
  }
  function unstrain(): void { straining?.hold(false); straining = null; }

  /** What the phone looks for; only the newest question is answered. */
  function seek(q: string, n: number): void {
    sought = n;
    void import('./remote-find.ts').then((f) => { if (n !== sought) return; const { rows, picks } = f.finds(q); found = { n, picks }; send({ t: 'found', n, rows }); })
      .catch((e: unknown) => { console.warn('[remote] the search could not be read', e); send({ t: 'found', n, rows: [] }); });
  }
  function pick(n: number, id: number): void {
    const go = found?.n === n ? found.picks[id] : undefined;
    // (a row of an answer already replaced: he taps again)
    if (!go) { send({ t: 'picked', why: 'Try that again.' }); return; }
    void go().then((why) => send({ t: 'picked', why: why ?? '' }));
  }

  /** A picture when the screen has come to rest after a change, now and then while it keeps moving, never while a finger points. */
  function look(): void {
    const now = clock.now();
    if (pointed && now - pointed > HELD_MS) lift();
    shown();
    if (straining && now - heard > STRAIN_MS) unstrain();
    if (open && talk && actNow() !== acted) tell();
    if (open && talk) readControls();
    if (!open || !talk || busy || pointed || document.hidden) return;
    // (a sharp picture costs the big screen a draw and a read back: never during a glide, only in a film that keeps moving and gives the phone no small ones)
    if (clock.moving > 0) { moved ||= now; changed = now; again = true; if (now - Math.max(moved, shot, pace.last) >= MOVING_MS) void snap(); return; }
    moved = 0;
    if (changed > shot && now - changed >= STILL_MS) void snap();
    else if (again && now - changed >= AGAIN_MS) { again = false; void snap(); }
  }

  /** A place on the phone's picture as a place on this window. */
  function onWindow(x: number, y: number): [number, number] {
    const box = readBox(document.getElementById('root') ?? document.body);
    return [box.left + x * box.width, box.top + y * box.height];
  }
  function point(x: number, y: number): void {
    if (useUi.getState().black) return;
    pointed = clock.now();
    const [px, py] = onWindow(x, y);
    // (on an enlarged line chart the finger reads its values; anywhere else the spotlight, over the whole page as the L key's does)
    if (readout.show(px, py)) talkLaser()?.set(false); else talkLaser()?.at(px, py);
  }
  /** The card under a tap grows or goes back, and the phone gets a picture of it. */
  function enlarge(x: number, y: number): void {
    if (useUi.getState().black) return;
    tapCardAt(...onWindow(x, y));
    changed = clock.now(); again = true;
  }
  function lift(): void {
    if (!pointed) return;
    pointed = 0; changed = clock.now();
    talkLaser()?.set(false);
    readout.hide();
  }

  /** The figure turned or zoomed by the phone stays so until the talk moves or the phone asks for it back. */
  function turn(x: number, y: number, k: number): void {
    if (useUi.getState().black) return;
    const wide = readBox(document.getElementById('root') ?? document.body).width;
    if (sceneApi.farHand(x * wide, y * wide, k)) { turned = true; changed = clock.now(); again = true; }
  }
  /** Two fingers on the phone: zoom about the place midway between them, then slide the figure as far as they moved. */
  function slide(x: number, y: number, dx: number, dy: number, k: number): void {
    if (useUi.getState().black) return;
    const wide = readBox(document.getElementById('root') ?? document.body).width;
    if (sceneApi.farPinch(...onWindow(x, y), dx * wide, dy * wide, k)) { turned = true; changed = clock.now(); again = true; }
  }
  function putBack(): void { turned = false; sceneApi.refit(); changed = clock.now(); again = true; }

  function carry(m: PhoneMsg): void {
    const ui = useUi.getState();
    if (m.t === 'ping') { send({ t: 'ping' }); return; }
    if (m.t === 'seen') { pace.seen(m.id); return; }
    if (!ui.deck || !ui.stops.length) return;
    if (m.t === 'pt') { if (m.n > lifted) point(m.x, m.y); }
    else if (m.t === 'lift') { lifted = m.n; lift(); }
    else if (m.t === 'tap') { lift(); enlarge(m.x, m.y); }
    else if (m.t === 'turn') { lift(); turn(m.x, m.y, m.k); }
    else if (m.t === 'two') { lift(); slide(m.x, m.y, m.dx, m.dy, m.k); }
    else if (m.t === 'fit') { if (turned) putBack(); }
    else if (m.t === 'ink') { lift(); if (!ui.black) ink.point(...onWindow(m.x, m.y), m.s); }
    else if (m.t === 'wipe') ink.clear();
    else if (m.t === 'act') { lift(); act(m.a); }
    else if (m.t === 'find') seek(m.q, m.n);
    else if (m.t === 'pick') { lift(); pick(m.n, m.id); }
    else if (m.t === 'home') { lift(); ui.endAside(); }
    else if (m.t === 'press') work(m.c, m.g, (r) => r.press(m.i));
    else if (m.t === 'set') work(m.c, m.g, (r) => r.set(m.v));
    else if (m.t === 'hold') { unstrain(); if (m.on) work(m.c, m.g, (r) => { straining = r; r.hold(true); }); }
    else if (m.t === 'finish') { lift(); stopTalk(); }
    // (a press sent before the phone knew it was on the last slide never ends the talk: End talk does)
    else if (m.t === 'next') { lift(); if (ui.aside || !atEnd(ui)) advance('press'); }
    else if (m.t === 'prev') { lift(); ui.move('back'); }
    else if (m.t === 'go') { lift(); ui.go(Math.min(m.i, ui.stops.length - 1)); }
    else if (m.t === 'black') { lift(); ui.setBlack(); }
  }

  function gone(): void { offLive?.(); offLive = livePicture = null; ink.clear(); line = null; open = false; who = ''; listed = ''; unstrain(); lift(); shown(); want(); }

  /** A call: nothing is done for it until its hello proves it holds the code. */
  function arrives(l: Line): Heard {
    if (!door.knock(l)) return { got: () => {}, gone: () => {} };
    const greet = async (proof: string, pad: boolean): Promise<void> => {
      const used = code, h = await helloFrom(used, 'phone', proof, l.remote());
      if (!h || used !== code) { await turnedAway(l, proof); return; }
      if (h.v !== PROTOCOL) { l.send({ t: 'old' }); return; }
      if (!seat(h.who)) { l.send({ t: 'busy' }); return; }
      if (seated?.who !== h.who) { seated = { who: h.who, pad, at: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }; keepSeat(seated); remoteHeld(seated); }
      door.done(l);
      if (line !== l) line?.close();
      line = l; who = h.who; open = true; listed = ''; lifted = -1; heard = clock.now();
      l.send({ t: 'hello', proof: await seal(code, { side: 'mac', v: PROTOCOL, who, fp: l.local() }) });
      if (line !== l) return;   // (it left while the hello was being sealed)
      pace.reset();
      livePicture ??= createLivePicture();
      offLive ??= clock.on('tags', film, 1e6, { name: 'remote-live' });
      shown(); pictureEncoder.warm(); tell();
      // (Search's words, ready for the first question)
      void import('./remote-find.ts').catch(() => undefined);
    };
    return {
      got: (raw) => {
        const p = phoneMsg(raw);
        if (!p) return;
        if (p.t === 'hello') void greet(p.proof, !!p.pad);
        else if (line === l) { heard = clock.now(); shown(); carry(p); }
      },
      gone: () => { door.done(l); if (line === l) gone(); },
    };
  }

  /** A call that does not know the code: a removed phone is told so, and any other is hung up on. */
  async function turnedAway(l: Line, proof: string): Promise<void> {
    for (const old of retired) if (await helloFrom(old, 'phone', proof, l.remote())) { l.send({ t: 'removed' }); return; }
    l.close();
  }

  /** Remove phone, on the card: the one in is told, and the code gets a new key, so the code it scanned (or a photo of it) opens nothing. */
  function removePhone(): void {
    const old = line;
    if (old) { old.send({ t: 'removed' }); clock.after(() => old.close(), 1000, 'remote-removed'); }
    retired.push(code);
    code = keepCode({ room: code.room, key: newCode().key });
    seat = createSeat(); seated = null; keepSeat(null); remoteHeld(null);
    if (useRemote.getState().url) remoteAddress(remoteUrl(location.href, code));
    if (old) gone();
  }

  /** At the service while a phone is connected, or a talk is up and the code has been asked for; away otherwise. */
  function want(): void {
    const need = remoteNeeded(!!useUi.getState().deck, open);
    if (need && !place) place = station(hostId(code.room), (up) => remoteAddress(up ? remoteUrl(location.href, code) : null), arrives);
    else if (!need && place) { place.close(); place = null; remoteAddress(null); }
  }

  // (joining the phone's hotspot changes the network under the page: the old place at the service may be dead without knowing it)
  window.addEventListener('online', () => { if (place) { place.close(); place = null; want(); } });   // (lives for the page)
  watchTalk((t) => {
    if (t && t.deck.id !== deckId) { deckId = t.deck.id; talk0 = clock.now(); }
    if (!t) { deckId = ''; listed = ''; lift(); }
    // (a figure the phone turned goes back to the slide's own view when the talk moves on)
    const now = t ? `${useUi.getState().nonce}.${t.stop}.${t.beat}` : '';
    if (turned && now !== at) putBack();
    if (now !== at) { ink.clear(); unstrain(); knobs = []; shape = ''; set++; }
    at = now;
    talk = t; want(); tell();
  });
  useUi.subscribe((s, p) => { if (s.black !== p.black) { if (s.black) lift(); tell(); } if (s.deck !== p.deck) want(); });   // (lives for the page)
  useRemote.subscribe((s, p) => { if (s.wanted !== p.wanted) want(); if (s.removals !== p.removals) removePhone(); });   // (lives for the page)
  clock.every(look, LOOK_MS, 'remote-look');
}
