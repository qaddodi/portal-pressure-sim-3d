// A talk's slide count has one source, the deck itself (rule 11): the menu reads src/decks/slide-counts.generated.ts, which scripts/gen-slide-counts.mjs counts from the decks.
// 9 Dec 2026: the ascites talk gained four slides and the menu's typed count (22) broke decks-all-play; the typed counts had already drifted for Lobule (10 against 16) and NCPH (12 against 13).
// This fails when the file is stale, when a talk has no count, and when a count is typed anywhere a talk is described.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countSlides, render } from '../scripts/gen-slide-counts.mjs';
import { SLIDE_COUNTS } from '../src/decks/slide-counts.generated.ts';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { splitExtra } from '../src/decks/overlay.ts';
import { lazyDecks } from '../src/decks/registry.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { HP_DECKS } from '../src/decks/hp/ids.ts';

test('the slide counts are the decks\' own: the generated file is what the generator writes today', async () => {
  const counts = await countSlides();
  assert.equal(readFileSync(new URL('../src/decks/slide-counts.generated.ts', import.meta.url), 'utf8'), render(counts), 'stale: run node scripts/gen-slide-counts.mjs');
  assert.deepEqual(Object.keys(SLIDE_COUNTS).sort(), [...SOURCE_IDS].sort(), 'every built-in talk has a count, and only they do');
});

test('every talk the menu lists counts the slides it plays: its own and the parts it is cut into', async () => {
  assert.ok(lazyDecks().length > 40, `${lazyDecks().length} talks in the menu`);
  for (const l of lazyDecks()) {
    const d = await loadSource(l.id);
    assert.equal(l.slides, d.slides.length, `${l.id}: the menu says ${l.slides}, the talk plays ${d.slides.length}`);
    assert.equal(l.slides, SLIDE_COUNTS[l.id]! + splitExtra(l.id), l.id);
  }
});

test('no slide count is typed by hand where a talk is described (the menu words, the HP list)', () => {
  const typed = (rows: readonly unknown[], where: string) => rows.filter((r) => typeof (r as { slides?: unknown }).slides === 'number').map((r) => `${where} ${(r as { id: string }).id}`);
  assert.deepEqual([...typed(UI.decks as readonly unknown[], 'UI.decks'), ...typed(HP_DECKS, 'HP_DECKS')], []);
});

test('a menu row says what its talk says: title, summary, minutes and level are the deck\'s own (review 19 Dec, K-8)', async () => {
  assert.ok(SOURCE_IDS.length > 40, `${SOURCE_IDS.length} talks compared`);
  const drift: string[] = [];
  for (const id of SOURCE_IDS) {
    const d = await loadSource(id) as unknown as Record<string, unknown>;
    const row = (UI.decks as readonly unknown[]).find((r) => (r as { id: string }).id === id) as Record<string, unknown> | undefined;
    if (!row) { drift.push(`${id}: no menu row`); continue; }
    for (const k of ['title', 'summary', 'minutes', 'level']) if (row[k] !== d[k]) drift.push(`${id}.${k}: menu ${JSON.stringify(row[k])}, talk ${JSON.stringify(d[k])}`);
  }
  assert.deepEqual(drift, [], 'edit the menu row in src/ui/strings.generated.ts to the talk\'s own words');
});
