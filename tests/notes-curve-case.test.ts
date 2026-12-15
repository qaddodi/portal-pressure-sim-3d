// A printed curve draws its case the way the slide's words name it (design lead, 14 Dec 2026, review of all 43 talks, C4): fourteen decks' notes say "The ring is the patient before the bleed", and no
// ring was printed; the case's upright carried no word. On paper each line the case reads on carries a ring where it reads, and the upright says "This case". The screen draws neither.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { wordBoxes, num, str } from './helpers-chart-svg.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());

/** The place of "This case" against the rings: the faults of one picture. The name stands within a line and a third of a ring's rim, or a leader runs from it and ends on a ring. */
export function caseNameFaults(svg: string): string[] {
  const rings = [...svg.matchAll(/<circle ([^>]*)\/>/g)].map((m) => m[1]!).filter((a) => str(a, 'fill') === 'none' && num(a, 'r') >= 5).map((a) => ({ x: num(a, 'cx'), y: num(a, 'cy'), r: num(a, 'r') }));
  const w = wordBoxes(svg).find((b) => b.s === 'This case');
  if (!w || !rings.length) return [];
  const size = Number(/font-size="([\d.]+)"/.exec(svg)?.[1] ?? 13);
  const gap = Math.min(...rings.map((r) => Math.max(0, Math.hypot(Math.max(w.x0 - r.x, 0, r.x - w.x1), Math.max(w.y0 - r.y, 0, r.y - w.y1)) - r.r)));
  if (gap <= 1.4 * size) return [];
  const near = (x: number, y: number, b: { x0: number; x1: number; y0: number; y1: number }, pad: number) => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad;
  const led = [...svg.matchAll(/<line ([^>]*)\/>/g)].map((m) => m[1]!).filter((a) => num(a, 'stroke-width') <= 1.3).some((a) => {
    const p = [num(a, 'x1'), num(a, 'y1'), num(a, 'x2'), num(a, 'y2')] as const;
    return [[p[0], p[1], p[2], p[3]], [p[2], p[3], p[0], p[1]]].some(([ax, ay, bx, by]) => near(ax!, ay!, w, 4) && rings.some((r) => Math.hypot(bx! - r.x, by! - r.y) <= r.r + 4));
  });
  return led ? [] : [`"This case" is ${Math.round(gap)} px off its ring and has no leader to it`];
}

test('the check finds a name off its ring with no leader, and leaves a named ring and a leader alone', () => {
  const t = (x: number) => `<text x="${x}" y="40" font-size="13" font-weight="700" text-anchor="start" fill="#000">This case</text>`;
  const ring = '<circle cx="300" cy="40" r="8" fill="none" stroke="#000"/>';
  const svg = (inner: string) => `<svg viewBox="0 0 400 100">${inner}</svg>`;
  assert.equal(caseNameFaults(svg(`${t(20)}${ring}`)).length, 1);
  assert.deepEqual(caseNameFaults(svg(`${t(20)}${ring}<line x1="85" y1="38" x2="293" y2="40" stroke="#000" stroke-width="1"/>`)), []);
  assert.deepEqual(caseNameFaults(svg(`${t(225)}${ring}`)), []);
});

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
        // (the name is by its ring or has a leader to it: design lead, 15 Dec, K1: varices 4, next-bleed 13, variceal-bleed 25, gastric-varices 14, enceph 16, treatment 19, circuit 13)
        bad.push(...caseNameFaults(svg).map((q) => `${id}/${sid}: ${q}`));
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
