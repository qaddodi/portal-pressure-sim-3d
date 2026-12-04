// A slide's instrument card has no head (Mohammad, 28 Nov 2026: "Doppler instrument card in slides doesn't need a title tbh just it maximize the monitor area"; 4 Dec: "wtf is this data card
// with too much space above it AND control panel"). The head (the vessel row, the display, ⇅ and the window) is the Tests card's alone (docs/approved/doppler-card.md, instrument-layout.md);
// a slide's choices are on its back (card-edit.md). On 2 Dec the native select became the VesselMenu button and the slide rule that hid a head holding only a select stopped matching, so every
// Doppler slide (36 in 11 talks) drew a 44 px vessel row over its monitor. Node only: each pane is rendered for real by Vite's transform and react-dom/server, as a slide renders it, with and without
// the back's settings, and the Tests card still has its head.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('no head on any slide instrument card; the Tests card keeps its own', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null } as never });
  try {
    const { DopplerPane } = await server.ssrLoadModule('/src/ui/tests/doppler/DopplerPane.tsx');
    const base = { narrow: true, plot: 200, square: 200 };
    const r = (props: Record<string, unknown>) => renderToString(createElement(DopplerPane, { ...base, ...props }));
    const slides = { 'a slide': r({ slide: true }), 'a slide whose back set a choice': r({ slide: true, tune: { mode: 'velocity', invert: true, sweep: 6 }, onTune: () => {} }) };
    for (const [name, html] of Object.entries(slides)) {
      assert.ok(!/class="[^"]*\bdop-head\b/.test(html), `${name}: no head row`);
      assert.ok(!/dop-vessel|dop-vname|dop-modes|dop-inv|dop-sweep/.test(html), `${name}: no vessel name, display, invert or window on the face`);
      assert.match(html, /class="chart-box dark dop-box"/, `${name}: the monitor is there`);
    }
    const card = r({});
    assert.match(card, /class="dop-head"/, 'the Tests card keeps its head');
    assert.match(card, /dop-vessel/);
  } finally { await server.close(); }
});
