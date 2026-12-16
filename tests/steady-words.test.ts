// Words that say a reading did not move are held to the model (number audit, 16 Dec 2026). Ten years, year 8: the data strip of the bleed printed "HVPG 15 mmHg unchanged" and
// the next slide said "Carvedilol keeps the HVPG at 16 mmHg": both numbers were the model's (15.3 at the bleed, 16.2 after banding), but "keeps" told the reader the HVPG had
// not moved while the page printed it moving. A word of steadiness ("keeps", "holds", "stays at", "remains") before a reading's token must agree with the card's own
// "No change" (cards/tiles-2d.ts: the reading as paper prints it is the same as at the slide the card counts from, its `delta`).
// A wording the owner has not yet ruled on stays in STEADY_ASKED until he does; the list only shrinks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copiedDecks } from './helpers-deck-chain.ts';
import { ensureChartsBaked } from './baked-decks.ts';
import { bakedById } from '../src/ui/charts/baked/store.ts';
import { paperNumber } from '../src/ui/text/tokens.ts';

ensureChartsBaked();

/** "keeps the HVPG at {hvpg}", "holds at {map}", "stays at {hvpg}", "remains {pv}": the verb, up to three words, then the token read at this slide (no @). */
export const STEADY = /\b(?:keeps?|holds?|stays?|remains?)\s+(?:(?:the|his|her|its|at)\s+|[A-Za-z]+\s+){0,3}\{(\w+)\}/gi;
/** Wordings waiting on the owner's ruling (16 Dec), with what the model does. */
const STEADY_ASKED: Record<string, string> = {
  'ten-years/bands line hvpg': 'carvedilol "keeps" the HVPG at 16 mmHg after the bleed at 15 mmHg (model 15.3 to 16.2)',
  'kidney/tap line map': 'blood pressure "holds" at 87 mmHg after 89 before the tap (model 89.1 to 86.7)',
};

const decks = await copiedDecks();

test('a word that says a reading held is true of the model at the slide the card counts from', () => {
  const moved: string[] = [];
  for (const d of decks) {
    const st = bakedById(d.id)?.states;
    if (!st) continue;
    const ids = new Map(d.slides.map((s, i) => [s.id, i]));
    d.slides.forEach((s, i) => {
      const delta = (s as { delta?: unknown }).delta;
      // (a card with no `delta` counts from nothing and prints no change: its "stays at" is a new patient's level, "the HVPG stays at 2 mmHg" beside a prehepatic block)
      const ref = typeof delta === 'string' ? ids.get(delta) : delta === true ? i - 1 : null;
      if (ref == null || ref < 0) return;
      for (const f of ['line', 'caveat'] as const) {
        const t = (s as Record<string, unknown>)[f];
        if (typeof t !== 'string') continue;
        for (const m of t.matchAll(STEADY)) {
          const k = m[1]!, a = paperNumber(k, st[ref]?.fp as never), b = paperNumber(k, st[i]?.fp as never);
          if (a != null && b != null && a !== b) moved.push(`${d.id}/${s.id} ${f} ${k}`);
        }
      }
    });
  }
  assert.deepEqual(moved.filter((e) => !(e in STEADY_ASKED)), [], 'these words say a reading held while the model moves it: say what it did ("{hvpg}, up from {hvpg@bleed}")');
  assert.deepEqual(Object.keys(STEADY_ASKED).filter((e) => !moved.includes(e)), [], 'these are settled: take them off STEADY_ASKED');
});

test('the rule sees a steady claim and its token', () => {
  assert.deepEqual([...'Carvedilol keeps the HVPG at {hvpg}, and his blood pressure holds at {map}.'.matchAll(STEADY)].map((m) => m[1]), ['hvpg', 'map']);
  assert.deepEqual([...'The HVPG falls to {hvpg}.'.matchAll(STEADY)], []);
});
