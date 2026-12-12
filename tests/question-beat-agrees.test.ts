// The question beat and the answer beat are one patient (12 Dec, his reviewer's PVT 4 and PVT 6): a slide's question card may not name a gradient or a time that the slide's own state and title
// contradict. The capture's check (src/debug/snapshot/readiness.ts) compares what one frame prints; this compares the two beats of every slide, from the authored words and the recorded states.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { questionDisagrees } from '../src/debug/snapshot/readiness.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { ALL_TALKS } from './core-walk.ts';

const fx = (f: string) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8')).decks as Record<string, { id: string; fp?: Record<string, number | null> }[]>;
const recorded = { ...fx('decks-hp-numbers.json'), ...fx('decks-hp-numbers-3d.json') };
test('a slide\'s question names the gradients its own state has, and the time its title and words name', async () => {
  let questions = 0;
  for (const id of ALL_TALKS) {
    const deck = await loadBuiltin(id);
    assert.ok(deck, id);
    (deck!.slides as unknown as Record<string, unknown>[]).forEach((s, i) => {
      const q = (s.question ?? s.caseQ) as string | undefined;
      if (typeof q !== 'string') return;
      questions++;
      // (the time and the gradients the question names, against the slide's own words and state: the same function the capture runs at every beat)
      const bad = questionDisagrees(q, recorded[id]?.[i]?.fp, `${String(s.title)} ${String(s.line ?? '')}`);
      assert.deepEqual(bad, [], `${id}/${String(s.id)}`);
    });
  }
  assert.ok(questions > 30, `${questions} questions read`);
});
