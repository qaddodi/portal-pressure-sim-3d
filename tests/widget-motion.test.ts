// The widget cards' motion (card recs 6 and 7, approved 1 Dec 3:35 PM): a pinned card never jumps to a new place, it glides there; a drag opens a slot, lands by a glide and goes home by one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { glideDeltas } from '../src/ui/widgets/column-glide.ts';

const UI = readFileSync(new URL('../src/ui/widgets/WidgetsUi.tsx', import.meta.url), 'utf8');
const CSS = readFileSync(new URL('../src/ui/widgets/widgets.css', import.meta.url), 'utf8');

test('every card that moved in the column glides by how far it moved; a new card and a card that stayed do not', () => {
  const was = new Map([['profile', 0], ['ladder', 300], ['flows', 560]]);
  // (the top card removed: the two under it rise by its height and a gap)
  assert.deepEqual(glideDeltas(was, new Map([['ladder', 0], ['flows', 260]])), [['ladder', -300], ['flows', -300]]);
  // (a card pinned above: the others move down; the new one has no place to come from)
  assert.deepEqual(glideDeltas(was, new Map([['zones', 0], ['profile', 200], ['ladder', 500], ['flows', 760]])), [['profile', 200], ['ladder', 200], ['flows', 200]]);
  // (an upper card a pixel taller moves the ones under it; less than a pixel is no move)
  assert.deepEqual(glideDeltas(was, new Map([['profile', 0], ['ladder', 300.4], ['flows', 580]])), [['flows', 20]]);
});

test('the column runs its glide after every render and in the delivery of a card\'s new height, by transform alone', () => {
  const glide = readFileSync(new URL('../src/ui/widgets/column-glide.ts', import.meta.url), 'utf8');
  assert.match(glide, /readMetric\(h, 'offsetTop'\)/, 'tops a transform never changes');
  assert.match(glide, /transform: `translateY\(\$\{-dy\}px\)` \}, \{ transform: 'translateY\(0\)' \}\], \{ duration: D_SMALL, easing: EASE_MOVE, composite: 'add' \}/);
  assert.match(UI, /useLayoutEffect\(\(\) => \{\n\s*const el = colRef\.current;\n\s*if \(!el\) return;\n\s*glide\.current \?\?= columnGlide\(el\);\n\s*glide\.current\.look\(\);\n\s*\}\);/);
  assert.match(UI, /new ResizeObserver\(\(\) => glide\.current\?\.look\(\)\)/);
});

test('a drag opens a slot its height, lands by a glide, glides home when let go elsewhere; the swap target dims; the lift is the glass shadow', () => {
  assert.match(UI, /className="wg-slot" style=\{\{ height: drag\.h \}\}/);
  // (the dragged card is a still moved by its transform, Fable rec 48; it lands by the same glide)
  assert.match(UI, /if \(s\) s\.style\.transition = `transform \$\{D_SMALL\}ms \$\{EASE_MOVE\}`;\n\s*put\(to\.x, to\.y\);/);
  // (it lands, and its still stands over its place until the card there has drawn: rec 82, tests/pin-fly.test.ts)
  assert.match(UI, /if \(at != null && r\) \{ setLanded\(id\); pin\(id, at, fits\); if \(s\) \{ still = null; landOn\(id, s\); \} \}\s*end\(\);\s*\}, D_SMALL, 'widget-drop'\);/);
  // (a filter: the rise-in's fill holds opacity at 1, so an opacity dim never showed; rec 48)
  assert.match(CSS, /\.wg-col \.wg-card\.swap, \.wg-list \.wg-card\.src \{ filter: opacity\(\.45\); \}/);
  assert.doesNotMatch(CSS, /0 0 0 2px var\(--accent\)/, 'no ring');
  assert.match(CSS, /\.wg-card\.dragging \{[^}]*box-shadow: var\(--glass-shadow\);/);
});

test('the gallery never cuts: a group change fades the list out and in, a card holds the height it showed at, the note keeps its room, Remove and Edit fade (rec 8)', async () => {
  const { heldHeight, holdHeight } = await import('../src/ui/widgets/card-lock.ts');
  assert.equal(heldHeight('profile|1440x900'), 0);
  holdHeight('profile|1440x900', 320); holdHeight('profile|1440x900', 300);
  assert.equal(heldHeight('profile|1440x900'), 320, 'a held height only rises');
  assert.match(UI, /const h0 = heldHeight\(key\);\n\s*lock\.current = h0 \? \{ key, h: h0 \} : null; setLockH\(h0\);/, 'a card that comes back stands at its height from the first frame');
  assert.match(UI, /<GroupTabs value=\{aim \?\? group\} onPick=\{pickGroupFaded\} \/>/);
  assert.match(UI, /<p className="wg-full" data-on=\{free < CARD_MIN_H \+ 12 \|\| undefined\}>/);
  assert.match(CSS, /\.wg-full \{[^}]*opacity: 0; transition: opacity var\(--d-small\)/);
  assert.match(CSS, /\.wg-act\.hid, \.wg-edit\.hid \{ opacity: 0; pointer-events: none; \}/);
  assert.match(UI, /act="Remove" actHidden=\{!open \|\| leaving\}/);
});

test('the gallery moves as the right column\'s panels do: in from --panel-in over a panel\'s time, out the same way (rec 11)', () => {
  assert.match(CSS, /animation: wg-panel-in var\(--d-small\) var\(--ease-arrive\) both;/);
  assert.match(CSS, /\.wg-gallery\.leaving \{ animation: wg-panel-out var\(--d-small\) var\(--ease-arrive\) both;/);
  assert.match(CSS, /translateX\(var\(--panel-in, 12px\)\)/);
  assert.match(UI, /usePresence\(open, leaveMs\('panel', 'float'\)\)/);
});

test('the full-width timeline chart never stands over the pinned cards: they ease away for it, as in a talk, and the gallery shuts (review H)', () => {
  const layer = readFileSync(new URL('../src/ui/widgets/WidgetsLayer.tsx', import.meta.url), 'utf8');
  // (one away for the layer and every card's gate: Fable rec 61)
  assert.match(layer, /chart = useShell\(\(s\) => s\.sheet === 'timeline'\);\s*return talk \|\| chart;/);
  assert.match(layer, /const away = useCardsAway\(\);/);
  assert.match(layer, /useEffect\(\(\) => \{ if \(away\) useWidgets\.getState\(\)\.close\(\); \}, \[away\]\);/);
  assert.match(layer, /<WidgetsUi thumb=\{thumb\} away=\{away\} \/>/);
});
