// The Mac gallery and the pinned column (Fable card review 2, 1 Dec 2026, recs 45 to 51; docs/approved/widget-cards.md "The gallery stays, the pinned cards move by hand").
//   45 (his pick 1): another right-hand box (the liver or vessel card beside the gallery, History, Compare, Why) leaves the gallery open while 320 px of figure stays clear between the
//      columns, and shuts it on a smaller screen. Judged on every Mac size with the app's own place functions, and through the real binding.
//   49 (his yes): a pinned card dragged up or down lands at a place among the others (pinInto); dragged out it is removed.
//   50: Cards does not open while it cannot show (a talk, the timeline chart).
//   47, 48, 46, 51: the gallery draws only the cards near its view; a drag ends with its gallery; the dragged card is a still; the list fades in once; the tab moves at once.
import './cards-on.ts';   // (Cards is shelved, off by default: this tests the cards themselves, so it turns them on first)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIGURE_CLEAR_MIN, bindGalleryRoom, figureClear, galleryStays, gateCards, pinInto, useWidgets } from '../src/ui/widgets/store.ts';
import { columnRect, galleryRect } from '../src/ui/widgets/place.ts';
import { panelBand, panelPlace, rightBeside } from '../src/ui/surface/panel-place.ts';
import { deviceClass } from '../src/ui/layout/device.ts';
import type { PanelBox } from '../src/ui/surface/room.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const UI = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
const LAYER = readFileSync(`${ROOT}src/ui/widgets/WidgetsLayer.tsx`, 'utf8');
const CSS = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8');
const safe = { top: 0, right: 0, bottom: 0, left: 0 };
const MACS = [[1280, 720], [1280, 800], [1366, 768], [1440, 900], [1512, 982], [1680, 1050], [1728, 1117], [1920, 1080], [2048, 1152], [2560, 1440], [1180, 820]] as const;

/** The three boxes on a Mac with cards pinned, the gallery open and the liver or vessel card opened: the app's own places (wire.ts usePanelShell's sum for `taken`). */
function threeBoxes(w: number, h: number): PanelBox[] {
  const vp = { w, h, dpr: 2, safe }, device = deviceClass(w, h);
  const col = columnRect(vp, device), gal = galleryRect(vp, device), band = panelBand(vp, device);
  const leftAt = rightBeside(vp, device, 1, band.right - gal.x + band.gap);
  assert.notEqual(leftAt, undefined, `${w}x${h}: with a card pinned the liver card stands in the right column`);
  const action = panelPlace('action', vp, device, { leftAt, right: true });
  return [
    { rect: { x: col.x, y: col.y, w: col.w, h: 200 }, side: 'left', still: true },
    { rect: gal, side: 'right', still: true },
    { rect: { ...action.rect, h: 300 }, side: action.column === 'right' ? 'right' : 'left', still: true },
  ];
}

test('rec 45: the figure clear between the columns is the nearest right box less the farthest left box; foot sheets and full panels are no column', () => {
  const box = (x: number, w: number, side: PanelBox['side'], o: Partial<PanelBox> = {}): PanelBox => ({ rect: { x, y: 60, w, h: 300 }, side, ...o });
  assert.equal(figureClear([box(12, 440, 'left'), box(900, 472, 'right'), box(560, 320, 'right')]), 560 - 452);
  assert.equal(figureClear([box(900, 472, 'right')]), Infinity, 'nothing on the left: nothing to squeeze');
  assert.equal(figureClear([box(12, 440, 'left'), box(0, 1440, 'right', { fills: true }), box(0, 1440, 'foot')]), Infinity);
  assert.equal(FIGURE_CLEAR_MIN, 320, 'his pick: 320 px');
  assert.equal(galleryStays([box(12, 440, 'left'), box(772, 300, 'right')]), true, '320 clear: stays');
  assert.equal(galleryStays([box(12, 440, 'left'), box(771, 300, 'right')]), false, '319 clear: shuts');
});

test('rec 45: on every Mac the gallery stays beside the liver card exactly when 320 px of figure stays clear, and the screens it shuts on are the small ones', () => {
  const rows: string[] = [];
  for (const [w, h] of MACS) {
    const boxes = threeBoxes(w, h), clear = figureClear(boxes);
    assert.ok(Number.isFinite(clear), `${w}x${h}`);
    assert.equal(galleryStays(boxes), clear >= 320, `${w}x${h}: ${clear}`);
    rows.push(`${w}x${h} ${Math.round(clear)} ${galleryStays(boxes) ? 'stays' : 'shuts'}`);
  }
  const at = (w: number, h: number) => galleryStays(threeBoxes(w, h));
  assert.equal(at(1280, 800), false, 'a 13 inch Mac: the three would cover the figure, so the gallery shuts (the review measured it)');
  assert.equal(at(1728, 1117), true, 'a 16 inch Mac: it stays');
  assert.equal(at(2560, 1440), true, 'his big monitor: it stays');
  // (a wider screen never shuts it where a narrower one at the same height kept it)
  for (const [w, h] of MACS) for (const [w2, h2] of MACS) if (h2 === h && w2 > w && at(w, h)) assert.ok(at(w2, h2), `${w}x${h} stays, so ${w2}x${h2} must`);
  console.log(`  figure clear with pins, gallery and the liver card: ${rows.join('; ')}`);
});

test('rec 45: the binding keeps the open gallery when the liver card opens with room to spare, and shuts it without; the phone keeps its one-sheet rule', async () => {
  const { usePanelRoom } = await import('../src/ui/surface/room.ts');
  const off = bindGalleryRoom(usePanelRoom);
  assert.match(LAYER, /bindGalleryRoom\(usePanelRoom\)/, 'the layer binds it');
  try {
    for (const [w, h, stays] of [[2560, 1440, true], [1280, 800, false]] as const) {
      const [pins, gal, action] = threeBoxes(w, h);
      usePanelRoom.setState({ boxes: { pins, gallery: gal } });
      useWidgets.setState({ open: true });
      usePanelRoom.setState({ boxes: { pins, gallery: gal, action } });
      assert.equal(useWidgets.getState().open, stays, `${w}x${h}`);
    }
    // (no gallery box: the phone's sheet, which publishes none; a new right box shuts it as before)
    usePanelRoom.setState({ boxes: {} });
    useWidgets.setState({ open: true });
    usePanelRoom.setState({ boxes: { history: { rect: { x: 900, y: 60, w: 420, h: 300 }, side: 'right' } } });
    assert.equal(useWidgets.getState().open, false);
  } finally { off(); usePanelRoom.setState({ boxes: {} }); useWidgets.setState({ open: false }); }
  assert.match(LAYER, /gateCards\(\(\) => !talkOn\(\) && useShell\.getState\(\)\.sheet !== 'timeline'\)/, 'rec 50: the layer says when Cards can show');
});

test('rec 50: while Cards cannot show, opening it does nothing (no pressed button, Tests and Treat stay, nothing opens later)', () => {
  useWidgets.setState({ open: false, worked: null, seek: null });
  gateCards(() => false);
  try {
    useWidgets.getState().toggle();
    assert.equal(useWidgets.getState().open, false, 'C, the top bar button and the Search row (all toggle)');
    useWidgets.getState().show('profile');
    assert.equal(useWidgets.getState().open, false, 'Search on a card');
    assert.equal(useWidgets.getState().seek, null);
    useWidgets.setState({ open: true });
    useWidgets.getState().toggle();
    assert.equal(useWidgets.getState().open, false, 'an open gallery can always be shut');
  } finally { gateCards(() => true); }
  useWidgets.getState().toggle();
  assert.equal(useWidgets.getState().open, true);
  useWidgets.setState({ open: false });
});

test('rec 49: a pinned card dragged to a place lands there among the others, every order reachable; out of the column it is removed', () => {
  const p = ['profile', 'lobule', 'flows', 'zones'] as const;
  assert.deepEqual(pinInto([...p], 'profile', 2), ['lobule', 'flows', 'profile', 'zones'], 'down two places');
  assert.deepEqual(pinInto([...p], 'zones', 0), ['zones', 'profile', 'lobule', 'flows'], 'to the top');
  assert.deepEqual(pinInto([...p], 'lobule', 3), ['profile', 'flows', 'zones', 'lobule'], 'to the foot');
  for (const id of p) for (let at = 0; at < p.length; at++) {
    const out = pinInto([...p], id, at, true);
    assert.equal(out.indexOf(id), at, `${id} to ${at}`);
    assert.deepEqual(out.filter((x) => x !== id), p.filter((x) => x !== id), 'the others keep their order');
  }
  // the column: every pinned card (not one leaving) drags; it is lifted out while its still moves, the places counted among the others; let go off the column it is unpinned
  assert.match(UI, /onPointerDown=\{leaving \? undefined : startDrag\(id, 'pinned'\)\}/);
  assert.match(UI, /const rest = drag\?\.from === 'pinned' \? pinned\.filter\(\(x\) => x !== drag\.id\) : pinned;/);
  assert.match(UI, /if \(from === 'pinned' && at == null && ev\.type === 'pointerup'\) \{\n[^\n]*\n\s*unpin\(id\); setGone\(id\);/);
  assert.match(CSS, /\.wg-col > \.wg-card\.lifted \{ position: absolute; visibility: hidden; pointer-events: none; \}/, 'lifted: unseen, no room, no size change');
  assert.match(readFileSync(`${ROOT}src/ui/widgets/column-glide.ts`, 'utf8'), /!h\.classList\.contains\('lifted'\)/, 'the glide never moves a lifted card');
  assert.match(UI, /const NO_DRAG = 'button, input, select, textarea, a, label, \[role="slider"\], \[role="switch"\], \[contenteditable\]';/, 'a control is worked, never dragged');
});

test('rec 48: a drag ends with its gallery, a talk or the cards; the source dims; the dragged card is a still, not a live card', () => {
  assert.match(UI, /useEffect\(\(\) => \{ if \(dragFrom === 'gallery' && !open\) dragEnd\.current\?\.\(\); \}, \[open, dragFrom\]\);/);
  assert.match(UI, /useEffect\(\(\) => \{ if \(away\) dragEnd\.current\?\.\(\); \}, \[away\]\);/);
  assert.match(UI, /useEffect\(\(\) => \(\) => dragEnd\.current\?\.\(\), \[\]\);/);
  assert.match(UI, /const end = \(\) => \{ off\(\); if \(timer != null\) clock\.cancel\(timer\);/, 'the listeners and the drop timer go');
  assert.doesNotMatch(UI, /cls="dragging"/, 'no third live WidgetCard under the pointer');
  assert.match(UI, /still = stillOf\(src, col\.w, box\.height\);/);
  assert.match(UI, /cls=\{`in-gallery\$\{drag\?\.from === 'gallery' && drag\.id === id \? ' src' : ''\}`\}/);
  // the dim is a filter: wg-in (fill both) holds a card's opacity at 1, so an opacity dim never showed (the swap target's included)
  assert.match(CSS, /animation: wg-in var\(--d-surface\) var\(--ease-arrive\) both;/);
  assert.match(CSS, /\.wg-col \.wg-card\.swap, \.wg-list \.wg-card\.src \{ filter: opacity\(\.45\); \}/);
  assert.doesNotMatch(CSS, /\.swap \{ opacity/);
});

test('recs 47, 46, 51: only cards near the view draw; the list fades in once its near cards have drawn (1.2 s at most); the tab moves at once and a second press only retargets', () => {
  assert.match(UI, /\{near \? <SlidePicture id=\{id\} square=\{square\} \/> : null\}/, 'a far card draws no picture');
  assert.match(UI, /if \(!near\) return undefined;/, 'and is not measured (its kept height stands)');
  assert.match(UI, /near=\{near\.has\(id\)\}/);
  assert.match(UI, /rootMargin: `\$\{Math\.round\(vp\.h\)\}px 0px`/, 'one screen ahead');
  assert.match(UI, /const ready = \(\) => !list\.querySelector\(':scope > \.wg-card\[data-near\]\[data-wait\]'\);/);
  assert.match(UI, /clock\.afterReal\(\(\) => setHold\(false\), LOCK_WAIT_MS, 'widget-list-hold'\)/);
  assert.match(CSS, /\.wg-list\[data-hold\] \{ opacity: 0; transition: none; \}/);
  assert.match(UI, /<GroupTabs value=\{aim \?\? group\} onPick=\{pickGroupFaded\} \/>/, 'the highlight follows the press');
  assert.match(UI, /if \(fading\.current\) \{ fading\.current\.to = g; setAim\(g\); return; \}/, 'one fade however many presses');
});
