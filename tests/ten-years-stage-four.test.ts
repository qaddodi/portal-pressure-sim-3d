// The ten-year summary names the stage he ends at (capture 94f3447 S13, Ten years 20: the figure shows the TIPS and the HVPG chart, and nothing said "stage 4").
// Stop 20 is the ladder's last stage (stops count the title card as 1): its words, and the chart that closes his course, say "stage 4" as the first ladder slide says "stage 1". Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';

test('the ladder\'s last slide and the chart that closes his course say he ends at stage 4, further decompensation', async () => {
  const deck = (await loadBuiltin('ten-years'))!;
  const course = deck.slides.find((s) => s.id === 'course');
  assert.ok(course, 'the course slide');
  assert.match(course.line ?? '', /stage 4, further decompensation/);
  const ends = deck.slides.filter((s) => s.id.startsWith('path-ladder-end')).map((s) => String(s.line));
  assert.match(ends[0] ?? '', /stage 1 of the four/);
  assert.match(ends[1] ?? '', /stage 4, further decompensation/, 'the slide where the ladder lights his last stage says which one it is');
});
