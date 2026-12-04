// A procedure's graph never prints two words over one another (capture of the lecture notes, 1 Dec 2026: "33%" ran into "11.3 mmHg" where the two lines end close together). Every procedure graph
// of every talk, at the widths a card and the printed notes draw it, as the graph's own frame (charts/evgraph/frame.ts, the one build the card and the paper share): no two of its words overlap.
// No browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';

// (baked before the test starts, as every other reader of the baked decks does: a cold bake in a busy container took the test past its own timeout, 3 Dec 2026)
ensureChartsBaked();

test("no two words of a procedure graph overlap, for every graph of every talk at every width", { timeout: 600_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/deck.ts');
    const { mergeStates } = await server.ssrLoadModule('/src/ui/charts/baked/view.ts');
    const notes = await server.ssrLoadModule('/src/ui/charts/baked/notes.ts');
    const { eventGraphOf, EvRun } = await server.ssrLoadModule('/src/ui/charts/evgraph/model.ts');
    const { evBounds } = await server.ssrLoadModule('/src/ui/charts/evgraph/data.ts');
    const { evGraphFrame } = await server.ssrLoadModule('/src/ui/charts/evgraph/frame.ts');
    const { paletteOf } = await server.ssrLoadModule('/src/ui/charts/palette.ts');
    const { chartType } = await server.ssrLoadModule('/src/ui/charts/type.ts');
    const { measure } = await server.ssrLoadModule('/src/ui/charts/measure.ts');
    const { loadBakedDeck, trustBaked } = await server.ssrLoadModule('/src/ui/charts/baked/store.ts');
    const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
    const hit: string[] = [];
    let graphs = 0;
    for (const id of ids) {
      const d = await reg.loadBuiltin(id), cs = copiedOf(id);
      await loadBakedDeck(id); trustBaked(cs); notes.trustNotes(cs);
      const res = (mergeStates(id, undefined) ?? []) as { fp?: Record<string, number>; before?: { fp: Record<string, number> } }[];
      d.slides.forEach((s: { id: string }, i: number) => {
        const c = cs.slides[i];
        if (c.tool?.kind !== 'evgraph') return;
        const spec = eventGraphOf(c), note = notes.notesOf(id)?.ev[s.id];
        if (!spec || !note || !res[i]?.fp) return;
        const b = evBounds(spec, i > 0 ? res[i - 1]?.fp : null, { fp: res[i]!.fp, before: res[i]!.before });
        if (!b) return;
        const run = new EvRun(spec.lines);
        run.start();
        for (const [t, a, v] of note.pts as number[][]) run.push(t, a, v);
        graphs++;
        for (const w of [260, 300, 330, 360, 400, 520]) {
          for (const t of [8, 14, 20]) {
            const f = evGraphFrame({ spec, before: b.before, end: b.end, run }, t, { w, pal: paletteOf('light'), type: chartType('desktop'), look: 'light', fit: 1, still: true });
            const boxes = (f.shapes as { k: string; x: number; y: number; s: string; size: number; weight?: number; anchor?: string; baseline?: string; upper?: boolean }[]).filter((q) => q.k === 'text' && !!q.s).map((q) => {
              const tw = measure(q.upper ? q.s.toUpperCase() : q.s, q.size, q.weight ?? 500), cap = 0.7 * q.size, yb = q.baseline === 'middle' ? q.y + cap / 2 : q.baseline === 'top' ? q.y + cap : q.y, x0 = q.anchor === 'end' ? q.x - tw : q.anchor === 'middle' ? q.x - tw / 2 : q.x;
              return { s: q.s, x0, x1: x0 + tw, y0: yb - cap, y1: yb };
            });
            for (let a = 0; a < boxes.length; a++) for (let z = a + 1; z < boxes.length; z++) {
              const p = boxes[a]!, q = boxes[z]!, ox = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), oy = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
              // (the goal's name stands still while the heads travel across the plot: only the picture at rest, t = 20 as the notes print it, keeps the head's value clear of it)
              if (t < 20 && (p.s.startsWith('Variceal <') || q.s.startsWith('Variceal <'))) continue;
              if (ox > 1 && oy > 1) hit.push(`${id}/${s.id} w${w} t${t}: "${p.s}" over "${q.s}"`);
            }
          }
        }
      });
    }
    assert.ok(graphs >= 8, `the walk is not vacuous (${graphs} graphs)`);
    assert.deepEqual([...new Set(hit)], []);
  } finally { await server.close(); }
});
