// The PPG slide of portal vein thrombosis opens on its own case card, as the cirrhosis and schistosomiasis slides do (Mohammad, 23 Nov 2026:
// "slide 8/15 in HVPG PPG is missing a case card?"). The 23 Dec reshaping moved it from HVPG to Sites (ui/deck/moved-slides.ts), with that talk's patient.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HVPG_DECK } from '../src/decks/hvpg.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { MOVED_SLIDE_LINKS } from '../src/ui/deck/moved-slides.ts';

test('the PPG slide, where it now stands, carries its portal vein thrombosis case card, and its line does not say it again', async () => {
  assert.equal(MOVED_SLIDE_LINKS['hvpg/ppg'], 'sites/pvt');
  const slides = (await loadBuiltin('sites'))!.slides;
  assert.ok(slides.length > 5, `${slides.length} Sites slides walked`);
  const s = slides.find((x) => x.id === 'pvt');
  assert.ok(s?.vignette, 'the slide opens on a case card');
  assert.ok(s.line.includes('thrombus') && !s.line.includes(s.vignette), s.line);
});

test('the heart and Budd-Chiari slides are not left in HVPG', () => {
  for (const id of ['heart', 'bc', 'ppg']) assert.equal(HVPG_DECK.slides.find((x) => x.id === id), undefined, id);
});
