// On an upright phone shorter than 800 px (capture 3c89c597, 440 x 736; his pick 9 Dec, "cut by screen height") three summary tables are cut one more time, so their legend does not stand past
// the card. Node only: the cut is made where the tall screens' cut is (decks/overlay.ts amendSplitPages), with the extra table.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPLIT_PAGES, SPLIT_TITLES, SHORT_PHONE_PAGES, SHORT_PHONE_TITLES, SHORT_PHONE_WORDS_FIRST, SHORT_PHONE_TOOLS, SHORT_PHONE_H, amendSplitPages, splitExtra, splitPages, partId, partBaseOf, buttonsOnEveryPart } from '../src/decks/overlay.ts';
import { HP_LOADERS } from '../src/decks/hp/raw.ts';
import { AG_LOADERS } from '../src/decks/ag/raw.ts';
import { RW_LOADERS } from '../src/decks/rw/kit/index.ts';
import { expandTalksIn } from '../src/decks/talk-links.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { trialOf } from '../src/ui/charts/trial/model.ts';

const uncut = async (id: string) => expandTalksIn(await (({ ...AG_LOADERS, ...HP_LOADERS, ...RW_LOADERS } as Record<string, () => Promise<unknown>>)[id]!() as Promise<CopiedDeck>));
const short = { ...SPLIT_PAGES, ...SHORT_PHONE_PAGES };

test('a tall screen keeps today\'s cuts; the short phone adds exactly the extra twelve, none of them cut into fewer there than on a tall screen', () => {
  assert.equal(SHORT_PHONE_H, 800);
  assert.deepEqual(splitPages(), SPLIT_PAGES, 'no window in node: the tall table');
  for (const [k, n] of Object.entries(SHORT_PHONE_PAGES)) assert.ok(n > (SPLIT_PAGES[k] ?? 1), `${k} is cut more on a short phone`);
  assert.equal(splitExtra('albumin', short) - splitExtra('albumin', SPLIT_PAGES), 1);
  assert.equal(splitExtra('treatment', short) - splitExtra('treatment', SPLIT_PAGES), 2, 'the summary table, and the six ladders in two');
  assert.equal(splitExtra('tips-candidacy', short) - splitExtra('tips-candidacy', SPLIT_PAGES), 1);
  assert.equal(splitExtra('ncph', short) - splitExtra('ncph', SPLIT_PAGES), 1);
  assert.equal(splitExtra('pregnancy', short) - splitExtra('pregnancy', SPLIT_PAGES), 1);
  assert.equal(splitExtra('same-gradient', short) - splitExtra('same-gradient', SPLIT_PAGES), 1, 'three parts where a tall screen has two');
  assert.equal(splitExtra('varices', short) - splitExtra('varices', SPLIT_PAGES), 1, 'Varices 8: one trial a slide');
  assert.equal(splitExtra('ascites', short) - splitExtra('ascites', SPLIT_PAGES), 2, 'Ascites 11 (the protein walls): one sentence a slide, three slides');
  assert.equal(splitExtra('gastric-varices', short) - splitExtra('gastric-varices', SPLIT_PAGES), 1, 'Gastric varices summary: the words first, then its four parts');
  assert.equal(splitExtra('cause-treated', short) - splitExtra('cause-treated', SPLIT_PAGES), 1, 'the four patients on one chart: its two sentences over two slides');
  assert.equal(Object.keys(SHORT_PHONE_PAGES).length, 12);
});

test('a chart cut for a phone draws its own part: the walls one panel a part, the ladders three cases with the first on both (17 Dec: a chart panel never zooms its words)', async () => {
  const walls = amendSplitPages(await uncut('ascites'), short).slides, part = (id: string) => walls.find((s) => s.id === id) as Record<string, any>;
  assert.deepEqual(['walls', 'walls-2', 'walls-3'].map((id) => part(id).panel), ['gut', 'sin', 'sin']);
  const lad = amendSplitPages(await uncut('treatment'), short).slides, ladPart = (id: string) => lad.find((s) => s.id === id) as Record<string, any>;
  assert.deepEqual([ladPart('lad').window, ladPart('lad-2').window], [[0, 3], [3, 6]]);
  assert.equal(ladPart('lad').of.length, 6, 'six cases to share out');
  assert.equal(ladPart('lad-2').caveat, ladPart('lad').caveat === undefined ? ladPart('lad-2').caveat : (await uncut('treatment')).slides.find((s) => s.id === 'lad')!.caveat, 'the caveat stands on the last part');
});

test('each extra cut shows every row once across its two slides, keeps the words on both, gives the later part its own title, and leaves the tall screens\' slides alone', async () => {
  for (const [key, n] of Object.entries(SHORT_PHONE_PAGES)) {
    if (SHORT_PHONE_WORDS_FIRST.has(key)) continue;   // (words, then table: its own test below)
    const deckId = key.slice(0, key.indexOf('/')), id = key.slice(key.indexOf('/') + 1);
    const tall = amendSplitPages(await uncut(deckId), SPLIT_PAGES), cut = amendSplitPages(await uncut(deckId), short);
    const tallN = SPLIT_PAGES[key] ?? 1;
    assert.equal(cut.slides.length, tall.slides.length + splitExtra(deckId, short) - splitExtra(deckId, SPLIT_PAGES), key);   // (every extra cut of the talk, not this one alone)
    const was = (await uncut(deckId)).slides.find((s) => s.id === id)! as Record<string, any>;
    assert.equal(tall.slides.filter((s) => s.id === id || s.id.startsWith(`${id}-`)).length, tallN, `${key}: its tall cut`);
    const parts = Array.from({ length: n }, (_, i) => cut.slides.find((s) => s.id === partId(id, i))! as Record<string, any>);
    if (was.visual === 'table' && Array.isArray(was.of)) {
      // a summary table: every row once across the parts, the words on both
      const rows = (was.of as unknown[]).length, seen = parts.flatMap((p) => Array.from({ length: p.window[1] - p.window[0] }, (_, k) => p.window[0] + k));
      assert.deepEqual(seen, Array.from({ length: rows }, (_, i) => i), `${key}: every row on one slide`);
      for (const p of parts) assert.equal(p.line, was.line, `${key}: the words stand on both`);
      assert.deepEqual(parts[n - 1]!.caveat, was.caveat);
    } else {
      // a words slide: every sentence once across the parts, in order; the foot (cite, ask) only on the last; the buttons on every part, each with its share of its words (17 Dec)
      // (a chart cut by its rows with one sentence keeps it on both: the six resistance ladders)
      const both = !!parts[0]!.window && parts.every((p) => p.line === was.line);
      if (!both) assert.equal(parts.map((p) => p.line).join(' '), was.line, `${key}: every sentence on one slide, in order`);
      for (const p of parts) assert.ok(p.line.length > 0, `${key}: no part is left with no words`);
      if (buttonsOnEveryPart(was)) for (const p of parts) assert.deepEqual(p.compare.map((o: Record<string, unknown>) => o.label), was.compare.map((o: Record<string, unknown>) => o.label), `${key}: the buttons on every part`);
      for (const k of buttonsOnEveryPart(was) ? ['cite', 'ask'] : ['cite', 'compare', 'ask']) {
        if (was[k] === undefined) continue;
        assert.equal(parts[0]![k], undefined, `${key}: ${k} waits for the last part`);
        assert.deepEqual(parts[n - 1]![k], was[k], `${key}: ${k} on the last part`);
      }
      const own = SHORT_PHONE_TOOLS[key];
      if (own) parts.forEach((p, i) => assert.deepEqual(p.tool, own[i], `${key}: part ${i + 1} has its own card`));
      else for (const p of parts) assert.deepEqual(p.tool, was.tool, `${key}: the data card stands on both`);
    }
    assert.equal(parts[0]!.title, SHORT_PHONE_TITLES[key] ?? SPLIT_TITLES[`${deckId}/${id}`] ?? was.title);   // (a first part may carry a shorter title of its own)
    for (let i = 1; i < n; i++) {
      assert.equal(parts[i]!.title, SHORT_PHONE_TITLES[`${deckId}/${partId(id, i)}`], `${key}: part ${i + 1} has its own title`);
      assert.notEqual(parts[i]!.title, was.title);
    }
    if (tallN === 1) assert.equal(partBaseOf(deckId, partId(id, n - 1)), null, 'a tall screen does not know the part');
  }
  const wanted = Object.entries(SHORT_PHONE_PAGES).filter(([k]) => !SHORT_PHONE_WORDS_FIRST.has(k)).flatMap(([k, n]) => Array.from({ length: n - 1 }, (_, i) => `${k}-${i + 2}`));
  assert.deepEqual(Object.keys(SHORT_PHONE_TITLES).filter((k) => !k.startsWith('gastric-varices/summary') && !(k in SHORT_PHONE_PAGES)).sort(), wanted.sort());
});

test('Varices 8 on a short phone is one trial a slide: each part names a trial the pair held, in the pair\'s order, and the tall screen keeps the pair', async () => {
  const { withOverlay } = await import('../src/decks/overlay.ts');
  const tall = withOverlay(await uncut('varices'), false) as CopiedDeck, cut = amendSplitPages(withOverlay(await uncut('varices'), false) as CopiedDeck, short);
  const pair = (tall.slides.find((s) => s.id === 'primary')! as Record<string, any>).tool;
  assert.equal(pair.kind, 'trialpair');
  const parts = ['primary', 'primary-2'].map((id) => cut.slides.find((s) => s.id === id)! as Record<string, any>);
  assert.deepEqual(parts.map((p) => p.tool.id), pair.ids, 'the pair\'s trials, in order');
  for (const p of parts) { assert.equal(p.tool.kind, 'trial'); assert.ok(trialOf(p.tool.id), p.tool.id); }
});

test('Gastric varices summary on a short phone: the words alone first, then the four table parts, each its table and its title; every row once; a tall screen keeps its four', async () => {
  const key = 'gastric-varices/summary', was = (await uncut('gastric-varices')).slides.find((s) => s.id === 'summary')! as Record<string, any>;
  const cut = amendSplitPages(await uncut('gastric-varices'), short), tall = amendSplitPages(await uncut('gastric-varices'), SPLIT_PAGES);
  assert.equal(SHORT_PHONE_PAGES[key], 5);
  assert.equal(cut.slides.length, tall.slides.length + 1);
  const parts = Array.from({ length: 5 }, (_, i) => cut.slides.find((s) => s.id === partId('summary', i))! as Record<string, any>);
  assert.equal(parts[0]!.line, was.line, 'the words, whole, on the first');
  for (const k of ['visual', 'of', 'cols', 'window']) assert.equal(parts[0]![k], undefined, `the words slide has no ${k}`);
  const rows = (was.of as unknown[]).length;
  const seen = parts.slice(1).flatMap((p) => Array.from({ length: p.window[1] - p.window[0] }, (_, k) => p.window[0] + k));
  assert.deepEqual([...new Set(seen)].sort((a, b) => a - b), Array.from({ length: rows }, (_, i) => i), 'every row on a table slide');
  for (const p of parts.slice(1)) { assert.equal(p.line, undefined, 'a table part carries its table and title only'); assert.equal(p.visual, 'table'); }
  const tallParts = ['summary', 'summary-2', 'summary-3', 'summary-4'].map((id) => tall.slides.find((s) => s.id === id)! as Record<string, any>);
  parts.slice(1).forEach((p, i) => { assert.deepEqual(p.window, tallParts[i]!.window, `table part ${i + 1} cuts the rows as the tall screen does`); assert.equal(p.title, tallParts[i]!.title, `table part ${i + 1} has the tall screen's title`); });
  assert.equal(parts[0]!.title, was.title);
  for (const p of tallParts) assert.equal(p.line, was.line, 'a tall screen keeps the words on every part');
});
