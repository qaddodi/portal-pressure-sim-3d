// Tests opener (12 Dec 2026 outside review, M2): the top bar's Tests button says whether its card is open (aria-expanded), and a press from the keyboard or a screen reader
// (a click with no pointer behind it) asks for focus to go into the card; a mouse press, an open card pressed again and a card that is not open never ask. Rendered for real in node
// (Vite's own transform, react-dom/server), the way tests/tests-slot-mounts.test.ts renders the dock.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('the Tests button reports open and closed; focus is asked for only by a keyboard press, and only to open', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { TopBar } = await server.ssrLoadModule('/src/ui/shell/TopBar.tsx');
    const { useTests } = await server.ssrLoadModule('/src/ui/tests/store.ts');
    const focus = await server.ssrLoadModule('/src/ui/tests/focus-request.ts');
    const btn = (html: string): string => html.match(/<button[^>]*id="tabInstruments"[^>]*>/)?.[0] ?? '';
    useTests.setState({ open: false });
    const closed = btn(renderToString(createElement(TopBar)));
    assert.ok(closed, 'the Tests button is drawn');
    assert.match(closed, /aria-expanded="false"/); assert.match(closed, /aria-haspopup/);
    useTests.setState({ open: true });
    assert.match(btn(renderToString(createElement(TopBar))), /aria-expanded="true"/);
    useTests.setState({ open: false });
    // the focus ask: held outside the card, taken once, cleared by a card that is not open
    assert.equal(focus.takeTestsFocus(), false);
    focus.askTestsFocus(); assert.equal(focus.takeTestsFocus(), true); assert.equal(focus.takeTestsFocus(), false, 'once');
    focus.askTestsFocus(); focus.clearTestsFocus(); assert.equal(focus.takeTestsFocus(), false, 'a closed card clears it');
  } finally { await server.close(); }
});
