// The per-screen split table (src/decks/screen-cuts.ts, made by scripts/gen-screen-cuts.mjs; Mohammad's ruling of 16 Dec: text never shrinks, slides split per screen): every cut names a
// slide its talk has, lays on (the page throws on a key with no slide), and a cut "words first" shows no data card on its earlier parts and the slide's card with its last words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { screenClassAt, screenCutsAt, type ScreenClass } from '../src/decks/screen-cuts.ts';
import { CUTS } from '../src/decks/screen-cuts.generated.ts';
import { amendSplitPages, SPLIT_PAGES, partId, sentences } from '../src/decks/overlay.ts';
import { loadSource } from '../src/decks/source.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { copiedOf, setCopied } from '../src/decks/hp/copied-of.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf, viewAt } from '../src/ui/deck/presenter-machine.ts';
import { dataKeys } from '../src/ui/cards/keep.ts';

test('each screen has the class it is decided at', () => {
  assert.equal(screenClassAt(402, 736), 'phone-short');
  assert.equal(screenClassAt(440, 736), 'phone-short');
  assert.equal(screenClassAt(402, 874), 'phone');
  assert.equal(screenClassAt(820, 1180), 'tablet-tall');
  assert.equal(screenClassAt(1180, 820), 'wide-short');
  assert.equal(screenClassAt(1440, 780), 'wide-short');
  assert.equal(screenClassAt(1440, 900), 'wide');
  assert.equal(screenClassAt(874, 402), null, 'a phone on its side has its own column');
  assert.deepEqual(screenCutsAt(null), {}, 'node reads the cuts every screen shares');
});

test('every cut of every class names a slide, lays on, and a words-first cut moves the card to the last part', async () => {
  let judged = 0, wordsFirst = 0;
  for (const [cls, cuts] of Object.entries(CUTS) as [ScreenClass, Record<string, { n: number; cardLast?: true }>][]) {
    const decks = new Set(Object.keys(cuts).map((k) => k.split('/')[0]!));
    for (const id of decks) {
      await loadBuiltin(id);
      const keep = copiedOf(id), src = await loadSource(id, false);
      const table: Record<string, number> = { ...SPLIT_PAGES };
      for (const [k, c] of Object.entries(cuts)) if (k.startsWith(`${id}/`)) table[k] = Math.max(table[k] ?? 1, c.n);
      const last = new Set(Object.entries(cuts).filter(([k, c]) => k.startsWith(`${id}/`) && c.cardLast).map(([k]) => k));
      const cut = amendSplitPages(src, table, last);
      const deck = toDeck(cut);
      if (keep) setCopied(keep);
      const stops = stopsOf(deck), keys = dataKeys(deck, stops);
      for (const [k, c] of Object.entries(cuts)) {
        if (!k.startsWith(`${id}/`)) continue;
        const slide = k.slice(id.length + 1);
        const at = Array.from({ length: c.n }, (_, i) => stops.findIndex((s) => s.kind === 'slide' && s.slide.id === partId(slide, i)));
        assert.ok(at.every((i) => i >= 0), `${cls}: ${k} is cut into ${c.n} slides`);
        judged++;
        if (!c.cardLast) continue;
        wordsFirst++;
        for (const i of at.slice(0, -1)) {
          assert.equal(keys[i], null, `${cls}: ${k}, an earlier part holds no data card`);
          assert.equal(viewAt(stops, { stop: i, beat: 0 }).data, null, `${cls}: ${k}, an earlier part shows no data card`);
        }
        assert.ok(keys[at[at.length - 1]!], `${cls}: ${k}, the last part has the card`);
      }
    }
  }
  assert.ok(judged > 50, `${judged} cuts judged`);
  assert.ok(wordsFirst > 0, `${wordsFirst} words-first cuts judged`);
});

// (17 Dec, the iPhone pictures: Landmark trials 13 was cut into three slides for two sentences, the third with its source alone; a cut never has more parts than its slide has sentences)
test('no cut leaves a part with no sentence of its own', async () => {
  const empty: string[] = [];
  for (const [cls, cuts] of Object.entries(CUTS) as [ScreenClass, Record<string, { n: number }>][]) {
    for (const [k, c] of Object.entries(cuts)) {
      const [deck, id] = k.split('/') as [string, string];
      const s = (await loadSource(deck, false)).slides.find((x) => x.id === id) as { line?: unknown } | undefined;
      if (typeof s?.line === 'string' && sentences(s.line).length < c.n) empty.push(`${cls} ${k}: ${c.n} parts, ${sentences(s.line).length} sentences`);
    }
  }
  assert.deepEqual(empty, []);
});
