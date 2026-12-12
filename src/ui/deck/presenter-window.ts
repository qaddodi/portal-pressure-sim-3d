// The Presenter view's window: ?presenter-view=<session> on the app's own page. Text only (no figure, no GL context). Prompter C1 (owner, 1 Dec 2026; docs/approved/presenter-view.md): on a dark page,
// the slide number and the pace against the talk's planned length, the talk clock, the line to say very large, the question when it is asked aloud, and the next slide's title. It follows the talk
// over a BroadcastChannel (from2d/presenter-view.js); its keys go back to the talk (no buttons on screen). Closing either window leaves the other working.
import { VIEW_QUERY, PROTOCOL, STALE_MS, channelOf, validSession, fromTalk, stateOk } from './from2d/presenter-view.js';
import { keepAwake } from './from2d/wake-lock.js';
import { applyLook, resolveLook, LOOKS } from '../../looks/looks.ts';
import { useSettings } from '../../state/settings.ts';

import { clock as pageClock } from '../../clock/frame.ts';
import { clickerKey } from './clicker.ts';
import { D_SMALL, EASE_ARRIVE } from '../motion.ts';
const CSS = `
html, body { margin: 0; height: 100%; background: var(--bg); color: var(--text); font: 400 15px/1.5 var(--ui); }
.pv { display: grid; grid-template-rows: auto 1fr auto; height: 100%; padding: clamp(16px, 3.2vh, 32px) clamp(24px, 4vw, 56px); box-sizing: border-box; }
.pv-top, .pv-bot { display: flex; align-items: baseline; gap: 14px; color: var(--text-2); font-size: clamp(14px, 2.06vh, 18px); }
.pv-bot { font-size: clamp(15px, 2.2vh, 20px); }
.pv-top output { margin-left: auto; font: 600 clamp(28px, 5.9vh, 56px)/1 var(--ui); letter-spacing: var(--ls-tight); color: var(--text); font-variant-numeric: tabular-nums; }
.pv-top output { transition: opacity var(--d-surface) var(--ease-move); }
.pv[data-live="false"] .pv-top output { opacity: .4; }
.pv-late { color: var(--caution); font-weight: 600; }
.pv-mid { display: flex; flex-direction: column; justify-content: center; gap: clamp(14px, 3.2vh, 28px); max-width: 89%; min-height: 0; }
.pv-say { margin: 0; font: 500 clamp(22px, min(5.9vh, 4vw), 60px)/1.3 var(--ui); letter-spacing: var(--ls-tight); }
.pv-ask { margin: 0; font-size: clamp(16px, min(3.2vh, 2.2vw), 32px); line-height: 1.4; color: var(--text-2); }
.pv-ask b { color: var(--accent); font-weight: 600; margin-right: 8px; }
.pv-bot .t { font: 600 clamp(16px, min(2.9vh, 2vw), 28px)/1.25 var(--display); letter-spacing: var(--ls-tight); color: var(--text); }
.pv-bot small { margin-left: auto; font-size: inherit; white-space: nowrap; }
.pv-wait { margin: 0; color: var(--text-2); font-size: clamp(18px, 3.2vh, 28px); line-height: 1.4; }
`;

/** Whether a key pressed in the notes window goes to the talk: every key the talk's clicker reads (clicker.ts, with a number typed so Enter can jump),
 *  but Esc (it would end the talk) and F (full screen
 *  needs a press in the talk's own window). */
export function forwards(e: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>): boolean {
  const a = clickerKey(e, { digits: '1', jumpOpen: false, wallet: true, controlOwnsEnter: false, controlOwnsArrows: false, inField: false, stops: 1 });
  return !!a && a.type !== 'escape' && a.type !== 'full' && a.type !== 'presenter' && a.type !== 'swallow';
}

const W_GONE = 'Not connected to the talk. Keep the main window open, or press P there again.';

/** How the talk stands against its planned length (deck.minutes shared evenly over the stops after the outline, notes-model.ts minuteAt): "On time",
 *  "1 min behind", "2 min ahead". Under a minute either way is on time. Null when the talk has no length. `i` is the stop on show, `n` the stops (the outline, the slides, the quick check). */
export function paceOf(ms: number, i: number, n: number, minutes: number): string | null {
  if (!(minutes > 0) || n < 3) return null;
  const slides = n - 2, per = (minutes * 60000) / slides;
  const start = Math.max(0, i - 1) * per, end = Math.min(slides, i) * per;
  const off = ms > end ? ms - end : ms < start ? ms - start : 0;
  const m = Math.floor(Math.abs(off) / 60000);
  return m < 1 ? 'On time' : `${m} min ${off > 0 ? 'behind' : 'ahead'}`;
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`;
};
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string | null): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e;
}
interface View { kicker: string; title: string; line: string; say?: string; notes: string; ask: [string, string] | null; do?: string; sources?: string; askLabel?: string }
interface State { deck: { title: string; n: number; minutes?: number }; i: number; beat: number; beats: number; cur: View; next: View | null; talk0: number; slide0: number }

export function run(): void {
  // (the loading cover lifts by its own path, index.html lift(): it eases away, takes its "Taking a while?" note with it and lets go of #root, which it held inert. Taking the cover off by hand
  // left #root inert, so Back and Next did nothing when clicked: 1 Dec 2026, "presenter view is just broken")
  document.documentElement.removeAttribute('data-boot');
  (window as Window & { ppsBootLift?: () => void }).ppsBootLift?.();
  document.getElementById('root')?.removeAttribute('inert');
  document.title = 'Presenter view';
  // (C1 is the dark page, owner 1 Dec 2026: the app's own look when it is a dark one (Dark, Navy, Black), else Dark)
  const look = resolveLook(useSettings.getState().look, window.matchMedia('(prefers-color-scheme: dark)').matches);
  applyLook(LOOKS[look].scheme === 'dark' ? look : 'dark');
  const sid = new URLSearchParams(location.search).get(VIEW_QUERY) ?? '';
  const ok = validSession(sid);
  const root = el('div', 'pv'), ch = ok && typeof BroadcastChannel === 'function' ? new BroadcastChannel(channelOf(sid)) : null;
  document.head.append(el('style', '', CSS)); document.getElementById('root')?.replaceChildren(root);
  const talk = el('output'), where = el('span'), mid = el('div', 'pv-mid'), bot = el('div', 'pv-bot'), top = el('div', 'pv-top');
  // (what a screen reader announces is the slide change, "3 of 20 · behind"; the clock is a timer it does not announce, and is written only when its text changes: 12 Dec 2026 outside review L4)
  top.append(where, talk); where.setAttribute('role', 'status'); talk.setAttribute('role', 'timer'); talk.setAttribute('aria-live', 'off');
  root.append(top, mid, bot);
  let st: State | null = null, seen = 0, live = false, shown = '', drawn = '';
  const sendKey = (e: KeyboardEvent) => {
    if (!live) return;
    try { ch?.postMessage({ v: PROTOCOL, sid, t: 'cmd', c: 'key', k: e.key, code: e.code, shift: e.shiftKey }); } catch { /* channel closed */ }
  };
  const status = () => {
    const was = live;
    live = !!ch && Date.now() - seen < STALE_MS;
    root.dataset.live = String(live);
    if (was !== live) paint();
    if (live && !was) { try { ch?.postMessage({ v: PROTOCOL, sid, t: 'hello' }); } catch { /* channel closed */ } }
  };
  // (the top line: where the talk is and, for a talk with a length, how it stands against the plan; the pace word is the only thing in the window that changes by itself)
  const tick = () => {
    const now = Date.now();
    const clockText = st ? mmss(now - st.talk0) : '0:00';
    if (talk.textContent !== clockText) talk.textContent = clockText;
    const p = st ? paceOf(now - st.talk0, st.i, st.deck.n, st.deck.minutes ?? 0) : null, text = st ? `${st.i + 1} of ${st.deck.n}|${p ?? ''}` : '';
    if (where.dataset.text === text) return;
    where.dataset.text = text;
    where.replaceChildren(...(st ? [`${st.i + 1} of ${st.deck.n}`, ...(p ? [' · ', el('span', /behind/.test(p) ? 'pv-late' : '', p)] : [])] : []));
  };
  function paint() {
    keepAwake(!!st);
    // (one key for what the window shows: a new slide, view or state fades in, nothing is put in at full opacity; the clock and the pace word update in place)
    const key = !ok ? 'none' : !st ? `wait:${live}` : !live ? 'gone' : `${st.deck.title}:${st.i}:${st.beat}:${st.cur.say}:${st.next?.title ?? ''}`;
    if (key === shown) { tick(); return; }
    shown = key;
    // (the link dropped: the slide stays, the clock dims and the foot says so; when it comes back the foot returns)
    if (key === 'gone') { bot.replaceChildren(el('span', '', W_GONE)); tick(); return; }
    // (the words already on show, back from a dropped link: they stay, only the foot comes back)
    const same = key === drawn; drawn = key;
    const wait = (t: string) => { mid.replaceChildren(el('p', 'pv-wait', t)); bot.replaceChildren(); };
    if (!ok) wait('This window wasn\u2019t opened from a talk. Start a talk, then press P.');
    else if (!st) wait(live ? 'Waiting for a talk. Start one in the main window.' : W_GONE);
    else {
      const { cur, next, beat, beats } = st;
      // (C1, owner 1 Dec 2026: the line to say, the question when it is asked aloud, the next title, and nothing else;
      // the say line is the slide's title where a stop has none: the outline, the quick check)
      mid.replaceChildren(el('p', 'pv-say', cur.say || cur.title));
      if (cur.ask && (cur.askLabel || 'Ask the room') === 'Ask the room') { const a = el('p', 'pv-ask'); a.append(el('b', '', 'Ask'), cur.ask[0]); mid.append(a); }
      const more = beats - beat - 1;
      const nextBits = next ? [el('span', '', 'Next'), el('span', 't', next.title)] : [el('span', '', 'Last slide')];
      bot.replaceChildren(...nextBits, el('small', '', more > 0 ? `${more} more press${more > 1 ? 'es' : ''}` : ''));
    }
    if (same) { tick(); return; }
    // (a text swap: D_SMALL on the arrive curve, motion.ts)
    const fade = { duration: D_SMALL, easing: EASE_ARRIVE };
    try { mid.animate([{ opacity: 0 }, { opacity: 1 }], fade); bot.animate([{ opacity: 0 }, { opacity: 1 }], fade); } catch { /* no Web Animations: shown at once */ }
    tick();
  }
  if (ch) ch.onmessage = (e) => {
    const m = e.data;
    if (!fromTalk(m, sid)) return;
    if (m.t === 'state' && !stateOk(m)) return;   // (a state the window cannot show is no sign of life either: the last notes and the heartbeat stay as they were)
    seen = Date.now(); if (!live) status();
    if (m.t === 'state') { st = m; paint(); } else if (m.t === 'end') { st = null; paint(); }
  };
  // (a clicker's key here is the talk's key: it goes to the talk, which reads it as its own window does, clicker.ts; Esc and F stay here, so a stray Esc never ends the talk from the notes)
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (!forwards(e)) return;
    e.preventDefault(); if (!e.repeat) sendKey(e);
  });
  pageClock.every(() => { tick(); status(); }, 1000);
  paint(); status();
  try { ch?.postMessage({ v: PROTOCOL, sid, t: 'hello' }); } catch { /* channel closed */ }
}
