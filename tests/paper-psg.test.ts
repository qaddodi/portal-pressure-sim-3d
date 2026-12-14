// His pick (14 Dec 2026, 9:18 AM ET, the card "Should the TIPS notes say PSG for the gradient everywhere?": "PSG once a stent is in"): in the printed notes a gradient read with a stent in
// is the PSG in the words, the readouts, the summary table and the stent's chart; before a stent it is the PPG. TIPS complete printed "PPG" in its table and Fig. 10b under words that said PSG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { summaryTableHTML } from '../src/ui/deck/notes-table.ts';
import { readoutsOf } from '../src/ui/deck/notes-readouts.ts';
import type { Slide } from '../src/decks/schema.ts';
import type { Fp } from '../src/ui/talk/table-model.ts';
import type { Fp as StateFp } from '../src/ui/talk/slide-states.ts';

const open: Fp & StateFp = { pv: 30, ppg: 18.2, hvpg: 16, whvp: 22, fhvp: 6, ivc: 8, ra: 6, asc: 3, saag: 1.6, tp: 1.2, liver: 70, shunt: 5, he: 0.2 };
const stent: Fp & StateFp = { ...open, ppg: 6.8, stentFlow: 12 };

test('the summary table names its gradient column for what its rows read: PSG with every row stented, both names (and why) when a row before the stent stands with them', async () => {
  const d = (await loadBuiltin('tips-complete'))!;
  const s = d.slides.find((x) => x.table?.of.length)!;
  const first = typeof s.table!.of[0] === 'string' ? s.table!.of[0] : s.table!.of[0]!.id;
  const mixed = summaryTableHTML(d, [s], (id) => (id === first ? open : stent), 1, () => open);
  assert.match(mixed, /<th scope="col" class="tr">PPG · PSG<\/th>/);
  assert.match(mixed, /PSG: the gradient with a shunt in\./);
  const all = summaryTableHTML(d, [s], () => stent, 1, () => stent);
  assert.match(all, /<th scope="col" class="tr">PSG<\/th>/);
  assert.doesNotMatch(all, />PPG</);
});

test('a readout of the gradient with a stent in is the PSG; without one, the PPG', () => {
  const sl = { id: 's', kicker: 'k', title: 't', line: '', tiles: { deck: 'd', slide: 's', keys: ['ppg'], key: [], delta: null } } as unknown as Slide;
  assert.equal(readoutsOf(sl, stent, null, () => null)[0]?.name, 'PSG');
  assert.notEqual(readoutsOf(sl, open, null, () => null)[0]?.name, 'PSG');
});
