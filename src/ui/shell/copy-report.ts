// Settings > Copy feedback report, and the crash note's Copy report: the report text on the clipboard (build, device, screen, a link back to this exact view,
// the errors the page kept and what the app's own self-checks found). Read once, after the Settings sheet has left, for at most FEEDBACK_READ_MS. Nothing is sent.
import { copyText, copyTextLater } from './copy-text.ts';
import { feedbackReport, FEEDBACK_SHEET_MS, FEEDBACK_READ_MS } from './feedback.ts';
import { FEEDBACK } from './words.ts';
import { useShell } from './store.ts';
import { faultsText } from '../../boot/crash-net.ts';
import { feedbackBuild } from '../../boot/release.ts';
import { clock } from '../../clock/frame.ts';

/** The report as text, after `settleMs` (the sheet's leave). Never rejects: a screen that cannot be read leaves the details without its self-check packet. */
export async function reportText(settleMs = 0): Promise<string> {
  const build = feedbackBuild(import.meta.env.VITE_RELEASE, import.meta.env.VITE_BUILD, import.meta.env.VITE_CHANNEL);
  const plain = { build, device: navigator.userAgent, screen: `${innerWidth} × ${innerHeight} at ${devicePixelRatio}×`, view: location.href, errors: faultsText() };
  let fb: { full: string; link: string; build: string } | null = null;
  try {
    if (settleMs > 0) await new Promise((ok) => clock.after(ok, settleMs));
    const read = import('../debug/packet/feedback.ts').then((m) => m.readFeedback());
    fb = await Promise.race([read, new Promise<null>((ok) => clock.afterReal(() => ok(null), FEEDBACK_READ_MS))]);
  } catch (e) { console.warn('[feedback] the screen could not be read; the report goes without it', e); }
  return feedbackReport(fb ? { ...plain, build: fb.build, view: fb.link } : plain, fb?.full);
}

/** Copies the report and says so. The copy starts inside the tap (a browser only lets a tap write the clipboard); a refusal leaves a button on the note, one more tap. */
export async function copyReport(): Promise<void> {
  const text = reportText(FEEDBACK_SHEET_MS), say = useShell.getState().say;
  if (await copyTextLater(text)) { say(FEEDBACK.copied); return; }
  const again = () => { void text.then(copyText).then((ok) => { useShell.getState().say(ok ? FEEDBACK.copied : FEEDBACK.copyFailed, ok ? 'info' : 'bad'); }); };
  say(FEEDBACK.copyFailed, 'bad', { label: FEEDBACK.copyAgain, run: again });
}
