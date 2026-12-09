// (The bloom itself is gone, 9 Dec 2026: no organ glows, tests/no-organ-glow.test.ts; the heart's outline pin and its source stay.) The former approved bloom outside the right atrium on Where is the resistance, case 3 (docs/approved/atrium-bloom.md; Mohammad 25 Nov: "Don't remove it"). Its source, proven here
// (4 Dec UI review, F-15): the slide's line names the term [right atrial pressure](ra), whose target's organ is the heart, so the figure plan pins the heart's organ glow
// (figurePlan organs -> figureCalls pins). It is not the slide's `glow` list and not a `site`. A change that drops the pin changes an approved look.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../src/decks/source.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { figureCalls } from '../src/ui/deck/figure-calls.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';

const deck = (await loadSource('where-resistance')) as unknown as { slides: CopiedSlide[] };
const a3 = deck.slides.find((s) => (s as { id?: string }).id === 'a3')!;

test('Where is the resistance, case 3: the heart keeps its outline pin, from the right atrial pressure term', () => {
  assert.ok(a3, 'the slide is there');
  assert.match(String(a3.line), /\[right atrial pressure\]\(ra\)/);
  const p = figurePlan(a3), c = figureCalls(p, {});
  assert.deepEqual(c.pins, ['heart'], 'the heart is pinned, and only the heart');
  assert.deepEqual(c.marked, [], 'no vessel is lit');
  assert.equal(p.glow.length, 0, 'not from the slide\'s glow list');
});

test('the bloom comes from the term: the same slide without it pins nothing', () => {
  const bare = { ...a3, line: String(a3.line).replace(/\[right atrial pressure\]\(ra\)/, 'right atrial pressure') } as CopiedSlide;
  assert.deepEqual(figureCalls(figurePlan(bare), {}).pins, []);
});
