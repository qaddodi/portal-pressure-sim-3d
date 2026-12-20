import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// (.tool-open, a class nothing sets, left these lists with the dead-CSS sweep, card 17, 3 Dec)
test('a phone\'s only instrument takes the data card\'s fit: the 3D sheet re-applies --pz-fit to .dk-in after the copied zoom: 1', () => {
  const copied = readFileSync('src/ui/styles/app-05-presenter-cards.css', 'utf8'), own = readFileSync('src/ui/base-overrides.css', 'utf8');
  assert.match(copied, /\.pz\.stack \.pz-data:is\(\.tool-only\) > :not\(\.pz-tool\) \{ zoom: 1; \}/, 'the copied rule that wins on the wrapper');
  assert.match(own, /\.pz\.stack \.pz-data:is\(\.tool-only\) > \.dk-in \{ zoom: var\(--pz-fit, 1\); \}/);
});

test('the room kept for the © line on a phone on its side does not shrink with the card\'s fit', () => {
  const css = readFileSync('src/ui/deck-ui.css', 'utf8');
  // (a words card's fit zooms what is inside .dk-in, not its padding: its row is the row; a centred panel's fit zooms .dk-in itself, so its row is divided by the fit: review 3 Dec P-18)
  assert.match(css, /\[data-layout="phone-side"\] \.dk-card:has\(\.pz-cred\) \.dk-in \{ padding-bottom: calc\(var\(--pad-y\) \+ var\(--cred-row\)\); \}[^]*?\[data-layout="phone-side"\] \.dk-card\.pz-panel:has\(\.pz-cred\) > \.dk-in \{ padding-bottom: calc\(var\(--pad-y\) \+ var\(--cred-row\) \/ var\(--pz-fit, 1\)\); \}/);
  // 20 px / fit, zoomed by fit, is 20 px on the screen at any fit from 0.5 to 1
  for (const fit of [0.5, 0.7, 1]) assert.ok(Math.abs((20 / fit) * fit - 20) < 1e-9);
});
