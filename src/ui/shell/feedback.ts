// Copy feedback report: the text a tester pastes wherever they like: the ask with room to answer, then the details a bug report needs (build, device,
// screen, a link back to this exact view, the errors the page kept) and the screen's own self-check packet. The app sends nothing and holds no address (owner, 20 Dec: docs/decisions.md).
import { FEEDBACK } from './words.ts';
import { D_SMALL, LEAVE_SLACK_MS } from '../../shared/motion.ts';

export interface FeedbackCtx { build: string; device: string; screen: string; view: string; /** the last errors the page kept (boot/crash-net.ts faultsText), or empty */ errors?: string }
/** The details a report always has. */
export const feedbackBase = (c: FeedbackCtx): string => [
  FEEDBACK.ask, '', '', '', FEEDBACK.keep, `Build: ${c.build}`, `Device: ${c.device}`, `Screen: ${c.screen}`, `View: ${c.view}`,
  ...(c.errors ? ['', 'Recent errors:', c.errors] : []),
].join('\n');
/** What goes on the clipboard: the title, the details, then `full` (the screen's whole self-check packet, src/ui/debug/packet/feedback.ts) when it could be read. */
export const feedbackReport = (c: FeedbackCtx, full = ''): string => [FEEDBACK.subject, '', feedbackBase(c), ...(full ? ['', full] : [])].join('\n');
/** Wait for the Settings sheet to leave (its fade), then at most this long for the screen read, so the copy is never held up. */
export const FEEDBACK_SHEET_MS = D_SMALL + LEAVE_SLACK_MS, FEEDBACK_READ_MS = 2500;
