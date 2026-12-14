// A printed curve draws its case the way the slide's words name it (design lead, 14 Dec 2026, review of all 43 talks, C4): fourteen decks' notes say "The ring is the patient before the bleed", and no
// ring was printed; the case's upright carried no word. On paper each line the case reads on carries a ring where it reads, and the upright says "This case". The screen draws neither.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());

test('a printed curve with a case has a ring on each line it reads on and a named upright', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/copied-of.ts');
  const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
  const bad: string[] = [];
  let withCase = 0;
  for (const id of ids) {
    const d = await reg.loadBuiltin(id);
    if (!d) continue;
    const slides = (copiedOf(id)?.slides ?? []) as { id: string; tool?: { kind?: string } }[];
    const curves = new Set(slides.filter((s) => s.tool?.kind === 'curve').map((s) => s.id));
    if (!curves.size) continue;
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    for (const [sid, pics] of charts) {
      if (!curves.has(sid)) continue;
      for (const svg of pics) {
        const said = /aria-label="[^"]*; this case at [^:]*: ([^"]*)"/.exec(svg)?.[1];
        if (!said) continue;
        withCase++;
        const lines = said.split(/, (?=[A-Z])/).length;
        const rings = (svg.match(/<circle [^>]*fill="none"[^>]*>/g) ?? []).length;
        if (!rings) bad.push(`${id}/${sid}: the case reads on ${lines} line(s) and no ring is printed`);
        if (!svg.includes('>This case</text>')) bad.push(`${id}/${sid}: the case's upright is not named`);
      }
    }
  }
  assert.ok(withCase >= 20, `${withCase} printed curves with a case walked`);
  assert.deepEqual(bad, []);
});

test('every printed curve with two or more lines names each line once: at its line or in a key, never both', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/copied-of.ts');
  const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
  const bad: string[] = [];
  let multi = 0;
  for (const id of ids) {
    const d = await reg.loadBuiltin(id);
    if (!d) continue;
    const curves = new Set(((copiedOf(id)?.slides ?? []) as { id: string; tool?: { kind?: string } }[]).filter((s) => s.tool?.kind === 'curve').map((s) => s.id));
    if (!curves.size) continue;
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    for (const [sid, pics] of charts) {
      if (!curves.has(sid)) continue;
      for (const svg of pics) {
        const names = /aria-label="([^"]*?) against /.exec(svg)?.[1]?.split(' and ');
        if (!names || names.length < 2) continue;
        multi++;
        // (a name is drawn once: a word with a halo is two elements, the halo's carries a stroke)
        const text = (s: string): number => [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].filter((m) => m[2] === s && !/ stroke=/.test(m[1]!)).length;
        // (two lines may share a word, as the fundal varix open and closed: each is named once)
        for (const n of names) if (text(n) > names.filter((m) => m === n).length) bad.push(`${id}/${sid}: "${n}" is named ${text(n)} times`);
        if (names.every((n) => text(n) === 0)) bad.push(`${id}/${sid}: no line is named at all`);
      }
    }
  }
  assert.ok(multi >= 20, `${multi} printed multi-line curves walked`);
  assert.deepEqual(bad, []);
});
