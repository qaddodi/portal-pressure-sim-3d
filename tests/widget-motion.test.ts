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
  assert.match(UI, /transition: drag\.to \? `transform \$\{D_SMALL\}ms \$\{EASE_MOVE\}` : undefined/);
  assert.match(UI, /clock\.after\(\(\) => \{ if \(at != null && r\) pin\(id, at, fits\); setDrag\(null\); \}, D_SMALL, 'widget-drop'\);/);
  assert.match(CSS, /\.wg-col \.wg-card\.swap \{ opacity: \.45; \}/);
  assert.doesNotMatch(CSS, /0 0 0 2px var\(--accent\)/, 'no ring');
  assert.match(CSS, /\.wg-card\.dragging \{[^}]*box-shadow: var\(--glass-shadow\);/);
});
