// Plan 45: a card's box is decided once, before it shows, and a whole slide's life never changes it on screen except on a real viewport change. Node only.
// The size decision is the pure reducer boxOf (cards/box-lock.ts) that CardFrame calls; these are real sequences of what CardFrame measures.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boxOf, BOX_START, grewFindings, noteGrew, clearGrew, type BoxEvent, type BoxState } from '../src/ui/cards/box-lock.ts';
import { planLayout, type CardId } from '../src/ui/layout/plan.ts';
import { sliderStops } from '../src/decks/controls.ts';
import { SCREENS } from './key-dock-helpers.ts';
import { coreBeats, CORE } from './core-walk.ts';

const K = 'teach:rhf|600|sig-a';
/** Plays events through the reducer the way CardFrame does and returns the height the card is drawn at after each (what it last reported). */
function play(events: BoxEvent[], start: BoxState = BOX_START) {
  let s = start, drawn = 0;
  const drawnAfter: number[] = [], grew: number[] = [];
  for (const ev of events) {
    const out = boxOf(s, ev);
    s = out.state;
    if (out.report && ev.t === 'measure') drawn = ev.h;
    if (out.grew) grew.push(out.grew);
    drawnAfter.push(drawn);
  }
  return { drawnAfter, grew, state: s, drawn };
}
// (CardFrame is a component, which node does not load: the set is read from its source, as the test above reads the reducer's calls)
const GROWS_BY_DESIGN: ReadonlySet<string> = new Set([...(/GROWS_BY_DESIGN: ReadonlySet<string> = new Set\(\[([^\]]*)\]\)/.exec(readFileSync('src/ui/cards/CardFrame.tsx', 'utf8'))?.[1] ?? '').matchAll(/'([^']+)'/g)].map((x) => x[1]!));
const m = (h: number, o: { fresh?: boolean; shown?: boolean; key?: string } = {}): BoxEvent => ({ t: 'measure', key: o.key ?? K, h, fresh: !!o.fresh, shown: o.shown ?? true });

test('before the card shows every measure is taken (it is still being laid out); showing locks the last one', () => {
  const r = play([m(300, { fresh: true, shown: false }), m(344, { shown: false }), m(352, { shown: false }), { t: 'show', key: K }]);
  assert.deepEqual(r.drawnAfter, [300, 344, 352, 352]);
  assert.deepEqual(r.state, { key: K, h: 352 });
});

test('the slide of the clip: readings arrive, tick, a compare button swaps the words, back again, a slider drags: the box never moves', () => {
  const settled = [m(300, { fresh: true, shown: false }), m(352, { shown: false }), { t: 'show', key: K } as BoxEvent];
  const live: BoxEvent[] = [
    m(352),                                        // fonts
    m(352),                                        // chart built
    m(326), m(352),                                // readings arrive ("…" → a value: a line re-wraps shorter, then back)
    ...Array.from({ length: 40 }, (_, i) => m(i % 2 ? 326 : 352)),   // readings tick 40 times
    m(300),                                        // a compare press: the words in the box are the shorter variant's
    m(352),                                        // and back
    ...Array.from({ length: 30 }, (_, i) => m(340 + (i % 3))),        // a slider drag, 30 steps (never above the lock)
    m(330),                                        // a Doppler gate press
    m(352),                                        // a font swap
  ];
  const r = play([...settled, ...live]);
  const after = r.drawnAfter.slice(settled.length);
  assert.ok(after.every((h) => h === 352), `drawn heights after landing: ${[...new Set(after)]}`);
  assert.deepEqual(r.grew, [], 'nothing grew');
});

test('a measure that is not fresh never shrinks a shown card, and reports nothing', () => {
  let s: BoxState = { key: K, h: 352 };
  for (const h of [351, 300, 120, 352]) { const o = boxOf(s, m(h)); assert.equal(o.report, false, String(h)); s = o.state; }
  assert.deepEqual(s, { key: K, h: 352 });
});

test('a viewport change (a new key, width or step: the measuring effect\'s own fresh pass) takes the lock again, once, then it is constant again', () => {
  const K2 = 'teach:rhf|820|sig-b';
  const r = play([m(352, { fresh: true, shown: false }), { t: 'show', key: K }, m(352), m(300, { fresh: true, key: K2 }), m(290, { key: K2 }), m(300, { key: K2 }), m(280, { key: K2 })]);
  assert.deepEqual(r.drawnAfter, [352, 352, 352, 300, 300, 300, 300]);
});

test('above the lock the card does NOT grow on screen (25 Nov, third report); the excess is logged for the audit', () => {
  clearGrew();
  const r = play([m(352, { fresh: true, shown: false }), { t: 'show', key: K }, m(352), m(378), m(352), m(366), m(300)]);
  assert.deepEqual(r.drawnAfter, [352, 352, 352, 352, 352, 352, 352]);
  assert.deepEqual(r.grew, [26, 14]);
  noteGrew({ card: 'teach', slide: 'teach:rhf', px: 26 });
  const f = grewFindings();
  assert.equal(f.length, 1);
  assert.equal(f[0]!.kind, 'card-grew-live');
  assert.equal(f[0]!.sev, 'fail');
  clearGrew();
  assert.deepEqual(grewFindings(), []);
});

test('CardFrame asks the reducer on every measure and shows it only once let in; the quick check is the one card that grows by design', () => {
  const cf = readFileSync('src/ui/cards/CardFrame.tsx', 'utf8');
  assert.match(cf, /boxOf\(box\.current, \{ t: 'measure', key: lockKey, h, fresh, shown: gate\.current && !GROWS_BY_DESIGN\.has\(entry\.id\) \}\)/);
  assert.match(cf, /if \(out\.grew\) noteGrew\([^\n]*\n\s*if \(!out\.report\) \{/);
  assert.match(cf, /box\.current = boxOf\(box\.current, \{ t: 'show', key: lockKey \}\)\.state/);
  assert.match(cf, /report\(true, !sameStep\);/, 'the measuring effect\'s first pass is the fresh one (but for a kept data card at the same step)');
  assert.match(cf, /GROWS_BY_DESIGN: ReadonlySet<string> = new Set\(\['check'\]\)/);
  assert.match(readFileSync('src/ui/debug/audit/app.ts', 'utf8'), /grewFindings\(\)/, 'the audit reads the log');
  assert.match(readFileSync('src/ui/debug/audit/app.ts', 'utf8'), /clearGrew\(\)/);
});


// ---- The twelve core talks (the ten-out-of-ten plan, move 4, rule 1: "nothing changes size after it appears") ------------------------------------------------------
// Node cannot measure a card (no page, no fonts); what it can judge is what decides one: which cards stand at each beat, whether the plan resizes a card when the other card's height arrives, and whether the lock holds through
// the life each beat's own slide gives its card (readings that tick, a compare button, a slider, a font swap). The page's own measure of the boxes is the layout-check and the audit's `card-grew-live`.

test('the cards that stand at the core beats: only the quick check is let to change size, and it is named (an open question for the owner, below)', async () => {
  const beats = await coreBeats(), ids = new Map<string, string[]>();
  for (const b of beats) for (const id of [b.view.words, b.view.data].filter((x): x is CardId => !!x)) if (GROWS_BY_DESIGN.has(id)) (ids.get(id) ?? ids.set(id, []).get(id)!).push(b.where);
  // The quick check opens an answer under its question on a tap (CheckCard) and its box grows to hold it: the one card that changes size on screen, once per talk. Owner's rule (12): "a card lands at its final size and never changes size".
  // Reserving room for every answer open up front would make it as tall as the whole list: a decision for him (asked 28 Nov), so it stays named here and nowhere else.
  assert.deepEqual([...ids.keys()], ['check']);
  assert.equal(ids.get('check')!.length, CORE.length, 'one quick check a talk, and no other card grows');
});

test('the plan never resizes a card when the other card\'s height arrives or changes, on any screen, unless it says the card is taller than its room (then the slide is cut, SPLIT_PAGES)', () => {
  // A card lands at the size the plan gives it. The words card is measured first and lands; the data card's measure arrives after (0 until measured). A plan that gave the words card another size then is a card growing or
  // shrinking on screen. The words card's room does depend on the data card's height (the column is shared), but only the room: a card that fits keeps its size, and one that does not is flagged `overflow`.
  const silent: string[] = [];
  let pairs = 0;
  for (const [name, vp] of Object.entries(SCREENS)) {
    for (const W of [90, 120, 150, 180, 220, 249, 300, 352, 420, 520, 640]) for (const D of [60, 120, 189, 250, 318, 400, 520]) {
      const before = planLayout(vp as never, [{ id: 'teach', slot: 'words', h: W }, { id: 'ladder', slot: 'data', h: 0 }], 'words');
      const after = planLayout(vp as never, [{ id: 'teach', slot: 'words', h: W }, { id: 'ladder', slot: 'data', h: D }], 'words');
      const a = before.cards.find((c) => c.slot === 'words')!.rect, b = after.cards.find((c) => c.slot === 'words')!.rect;
      pairs++;
      if ((a.w !== b.w || a.h !== b.h) && !after.overflow.includes('teach')) silent.push(`${name}: words ${W}, data ${D}: ${a.w}x${a.h} then ${b.w}x${b.h}`);
      // the other way: the data card lands, then the words card's measure changes (a reading arrived): the data card keeps its size unless the plan says it is too tall
      const d0 = planLayout(vp as never, [{ id: 'teach', slot: 'words', h: 0 }, { id: 'ladder', slot: 'data', h: D }], 'words'), d1 = planLayout(vp as never, [{ id: 'teach', slot: 'words', h: W }, { id: 'ladder', slot: 'data', h: D }], 'words');
      const c = d0.cards.find((x) => x.slot === 'data')!.rect, e = d1.cards.find((x) => x.slot === 'data')!.rect;
      pairs++;
      if ((c.w !== e.w || c.h !== e.h) && !d1.overflow.includes('ladder')) silent.push(`${name}: data ${D}, words ${W}: ${c.w}x${c.h} then ${e.w}x${e.h}`);
    }
  }
  assert.ok(pairs > 1000, `pairs walked: ${pairs}`);
  assert.deepEqual(silent.slice(0, 10), [], `${silent.length} plans resize a card without saying it is too tall`);
});

test('every beat of the twelve core talks lives its card\'s whole life with the box standing: readings tick, a compare button swaps the words, a slider drags, a font swaps, the screen does not change', async () => {
  const beats = await coreBeats();
  let lives = 0;
  for (const b of beats) {
    const sl = b.view.slide;
    if (!sl || !b.view.words || GROWS_BY_DESIGN.has(b.view.words)) continue;
    const base = 300 + (b.stop * 7) % 120, key = `${b.deck}:${sl.id}|390|${b.beat}`;
    const compare = sl.controls?.compare?.opts.length ?? 0, slider = sl.controls?.whatIf ? sliderStops(sl.controls.whatIf).length : 0, reads = sl.tiles ? 40 : 4;
    // what the beat's own slide can do to its card, as the heights the card measures: the words a compare button brings are shorter or longer, a slider reading is a character or two wider
    const live: BoxEvent[] = [
      ...Array.from({ length: reads }, (_, i) => m(i % 2 ? base - 26 : base, { key })),
      ...Array.from({ length: compare }, (_, i) => m(base - 20 * (i + 1), { key })), m(base, { key }),
      ...Array.from({ length: slider * 6 }, (_, i) => m(base - (i % 3) * 8, { key })), m(base, { key }),
      m(base + 14, { key }),   // a taller measure than the box (a late font): never grows the box
      m(base, { key }),
    ];
    const r = play([m(base - 40, { fresh: true, shown: false, key }), m(base, { shown: false, key }), { t: 'show', key }, ...live]);
    const after = r.drawnAfter.slice(3);
    lives++;
    assert.ok(after.every((h) => h === base), `${b.where}: drawn heights after landing: ${[...new Set(after)]}`);
    assert.ok(r.grew.every((px) => px === 14), `${b.where}: grew ${r.grew}`);
  }
  assert.ok(lives > 200, `beat lives walked: ${lives}`);
});
