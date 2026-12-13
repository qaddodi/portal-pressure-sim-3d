// The next slide's cards are built out of sight while the current one is read (CardLayer, next-cards.ts, stack.ts `prepare`, React <Activity mode="hidden">), so a press of Next only shows them.
// What stands here, with no browser:
//   1. the stack: a hidden card is added, replaced and dropped by `prepare`, never touched by `reconcile` until its slide comes, and then it is the card that comes in (same key, same place);
//   2. the prediction: on every stop and beat of every talk the cards `aheadOf` names are exactly the cards the layer asks for when Next lands (the layer's view is `viewOf`, the same lines);
//   3. the frame: a hidden card carries none of the names (`dk-pos`, `dk-card`, `data-card`, `data-phase`) the page's measures, zoom, swipe, landing and audits look for, and a card on screen still carries all of them;
//   4. the card layer, rendered for real at every stop, still draws every card with them inside an Activity.
// (The client side, that the hidden card's DOM is the one that comes in and its effects run at that moment, was run in a DOM with the real layer on 13 Dec: HANDOFF.md.)
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { prepare, reconcile, drop, type Entry } from '../src/ui/cards/stack.ts';

const key = (e: Entry[]) => e.map((x) => `${x.key}:${x.phase}`).join(' ');

test('stack: a hidden card is added once, replaced when the next slide changes, and dropped when none is wanted', () => {
  const none: Entry[] = [];
  const a = prepare(none, { key: 'k2', id: 'teach' });
  assert.equal(key(a), 'k2:pre');
  assert.equal(prepare(a, { key: 'k2', id: 'teach' }), a, 'the same card asked again changes nothing (same array: no render)');
  assert.equal(key(prepare(a, { key: 'k3', id: 'teach' })), 'k3:pre', 'a different next slide replaces it');
  assert.equal(key(prepare(a, null)), '', 'none wanted: it goes');
  assert.equal(prepare(none, null), none, 'nothing there, nothing asked: the same array');
  const cur = reconcile([], { key: 'k1', id: 'teach' });
  assert.equal(key(prepare(cur, { key: 'k1', id: 'teach' })), 'k1:in', 'a card already on screen is never built a second time');
  const leaving = reconcile(cur, { key: 'k2', id: 'teach' });
  assert.equal(key(prepare(leaving, { key: 'k1', id: 'teach' })), 'k1:out k2:in', 'nor one that is leaving');
  assert.equal(key(prepare(cur, { key: 'k2', id: 'teach' })), 'k1:in k2:pre', 'it stands beside the card on screen');
});

test('stack: Next takes the hidden card in as the same entry; a jump elsewhere leaves it hidden until it is dropped', () => {
  const cur = prepare(reconcile([], { key: 'k1', id: 'teach' }), { key: 'k2', id: 'teach' });
  const next = reconcile(cur, { key: 'k2', id: 'teach' });
  assert.equal(key(next), 'k1:out k2:in', 'the old card leaves, the hidden one is the card that comes in, in the place it stood');
  assert.equal(next.filter((e) => e.key === 'k2').length, 1, 'there is no second copy');
  assert.equal(key(prepare(next, null)), 'k1:out k2:in', 'dropping the hidden card never touches a card on screen');
  assert.equal(key(drop(next, 'k1')), 'k2:in');
  const jumped = reconcile(cur, { key: 'k9', id: 'teach' });
  assert.equal(key(jumped), 'k1:out k2:pre k9:in', 'a card for some other slide comes in; the hidden one waits');
  assert.equal(key(prepare(jumped, null)), 'k1:out k9:in', 'and is dropped when the layer no longer builds it');
  assert.equal(key(drop(jumped, 'k2')), 'k1:out k2:pre k9:in', 'a hidden card is not a leaving card: the leave never drops it');
  assert.equal(key(reconcile(prepare(reconcile([], { key: 'k1', id: 'teach' }), { key: 'k2', id: 'teach' }), null)), 'k1:out k2:pre', 'a layer with no card wanted leaves a hidden one alone');
});

const SIZES = [{ name: 'mac', w: 1440, h: 900 }, { name: 'iphone', w: 390, h: 844 }];

test('on every stop of every talk the cards built ahead are the cards the layer asks for when Next lands', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const next = await server.ssrLoadModule('/src/ui/cards/next-cards.ts');
    const { stopsOf, first, next: step, apply, samePos, isLast } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const { dataKeys } = await server.ssrLoadModule('/src/ui/cards/keep.ts');
    const { wordsCardKey, cardKey } = await server.ssrLoadModule('/src/ui/cards/card-key.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const ids: string[] = [...reg.builtinDecks().map((d: { id: string }) => d.id), ...reg.lazyDecks().map((d: { id: string }) => d.id)];
    assert.ok(ids.length >= 40, `the talks are registered (${ids.length})`);
    let asked = 0, words = 0, data = 0, none = 0;
    const wrong: string[] = [];
    for (const id of ids) {
      const deck = await reg.loadBuiltin(id);
      const stops = stopsOf(deck), dataAt = dataKeys(deck, stops);
      for (const size of SIZES) {
        const sideways = size.w > size.h;
        for (let pos = first(), guard = 0; guard < 2000; pos = step(stops, pos), guard++) {
          const where = `${id} stop ${pos.stop} beat ${pos.beat} (${size.name})`;
          const ahead = next.aheadOf({ deck, stops, pos, dataAt, sideways, pressed: null, rekeys: {} });
          const to = apply(stops, pos, 'next');
          if (samePos(to, pos)) { if (ahead) wrong.push(`${where}: cards are built ahead of the end`); break; }
          // (what the layer shows when Next lands: its own view, procedure closed for a slide whose graph waits for it)
          const here = dataAt[to.stop] ?? null;
          const view = next.viewOf(stops, to, here, sideways, next.gatedAt(deck.id, stops, to, here));
          asked++;
          const wantWords = view.words === 'teach' && view.slide ? wordsCardKey(deck.id, 'teach', view.slide.id) : null;
          const wantData = view.data ? cardKey(deck.id, here?.key ?? 'ladder') : null;
          if (!wantWords && !wantData) { none++; if (ahead) wrong.push(`${where}: cards built for a slide that shows none that can be`); }
          else if (!ahead) wrong.push(`${where}: nothing built ahead, the layer asks for ${wantWords ?? ''} ${wantData ?? ''}`);
          else {
            if ((ahead.words?.key ?? null) !== wantWords) wrong.push(`${where}: words ${ahead.words?.key} against ${wantWords}`);
            if ((ahead.data?.key ?? null) !== wantData) wrong.push(`${where}: data ${ahead.data?.key} against ${wantData}`);
            if (ahead.words) { words++; assert.equal(ahead.words.id, view.words, `${where}: the words card kind`); }
            if (ahead.data) { data++; assert.equal(ahead.data.id, view.data, `${where}: the data card kind`); }
            assert.ok(ahead.pos.stop === to.stop && ahead.pos.beat === to.beat, `${where}: the position the cards are for`);
          }
          // (a rekeyed card, one the layer replaced by a fresh one at its final size, is asked for under its new key)
          if (ahead?.words) assert.equal(next.aheadOf({ deck, stops, pos, dataAt, sideways, pressed: null, rekeys: { [ahead.words.key]: 1 } }).words.key, `${ahead.words.key}~1`, `${where}: rekey`);
          if (isLast(stops, pos)) break;
        }
      }
    }
    assert.deepEqual(wrong.slice(0, 12), [], `a card built ahead is not the card the layer asks for (${wrong.length})`);
    assert.ok(asked > 1200 && words > 800 && data > 800 && none > 300, `every kind of arrival was walked (${asked} arrivals, ${words} words, ${data} data, ${none} with none)`);
  } finally { await server.close(); }
});

test('a card built out of sight has none of the names the page looks for; a card on screen has all of them', { timeout: 60_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { CardFrame } = await server.ssrLoadModule('/src/ui/cards/CardFrame.tsx');
    const html = (phase: 'pre' | 'in' | 'out', id: 'teach' | 'ladder') => renderToString(createElement(CardFrame, {
      entry: { key: 'k', id, phase }, rect: { x: 0, y: 0, w: 300, h: 200 }, onHeight() {}, onGone() {}, data: id === 'ladder', children: createElement('p', null, 'words'),
    }));
    for (const id of ['teach', 'ladder'] as const) {
      const pre = html('pre', id);
      assert.match(pre, /words/, `the hidden ${id} card is built, words and all`);
      assert.match(pre, /class="dk-pre"/, 'its carrier has a name of its own');
      for (const name of ['dk-pos', 'dk-card', 'dk-plate', 'data-card=', 'data-phase=']) assert.ok(!pre.includes(name), `the hidden ${id} card has no ${name}`);
      for (const phase of ['in', 'out'] as const) {
        const on = html(phase, id);
        for (const name of ['class="dk-pos"', 'dk-card', 'class="dk-plate"', `data-card="${id}"`, 'data-phase=']) assert.ok(on.includes(name), `the ${phase} ${id} card has ${name}`);
        assert.ok(!on.includes('dk-pre'), `the ${phase} ${id} card is not marked as hidden`);
      }
    }
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
});
