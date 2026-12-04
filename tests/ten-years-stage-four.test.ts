// The ten-year summary names the stage he ends at (capture 94f3447 S13, Ten years 20: the figure shows the TIPS and the HVPG chart, and nothing said "stage 4").
// The path slides before it name "the first" and "the fourth of four stages"; the chart that closes his course says the same word the ladder does. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';

test('the slide that closes Ten years on one chart says he ends at stage 4, further decompensation', async () => {
  const deck = (await loadBuiltin('ten-years'))!;
  const course = deck.slides.find((s) => s.id === 'course');
  assert.ok(course, 'the course slide');
  assert.match(course.line ?? '', /stage 4, further decompensation/);
  const ladder = deck.slides.filter((s) => s.id.startsWith('path-ladder-end')).map((s) => `${s.title} ${s.line}`).join(' ');
  assert.match(ladder, /fourth/, 'and the ladder slide before it calls that stage the fourth');
});
