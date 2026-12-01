// External card review (1 Dec 2026): #4 the gallery stays anchored when the first card is pinned and the last removed; #6 one Esc closes the topmost popup over a card (its Vessel list,
// its right-click menu), gives the focus back to its opener, and only a second Esc closes Cards. The hidden pins (waiting off the column) are out of the accessible view.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { holdEsc, popupHoldsEsc } from '../src/ui/surface/outside.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Esc: a popup over a card closes first, whichever Esc listener was added first; a second Esc closes Cards', () => {
  // the page's order: the gallery's listener was added when the cards first loaded, the popup's when it opened (both on the window, capture)
  const win = new EventTarget();
  let cards = true, popup = true, release: (() => void) | null = holdEsc();
  const gallery = (e: Event) => { if ((e as KeyboardEvent).key !== 'Escape' || !cards || popupHoldsEsc()) return; cards = false; };
  const vessel = (e: Event) => { if (!popup || (e as KeyboardEvent).key !== 'Escape') return; popup = false; e.stopImmediatePropagation(); release?.(); release = null; };
  win.addEventListener('keydown', gallery, true);
  win.addEventListener('keydown', vessel, true);
  const esc = () => { const e = new Event('keydown', { cancelable: true }); Object.assign(e, { key: 'Escape' }); win.dispatchEvent(e); };
  assert.equal(popupHoldsEsc(), true);
  esc();
  assert.equal(popup, false, 'the first Esc closes the Vessel list');
  assert.equal(cards, true, 'and leaves Cards up (before: the gallery heard it first and shut)');
  assert.equal(popupHoldsEsc(), false, 'the list let Esc go as it closed');
  esc();
  assert.equal(cards, false, 'the second Esc closes Cards');
  // holds nest and release once
  const a = holdEsc(), b = holdEsc();
  a(); a();
  assert.equal(popupHoldsEsc(), true, 'one popup still up');
  b();
  assert.equal(popupHoldsEsc(), false);
});

test('every popup inside a card holds Esc while it is up, and the cards leave the key to it', () => {
  const layer = src('src/ui/widgets/WidgetsLayer.tsx'), vessel = src('src/ui/widgets/VesselMenu.tsx'), cm = src('src/ui/shell/context-menu/ContextMenu.tsx');
  assert.match(layer, /\|\| popupHoldsEsc\(\)\) return;/, "the gallery's and the phone card's Esc wait for a popup over them");
  assert.match(vessel, /useHoldEsc\(open\);/);
  assert.match(vessel, /if \(e\.key === 'Escape'\) \{ shut\(true\); e\.preventDefault\(\); e\.stopImmediatePropagation\(\); return; \}/, 'it closes and gives the focus back to Vessel');
  assert.match(vessel, /const shut = \(back: boolean\) => \{ setOpen\(false\); if \(back\) btn\.current\?\.focus\(\{ preventScroll: true \}\); \};/);
  assert.match(cm, /useHoldEsc\(open\);/, "a card's right-click menu (rec 85)");
  // every popup a widget card can open: a portal on the body marked data-popup, or the app's menu; none other has its own Esc
  for (const f of ['src/ui/widgets/Flip.tsx', 'src/ui/widgets/stent.tsx', 'src/ui/widgets/decide.tsx', 'src/ui/widgets/watch.tsx']) {
    const t = src(f);
    assert.ok(!/createPortal/.test(t) || /useHoldEsc/.test(t), `${f}: a popup drawn on the body holds Esc`);
  }
});

test('the gallery stays anchored: the column-full notes stand in its foot out of the flow, so the first pin and the last removal move nothing', () => {
  const ui = src('src/ui/widgets/WidgetsUi.tsx'), rd = src('src/ui/widgets/ReadingsUi.tsx'), css = src('src/ui/widgets/widgets.css');
  assert.match(css, /\.wg-gallery > \.wg-full \{ position: absolute; [^}]*pointer-events: none; \}/);
  // the cards' note is a child of the gallery itself (in the fragment under the section), never inside the list or before the tabs in a box of its own
  const gal = ui.slice(ui.indexOf('className={`wg-gallery'), ui.indexOf('{/* (the dragged card'));
  assert.match(gal, /<p className="wg-full" data-on=/);
  assert.doesNotMatch(gal, /<div[^>]*>\s*\{pinned\.length \? <p className="wg-full"/, 'no wrapper that would take room');
  assert.match(rd, /<p className="wg-full" data-on=\{full \|\| undefined\}/, "the readings' note too");
  // a pinned card waiting off the column is out of the accessible view
  assert.match(ui, /waiting=\{off\} onPointerDown=\{leaving \? undefined : startDrag\(id, 'pinned'\)\}/);
  assert.match(ui, /inert=\{waiting \|\| undefined\} aria-hidden=\{waiting \|\| undefined\}/);
});
