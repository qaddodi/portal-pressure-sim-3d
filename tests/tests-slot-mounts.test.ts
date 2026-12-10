// The Tests dock is a chunk of its own (audit 10 Dec; ui/tests/tests-load.ts): the slot reads it in and renders it, for real, closed and with a pane open, and nothing throws.
// No browser: Vite's own transform loads the modules into node (its dynamic import is the chunk's import) and react-dom/server renders the slot.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('the slot renders nothing until the chunk is in, then the dock, closed and open', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { TestsSlot } = await server.ssrLoadModule('/src/ui/tests/TestsSlot.tsx');
    const { testsPart, loadTests } = await server.ssrLoadModule('/src/ui/tests/tests-load.ts');
    const { useTests } = await server.ssrLoadModule('/src/ui/tests/store.ts');
    assert.equal(testsPart.ready(), false, 'not read in at boot');
    assert.equal(renderToString(createElement(TestsSlot, { away: false })), '', 'nothing drawn before the chunk is in');
    assert.equal(await loadTests(), true, 'the chunk loads');
    const closed = renderToString(createElement(TestsSlot, { away: false }));
    assert.ok(closed.length > 0, 'the dock is mounted once in');
    useTests.getState().show('doppler');
    const open = renderToString(createElement(TestsSlot, { away: false }));
    assert.ok(open.length > closed.length, 'a pane open draws more');
    assert.ok(renderToString(createElement(TestsSlot, { away: true })).length > 0, 'in a talk it stays mounted (hidden by its own rule)');
  } finally { await server.close(); }
});
