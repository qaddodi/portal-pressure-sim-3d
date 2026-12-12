// His 12 Dec b057eeac run: Carvedilol 7 was called still at 268 ms while a chart on its card still printed "Working this out for the patient on screen"; the final word check then failed
// the picture, twice. A chart whose numbers have not come is data, not motion: the still check waits on the chart's own mark (Chart.tsx sets WAITING_ATTR from the frame's `pending`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chartsWaiting, WAITING_ATTR, waitingFrame } from '../src/ui/charts/fit.ts';
import { blocksCapture } from '../src/debug/snapshot/readiness.ts';

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('a chart still working out the patient is seen by its own mark, and that reason blocks the picture', () => {
  const asked: string[] = [];
  const root = (on: boolean) => ({ querySelector: (q: string) => { asked.push(q); return on ? ({} as Element) : null; } });
  assert.equal(chartsWaiting(root(false)), false);
  assert.equal(chartsWaiting(root(true)), true);
  assert.ok(asked.every((q) => q.includes(`[${WAITING_ATTR}]`) && q.startsWith('.dk-card ')), asked.join(' / '));
  const f = waitingFrame({ w: 200, h: 100, shapes: [], label: '' } as never, { pal: { tok: () => '#000' }, type: { sm: 12 } } as never);
  assert.equal(f.pending, true, 'the words come with the pending mark');
  assert.equal(blocksCapture('a chart on a card is still working out the patient on screen'), true, 'data, never drawn as it stands');
});

test('the chart sets the mark, and the still check (audit capture and snapshot alike) waits on it', () => {
  assert.ok(src('src/ui/charts/Chart.tsx').includes('hostEl.toggleAttribute(WAITING_ATTR, !!frame.pending)'));
  assert.ok(src('src/ui/debug/audit/capture-settle.ts').includes("if (chartsWaiting(document)) return 'a chart on a card is still working out the patient on screen'"));
  assert.ok(src('src/debug/snapshot/host-lib.ts').includes('arriving(true, true, 99, kit)'), 'the snapshot reads the same list');
});
