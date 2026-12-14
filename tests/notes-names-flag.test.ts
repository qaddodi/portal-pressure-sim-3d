// Printed notes names (14 Dec): under the HVPG catheter the app names nothing, and the paper may; the flag is off unless a notes walk sets it. The four-patient lobule slide asks for the central vein's reading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notesNames } from '../src/scene/labels/notes-names.ts';
import { loadAgDeck } from '../src/decks/ag/index.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { figureCalls } from '../src/ui/deck/figure-calls.ts';

test('the notes-only names flag stands off, so the app keeps its quiet rule under the catheter', () => {
  assert.equal(notesNames.on, false);
});

test('the four-patient lobule slide reads the portal venule, the sinusoids and the central vein', async () => {
  const deck = (await loadAgDeck('ascites')) as unknown as CopiedDeck;
  const s = deck.slides.find((x) => x.id === 'where')!;
  assert.deepEqual(figurePlan(s).reads, ['triad', 'sin', 'cv']);
  assert.ok(figureCalls(figurePlan(s)).reads.includes('cv'), 'the scene is asked for the central vein reading');
});
