// The extra cut by screen height (his pick 9 Dec) takes a height per slide: what stands past its card on a 402 x 874 iPhone is cut under 920 px, the rest under 800. Node only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHORT_PHONE_PAGES, SHORT_PHONE_NEEDS, SHORT_PHONE_H, shortPhonePagesAt, SPLIT_PAGES, amendSplitPages, partId } from '../src/decks/overlay.ts';
import { TIPS_CANDIDACY } from '../src/decks/rw/kit/tips-candidacy.ts';

test('which tables an upright phone gets cut, by its screen height', () => {
  const at = (h: number | null) => Object.keys(shortPhonePagesAt(h)).sort();
  const all = Object.keys(SHORT_PHONE_PAGES).sort();
  assert.deepEqual(at(null), [], 'a Mac, an iPad: nothing extra');
  assert.deepEqual(at(736), all, 'the short phone (440 x 736): all three');
  assert.deepEqual(at(799), all);
  // (the protein walls, Ascites 11, are cut one panel a slide on every upright phone, 17 Dec: its two panels and their words zoomed to 0.76 at 402 x 874 and 0.89 at 440 x 956)
  const pro = ['ascites/walls', 'gastric-varices/summary', 'tips-candidacy/summary', 'treatment/lad'];
  assert.deepEqual(at(844), pro, 'iPhone 390 x 844');
  assert.deepEqual(at(874), pro, 'iPhone 18 Pro, 402 x 874: what stood past its card in the walks of 9 and 22 Dec');
  assert.deepEqual(at(919), pro);
  assert.deepEqual(at(956), ['ascites/walls', 'gastric-varices/summary'], 'iPhone 18 Pro Max, 440 x 956: the walls and the gastric summary, cut on every upright phone');
  for (const k of Object.keys(SHORT_PHONE_NEEDS)) assert.ok(SHORT_PHONE_NEEDS[k]! > SHORT_PHONE_H && SHORT_PHONE_PAGES[k]! > (SPLIT_PAGES[k] ?? 1), k);
});

test('at 402 x 874 the gastric summary has its words on a slide of their own, then four table parts, and Treatment\'s ladders are three rows a slide', async () => {
  const at874 = { ...SPLIT_PAGES, ...shortPhonePagesAt(874) };
  assert.equal(at874['gastric-varices/summary'], 5);
  assert.equal(at874['treatment/lad'], 2);
  // (the six resistance ladders stand on an 18 Pro whole; in Safari's 440 x 736 they are three rows a slide, as Treatment's)
  assert.equal(at874['where-resistance/ladders'], undefined);
  assert.equal(shortPhonePagesAt(736)['where-resistance/ladders'], 2);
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
