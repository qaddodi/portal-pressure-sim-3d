// The Ascites pane is rendered, for real, and may not throw (10 Dec 2026: a push read `tab` above its useState in AbdomenPane; the pane showed "This pane stopped" and no test had rendered it).
// No browser: Vite's own transform loads the pane into node and react-dom/server renders it, as tests/card-layer-mounts.test.ts does. Effects and measuring do not run.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('the Ascites pane renders with its head and both views, in every step, upright and on its side, without throwing', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { PaneHost } = await server.ssrLoadModule('/src/ui/tests/Cv.tsx');
    const { AbdomenPane } = await server.ssrLoadModule('/src/ui/tests/abdomen/AbdomenPane.tsx');
    // (a frame with an ascites patient in it: the pane shows "The model is not running yet." without one, which is no test of the head or the card)
    const eng = await server.ssrLoadModule('/src/engine/store.ts');
    eng.latest.frame = { metrics: { ascites: { volume: 3200, grade: 2, iap: 14, ratePerDay: 240, albumin: 1.4, totalProtein: 2.8, hepLymph: 3.2, splLymph: 1.6, lymphCap: 4, ascitesLoss: 0 } }, P: new Float32Array(64).fill(8) };
    for (const props of [{}, { noteAside: true }, { tight: true }, { side: true, sideBelly: 120 }, { fill: true }] as Record<string, unknown>[]) {
      const html = renderToString(createElement(PaneHost.Provider, { value: 'dock' }, createElement(AbdomenPane, props))); if (process.env.DUMP) console.log(html.slice(0, 1500));
      assert.match(html, /data-part="head"/, `${JSON.stringify(props)}: the head`);
      assert.match(html, /Abdomen/); assert.match(html, /Fluid balance/);
      assert.match(html, /data-part="fluid"/, `${JSON.stringify(props)}: the Fluid balance view stands in the pane`);
      assert.doesNotMatch(html, /not running yet/, 'the pane has its frame');
      assert.match(html, /data-view="belly"/, 'it opens on the Abdomen view');
    }
    // the Fluid balance view, as a tap on the head opens it (the pane's `view`, as the head's state starts): the pane shows the card, on, with the Abdomen view's parts fading
    for (const props of [{ view: 'fluid' }, { view: 'fluid', noteAside: true }, { view: 'fluid', side: true, sideBelly: 120 }] as Record<string, unknown>[]) {
      const html = renderToString(createElement(PaneHost.Provider, { value: 'dock' }, createElement(AbdomenPane, props)));
      assert.match(html, /data-view="fluid"/, `${JSON.stringify(props)}: on the Fluid balance view`);
      assert.match(html, /data-part="fluid" data-on=""/, 'the card is on');
      assert.match(html, /class="pz-fluid"/, 'the card is drawn');
    }
  } finally { await server.close(); }
});
