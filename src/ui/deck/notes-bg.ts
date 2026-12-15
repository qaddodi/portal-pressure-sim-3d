// Print notes builds the PDF in the background while the app stays in front (15 Dec 2026, Mohammad: "I want to click print, and have it kinda load in the background then open a new tab as PDF
// when ready"; then "progress indicator on the menu but can still continue using the app otherwise, then new tab opens once loading successful"). The talk's Print notes button in the menu
// carries the progress (useNotesBuild). When the PDF is ready the app opens it in a new tab itself; a browser that blocks a tab not opened in a tap (Safari and Chrome do, unless pop-ups are
// allowed for the site) gets a note at the foot whose Open button opens it, inside that tap.
// The work is the notes page's own (figures/notes-page.ts, `?notes=<id>&bg`), in a frame of this page out of the way: it draws the figures (or reads them back, keep.ts), makes the PDF and posts
// its bytes here. The PDF is kept at a lasting address (pdf-keep.ts) or, with no worker, at a blob address made by this page, which stays open, so the viewer can always read it again.
import { clock, type TimerId } from '../../clock/frame.ts';
import { create } from 'zustand';
import { useShell } from '../shell/store.ts';
import { keepEnvOf, keepPdf } from './pdf-keep.ts';
import { fadeAway } from '../fade-dom.ts';
import { D_SMALL, EASE_ARRIVE } from '../motion.ts';

/** The words the note says (plain, HUMANIZED §4). */
export const BG_WORDS = {
  making: (title: string) => `Making the lecture notes for ${title}. Keep working: they open in a new tab when ready, and Print notes in the menu shows how far they have got.`,
  opened: (title: string) => `The lecture notes for ${title} opened in a new tab.`,
  ready: (title: string) => `The lecture notes for ${title} are ready.`,
  open: 'Open',
  failed: 'The lecture notes couldn’t be made as a PDF. Open them as a page to print instead.',
  page: 'Open page',
  busy: (title: string) => `Still making the lecture notes for ${title}.`,
} as const;
/** What the notes page in the frame posts here (figures/notes-page.ts). */
export type BgMsg = { npdf: 'say'; done: number } | { npdf: 'pdf'; bytes: ArrayBuffer; talk: string; title: string } | { npdf: 'failed'; why: string };
export const isBgMsg = (m: unknown): m is BgMsg => !!m && typeof m === 'object' && typeof (m as { npdf?: unknown }).npdf === 'string';
/** The longest a build may take, ms of real time: past it the frame is let go and the note offers the notes page. */
export const BG_MS = 8 * 60_000;

let running: { id: string; title: string; stop(): void } | null = null;
/** Lets a build in the background go, saying nothing (a page being left, a test). */
export const stopNotesBuild = (): void => { running?.stop(); };

/** The talk whose notes are being made and how far they have got (0 to 1), for its Print notes button in the menu (UMenu.tsx); id null when none is. */
export const useNotesBuild = create<{ id: string | null; done: number }>(() => ({ id: null, done: 0 }));

/** Builds talk `id`'s notes as a PDF in the background and offers it on the note when ready. False when this page cannot (no frame could be made): the caller opens the notes tab instead. */
export function buildNotesInBackground(id: string, title: string, env: { win: Window; doc: Document } = { win: window, doc: document }): boolean {
  const { win, doc } = env, say = useShell.getState().say;
  if (running) { say(BG_WORDS.busy(running.title), 'info'); return true; }
  const url = new URL(`./?notes=${encodeURIComponent(id)}&bg`, win.location.href).href;
  let frame: HTMLIFrameElement;
  try {
    frame = doc.createElement('iframe');
    // (on the screen, so the device gives its figure frame pictures to draw with, but under the app, unseen and out of reach of a tap, the keyboard and a screen reader)
    frame.style.cssText = 'position: fixed; left: 0; top: 0; width: 1280px; height: 800px; border: 0; opacity: 0.01; pointer-events: none; z-index: -1;';
    frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1; frame.title = 'The lecture notes being made';
    frame.setAttribute('inert', '');
  } catch { return false; }
  running = { id, title, stop: () => { end(); } };
  useNotesBuild.setState({ id, done: 0 });
  let timer: TimerId | null = null;
  const end = (): void => {
    win.removeEventListener('message', onMsg);
    if (timer) clock.cancel(timer);
    // (the notes page and everything it held go with it; the frame is unseen, so its going is too)
    fadeAway(frame, D_SMALL, EASE_ARRIVE, (fn, ms) => clock.afterReal(fn, ms, 'notes-bg'))();
    running = null;
    useNotesBuild.setState({ id: null, done: 0 });
  };
  const failed = (): void => {
    end();
    useShell.getState().say(BG_WORDS.failed, 'bad', { label: BG_WORDS.page, run: () => { win.open(new URL(`./?notes=${encodeURIComponent(id)}&tab`, win.location.href).href, '_blank'); } }, true);
  };
  const onMsg = (e: MessageEvent): void => {
    if (e.origin !== win.location.origin || e.source !== frame.contentWindow || !isBgMsg(e.data)) return;
    const m = e.data;
    if (m.npdf === 'say') useNotesBuild.setState({ done: Math.max(useNotesBuild.getState().done, Math.min(1, m.done)) });
    else if (m.npdf === 'failed') failed();
    else {
      end();
      const bytes = new Uint8Array(m.bytes);
      void keepPdf(keepEnvOf(win), new URL('./', win.location.href).href, m.talk, m.title, bytes).then((kept) => {
        // (no worker to keep it: a blob address of this page, which stays open, so the viewer can read it again for as long as the app's tab is open)
        const at = kept ?? URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
        // (opened by the app itself where the browser lets it; else the note's Open, a tap, which every browser lets open a tab)
        const tab = openTab(win, at);
        if (tab) useShell.getState().say(BG_WORDS.opened(title), 'info');
        else useShell.getState().say(BG_WORDS.ready(title), 'info', { label: BG_WORDS.open, run: () => { openTab(win, at); } }, true);
      });
    }
  };
  win.addEventListener('message', onMsg);
  timer = clock.afterReal(failed, BG_MS, 'notes-bg');
  try { frame.src = url; doc.body.append(frame); } catch { end(); return false; }
  say(BG_WORDS.making(title), 'info');
  return true;
}

/** Opens `at` in a new tab; null when the browser blocked it. */
function openTab(win: Window, at: string): Window | null {
  try { return win.open(at, '_blank'); } catch { return null; }
}
