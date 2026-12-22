// The talk's side of the Presenter view (presenter-view.js, copied as kit/presenter-view.js): while a talk is on show, every position it reaches (talk-feed.ts) is published to a second
// window (?presenter-view=<session>, presenter-window.ts), and that window's Next, Back and jump come back here. One talk, one session, so a second tab never takes this one's keys.
import { useUi, stepNext } from '../ui-store.ts';
import { useShell } from '../shell/store.ts';
import { createPresenterLink as createBase } from './kit/presenter-view.js';
import { watchTalk, type Talk } from './talk-feed.ts';
import { W } from './words.ts';

interface Link {
  open(): boolean; end(): void; close(): void;
  publish(deck: Talk['deck'], slides: unknown[], i: number, beat?: number, beats?: number, sayFor?: (i: number) => (t: string) => string): void;
}
type Cmd = { c: 'next' | 'prev' | 'go'; i?: number } | { c: 'key'; k: string; code: string; shift: boolean };
// lint-ok unsafe-cast: the untyped .js factory given its type, the cast this line has always made
const createPresenterLink = createBase as unknown as (o: { onCmd(c: Cmd): void; onBlocked(): void }) => Link;
let link: Link | null = null;
let off: (() => void) | null = null;
let last: Talk | null = null;

function publish(t: Talk | null): void {
  last = t;
  if (!link) return;
  if (!t) { link.end(); return; }
  link.publish(t.deck, t.views, t.stop, t.beat, t.beats, t.say);
}

function ensure(): Link {
  if (link) return link;
  link = createPresenterLink({
    onCmd: (c: Cmd) => runCmd(c),
    onBlocked: () => useShell.getState().say(W.noNotesWindow, 'bad'),
  });
  off = watchTalk(publish);
  return link;
}

/** What the notes window asks of the talk, carried out by the talk's own paths (1 Dec 2026, "presenter view is just broken"): its Next is the pill's Next (on the last slide it finishes the talk,
 *  where it used to do nothing), and a key pressed in it is the same key pressed here (useDeckInput reads it: clicker.ts), so B, a number and Enter, G and L work from either window. */
export function runCmd(c: Cmd, win: Pick<Window, 'dispatchEvent'> | null = typeof window === 'undefined' ? null : window): void {
  const ui = useUi.getState();
  // (advance.ts comes when it is first needed: the boot entry holds its file count, tests/boot-entry.test.ts)
  if (c.c === 'next') { if (stepNext(ui) === 'end') void import('../cards/advance.ts').then((m) => m.endTalk('press')); }
  else if (c.c === 'prev') ui.move('back');
  else if (c.c === 'go') { if (c.i != null) ui.go(c.i); }
  else if (c.c === 'key' && win && typeof KeyboardEvent === 'function') win.dispatchEvent(new KeyboardEvent('keydown', { key: c.k, code: c.code, shiftKey: c.shift, bubbles: true, cancelable: true }));
}

/** The notes window is for Macs only for now: a phone, an Android device or anything else is out.
 *  iPadOS reports itself as a Mac but has a touch screen, so more than one touch point means a tablet. */
export function canPresenterView(nav: { platform?: string; userAgent?: string; maxTouchPoints?: number } | null | undefined = typeof navigator === 'undefined' ? null : navigator): boolean {
  if (!nav) return false;
  const ua = nav.userAgent ?? '', pf = nav.platform ?? '';
  if (/iPhone|iPad|iPod|Android/i.test(ua) || /iPhone|iPad|iPod/i.test(pf)) return false;
  if ((nav.maxTouchPoints ?? 0) > 1) return false;
  return /^Mac/i.test(pf) || /Macintosh/i.test(ua);
}

/** Opens (or brings forward) the notes window. Call it inside a key press or a tap, so the browser lets it open. True when it opened. */
export function openPresenterView(): boolean {
  if (!canPresenterView()) return false;
  const l = ensure();
  const opened = l.open();
  if (last) publish(last);
  return opened;
}


