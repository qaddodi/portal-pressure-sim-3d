// His pick (14 Dec 2026, "PSG once a stent is in"): in the printed notes the gradient read with a stent in is the PSG, in the words, the tables, the readouts and the figures.
// The places that still said PPG (design lead's list): a trial table's change ("Portal pressure gradient from 18 to 8 mmHg", landmark-trials), a procedure graph's line across a TIPS
// (gastric-varices, variceal-bleed, ten-years), and a curve over a stent's own diameter (tips-complete, encephalopathy: "PPG 5 mmHg" for 6 to 12 mm stents). The app's cards keep their PPG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { trialsTableHTML } from '../src/ui/deck/notes-trials.ts';
import { evGeo, eventScales, type EvSpec } from '../src/ui/charts/evgraph/model.ts';
import { curveGeo } from '../src/ui/charts/curve/frame.ts';

test('a trial table names the gradient the PSG once the stent is in', async () => {
  const d = (await loadBuiltin('landmark-trials'))!;
  const s = d.slides.filter((x) => x.table?.of?.length);
  const stented = new Set(['earlytips', 'covered-arms']);
  const fpAt = (id: string) => ({ ppg: stented.has(id) ? 8 : 18, hvpg: 15, shunt: 0.5, asc: 0, pv: 20, ...(stented.has(id) ? { tipsFlow: 1.2 } : {}) }) as never;
  const html = s.map((x) => trialsTableHTML(d, [x], fpAt)).join('');
  assert.ok(/a PSG of 8\s*mmHg/.test(html), 'the stent\'s end is the PSG');
  assert.doesNotMatch(html, /Portal pressure gradient from \d+\s*mmHg to 8\s*mmHg/, 'never the PPG of a stented patient');
});

test('a procedure graph across a TIPS names its gradient line "PPG · PSG" on paper, "PPG" on the card', () => {
  const spec: EvSpec = { kind: 'tips', word: 'Stent open', lines: ['ppg', 'pvFlow'], target: 12 };
  const sc = eventScales(spec, [19, 0.8], [8, 1.3]);
  assert.equal(evGeo(spec, sc, 420, 260, 12, true).keysL[0]!.name, 'PPG · PSG');
  assert.equal(evGeo(spec, sc, 420, 260, 12, false).keysL[0]!.name, 'PPG', 'the card is unchanged');
  assert.equal(evGeo({ ...spec, kind: 'brto', target: null }, sc, 420, 260, 12, true).keysL[0]!.name, 'PPG', 'no stent, no PSG');
});

test('a curve over a stent\'s diameter names its gradient the PSG on paper; a curve over anything else keeps the PPG', () => {
  const t = { kind: 'curve', param: 'tips.d', from: 6, to: 12, step: 1, lines: ['ppg', 'liver'], x: 'shunt', pointTag: 'mm' } as never;
  const names = (tool: never, paper: boolean) => (curveGeo(tool, null, [], null, 420, 300, 12, false, false, false, paper).ls as { name: string }[]).map((l) => l.name);
  assert.equal(names(t, true)[0], 'PSG');
  assert.notEqual(names(t, false)[0], 'PSG', 'the card is unchanged');
  assert.notEqual(names({ ...(t as object), param: 'cirrhosis' } as never, true)[0], 'PSG');
});
