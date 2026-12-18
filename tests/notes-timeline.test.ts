// A slide that runs over time prints two figures in the notes, its beginning and its end (owner, 14 Dec 2026: "Timeline slides should get two figures beginning and end and should look nice").
// The pure parts over every talk: which slides are timelines, the two rests each prints, the words under them (in the notes' textbook voice) and the span words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';
import { isTimeline, restsOf, restWords, spanWords, stepWords, walkOrder, RESTS } from '../src/ui/deck/figures/timeline.ts';
import { LABEL_MAX, figKey } from '../src/ui/deck/figures/group.ts';
import { figureAsks, showsFigure } from '../src/ui/deck/figures/blocks.ts';
import { blocksOf } from '../src/ui/deck/notes-model.ts';
import { NOT_TEXTBOOK } from '../src/decks/say/textbook.ts';
import { NOT_PLAIN } from '../src/decks/say/plain.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));

test('a span of days is said as a person says it', () => {
  const said: [number, string][] = [[8, '8 days'], [14, '2 weeks'], [28, '4 weeks'], [30, '1 month'], [56, '8 weeks'], [60, '2 months'], [90, '3 months'], [150, '5 months'],
    [180, '6 months'], [300, '10 months'], [365, '1 year'], [730, '2 years'], [1460, '4 years']];
  for (const [d, w] of said) assert.equal(spanWords(d), w, `${d} days`);
});

test('every slide that plays days prints two figures, its start and its end, each with words of its own', async () => {
  let timelines = 0;
  for (const d of await all()) {
    for (const s of d.slides) {
      const rests = restsOf(s);
      if (!isTimeline(s)) { assert.deepEqual(rests, [], `${d.id}/${s.id}: no days, no pair`); continue; }
      timelines++;
      assert.deepEqual(rests.map((r) => r.rest), [...RESTS], `${d.id}/${s.id}: start, then end`);
      const [a, b] = rests.map((r) => r.words);
      assert.ok(a && b, `${d.id}/${s.id}: both rests have words`);
      assert.notEqual(a, b, `${d.id}/${s.id}: the two ends are not said the same`);
      assert.equal(restWords(s, 'end'), b);
    }
  }
  assert.ok(timelines >= 40, `${timelines} timeline slides over ${IDS.length} talks`);
});

test('the words under a timeline are the textbook\'s: no card, tile, slide, model or simulation', async () => {
  const bad: string[] = [];
  for (const d of await all()) {
    for (const s of d.slides) {
      for (const r of restsOf(s)) {
        const hit = [...NOT_TEXTBOOK, NOT_PLAIN].map((re) => re.exec(r.words)?.[0]).find(Boolean);
        if (hit) bad.push(`${d.id}/${s.id} ${r.rest}: "${hit}" in ${r.words}`);
        if (/^\s|\s$|\s\s/.test(r.words)) bad.push(`${d.id}/${s.id} ${r.rest}: spacing in "${r.words}"`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('a slide cut into several cards keeps its days on one of them, so its block still prints one pair', async () => {
  for (const d of await all()) {
    const lapses = new Map<string, number>();
    for (const s of d.slides) if (isTimeline(s)) lapses.set(s.id.replace(/-\d+$/, ''), (lapses.get(s.id.replace(/-\d+$/, '')) ?? 0) + 1);
    for (const [id, n] of lapses) assert.ok(n <= 2, `${d.id}/${id}: ${n} cards play days`);
  }
});

test('every label fits a panel\'s caption', async () => {
  for (const d of await all()) for (const s of d.slides) for (const r of restsOf(s)) assert.ok(r.words.length <= LABEL_MAX, `${d.id}/${s.id}: "${r.words}" is ${r.words.length} characters`);
});

test('a talk asks for the group of every timeline block, day 0 then the days done, under group keys, and nothing of the timeline for any other block', async () => {
  let pairs = 0, combined = 0;
  const restOf = (a: { at: { k: string; rest?: string } }): string | undefined => (a.at.k === 'rest' ? a.at.rest : undefined);
  for (const d of await all()) {
    const asks = figureAsks(d), byBlock = new Map<string, typeof asks>();
    for (const a of asks) byBlock.set(a.of, [...(byBlock.get(a.of) ?? []), a]);
    assert.equal(new Set(asks.map((a) => a.block)).size, asks.length, `${d.id}: a key for each figure`);
    for (const b of blocksOf(d)) {
      const id = b.parts[0]!.id, mine = byBlock.get(id) ?? [], days = b.parts.find(isTimeline);
      if (!days || !showsFigure(b.parts.at(-1)!)) { assert.ok(mine.every((a) => restOf(a) === undefined), `${d.id}/${id}: no days, no rest`); continue; }
      pairs++;
      assert.deepEqual(mine.map((a) => a.block), mine.map((_, k) => figKey(id, k + 1)), `${d.id}/${id}: keys in print order`);
      assert.equal(restOf(mine[0]!), 'start', `${d.id}/${id}: day 0 first`);
      // (its own start words, or, where an earlier timeline of the talk printed the same pair, the step's own name: stepWords)
      assert.ok([restsOf(days)[0]!.words, ...stepWords(days, d.slides.filter(isTimeline))].includes(mine[0]!.label ?? ''), `${d.id}/${id}: "${mine[0]!.label}"`);
      if (mine.some((a) => a.button)) {
        combined++;
        assert.ok(mine.slice(1).every((a) => a.button && restOf(a) === undefined), `${d.id}/${id}: then the buttons`);
      } else {
        assert.deepEqual(mine.map((a) => restOf(a) ?? a.at.k), ['start', 'end'], `${d.id}/${id}: its days at their start, then their end`);
        assert.equal(mine[1]!.label, restsOf(days)[1]!.words);
        assert.equal(mine[0]!.slide, days.id, 'day 0 is drawn on the card that plays the days');
        assert.equal(mine[1]!.slide, b.parts.at(-1)!.id, 'the days done are the block\'s last card');
      }
    }
  }
  assert.ok(combined >= 4, `${combined} timelines that also have buttons`);
  assert.ok(pairs >= 40, `${pairs} timeline blocks`);
});

test('the snapshot plan has both rests of every timeline slide to take: the days done, and day 0 as the capture takes it', async () => {
  const { planFast, lapseStartOf } = await import('../src/ui/debug/audit/capture-fast-plan.ts');
  const { stopsOf } = await import('../src/ui/deck/presenter-machine.ts');
  for (const d of await all()) {
    for (const a of figureAsks(d).filter((x) => x.at.k === 'rest' && x.at.rest === 'start')) {
      const stops = stopsOf(d), at = stops.findIndex((s) => s.kind === 'slide' && s.slide.id === a.slide);
      const items = planFast([{ id: d.id, title: d.title, stops: stops.map((s) => (s.kind === 'slide' ? { kind: 'slide' as const, slideId: s.slide.id, title: s.slide.title, beats: s.beats, ...(s.slide.lapse?.plays ? { lapse: true } : {}) } : { kind: s.kind, title: s.kind, beats: 1 })) }], new Set([`${d.id}:${at}`]), () => 'x');
      const end = items.filter((i) => i.slideId === a.slide).at(-1)!;
      assert.equal(end.lapse, 'end', `${d.id}/${a.slide}: its picture is of the days done`);
      const start = lapseStartOf(end);
      assert.ok(start && start.lapse === 'start' && start.id !== end.id, `${d.id}/${a.slide}: day 0 is its own picture`);
    }
  }
});

test('the walk draws a timeline\'s day 0 after the days done of its slide, and every ask once', async () => {
  for (const d of await all()) {
    const asks = figureAsks(d), order = walkOrder(asks);
    assert.deepEqual([...order].sort((a, b) => a - b), asks.map((_, i) => i), `${d.id}: every ask once`);
    asks.forEach((a, i) => {
      if (a.at.k !== 'rest' || a.at.rest !== 'start') return;
      for (let k = 0; k < asks.length; k++) if (asks[k]!.of === a.of && k !== i) assert.ok(order.indexOf(k) < order.indexOf(i), `${d.id}/${a.of}: day 0 after ${asks[k]!.block}`);
    });
  }
});

test('the walk draws a slide\'s own compare button before the pressed ones (Carvedilol 3: drawn after a press the panel read 12 under "11")', async () => {
  let groups = 0;
  for (const d of await all()) {
    const asks = figureAsks(d), order = walkOrder(asks);
    asks.forEach((a, i) => {
      if (!a.button?.own) return;
      groups++;
      for (let k = 0; k < asks.length; k++) if (asks[k]!.of === a.of && k !== i && asks[k]!.button && !asks[k]!.button!.own && asks[k]!.at.k !== 'rest') assert.ok(order.indexOf(i) < order.indexOf(k), `${d.id}/${a.of}: own button first`);
    });
  }
  assert.ok(groups > 10, `${groups} button groups judged`);
});

// (15 Dec 2026, two-lesions Fig. 9: each step of the case runs three months, and every step's pair printed "a Day 0 · b 3 months later", the next step's the same as the last's. A talk never
//  prints one pair of panel words for two timelines: a later step's start says which step it is, in the slide's own words: its kicker, its title's first clause, its title.)
test('no talk prints the same pair of panel words for two timelines: a later step says which step it is', async () => {
  let pairs = 0;
  for (const d of await all()) {
    const by = new Map<string, string[]>();
    const asks = figureAsks(d), timed = new Set(asks.filter((x) => x.at.k === 'rest' && x.at.rest === 'start').map((x) => x.of));
    for (const a of asks.filter((x) => timed.has(x.of) && !x.button)) by.set(a.of, [...(by.get(a.of) ?? []), a.label ?? '']);
    const said = [...by.values()].filter((v) => v.length === 2).map((v) => v.join(' · '));
    assert.equal(new Set(said).size, said.length, `${d.id}: ${JSON.stringify(said)}`);
    for (const w of [...by.values()].flat()) assert.ok(w.length <= LABEL_MAX, `${d.id}: "${w}" fits a panel's label`);
    pairs += said.length;
  }
  assert.ok(pairs >= 20, `${pairs} pairs judged`);
  const two = (await loadBuiltin('two-lesions'))!, starts = figureAsks(two).filter((x) => x.at.k === 'rest' && x.at.rest === 'start').map((x) => x.label);
  assert.deepEqual(starts, ['Day 0', 'Add congestion', 'Open the vein', 'Take them out'], 'two-lesions: each step names itself');
});
