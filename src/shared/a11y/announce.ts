import { clock } from '../../clock/frame.ts';
// Screen-reader announcements through the page's polite live region (#live). Messages closer together than the gap are not dropped: the newest one waiting is
// spoken once the gap has passed, so the last word (a patient loaded, a reading changed) always reaches the listener without a burst of chatter.
// (The original's live.js, the same gap.) Pure over an injectable clock, timer and writer: a Node test drives it without a page.

export const LIVE_GAP = 3000;

export interface AnnouncerEnv { now?: () => number; later?: (fn: () => void, ms: number) => unknown; write: (msg: string) => void; gap?: number }

export function createAnnouncer({ now = () => Date.now(), later = (fn, ms) => clock.after(fn, ms), write, gap = LIVE_GAP }: AnnouncerEnv): (msg: string | null | undefined) => void {
  let last = -Infinity, pending: string | null = null, timer = false;
  const speak = (msg: string) => { last = now(); write(msg); };
  return (msg) => {
    if (!msg) return;
    const wait = last + gap - now();
    if (wait <= 0 && !timer) { speak(msg); return; }
    pending = msg;
    if (!timer) { timer = true; later(() => { timer = false; const m = pending; pending = null; if (m) speak(m); }, Math.max(0, wait)); }
  };
}

/** The page's own announcer: writes to #live (made by a11y/mount.ts). */
export const announce = createAnnouncer({ write: (msg) => { const el = typeof document !== 'undefined' ? document.getElementById('live') : null; if (el) el.textContent = msg; } });
