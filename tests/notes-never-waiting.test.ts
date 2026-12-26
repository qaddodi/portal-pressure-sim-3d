// The printed notes never print a chart that is "working this out" (critic round 5, 14 Dec 2026: "the notes must wait for a chart"). With no baked numbers for a talk (a new engine pin whose
// bake has not landed), a card draws that one quiet line and nothing else; the notes wait for the whole file (loadBakedDeckWhole) and, with none to come, leave the picture off the paper.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('with no baked numbers no printed picture carries the "working this out" words', { timeout: 300_000 }, async () => {
  process.env.PPS_NO_BAKED = '1';
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { WAIT_WORDS } = await server.ssrLoadModule('/src/ui/charts/fit.ts');
    const d = await reg.loadBuiltin('ascites');
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    assert.ok([...charts.values()].flat().length > 4, `${[...charts.values()].flat().length} printed pictures read`);
    const bad = [...charts].flatMap(([id, a]) => a.filter((s) => s.includes(WAIT_WORDS)).map(() => id));
    assert.deepEqual(bad, [], `slides that print the waiting words: ${bad.join(', ')}`);
  } finally { delete process.env.PPS_NO_BAKED; await server.close(); }
});
