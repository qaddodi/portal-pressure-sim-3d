// The one way the app puts text on the clipboard (audit 10 Dec, 7.1: four Copy buttons called `navigator.clipboard?.writeText` bare, so a browser without the async clipboard (an
// older Safari, a page not served over https, a refused permission) did nothing and said nothing). The async clipboard first; where it is missing or refuses, the old copy command on a
// hidden, read-only text box; false only when both fail, so the caller can say so or show the text to copy by hand. Called straight from the tap, so Safari allows it.

/** The old copy command on a hidden text box (Safari before 13.1, non-secure pages). True when the browser says it copied. */
function copyByCommand(t: string): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  const box = document.createElement('textarea');
  box.value = t;
  box.setAttribute('readonly', '');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;';
  document.body.appendChild(box);
  try {
    box.select();
    box.setSelectionRange(0, t.length);   // (iOS selects only with a range)
    return document.execCommand('copy');
  } catch { return false; } finally { box.remove(); }
}

/** Puts the text on the clipboard: true when it got there. Never throws. */
export async function copyText(t: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) { await navigator.clipboard.writeText(t); return true; }
  } catch { /* refused: try the old command below */ }
  return copyByCommand(t);
}
