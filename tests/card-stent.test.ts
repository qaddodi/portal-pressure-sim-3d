// TIPS stent test (docs/approved/card-controls.md, the cards-unify plan's step 6, 1 Dec 2026). Pins: a Look inside card with a back; its face is the stent view and the T3 row as it reads
// (not pressable, so no editor opens under it and the card never grows); its back holds the stent, the view and what it shows; the views share one room, the one not chosen hidden, not removed.
import './cards-on.ts';   // (Cards is shelved, off by default: this tests the cards themselves, so it turns them on first)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardsOf, hasBack, nameOf } from '../src/ui/widgets/catalogue-list.ts';
import { DEFAULT_TUNE, useWidgets } from '../src/ui/widgets/store.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('TIPS stent test is a Look inside card with a back, and its settings are kept with it', () => {
  assert.ok(cardsOf('Look inside').includes('stent'));
  assert.equal(nameOf('stent'), 'TIPS stent test');
  assert.ok(hasBack('stent'));
  assert.deepEqual(DEFAULT_TUNE.stent, { stent: 'TIPS', view: 'inside' });
  useWidgets.getState().setTune('stent', { stent: 'TIPS', view: 'compare' });
  assert.deepEqual(useWidgets.getState().tune.stent, { stent: 'TIPS', view: 'compare' });
});

test('the face is the stent view and the T3 row as it reads; the back holds Stent, View and Shows; the card never grows', () => {
  const src = read('src/ui/widgets/stent.tsx'), css = read('src/ui/widgets/controls.css'), panel = read('src/ui/action/stent/StentPanel.tsx');
  assert.match(src, /<Figure id=\{at\} lens=\{lens\} \/><StentTiles id=\{at\} \/>/);
  const tiles = panel.slice(panel.indexOf('export function StentTiles'), panel.indexOf('/** One editor on screen'));
  assert.doesNotMatch(tiles, /<button|onClick|sr-panel/, 'the card\'s T3 row opens no editor');
  for (const r of ["row('Stent'", "row('View'"]) assert.ok(src.includes(r), r);
  assert.match(src, /Place a TIPS/, 'rec 23: the empty card offers its action');
  assert.match(css, /@container \(max-width: 380px\) \{\s*\.wg-row-wide \{ [^}]*flex-direction: column;/, 'rec 24: the View words go under its name on a narrow phone');
  assert.match(css, /\.wg-slayer \{ grid-area: 1 \/ 1;[^}]*opacity: 0;/, 'views share one room; the one not chosen is hidden, not removed');
  assert.match(css, /\.wg-sover \{ position: absolute; inset: 0;/, 'Tube vs patient is drawn into the room, never sizing it');
  assert.match(css, /\.wg-slayer\.ir-tips \{ overflow: visible; \}/, 'nothing scrolls inside the card');
});
