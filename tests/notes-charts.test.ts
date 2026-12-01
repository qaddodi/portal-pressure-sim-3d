// Each slide's own chart on the printed speaker notes (owner, 1 Dec 2026: "I love the charts and figures in notes. Do it."; docs/approved/notes-charts.md). The slide's data card is
// rendered to markup with its charts set to print (src/ui/deck/notes-charts.ts), as the notes page does when Print notes is pressed. Over every slide of every talk (owner, 1 Dec: "Why only core decks? Do all?"):
// every chart card prints its picture, a card that plays live prints none, a picture prints once in its block, no two pictures on a page share a clip name, and a profile's PPG
// on paper is the PPG the On screen panel prints. No browser: the same server render the card-layer tests use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';

/** The cards that draw a chart frame (the rest are words, tables or a Tests device, and print as words). */
const DRAWN = new Set(['path', 'profile', 'curve', 'course', 'trace', 'flows', 'fluid', 'plane', 'trial', 'stent', 'vitals', 'menu', 'saag', 'lobule', 'flowtime', 'shift',
  'forest', 'stiffness', 'lumen', 'visual:plane', 'visual:walls', 'visual:ladders', 'visual:allpatients']);

test('every chart card of every slide of every talk prints its own picture on the notes, once, from the card\'s own numbers', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const h = await server.ssrLoadModule('/src/ui/deck/handout.ts');
    const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/deck.ts');
    const { mergeStates } = await server.ssrLoadModule('/src/ui/charts/baked/view.ts');
    const IDS: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
    const kinds: Record<string, [number, number]> = {};
    const missing: string[] = [], live: string[] = [], twice: string[] = [], clash: string[] = [], ppg: string[] = [];
    let pictures = 0, live0 = 0, profiles = 0;
    const empty: string[] = [];
    for (const id of IDS) {
      const d = await reg.loadBuiltin(id);
      const charts: Map<string, string[]> = await nc.deckCharts(d);
      const cs = copiedOf(id).slides as { id: string; tool?: { kind?: string; range?: string; spans?: string[] }; visual?: string }[];
      const fps = ((mergeStates(id, undefined) ?? []) as ({ fp?: Record<string, number> } | undefined)[]).map((r) => r?.fp ?? {});
      d.slides.forEach((s: { id: string; visual?: string }, i: number) => {
        const c = cs[i]!, kind = s.visual && DRAWN.has(`visual:${s.visual}`) ? `visual:${s.visual}` : c.tool?.kind ?? '';
        const got = charts.get(s.id) ?? [];
        if (nc.playsLive(c.tool)) { live0++; if (got.length) live.push(`${id}/${s.id} (${kind})`); return; }
        // (a slide cut into parts prints as one block with its first part's card: the block's picture stands for the part's)
        const block = h.blocksOf(d).find((b: { parts: { id: string }[] }) => b.parts.some((p) => p.id === s.id))!;
        const blockHas = block.parts.some((p: { id: string }) => (charts.get(p.id) ?? []).length > 0);
        if (DRAWN.has(kind) && !blockHas) missing.push(`${id}/${s.id} (${kind})`);
        const k = kinds[kind || '(none)'] ??= [0, 0]; k[0]++; if (blockHas) k[1]++;
        pictures += got.length;
        // (a run caught at its start, as a Doppler's "Acquiring…" or a FibroScan's "–" kPa, 1 Dec: every Tests device is left off, one list, INSTRUMENT_TOOLS)
        if (got.some((g) => /Acquiring|>[–—-]<\/text>/.test(g))) empty.push(`${id}/${s.id} (${kind})`);
        // (only a card that prints the PPG bracket: tool.spans absent means HVPG and PPG; spans [] or without 'ppg' prints none, as gradients/where)
        const showsPpg = !c.tool?.spans || c.tool.spans.includes('ppg');
        if (kind === 'profile' && showsPpg && got.length && Number.isFinite(fps[i]?.ppg)) {
          profiles++;
          const want = fps[i]!.ppg!.toFixed(1);
          if (!got[0]!.includes(`>${want}</text>`)) ppg.push(`${id}/${s.id}: the On screen PPG is ${want}, the picture's is not`);
        }
      });
      // (drawn at rest: the profile's red block stands on the clotted portal vein, not caught at the start of its fade in)
      if (id === 'hvpg') assert.ok(((charts.get('ppg') ?? [''])[0]!.match(/<clipPath/g) ?? []).length >= 2, 'hvpg/ppg: the clot block is in the picture');
      const page: string = h.handoutHTML(d, fps, '', charts);
      for (const block of page.split('<section class="slide">').slice(1)) {
        const svgs = block.match(/<svg[\s\S]*?<\/svg>/g) ?? [];
        const keys = svgs.map((x) => x.replace(/pn\d+x/g, ''));
        if (new Set(keys).size !== keys.length) twice.push(`${id}: ${block.match(/<h2>([^<]*)/)?.[1]}`);
      }
      const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);
      const dup = ids.filter((x, k) => ids.indexOf(x) !== k);
      if (dup.length) clash.push(`${id}: ${[...new Set(dup)].slice(0, 3).join(', ')}`);
    }
    if (process.env.NOTES_CHARTS_COUNT) console.log(JSON.stringify({ decks: IDS.length, slides: Object.values(kinds).reduce((a, [n]) => a + n, 0), withPicture: Object.values(kinds).reduce((a, [, y]) => a + y, 0), kinds }));
    assert.deepEqual(empty, [], 'a picture caught before its run (an empty monitor: "Acquiring…", a "–" reading)');
    assert.deepEqual(missing, [], 'a chart card that printed no picture');
    assert.deepEqual(live, [], 'a card that plays live (a monitor, a procedure graph, the beat record) printed a still picture of its start');
    assert.deepEqual(twice, [], 'a picture printed twice in one block (a cut slide carries its first part\'s card)');
    assert.deepEqual(clash, [], 'two pictures on one page share a clip or gradient name');
    assert.deepEqual(ppg, [], 'the picture\'s numbers are the On screen panel\'s');
    assert.ok(IDS.length >= 40 && pictures >= 350 && profiles >= 30 && live0 >= 80, `the walk is not vacuous (${pictures} pictures, ${profiles} profiles, ${live0} live cards)`);
  } finally { await server.close(); }
});
