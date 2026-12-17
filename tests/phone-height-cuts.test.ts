// Who should get a TIPS stop 14 at 402 x 874: the table's legend stood 24 px and its last line 35 px past the card (layout-check 9 Dec; the whole 254-step walk found no other table past its card at
// 402 x 874 or 440 x 956). The extra cut by screen height (his pick 9 Dec) takes a height per table: Tips candidacy is cut under 920 px, the other three under 800. Node only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHORT_PHONE_PAGES, SHORT_PHONE_NEEDS, SHORT_PHONE_H, shortPhonePagesAt, SPLIT_PAGES, amendSplitPages, partId } from '../src/decks/overlay.ts';
import { TIPS_CANDIDACY } from '../src/decks/rw/copied/tips-candidacy.ts';

test('which tables an upright phone gets cut, by its screen height', () => {
  const at = (h: number | null) => Object.keys(shortPhonePagesAt(h)).sort();
  const all = Object.keys(SHORT_PHONE_PAGES).sort();
  assert.deepEqual(at(null), [], 'a Mac, an iPad: nothing extra');
  assert.deepEqual(at(736), all, 'the short phone (440 x 736): all three');
  assert.deepEqual(at(799), all);
  // (the protein walls, Ascites 11, are cut one panel a slide on every upright phone, 17 Dec: its two panels and their words zoomed to 0.76 at 402 x 874 and 0.89 at 440 x 956)
  assert.deepEqual(at(844), ['ascites/walls', 'tips-candidacy/summary'], 'iPhone 390 x 844: the TIPS table and the walls');
  assert.deepEqual(at(874), ['ascites/walls', 'tips-candidacy/summary'], 'iPhone 18 Pro, 402 x 874: the TIPS table and the walls (the other tables fitted in the walk)');
  assert.deepEqual(at(919), ['ascites/walls', 'tips-candidacy/summary']);
  assert.deepEqual(at(956), ['ascites/walls'], 'iPhone 18 Pro Max, 440 x 956: the walls alone');
  for (const k of Object.keys(SHORT_PHONE_NEEDS)) assert.ok(SHORT_PHONE_NEEDS[k]! > SHORT_PHONE_H && k in SHORT_PHONE_PAGES && SPLIT_PAGES[k] === undefined, k);
});

test('at 402 x 874 the TIPS table shows three rows a slide, its words on both, so its height is about half the rows\' share and stands inside the card with room', () => {
  const cut = amendSplitPages(structuredClone(TIPS_CANDIDACY), { ...SPLIT_PAGES, ...shortPhonePagesAt(874) });
  const parts = [0, 1].map((i) => cut.slides.find((s) => s.id === partId('summary', i))! as Record<string, any>);
  assert.deepEqual(parts.map((p) => p.window), [[0, 3], [3, 6]]);
  // the walk's measure: 6 rows, head and legend 590 px in a card 566 px tall; a part holds half the rows (the head and the legend stay), so 590 less 3 rows (3 x ~(590-150)/6 = 73) is 371
  const rowPx = (590 - 150) / 6, part = 150 + 3 * rowPx;
  assert.ok(part < 566 - 100, `a part ${part} px in 566`);
});

test('a short phone reads the talk\'s one baked file: a part the file does not have reads the slide it was cut from', async () => {
  const { forScreen, chartsFile } = await import('../src/ui/charts/baked/store.ts');
  assert.doesNotMatch(chartsFile('albumin'), /-short/, 'one file a talk, for every screen');
  const cut = [{ id: 'a' }, { id: 'summary' }], shown = [{ id: 'a' }, { id: 'summary' }, { id: 'summary-2' }];
  const b = { v: 0, key: '', sig: '', states: [{ fp: { hvpg: 1 } }, { fp: { hvpg: 2 } }], curves: { [JSON.stringify(['albumin/summary', { kind: 'curve' }])]: 'C' },
    cohort: {}, ladders: { summary: 'L' }, tables: { summary: [{ hvpg: 3 }] }, waves: { summary: [null] }, healthy: null, patients: {} } as never;
  const s = forScreen(b, 'albumin', cut, shown);
  assert.equal(s.states.length, 3);
  assert.deepEqual(s.states[2], s.states[1]);
  assert.equal(s.ladders['summary-2'], 'L');
  assert.deepEqual(s.tables['summary-2'], [{ hvpg: 3 }]);
  assert.equal(s.curves[JSON.stringify(['albumin/summary-2', { kind: 'curve' }])], 'C');
});
