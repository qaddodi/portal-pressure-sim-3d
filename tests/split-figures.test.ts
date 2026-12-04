// A later part of a cut slide that names something new shows it on the figure (capture 94f3447 S18, Variceal bleed 15 and 16: two parts of the algorithm slide stood on one figure and one card, so the
// second read as a repeat; its words name a covered esophageal stent as the bridge, so the figure marks the varices it would cover, his pick "show the stent"). SPLIT_OWN is the table of those parts. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPLIT_OWN, SPLIT_PAGES } from '../src/decks/overlay.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';

test('every entry names a later part of a cut slide, and its figure differs from the part before it', async () => {
  for (const [key, own] of Object.entries(SPLIT_OWN)) {
    const [deckId, part] = key.split('/') as [string, string];
    const base = part.replace(/-\d+$/, '');
    assert.notEqual(base, part, `${key} is a later part`);
    assert.ok(SPLIT_PAGES[`${deckId}/${base}`], `${key}: ${base} is cut`);
    await loadBuiltin(deckId);
    const deck = copiedOf(deckId)!, at = deck.slides.findIndex((s) => s.id === part);
    assert.ok(at > 0, `${key} is a slide`);
    const s = deck.slides[at]! as unknown as Record<string, unknown>, before = deck.slides[at - 1]! as unknown as Record<string, unknown>;
    for (const [field, v] of Object.entries(own)) {
      assert.deepEqual(s[field], v, `${key} carries its ${field}`);
      assert.notDeepEqual(before[field], v, `${key}: the part before it shows another ${field}`);
    }
  }
});

test('Variceal bleed: the algorithm part that names the covered stent marks the esophageal varices it would cover', async () => {
  await loadBuiltin('variceal-bleed');
  const deck = copiedOf('variceal-bleed')!;
  const first = deck.slides.find((s) => s.id === 'path2')! as unknown as { mark?: unknown }, second = deck.slides.find((s) => s.id === 'path2-2')! as unknown as { mark?: { edges: string[]; label: string } };
  assert.equal(first.mark, undefined);
  assert.deepEqual(second.mark?.edges, ['C1a', 'C1b']);
  assert.match(second.mark?.label ?? '', /stent/i);
  assert.match(String(deck.slides.find((s) => s.id === 'path2-2')!.line), /stent/i);
});
