// Mohammad, 11 Dec 2026 (outside review B3, pick A, then "1. All 69 rows, drafted words"): every row of choices on a slide card wears a short noun, centred over it.
// Pinned over EVERY compare row of EVERY talk, not the beta-blocker response row that was shown: a row with no noun fails, a noun with no row fails, and the card of each of them is
// rendered for real (react-dom/server through Vite, as tests/card-layer-mounts.test.ts) at a Mac and an iPhone 18 Pro Max size to see the noun stands in the row's group, before the buttons.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { CHOICE_NOUNS } from '../src/decks/overlay/choice-nouns.ts';
import type { Deck } from '../src/decks/schema.ts';

const decks: Deck[] = [];
for (const d of UI.decks) { const deck = await loadBuiltin(d.id); if (deck) decks.push(deck); }
const rows: { key: string; deck: Deck; slide: Deck['slides'][number] }[] = [];
for (const deck of decks) for (const slide of deck.slides) if (slide.controls?.compare) rows.push({ key: `${deck.id}/${slide.id}`, deck, slide });

// (a slide cut into parts keeps its row on the last part, `-2`; the table is keyed by the slide as the deck holds it, before the cut)
const base = (key: string): string => (key in CHOICE_NOUNS ? key : key.replace(/-\d+$/, ''));

test('every compare row of every talk has a noun, and every noun has a row', () => {
  assert.ok(rows.length >= 69, `${rows.length} rows of choices`);
  const missing = rows.filter((r) => !r.slide.controls!.compare!.noun).map((r) => r.key);
  assert.deepEqual(missing, [], 'a row of choices with no noun above it');
  assert.deepEqual(rows.filter((r) => r.slide.controls!.compare!.noun !== CHOICE_NOUNS[base(r.key)]).map((r) => r.key), [], 'the slide carries the overlay\'s noun');
  const have = new Set(rows.map((r) => base(r.key)));
  assert.deepEqual(Object.keys(CHOICE_NOUNS).filter((k) => !have.has(k)), [], 'a noun for a slide that has no row of choices (renamed or removed?)');
});

test('a noun is one to three plain words, never one of its own buttons, and the response rows say what they are', () => {
  for (const r of rows) {
    const noun = r.slide.controls!.compare!.noun!;
    assert.match(noun, /^[A-Z][A-Za-z-]*( [A-Za-z-]+){0,2}$/, `${r.key}: "${noun}" is one to three words, capitalised at the start, no stops or symbols`);
    for (const o of r.slide.controls!.compare!.opts) for (const w of [o.label, o.short ?? '']) assert.notEqual(noun.toLowerCase(), w.toLowerCase(), `${r.key}: the noun "${noun}" repeats its own button`);
    if (r.slide.controls!.compare!.name.startsWith('Change how well')) assert.equal(noun, 'Beta-blocker response', `${r.key}: the response row`);
  }
});

const SIZES = [{ name: 'mac', w: 1440, h: 900 }, { name: 'iphone 18 Pro Max', w: 440, h: 956 }];
const stackNow: Plugin = {
  name: 'stack-now', enforce: 'pre',
  load(id) {
    if (!id.split('?')[0].endsWith('/src/ui/cards/useStack.ts')) return undefined;
    return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
  },
};

test('the card of every compare row renders with its noun in the row\'s group, before the buttons, at a Mac and an iPhone size', { timeout: 180_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow], server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { CardLayer } = await server.ssrLoadModule('/src/ui/cards/CardLayer.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const { stopsOf } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const bad: string[] = [];
    let seen = 0;
    for (const r of rows) {
      const stops = stopsOf(r.deck), at = stops.findIndex((s: { kind: string; slide?: { id: string } }) => s.kind === 'slide' && s.slide?.id === r.slide.id);
      assert.ok(at >= 0, `${r.key} is a stop`);
      for (const size of SIZES) {
        useUi.getState().setViewport({ w: size.w, h: size.h, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
        useUi.getState().setStops(stops);
        let ok = false;
        for (let beat = 0; beat < stops[at].beats; beat++) {
          useUi.setState({ pos: { stop: at, beat } });
          const html = renderToString(createElement(CardLayer, { deck: r.deck }));
          const m = html.match(/<div class="pz-abg"><p class="pz-ab-k"[^>]*>([^<]*)<\/p><div[^>]*class="pz-ab"/);
          if (m) { ok = m[1] === CHOICE_NOUNS[base(r.key)]; seen++; if (ok) break; }
        }
        if (!ok) bad.push(`${r.key} (${size.name})`);
      }
    }
    assert.deepEqual(bad.slice(0, 12), [], `a card whose row has no noun in front of it (${bad.length} of ${rows.length * SIZES.length})`);
    assert.ok(seen >= rows.length * SIZES.length, `every row was rendered (${seen})`);
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
});
