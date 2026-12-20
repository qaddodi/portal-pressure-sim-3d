// The talk's side of the Presenter view (original presenter-view.js, copied as kit/presenter-view.js): while a talk is on show, every position it reaches is published to a second
// window (?presenter-view=<session>, presenter-window.ts), and that window's Next, Back and jump come back here. One talk, one session, so a second tab never takes this one's keys.
import { useUi, stepNext } from '../ui-store.ts';
import { useShell } from '../shell/store.ts';
import { createPresenterLink as createBase } from './kit/presenter-view.js';
import { lineText } from './line-text.ts';
import { plainText } from '../text/tokens.ts';
import { slideFps, type Fp } from '../talk/slide-states.ts';
import { W } from './words.ts';
import type { Deck } from '../../decks/schema.ts';

interface Link {
  open(): boolean; end(): void; close(): void;
  publish(deck: { id: string; title: string; minutes?: number }, slides: unknown[], i: number, beat?: number, beats?: number, sayFor?: (i: number) => (t: string) => string): void;
}
type Cmd = { c: 'next' | 'prev' | 'go'; i?: number } | { c: 'key'; k: string; code: string; shift: boolean };
// lint-ok unsafe-cast: the untyped .js factory given its type, the cast this line has always made
const createPresenterLink = createBase as unknown as (o: { onCmd(c: Cmd): void; onBlocked(): void }) => Link;
let link: Link | null = null;
let off: (() => void) | null = null;
let numbers: { deck: string; fps: Fp[] } | null = null;

import type { View } from './presenter-views.ts';
/** The say lines (src/decks/say), read when the Presenter view first publishes, so the boot never carries them. */
let sayOf: ((deck: string, slide: string) => string) | null = null;
let sayLoading = false;
type ViewsOf = typeof import('./presenter-views.ts').viewsOf;
let viewsOf: ViewsOf | null = null;
let viewsLoading = false;

const say = (fp: Fp | null) => (t: string) => { try { return lineText(String(t ?? ''), fp).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(); } catch { return String(t ?? ''); } };

function publish(): void {
  const { deck, stops, pos } = useUi.getState();
  if (!link) return;
  if (!deck || !stops.length) { link.end(); return; }
  const fps = numbers?.deck === deck.id ? numbers.fps : [];
  const byId = new Map(deck.slides.map((x, i) => [x.id, i]));
  const fpAt = (id: string): Fp | null => { const j = byId.get(id); return j == null ? null : fps[j] ?? null; };
  // (the notes read the model through the same braces as the slide's words, P-20; stop 0 is the outline, stop k the slide k, whose numbers are fps[k - 1])
  if (!sayOf && !sayLoading) { sayLoading = true; void import('../../decks/say/index.ts').then((m) => { sayOf = m.sayOf; publish(); }, () => { sayLoading = false; }); }
  // (the views module, with the notes model, comes when the window first publishes; it asks again when it is in)
  if (!viewsOf) { if (!viewsLoading) { viewsLoading = true; void import('./presenter-views.ts').then((m) => { viewsOf = m.viewsOf; publish(); }, () => { viewsLoading = false; }); } return; }
  const views = viewsOf(deck, sayOf ?? undefined, (t, at) => plainText(t, fps[at] ?? null, fpAt));
  const beats = stops[pos.stop]?.kind === 'slide' ? (stops[pos.stop] as { beats: number }).beats : 1;
  link.publish({ id: deck.id, title: deck.title, minutes: deck.minutes }, views, pos.stop, pos.beat, beats, (i: number) => say(fps[i - 1] ?? null));
}

function ensure(): Link {
  if (link) return link;
  link = createPresenterLink({
    onCmd: (c: Cmd) => runCmd(c),
    onBlocked: () => useShell.getState().say(W.noNotesWindow, 'bad'),
  });
  let at = useUi.getState();
  off = useUi.subscribe((s) => {
    if (s.deck !== at.deck || s.pos !== at.pos || s.stops !== at.stops) { at = s; if (s.deck && numbers?.deck !== s.deck.id) void load(s.deck); publish(); }
  });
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

async function load(d: Deck): Promise<void> {
  const fps = await slideFps(d).catch((): Fp[] => []);
  numbers = { deck: d.id, fps };
  if (useUi.getState().deck?.id === d.id) publish();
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
  const d = useUi.getState().deck;
  const opened = l.open();
  if (d) { if (numbers?.deck !== d.id) void load(d); publish(); }
  return opened;
}


