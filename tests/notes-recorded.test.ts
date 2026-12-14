// The cards that draw the model's own recorded seconds print on the lecture notes (owner, 1 Dec 2026: "every card we can add"): every Doppler slide and every beat-by-beat slide of every talk
// prints its picture from the recording the build made of the slide's own state, in the app's light look, and printing never touches the live app's record, probe or stores. No browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';

test('every Doppler and beat-by-beat slide prints from its recording, and leaves the live app alone', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/deck.ts');
    const probe = await server.ssrLoadModule('/src/ui/tests/doppler/probe-state.ts');
    const fd = await server.ssrLoadModule('/src/ui/tests/feed.ts');
    const IDS: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
    const before = JSON.stringify([probe.useDopplerProbe.getState().probe, probe.useDopplerProbe.getState().gate, fd.feed.t.length]);
    const miss: string[] = [], bad: string[] = [];
    let dop = 0, beats = 0, ev = 0;
    for (const id of IDS) {
      const d = await reg.loadBuiltin(id), charts: Map<string, string[]> = await nc.deckCharts(d);
      const cs = copiedOf(id).slides as { tool?: { kind?: string; range?: string } }[];
      d.slides.forEach((s: { id: string }, i: number) => {
        const t = cs[i]!.tool, k = t?.kind === 'doppler' ? 'doppler' : t?.kind === 'trace' && t.range === 'beats' ? 'beats' : t?.kind === 'evgraph' ? 'evgraph' : '';
        if (!k) return;
        if (k === 'doppler') dop++; else if (k === 'beats') beats++; else ev++;
        // (a later part of a cut slide has no run of its own: the block prints its first part's)
        if (k === 'evgraph' && !(cs[i] as { procedure?: unknown }).procedure) return;
        const g = (charts.get(s.id) ?? [])[0];
        // (a Doppler that records no flow prints no box: its sentence stands in the slide's words, notes-charts.ts noFlowLines)
        if (!g && k === 'doppler' && nc.noFlowLines(id).has(s.id)) return;
        if (!g) { miss.push(`${id}/${s.id} (${k})`); return; }
        if (/Acquiring/.test(g)) bad.push(`${id}/${s.id}: caught before its record`);
        if (g.includes('rgba(0,0,0,1)') && /<rect[^>]*width="\d+"[^>]*rgba\(0,0,0,1\)/.test(g)) bad.push(`${id}/${s.id}: the bedside's black plate`);
        if (k === 'doppler' && !/cm\/s/.test(g)) bad.push(`${id}/${s.id}: no velocity scale`);
        if (k === 'evgraph' && !/<path /.test(g)) bad.push(`${id}/${s.id}: no line drawn`);
        if (k === 'beats' && !/WHVP/.test(g)) bad.push(`${id}/${s.id}: no wedged pressure`);
      });
    }
    assert.deepEqual(miss, [], 'a recorded card with no picture');
    assert.deepEqual(bad, []);
    // (beats 11 since aeafcdfa7, 3 Dec: the variceal-bleed covered stent title went to two lines, so that slide no longer cuts into a second part)
    // (procedure graphs 8 since 8f5457ed1, 11 Dec: the gastric-varices PARTO, CARTO and BATO slides became one)
    assert.ok(dop >= 36 && beats >= 11 && ev >= 8, `the walk is not vacuous (${dop} Doppler, ${beats} beat, ${ev} procedure graph slides)`);
    assert.equal(JSON.stringify([probe.useDopplerProbe.getState().probe, probe.useDopplerProbe.getState().gate, fd.feed.t.length]), before, 'printing changed the live probe, gate or record');
  } finally { await server.close(); }
});
