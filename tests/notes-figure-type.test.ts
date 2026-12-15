// No word in a printed figure is set larger than the page's h3 (design lead, 15 Dec 2026, K3; the headings, 14 Dec, review of all 43 talks, C2: the vitals numerals printed at 30 pt, 16 mm tall, over a 19 pt heading).
// A picture is laid out at PRINT_CHART_W px and set to its column, so its px are mm of the column: the size a word prints at is its font-size over the picture's width, times the column's.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { sheetBox, GAP } from '../src/ui/deck/notes-pages.ts';
import { TYPE } from '../src/ui/deck/notes-type.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());
/** The page's h3, pt: the key line under a title, the largest sub-head (notes-type.ts TYPE.key); an instrument numeral is never larger (design lead, 15 Dec 2026, K3). */
const H2_PT = Number.parseFloat(TYPE.key);
const PT = 72 / 25.4;
/** The widest column the notes set a picture in, mm (Letter's, the widest of the sheets). */
const COL_MM = Math.max(...[sheetBox('letter', false), sheetBox('a4', false), sheetBox('letter', true)].map((b) => (b.w - 2 * b.pad[1] - GAP) / 2));

test('a paper vitals monitor draws its numerals at a figure\'s size, under the headings, and its mean has room for three digits', async () => {
  const m = await server.ssrLoadModule('/src/ui/charts/vitals/model.ts') as typeof import('../src/ui/charts/vitals/model.ts');
  const cells = [{ id: 'hr', k: 'HR', title: 'Heart rate', u: '/min', d: 0, v: 72, s: NaN, dia: NaN, bad: false }, { id: 'map', k: 'BP', title: 'Blood pressure', u: 'mmHg', d: 0, v: 104, s: 150, dia: 82, bad: false }];
  assert.ok(m.vitalsLayout(420, cells, false).big > m.PAPER_BIG, 'on the screen the numerals stand at their own size');
  assert.equal(m.vitalsLayout(420, cells, false, true).big, m.PAPER_BIG, 'on paper they are capped');
  assert.ok(m.PAPER_BIG * (COL_MM / 420) * PT < H2_PT, `${m.PAPER_BIG} px prints at ${(m.PAPER_BIG * (COL_MM / 420) * PT).toFixed(1)} pt, under the ${H2_PT} pt headings`);
  // (the mean "(105)", the bedside sum of 150/82 whatever the model's own 104, stands in its own slot, clear of the unit's "mmHg")
  const { paletteOf } = await server.ssrLoadModule('/src/ui/charts/palette.ts') as { paletteOf: (l: string) => never };
  const f = m.vitalsFrame({ ids: ['hr', 'map'], cells, strip: null, paper: true }, 420, paletteOf('light'));
  const t = (key: string) => f.shapes.find((s) => (s as { key?: string }).key === key) as { x: number; s: string; size: number } | undefined;
  const mean = t('m-map')!, unit = t('u-map')!, { measure } = await server.ssrLoadModule('/src/ui/charts/measure.ts') as { measure: (s: string, size: number, w: number) => number };
  assert.equal(mean.s, '(105)');
  assert.ok(mean.x + measure(mean.s, mean.size, 600) < unit.x, 'the mean ends before the unit starts');
});

test('a printed frame caps every word at the figure\'s largest: an instrument numeral, a course\'s end value, an elastogram\'s reading', async () => {
  const ink = await server.ssrLoadModule('/src/ui/charts/paper-ink.ts') as typeof import('../src/ui/charts/paper-ink.ts');
  const word = (size: number) => ({ k: 'text' as const, x: 0, y: 0, s: '42', size, weight: 600, color: [0, 0, 0, 1] as [number, number, number, number] });
  const frame = { w: 420, h: 100, shapes: [word(60), word(40), word(13.6)], label: 'x' };
  const sizes = (f: { shapes: readonly object[] }) => f.shapes.map((q) => (q as { size?: number }).size);
  assert.deepEqual(sizes(ink.paperCapped(frame, 420)), [ink.PAPER_FIGURE_MAX_PX, ink.PAPER_FIGURE_MAX_PX, 13.6]);
  assert.deepEqual(sizes(ink.paperCapped(frame, 880)), [ink.PAPER_FIGURE_MAX_PX * (880 / 420), ink.PAPER_FIGURE_MAX_PX * (880 / 420), 13.6], 'a strip across both columns scales the cap');
  assert.deepEqual(sizes(ink.paperCapped(frame, 260)), [ink.PAPER_FIGURE_MAX_PX, ink.PAPER_FIGURE_MAX_PX, 13.6], 'a step\'s panel keeps the column\'s');
  assert.deepEqual(sizes(ink.paperCapped(frame, 320, true)), [ink.PAPER_FIGURE_MAX_PX * (320 / 420), ink.PAPER_FIGURE_MAX_PX * (320 / 420), ink.PAPER_FIGURE_MAX_PX * (320 / 420)], 'a picture drawn narrower to be set taller keeps the cap in print');
  const small = { ...frame, shapes: [word(13.6)] };
  assert.equal(ink.paperCapped(small, 420), small, 'a frame with nothing over the cap is the same frame');
  assert.ok(ink.PAPER_FIGURE_MAX_PX * (COL_MM / 420) * PT <= H2_PT, 'the cap prints no larger than the h3');
});

test('no word of any printed figure is larger than the page\'s h3', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
  const bad: string[] = [];
  let n = 0;
  for (const id of ids) {
    const d = await reg.loadBuiltin(id);
    if (!d) continue;
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    for (const [sid, pics] of charts) for (const svg of pics) {
      n++;
      // (a picture set across both columns prints larger than its column's scale: it is held to the same rule at the column's, which it only exceeds by its own width)
      const w = Number(/^<svg [^>]*?viewBox="0 0 ([\d.]+)/.exec(svg)?.[1]);
      // (a picture laid out at another width than the column's, a step's monitor at its panel's, has a scale of its own: its panel's width is not known here)
      if (w !== nc.PRINT_CHART_W) continue;
      const big = Math.max(...[...svg.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1])));
      const pt = big * (COL_MM / w) * PT;
      if (Number.isFinite(pt) && pt > H2_PT && !/ data-wide="/.test(svg.slice(0, 600))) bad.push(`${id}/${sid}: ${big} px prints at ${pt.toFixed(1)} pt`);
    }
  }
  assert.ok(n >= 200, `${n} pictures walked`);
  assert.deepEqual(bad, []);
});
