// The ten-year summary names the stage he ends at (capture 94f3447 S13, Ten years 20: the figure shows the TIPS and the HVPG chart, and nothing said "stage 4").
// The chart that closes his course says "stage 4" and the ladder slide says the second stage is still ahead. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';

test('the ladder says he starts before the second stage, and the chart that closes his course that he ends at stage 4, further decompensation', async () => {
  const deck = (await loadBuiltin('ten-years'))!;
  const course = deck.slides.find((s) => s.id === 'course');
  assert.ok(course, 'the course slide');
  assert.match(course.line ?? '', /stage 4, further decompensation/);
  assert.match(String(deck.slides.find((s) => s.id === 'path-ladder')?.line), /the second stage is still ahead/);
});
