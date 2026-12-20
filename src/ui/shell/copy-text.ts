// The one way the app puts text on the clipboard (audit 10 Dec, 7.1: four Copy buttons called `navigator.clipboard?.writeText` bare, so a browser without the async clipboard (an
// older Safari, a page not served over https, a refused permission) did nothing and said nothing). The async clipboard first; where it is missing or refuses, the old copy command on a
// hidden, read-only text box; false only when both fail, so the caller can say so or show the text to copy by hand. Called straight from the tap, so Safari allows it.

/** The one hidden, read-only text box the old command copies from: made on the first fallback and kept (it is never seen, never focusable, and holds
 *  only the last copied text until the next copy empties and refills it), so nothing is added to and taken off the page on a tap (tests/no-pop.test.ts). */
let box: HTMLTextAreaElement | null = null;
function copyBox(): HTMLTextAreaElement {
  if (box?.isConnected) return box;
  const b = document.createElement('textarea');
  b.setAttribute('readonly', '');
  b.setAttribute('aria-hidden', 'true');
  b.tabIndex = -1;
  b.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;';
  document.body.appendChild(b);
  return (box = b);
}

/** The old copy command on the hidden text box (Safari before 13.1, non-secure pages). True when the browser says it copied. */
function copyByCommand(t: string): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  const b = copyBox(), was: (Element & { focus?: (o?: FocusOptions) => void }) | null = document.activeElement;
  b.value = t;
  try {
    b.select();
    b.setSelectionRange(0, t.length);   // (iOS selects only with a range)
    return document.execCommand('copy');
  } catch { return false; } finally {
    // (emptied, and the focus goes back to the button that was tapped, as it did when the box was taken away)
    b.value = '';
    if (was && was !== b && typeof was.focus === 'function') was.focus({ preventScroll: true }); else b.blur();
  }
}

/** Puts the text on the clipboard: true when it got there. Never throws. */
export async function copyText(t: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) { await navigator.clipboard.writeText(t); return true; }
  } catch { /* refused: try the old command below */ }
  return copyByCommand(t);
}

/** Like copyText, for a text still being made. Where the browser takes a pending clipboard item (Safari, Chrome, Firefox) the write starts now, inside the tap, and fills in when the text is ready;
 *  elsewhere it waits for the text and copies then. True when it got there. Never throws. */
export async function copyTextLater(text: Promise<string>): Promise<boolean> {
  try {
    const c = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (c?.write && typeof ClipboardItem !== 'undefined') {
      const item = new ClipboardItem({ 'text/plain': text.then((t) => new Blob([t], { type: 'text/plain' })) });
      try { await c.write([item]); return true; } catch { /* refused: wait for the text and try the plain ways */ }
    }
    return await copyText(await text);
  } catch { return false; }
}
