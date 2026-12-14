// A block that is two slides (Carvedilol "5 to 6": the course, then "when to reduce or stop") prints a chart of the same name once. The second slide's card draws the same course from the state
// its slide begins in, so its copy joined its first dot to the course with a vertical stroke and the notes printed the chart twice (Carvedilol, 14 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { blocksOf, handoutHTML } from '../src/ui/deck/handout.ts';

const svg = (label: string, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 200" width="420" height="200" style="aspect-ratio: 420 / 200" role="img" aria-label="${label}"${extra}><rect x="0" y="0" width="420" height="200" fill="rgba(0,0,0,0.1)"/></svg>`;
const count = (s: string, sub: string) => s.split(sub).length - 1;

test('a chart of the same name that the next slide of a block draws again prints once; a chart of another name, or another case, still prints', async () => {
  const d = (await loadBuiltin('carvedilol'))!;
  const block = blocksOf(d).find((b) => b.parts.length > 1 && b.parts.some((p) => p.id === 'ascites-2'))!;
  const [a, b] = block.parts.map((p) => p.id) as [string, string];
  const charts = new Map<string, string[]>([
    [a, [svg('Ascites and varix over 1460 days: ascites 0.0 L to 3.1 L'), svg('Other chart: 1 to 2')]],
    [b, [svg('Ascites and varix over 1460 days: ascites 3.1 L to 3.1 L'), svg('Other chart: 1 to 2', ' data-name="Second case"')]],
  ]);
  const html = handoutHTML(d, [], '', charts);
  assert.equal(count(html, 'Ascites and varix over 1460 days'), 1, 'the course prints once');
  assert.ok(html.includes('0.0 L to 3.1 L'), 'the first part\'s copy is the one that prints');
  assert.equal(count(html, 'aria-label="Other chart: 1 to 2"'), 2, 'a chart of another name prints, and its copy for another case prints too');
  assert.equal(count(html, 'data-name="Second case"'), 1, 'the case is named');
});
