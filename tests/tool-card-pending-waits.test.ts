// Mac, slide 2 of a talk (1 Dec): an instrument card stood as a 750 x 52 px header row. A card is measured and locked with whatever it holds when it lands; the chart code (its own chunk) had not
// arrived, ToolCard drew nothing, and openCharts counted nothing to wait for, so the card landed as its header and grew (or stood clipped) when the chart came. The box now stands, marked, until the code is in.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { OPEN_CHARTS } from '../src/ui/cards/card-want.ts';

test('an instrument whose chart code has not arrived is a marked box that openCharts counts, for every kind of tool', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null } as never });
  try {
    const { ToolCard } = await server.ssrLoadModule('/src/ui/talk/ToolCard.tsx');
    assert.match(OPEN_CHARTS, /data-pending-tool/);
    for (const kind of ['evgraph', 'flowtime', 'curve', 'plane', 'doppler', 'path']) {
      const html = renderToString(createElement(ToolCard as never, { deck: { id: 'x', slides: [] }, slide: { id: 's', tool: { kind } } } as never));
      assert.match(html, /data-pending-tool/, `${kind}: the box stands, marked`);
      assert.match(html, /class="pz-tool"/, `${kind}: in the original's own box`);
    }
    const none = renderToString(createElement(ToolCard as never, { deck: { id: 'x', slides: [] }, slide: { id: 's' } } as never));
    assert.equal(none, '', 'a slide with no instrument draws nothing, and waits for nothing');
  } finally { await server.close(); }
});
