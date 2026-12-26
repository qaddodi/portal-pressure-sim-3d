import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { dataKeys, keepData } from '../src/ui/cards/keep.ts';
import { loadBuiltin } from '../src/decks/registry.ts';

// Mohammad, 20 Nov: in the Circulation deck the instrument card must persist from one slide to the next that shares it, and only the words card change.
test('the card a slide keeps is one card here: the same key on both slides', async () => {
  const deck = (await loadBuiltin('circulation'))!;
  const stops = stopsOf(deck);
  const keys = dataKeys(deck, stops);
  const at = (id: string) => stops.findIndex((s) => s.kind === 'slide' && s.slide.id === id);
  const key = (id: string) => keys[at(id)]?.key;
  assert.equal(key('series'), key('ladder'), 'series to ladder: the same profile instrument stays');
  assert.notEqual(key('inflow'), key('series'), 'the flows card is another instrument');
  // (Mohammad 20 Nov: a slide with no instrument of its own keeps the card on screen, once Circulation 5 after 4; since a9d9a7a1 that slide has its own "Across the lobule" card, so the keep left is 3 to 4)
  assert.equal(keys[at('ladder')]?.from, at('ladder'), 'the card shows the slide whose instrument it is (the ladder\'s, shared with the series slide before it)');
  assert.notEqual(key('lobule'), key('ladder'), 'the lobule slide brings its own card now');
  assert.notEqual(key('wall'), key('lobule'), 'a slide with an instrument of its own brings its own card');
  assert.equal(keys[at('flowres')]?.key, 'table:flowres', 'a summary panel brings its own card');
  const slides = stops.flatMap((s) => (s.kind === 'slide' ? [s.slide] : []));
  assert.equal(keepData(slides[1] as never, slides[2] as never), true);
});

test('a card shows the words it came in with: the slide a change has not yet reached the stack for never rewrites the card still standing', () => {
  const layer = readFileSync(new URL('../src/ui/cards/CardLayer.tsx', import.meta.url), 'utf8');
  assert.match(layer, /e\.phase === 'in' && \(e\.key === wordsKey \|\| e\.key === dataKey\)\) snaps\[e\.key\] = now/);
});

// Mohammad, 26 Dec: "Keep the data card without sliding it out of the way if it just needs to add data to itself and not change to a different data card".
test('a card that only adds to itself keeps its key: the flowsheet filling in and the SAAG plane gaining points, a question or case slide included; a different card still comes in', async () => {
  const keysOf = async (id: string) => {
    const deck = (await loadBuiltin(id))!, stops = stopsOf(deck), keys = dataKeys(deck, stops);
    return (slide: string) => keys[stops.findIndex((s) => s.kind === 'slide' && s.slide.id === slide)]?.key;
  };
  const bleed = await keysOf('variceal-bleed');
  assert.equal(bleed('minutes'), bleed('tear'), 'the flowsheet stays through the heart rate question');
  assert.equal(bleed('rebleed'), bleed('controlled'));
  assert.equal(bleed('failure'), bleed('controlled'));
  assert.equal(bleed('bridge'), bleed('controlled'), 'and through the balloon going in');
  assert.notEqual(bleed('tear'), bleed('before'), 'pressures and vital signs are two cards');
  assert.notEqual(bleed('oct'), bleed('minutes'), 'a criteria card is another card');
  const tap = await keysOf('first-tap');
  for (const id of ['cirrhosis', 'heart', 'veins', 'peritoneum', 'tb', 'infection', 'summary']) assert.equal(tap(id), tap('tap'), `the SAAG plane stays and gains ${id}`);
  const slide = (tool: object, extra: object = {}) => ({ tool, ...extra }) as never;
  const sheet = (course: string[], extra: object = {}) => slide({ kind: 'vitals', course }, extra);
  assert.equal(keepData(sheet(['a']), sheet(['b'], { preset: 'healthy' })), false, 'another course is another card');
  assert.equal(keepData(slide({ kind: 'saag', of: ['a', 'b'] }), slide({ kind: 'saag', of: ['b'] })), false, 'a point taken away is not filling in');
  assert.equal(keepData(slide({ kind: 'profile' }), slide({ kind: 'profile' }, { vignette: 'x', preset: 'healthy' })), false, 'another patient under a case card: a new card');
});

test('a question met over a card that only fills in leaves that card up as the slide before left it, except on a phone on its side', async () => {
  const { apply, samePos } = await import('../src/ui/deck/presenter-machine.ts');
  const { dataOn, viewOf } = await import('../src/ui/cards/next-cards.ts');
  const deck = (await loadBuiltin('variceal-bleed'))!, stops = stopsOf(deck), keys = dataKeys(deck, stops);
  const tear = stops.findIndex((s) => s.kind === 'slide' && s.slide.id === 'tear');
  let pos = { stop: tear, beat: 0 } as Parameters<typeof apply>[1];
  const to = apply(stops, pos, 'next');
  assert.ok(!samePos(to, pos));
  pos = to;
  const at = dataOn(stops, pos, keys)!, view = viewOf(stops, pos, at, false, false)!;
  assert.equal(view.words, 'case', 'the question comes first');
  assert.equal(view.data, 'ladder', 'the flowsheet is still up');
  assert.equal(at.from, tear, 'with the rupture as its newest column: the answer is not shown yet');
  assert.equal(viewOf(stops, pos, at, true, false)!.data, null);
  const after = apply(stops, pos, 'next');
  assert.equal(dataOn(stops, after, keys)!.from, after.stop, 'and it fills once the question is answered');
});
