// Handing a link on: an iPhone or iPad opens its share sheet (Messages, Mail, AirDrop, Copy), a computer copies it. Where neither is allowed the link is shown, selected, to copy by hand.
// Call it inside the tap: a browser opens the share sheet only then.
import { copyText } from './copy-text.ts';
import { useShell } from './store.ts';
import { showLink } from '../deck/dialogs.ts';

/** A device whose way to send is the share sheet (the test capture uses for a picture, capture-model.ts deliverWay). */
type Nav = { maxTouchPoints?: number; share?: unknown } | undefined;
export const sendsBySheet = (nav: Nav = globalThis.navigator): boolean => !!nav && (nav.maxTouchPoints || 0) > 1 && typeof nav.share === 'function';

export function giveLink(url: string, copied: string): void {
  const toClipboard = (): void => { void copyText(url).then((ok) => { if (ok) useShell.getState().say(copied); else showLink(url); }); };
  if (!sendsBySheet()) { toClipboard(); return; }
  // (closing the sheet is a choice, not a failure; anything else falls back to the clipboard)
  navigator.share({ url }).catch((e: unknown) => { if ((e as { name?: string })?.name !== 'AbortError') toClipboard(); });
}
