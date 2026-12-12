// The audit's own ground: an opaque cover over the app with the audit panel above it, so the audit shows a menu and its bars and nothing else (owner, 12 Dec: "I can even zoom into the
// liver and rotate... I thought it will just be a menu with nothing else"). Nothing under it can be touched: the cover takes every touch, mouse and wheel event itself.
// One cover per page: a second ask shares the first one, and only the call that made it takes it down.
export interface Curtain { say(text: string): void; down(): void }

const ID = 'capture-curtain';

export function raiseCurtain(): Curtain {
  const have = document.getElementById(ID);
  if (have) return { say: (t) => { const x = have.querySelector('[data-curtain-text]'); if (x) x.textContent = t; }, down: () => {} };
  const top = '2147483000', au = document.getElementById('au-root'), el = document.createElement('div'), text = document.createElement('div');
  el.id = ID; el.setAttribute('data-capture-skip', ''); el.setAttribute('data-debug', ''); text.setAttribute('data-curtain-text', '');
  // (touch-action none and no pointer pass-through: a pinch, a drag or a scroll on the cover moves nothing behind it)
  el.style.cssText = `position:fixed;inset:0;z-index:${top};background:#0f0f12;color:#efefef;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;`
    + 'touch-action:none;overscroll-behavior:none;font:500 15px/1.4 system-ui,-apple-system,sans-serif;text-align:center';
  if (!au) el.append(text);
  document.body.append(el);
  const z0 = au?.style.zIndex ?? '';
  if (au) au.style.zIndex = String(Number(top) + 1);
  return { say: (t) => { text.textContent = t; }, down: () => { el.remove(); if (au) au.style.zIndex = z0; } };
}
