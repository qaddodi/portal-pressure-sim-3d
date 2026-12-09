// Every time-lapse slide of every deck opens at day 0 and plays its days (owner, 2 Dec 2026: "New portal vein thrombus in cirrhosis" opened already at "6 months later" with the chart
// complete). Root cause: playsLapse() left out every slide that brings a patient of its own (a preset with params), 11 slides in 8 decks, so they were shown at their end ("done") and never
// played, though the engine keeps the state those slides play from (`start`). The rule pinned here is general: any slide with days and a lapse plays; where it begins is its own patient's
// start (preset) or the slide before's state; and the engine hands a start for every preset lapse slide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf, sequencer } from '../src/decks/hp/numbers.ts';
import { lapseStart, playsLapse } from '../src/decks/hp/lapse.ts';
import { copiedDecks } from './helpers-deck-chain.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';

test('every time-lapse slide of every deck plays its days, and each one that has its own patient is counted (the engine keeps its start for a preset, with params or without)', async () => {
  let n = 0, own = 0;
  for (const d of await copiedDecks()) d.slides.forEach((s, i) => {
    if (!s.lapse || !(typeof s.days === 'number' && s.days > 0)) return;
    n++;
    assert.equal(playsLapse(s, i), true, `${d.id}/${s.id} must play its days, not open at their end`);
    // (since hales-engine 4e4f9e5, 9 Dec 2026, a preset with no params keeps a start too; tests/lapse-starts-everywhere.test.ts pins that the engine hands one for every lapse slide)
    if (s.preset) own++;
  });
  assert.ok(n >= 40 && own >= 10, `lapse slides ${n}, with a patient of their own ${own}`);
});

test('a lapse begins at its own patient\'s start, or at the slide before\'s state', () => {
  const lap = { id: 'x', days: 30, lapse: { seconds: 8 } } as unknown as CopiedSlide;
  const res = [{ snap: 'before', start: undefined }, { snap: 'end', start: { snap: 'day0' } }];
  assert.equal(lapseStart({ ...lap, preset: 'csph' } as CopiedSlide, 1, res), 'day0');
  assert.equal(lapseStart(lap, 1, res), 'before');
  assert.equal(lapseStart({ ...lap, preset: 'csph' } as CopiedSlide, 0, res), null, 'no start in yet: the slide shows where the days end');
  assert.equal(lapseStart(lap, 1, undefined), null);
});

test('New portal vein thrombus in cirrhosis: the engine hands a start that is not the end', async () => {
  const d = (await copiedDecks()).find((x) => x.id === 'choose-treatment')!;
  const i = d.slides.findIndex((s) => s.id === 'a3');
  assert.ok(i > 0);
  const seq = sequencer(1);
  const core = createCore((m: never) => seq.message(m));
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps: chainOf(d.slides.slice(0, i + 1) as never), reqId: 1 });
  core.dispose();
  const r = seq.results[i + 1]!;
  const start = r.start as { snap?: unknown; fp?: Record<string, number> } | null;
  assert.ok(start?.snap, 'the slide has a start to play from');
  assert.notDeepEqual(start!.fp, r.fp, 'day 0 is not where the six months end');
});
