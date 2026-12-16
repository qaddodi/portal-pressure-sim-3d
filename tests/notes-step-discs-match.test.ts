// The circled numbers in a slide's words and the discs in its figure are one list (Mohammad, 15 Dec 2026: "1,2,3,4,5 on the figure should look like the 1,2,3,4,5 in the text (with the circles)").
// A slide with numbered steps (`steps: true`) draws one disc for each entry of its glow, in order (figure-plan.ts steps), and its words say each as {#N}: the two lists must be 1..K, the same K.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CIRCULATION } from '../src/decks/ag/circulation.copied.ts';
import { SITES } from '../src/decks/rw/copied/sites.ts';
import { parseLine } from '../src/ui/text/line.ts';

const DECKS = { circulation: CIRCULATION, sites: SITES } as const;

test('a slide with numbered steps says each step of its figure in its words, 1 to K, none twice, none missing', () => {
  let judged = 0;
  for (const [id, deck] of Object.entries(DECKS)) {
    for (const s of deck.slides as unknown as { id: string; steps?: boolean; glow?: unknown[]; line?: string }[]) {
      if (!s.steps) continue;
      const k = (s.glow ?? []).length, said = parseLine(s.line ?? '').flatMap((p) => (p.t === 'step' ? [p.n] : []));
      assert.deepEqual(said, Array.from({ length: k }, (_v, i) => i + 1), `${id}/${s.id}: the words number ${JSON.stringify(said)} but the figure draws ${k} discs`);
      judged++;
    }
  }
  assert.ok(judged >= 2, `${judged} numbered slides judged`);
});
