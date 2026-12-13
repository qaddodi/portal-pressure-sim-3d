// One chosen look per part (UI production audit, 2 Dec 2026, cause 1; owner: "I agree with everything"). "This one is chosen" was painted seven ways by the features' own
// stylesheets (an accent wash, a raised part, an ink fill, a grey wash, a heavier word, an underline, an accent-ringed tile). The parts of src/ui/surface/ own it now: Row
// (weight and a check), Choice (weight), the switch, and the button system's Seg. This test counts, per stylesheet, the rules that paint a chosen state (a selector on
// aria-pressed/selected/checked="true", aria-current, data-on or .on that sets a fill, ink, edge, ring, weight or underline) outside those parts' sheets, and holds each
// sheet to the count it had at the fork point (13 Dec 2026: scripts/text-ratchets.mjs, no stored allowance). A new file may have none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chosenPaintRules, OWNERS } from '../scripts/chosen-paint.mjs';

test('a pure reading: which rules paint a chosen state', () => {
  assert.equal(chosenPaintRules('.a[aria-pressed="true"] { background: red; }').length, 1);
  assert.equal(chosenPaintRules('.a.on { opacity: 1; }').length, 0, 'not paint');
  assert.equal(chosenPaintRules('@media (hover: hover) { .lens.on:hover { background: blue; } }').length, 1, 'inside @media, once');
  assert.equal(chosenPaintRules('.online { color: red; }').length, 0, '.online is not .on');
  assert.equal(chosenPaintRules('/* .x[aria-checked="true"] { color: red } */').length, 0, 'comments are not rules');
});

test('the surface parts own the chosen look: their sheets are the only owners', () => {
  assert.deepEqual([...OWNERS].sort(), ['src/ui/surface/button.css', 'src/ui/surface/choice.css', 'src/ui/surface/row.css', 'src/ui/surface/seg.css']);
});
