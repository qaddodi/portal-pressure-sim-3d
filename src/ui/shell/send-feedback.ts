// Settings > Send feedback (the 2D app's sendFeedback): the draft in the viewer's own mail app, with the details a bug report needs, a link back to this exact view (camera and
// sliders too) and a short report of what the app's own self-checks found on the screen; then a toast that offers the whole report to copy. Read once, after the Settings sheet has
// left, never for longer than FEEDBACK_READ_MS so the draft is not held up. The app sends nothing: the person sends the email, so the Privacy page stays true.
import { copyText } from './copy-text.ts';
import { feedbackHref, feedbackBase, FEEDBACK_SHEET_MS, FEEDBACK_READ_MS } from './feedback.ts';
import { FEEDBACK } from './words.ts';
import { useShell } from './store.ts';
import { faultsText } from '../../boot/crash-net.ts';
import { feedbackBuild } from '../../boot/release.ts';

import { clock } from '../../clock/frame.ts';
/** How many of the kept errors ride in the draft (the ring keeps 20; the full report has them all): enough to see the pattern within a mail app's link limit. */
export const DRAFT_ERRORS = 5;
export async function sendFeedback(email: string): Promise<void> {
  const plain = { build: feedbackBuild(import.meta.env.VITE_RELEASE, import.meta.env.VITE_BUILD, import.meta.env.VITE_CHANNEL), device: navigator.userAgent, screen: `${innerWidth} × ${innerHeight} at ${devicePixelRatio}×`, view: location.href, errors: faultsText(DRAFT_ERRORS) };
  let fb: { short: string; full: string; link: string; build: string } | null = null;
  try {
    await new Promise((ok) => clock.after(ok, FEEDBACK_SHEET_MS));
    fb = await Promise.race([import('../debug/packet/feedback.ts').then((m) => m.readFeedback()), new Promise<null>((ok) => clock.afterReal(() => ok(null), FEEDBACK_READ_MS))]);
  } catch (e) { console.warn('[feedback] the screen could not be read; the draft goes without it', e); }
  const ctx = fb ? { ...plain, build: fb.build, view: fb.link } : plain;
  const opened = mailOpened();
  location.href = feedbackHref(email, ctx, fb?.short ?? '');
  const full = fb?.full, sh = useShell.getState(), copy = (text: string, done: string) => {
    void copyText(text).then((ok) => { if (ok) useShell.getState().say(done); else useShell.getState().say(FEEDBACK.copyFailed, 'bad'); });
  };
  // (the page cannot see the mail app; it sees the page lose focus or go to the back when one opens. Losing it is sure; keeping it is not (a mail app can open without taking focus),
  // so then the note claims nothing and only offers the way to send without one: 4 Dec review E-16)
  if (await opened) { if (full) sh.say(FEEDBACK.opened, 'info', { label: FEEDBACK.copyFull, run: () => copy(full, FEEDBACK.copied) }); return; }
  const all = `To: ${email}\nSubject: ${FEEDBACK.subject}\n\n${feedbackBase(ctx)}${full || fb?.short ? `\n\n${full ?? fb?.short}` : ''}`;
  sh.say(FEEDBACK.noApp, 'info', { label: FEEDBACK.copyAll, run: () => copy(all, FEEDBACK.copiedAll) });
}

/** How long a mail app has to take the page's focus after the draft is handed over (real time: a mail app does not run on the page's clock). */
export const MAIL_OPEN_MS = 1500;
/** Did a mail app open? True once the window loses focus or the page is hidden within MAIL_OPEN_MS; false when the page kept both. */
export function mailOpened(win: Pick<Window, 'addEventListener' | 'removeEventListener'> = window, doc: Pick<Document, 'addEventListener' | 'removeEventListener'> = document): Promise<boolean> {
  return new Promise((ok) => {
    const away = () => end(true);
    const end = (v: boolean) => { win.removeEventListener('blur', away); doc.removeEventListener('visibilitychange', away); clock.cancel(t); ok(v); };
    win.addEventListener('blur', away); doc.addEventListener('visibilitychange', away);
    const t = clock.afterReal(() => end(false), MAIL_OPEN_MS);
  });
}
