// Mohammad, 3 Dec: "slide 11 in SITES takes sooo long to load" (the six Gut-to-Heart charts). A throttled run (4x CPU) of the slide's mount: 3.6 s of the 4.9 s spent in the charts' layout effects were each chart's
// measure (fit.ts fitOf: the zoom of every ancestor), and each came after the writes of the chart before it (its picture's box put in the page, a cell's --lad-k), so the page recalculated its styles again for each of
// fourteen charts, and again for every chart each time a cell wrote its holder (77 measures; a style written on something that does not hold the chart cannot move its zoom). Now: a chart's first measure waits for
// its commit's other charts and they read together, later asks of the charts in one frame read together before any sets what it read, a style written elsewhere asks nothing, and the six cells' fits read before they write.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sizeStyleMoved } from '../src/ui/charts/fit.ts';

const rec = (target: unknown, oldValue: string | null, newStyle: string): MutationRecord =>
  ({ type: 'attributes', attributeName: 'style', oldValue, target: { contains: (h: unknown) => h === (target as { host: unknown }).host, getAttribute: () => newStyle, host: (target as { host: unknown }).host } } as unknown as MutationRecord);

test('a style written on something that does not hold the chart asks for no measure; one on its own ancestor does', () => {
  const host = {} as Element, other = {} as Element;
  const own = rec({ host }, '--lad-k: 0.8;', '--lad-k: 0.9;');
  const elsewhere = { ...rec({ host: other }, '--lad-k: 0.8;', '--lad-k: 0.9;') } as MutationRecord;
  assert.equal(sizeStyleMoved([own], host), true);
  assert.equal(sizeStyleMoved([elsewhere], host), false);
  assert.equal(sizeStyleMoved([elsewhere]), true, 'with no host asked about, as before');
});

test('the charts measure together: the first measure after the commit, the later asks in one frame, the ladder cells\' fits', () => {
  const chart = readFileSync('src/ui/charts/Chart.tsx', 'utf8');
  assert.match(chart, /measureOnMount\(\(\) => \(alive \? read\(\) : \(\) => undefined\)\)/);
  assert.match(chart, /queueMicrotask\(\(\) => \{[\s\S]*?const applies = mounted\.splice\(0\)\.map\(\(r\) => r\(\)\);[\s\S]*?flushSync\(/, 'all read, then all set, before the paint');
  assert.match(chart, /observeThenFit\(\[el\], \(\) => measureTogether\(el, read\)\)/);
  assert.match(chart, /measureTogether\(el, read\); \}, 0\)/);
  assert.match(chart, /const found = \[\.\.\.asked\]\.filter\(\(\[e\]\) => e\.isConnected\)\.map\(\(\[, r\]\) => r\(\)\);[\s\S]*?for \(const apply of found\) apply\(\)/);
  const card = readFileSync('src/ui/charts/ladder/LaddersCard.tsx', 'utf8');
  assert.match(card, /const found = \[\.\.\.waiting\]\.map\(/);
  assert.match(card, /for \(const \[el, fn, r\] of found\) if \(r\) fn\(writeLadderFit\(el, r\)\)/, 'every cell read before the first is written');
});
