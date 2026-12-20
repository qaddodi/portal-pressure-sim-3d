import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackdrop, isLive, holdsNothing, type BackWatch } from '../src/ui/surface/backdrop.ts';

// Audit 10 Dec, 7.2: docs/accessibility.md says modal dialogs leave "the page behind inert", but only #app went inert, and only in a talk; a VoiceOver swipe walked out of Reset, About,
// Privacy, the Guide and Search into the figure and the cards. Now everything beside the open dialog's path to <body> is inert while it is the top dialog, and gets back its own value after.
class El {
  attrs = new Map<string, string>(); children: El[] = []; parentElement: El | null = null;
  name: string;
  constructor(name: string, attrs: Record<string, string> = {}) {
    this.name = name; for (const [k, v] of Object.entries(attrs)) this.attrs.set(k, v); }
  add(...kids: El[]) { for (const k of kids) { k.parentElement = this; this.children.push(k); } return this; }
  hasAttribute(n: string) { return this.attrs.has(n); }
  getAttribute(n: string) { return this.attrs.get(n) ?? null; }
  setAttribute(n: string, v: string) { this.attrs.set(n, v); rec.push(this); }
  removeAttribute(n: string) { if (this.attrs.delete(n)) rec.push(this); }
  get inert() { return this.attrs.has('inert'); }
}
let rec: El[] = [];
let deliver: ((els: El[]) => void) | null = null;
const watchOf = (seen: (els: El[]) => void): BackWatch<El> => {
  const watched = new Set<El>(); deliver = (els) => seen(els.filter((e) => watched.has(e)));
  return { observe: (e) => { watched.add(e); }, take: () => { const r = rec.filter((e) => watched.has(e)); rec = []; return r; }, disconnect: () => { watched.clear(); } };
};
const flush = () => { const r = rec; rec = []; deliver?.(r); };

const page = () => {
  const body = new El('body');
  const app = new El('#app'), deck = new El('deck'), live = new El('#live', { 'aria-live': 'polite' }), toast = new El('toast', { role: 'status' });
  const about = new El('about-layer'), reset = new El('reset-layer', { inert: '' }), aboutBox = new El('about-box');
  const sheets = new El('sheets').add(about.add(aboutBox), reset);
  const root = new El('.sh-root').add(app, sheets, toast);
  body.add(deck, root, live);
  const back = createBackdrop<El>(watchOf, (e) => e === body, (e) => e.parentElement, (e) => e.children);
  return { body, app, deck, live, toast, about, reset, aboutBox, sheets, root, back };
};

test('everything beside the dialog\'s path is inert while it is up; live regions keep speaking; all of it is given back', () => {
  const p = page();
  p.back.hold(p.aboutBox);
  assert.deepEqual([p.app, p.deck, p.reset].map((e) => e.inert), [true, true, true]);
  assert.equal(p.about.inert, false, 'the dialog\'s own layer'); assert.equal(p.sheets.inert, false); assert.equal(p.root.inert, false);
  assert.equal(p.live.inert, false); assert.equal(p.toast.inert, false);
  assert.ok(isLive(p.live) && isLive(p.toast));
  p.back.release();
  assert.deepEqual([p.app, p.deck, p.live, p.toast].map((e) => e.inert), [false, false, false, false]);
  assert.equal(p.reset.inert, true, 'a closed dialog\'s layer stays inert: it was already');
});

test('a write React makes while the dialog is up is the page\'s wish: kept inert now, given that value after', () => {
  const p = page();
  p.back.hold(p.aboutBox);
  p.app.setAttribute('inert', ''); flush();   // (a talk starts under the dialog: Shell sets #app inert)
  p.back.release();
  assert.equal(p.app.inert, true, 'the talk keeps #app inert');
  p.back.hold(p.aboutBox);
  p.app.removeAttribute('inert'); flush();   // (the talk ends while a dialog is up)
  assert.equal(p.app.inert, true, 'still behind the dialog');
  p.back.release();
  assert.equal(p.app.inert, false, 'and free after');
});

test('a dialog over a dialog: the newest is the one the page is held for, and the one below comes back when it closes', () => {
  const p = page();
  const resetBox = new El('reset-box'); p.reset.add(resetBox); p.reset.removeAttribute('inert'); rec = [];
  p.back.hold(p.aboutBox);
  p.back.hold(resetBox);
  assert.equal(p.reset.inert, false); assert.equal(p.about.inert, true);
  p.back.hold(p.aboutBox);
  assert.equal(p.about.inert, false); assert.equal(p.reset.inert, true);
  p.back.release();
  assert.equal(p.reset.inert, false, 'as it was before the first hold');
});

test('a label layer (aria-hidden, nothing to focus) is not made inert: it was already out of reach, and the flip restyled every label under it (19 Dec 2026)', () => {
  const p = page();
  const labels = new El('lb-layer', { 'aria-hidden': 'true' }), odd = new El('hidden-with-button', { 'aria-hidden': 'true' });
  (odd as unknown as { querySelector(s: string): unknown }).querySelector = () => ({});
  (labels as unknown as { querySelector(s: string): unknown }).querySelector = () => null;
  p.root.add(labels, odd);
  const back = createBackdrop<El>(watchOf, (e) => e === p.body, (e) => e.parentElement, (e) => e.children, (e) => holdsNothing(e as unknown as Parameters<typeof holdsNothing>[0], 'button'));
  back.hold(p.aboutBox);
  assert.equal(labels.inert, false, 'no inert write, so no restyle of its labels');
  assert.equal(odd.inert, true, 'an aria-hidden part with a control in it is still held');
  assert.equal(p.app.inert, true);
  back.release();
  assert.equal(odd.inert, false);
});
