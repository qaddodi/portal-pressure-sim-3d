// A procedure graph's slide (Gastric varices, TIPS; it was Tips-complete 13 until its graph printed both its tiles, 4 Dec, docs/approved/card-headers.md): once the procedure is done the tiles above the graph read the state the procedure leaves, the graph's own end, not the state the slide opened on.
// Same stand-ins as card-layer-mounts.test.ts: Vite loads the card into node, react-dom/server renders it, and a store read on the server returns the live state.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('the tiles of a procedure graph slide follow the procedure once it is done, and only then', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null } });
  try {
    await (await server.ssrLoadModule('/src/decks/registry.ts')).loadBuiltin('gastric-varices');
    const { useSlideTiles } = await server.ssrLoadModule('/src/ui/cards/TilesCard.tsx');
    const { setAfter, setProc, clearProc } = await server.ssrLoadModule('/src/ui/deck/procs-state.ts');
    const Probe = () => { const t = useSlideTiles('gastric-varices', 'tips'); return createElement('i', null, JSON.stringify(t ? t.tiles.map((x: { k: string; text: string }) => [x.k, x.text]) : null)); };
    const read = (): string => renderToString(createElement(Probe));
    clearProc(); setAfter('', null);
    const before = read();
    assert.notEqual(before, 'null', 'the slide has tiles');
    setAfter('gastric-varices/tips', { ppg: 10.2, gv: 1, liver: 32.4 });
    assert.equal(read(), before, 'the end state is worked out but the procedure has not finished: the tiles stand as they were');
    setProc({ key: 'gastric-varices/tips', phase: 'done' });
    const after = read();
    assert.notEqual(after, before, 'done: the tiles move to the state the graph ends on');
    assert.ok(/32/.test(after) && !/ppg/.test(after), `the liver tile reads the state the procedure leaves, and the PPG the graph prints is not a tile: ${after.slice(0, 200)}`);
    setProc({ key: 'gastric-varices/other', phase: 'done' });
    assert.equal(read(), before, 'another slide\'s procedure moves nothing here');
    clearProc(); setAfter('', null);
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
});
