// (scope-fills-card: copy of the harness in card-layer-mounts.test.ts.) The card layer is rendered, for real, on every stop and beat of every built-in talk at three screen sizes, and nothing may throw.
// (24 Nov 2026: a push read `settleLeft` above its declaration in CardLayer; every render threw a ReferenceError and no slide showed a card. The tests then only read the source text, so none of them ran it.)
// No browser: Vite's own transform loads the components into node and react-dom/server renders them. Two things stand in for the page, and only these two:
//   - a store read on the server normally returns the store's first state (no talk open), so the snapshot asked for is the live one;
//   - cards enter the stack in a layout effect, which a server render does not run, so `useStack` hands the wanted card over on the first render.
// What this covers: every line a render runs in CardLayer, CardFrame and each card (title, case, teaching, ladder, tiles, check, table, visual, instrument). What it does not: effects, measuring and motion.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';

const SIZES = [{ name: 'mac', w: 1440, h: 900 }, { name: 'iphone', w: 390, h: 844 }, { name: 'iphone on its side', w: 844, h: 390 }, { name: 'ipad', w: 1180, h: 820 }];

const stackNow: Plugin = {
  name: 'stack-now', enforce: 'pre',
  load(id) {
    if (!id.split('?')[0].endsWith('/src/ui/cards/useStack.ts')) return undefined;
    return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
  },
};

test('a slide whose instrument is the scope draws its card as the picture alone: no title row, no HVPG tile, no zoom button, on every slide that has one and every size', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const { CardLayer } = await server.ssrLoadModule('/src/ui/cards/CardLayer.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { stopsOf, first, next, isLast } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const ids: string[] = [...reg.builtinDecks().map((d: { id: string }) => d.id), ...reg.lazyDecks().map((d: { id: string }) => d.id)];
    let scopeCards = 0, headed = 0, notScope = 0;
    const bad: string[] = [];
    for (const id of ids) {
      const deck = await reg.loadBuiltin(id);
      const stops = stopsOf(deck);
      for (const size of SIZES) {
        useUi.getState().setViewport({ w: size.w, h: size.h, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
        useUi.getState().setStops(stops);
        for (let pos = first(), guard = 0; guard < 2000; pos = next(stops, pos), guard++) {
          useUi.setState({ pos });
          const stop = stops[pos.stop] as { kind?: string; slide?: { tool?: { kind?: string } } };
          const html = renderToString(createElement(CardLayer, { deck }));
          const hasHead = /class="[^"]*\bpz-dh\b/.test(html);
          if (stop.kind === 'slide' && stop.slide?.tool?.kind === 'scope' && html.includes('data-card="ladder"')) { scopeCards++; if (hasHead) { headed++; if (bad.length < 8) bad.push(`${id} stop ${pos.stop} (${size.name})`); } }
          else if (html.includes('data-card="ladder"') && hasHead) notScope++;
          if (isLast(stops, pos)) break;
        }
      }
    }
    assert.ok(scopeCards >= 8, `scope slides were rendered (${scopeCards})`);
    assert.deepEqual(bad, [], 'a scope slide drew the title row of the readings card');
    assert.ok(notScope > 50, `every other instrument card still draws its header (${notScope})`);
    assert.equal(headed, 0);
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
});

import { readFileSync } from 'node:fs';
import { scopeSide } from '../src/ui/layout/card-size.ts';

test('the scope picture is one size for a screen, known at the first render: a function of the screen alone, inside the card, never measured off the card', () => {
  const screens: [number, number][] = [[390, 844], [430, 932], [375, 667], [820, 1180], [1180, 820], [1440, 900], [844, 390]];
  for (const [w, h] of screens) {
    const a = scopeSide(w, h), b = scopeSide(w, h);
    assert.equal(a, b, `${w}x${h}`);
    assert.ok(a >= 110 && a <= w - 48 + 1, `${w}x${h}: ${a} fits inside a card of the screen's width`);
  }
  assert.equal(scopeSide(390, 844), 253);
  const body = readFileSync(new URL('../src/ui/talk/ToolCardBody.tsx', import.meta.url), 'utf8');
  assert.match(body, /kind === 'scope' \? slidePlot\(w, vh, true\)/, 'the scope is sized from the screen (cards/picture-size.ts slidePlot, which is scopeSide)');
  assert.doesNotMatch(body, /cardW/, 'no size is read off the card after it landed (it grew the card under its height lock and cut the disc off)');
  const pane = readFileSync(new URL('../src/ui/tests/endo/EndoPane.tsx', import.meta.url), 'utf8');
  const fill = pane.slice(pane.indexOf('if (fill) {'), pane.indexOf('return (\n    <div className={host.view} data-pane="endoscopy">'));
  for (const part of ['endo-fhead', 'endo-stage', 'endo-ffoot']) assert.ok(fill.includes(part), `${part} stands on every scope slide`);
  assert.match(fill, /opt\.readings\s*\?[\s\S]*endo-fill-read[\s\S]*:\s*<span className="endo-pos"/, 'a readings slide and any other fill the same foot row');
});
