// The treatment menu prints on the notes (14 Dec 2026, the red notes-charts test: "menu" slides printed no picture once the notes stopped printing "working this out").
// Its dots are worked out by the engine, which the notes do not have, so the bake keeps them with the deck's other chart numbers (baked/make.ts, `curves`) and the card reads them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';

test('a treatment menu slide prints its dots from the baked numbers, not the waiting line', { timeout: 300_000 }, async () => {
  ensureChartsBaked();
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { WAIT_WORDS } = await server.ssrLoadModule('/src/ui/charts/fit.ts');
    const d = await reg.loadBuiltin('choose-treatment');
    const pics: string[] = (await nc.deckCharts(d) as Map<string, string[]>).get('menu') ?? [];
    assert.equal(pics.length, 1, 'the menu slide prints one picture');
    assert.ok(!pics[0]!.includes(WAIT_WORDS), 'not the waiting line');
    assert.ok((pics[0]!.match(/<circle /g) ?? []).length >= 3, 'the treatments are drawn as dots');
  } finally { await server.close(); }
});
