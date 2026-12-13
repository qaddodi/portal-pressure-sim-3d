// Review 13 Dec (440 x 736 iPhone), HVPG 15 Budd–Chiari: the camera closes on the hepatic-vein fork and the slide named nothing, though its words colour "hepatic veins" and "IVC".
// The slide now labels the two hepatic veins the fork shows and the IVC (his coordinator's call: name both). Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECK } from '../src/decks/hp/data/hvpg.copied.ts';
import { stationDot } from '../src/decks/hp/cams.ts';

test('HVPG 15 Budd–Chiari names the hepatic veins and the IVC its words name, each a station the figure has', () => {
  const s = DECK.slides.find((x) => x.id === 'bc')! as unknown as { labels: string[]; terms: string[]; line: string };
  assert.deepEqual(s.terms, ['hv', 'ivc'], 'the words colour those two terms');
  assert.match(s.line, /hepatic veins/);
  assert.match(s.line, /IVC/);
  for (const id of ['RHV', 'LHV', 'IVCS']) {
    assert.ok(s.labels.includes(id), `${id} is labelled`);
    assert.ok(stationDot(id), `${id} is a station with a dot`);
  }
});
