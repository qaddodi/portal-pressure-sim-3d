// Every time-lapse slide of every talk plays its days from their start (ascites/fill arrived already at 2 months, 9 Dec iPhone capture):
// wherever link.ts would play a lapse, its start state is in, so it never falls back to showing where the days end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copiedDecks, resultsOf } from './helpers-deck-chain.ts';
import { lapseStart, playsLapse } from '../src/decks/hp/lapse.ts';

test('every time-lapse slide in every talk has a start to play from', { timeout: 1_200_000 }, async () => {
  const missing: string[] = [];
  let lapses = 0;
  for (const d of await copiedDecks()) {
    const at = d.slides.map((s, i) => (playsLapse(s, i) ? i : -1)).filter((i) => i >= 0);
    if (!at.length) continue;
    const res = (await resultsOf(d, Math.max(...at))) as never as ({ snap?: unknown; start?: unknown } | undefined)[];
    for (const i of at) {
      lapses++;
      if (lapseStart(d.slides[i]!, i, res) == null) missing.push(`${d.id}/${d.slides[i]!.id}`);
    }
  }
  assert.ok(lapses > 5, `time-lapse slides found: ${lapses}`);
  assert.deepEqual(missing, [], 'these time-lapse slides would land at their end state');
});
