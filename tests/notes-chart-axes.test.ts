// Every printed chart's numbers read as the scale they are (design lead, 15 Dec 2026, "fix every chart, point and dot in notes"): the numbers of one axis share one count of decimals,
// the ticks evenly spaced on the page are evenly valued (3.75 is not printed "3.8"), no word is paler than 4.5 to 1 on the paper, and no word runs off its picture.
// One rule for every picture of every talk, read off the markup (the same walk as notes-chart-labels.test.ts).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { wordBoxes, num, str, unesc } from './helpers-chart-svg.ts';
import { tickDecimals, axisNumber } from '../src/ui/charts/axes.ts';
import { contrastOnWhite, inkFor, inkWords, onWhite, PAPER_TEXT_CONTRAST } from '../src/ui/deck/notes-ink.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());

interface Tick { v: number; text: string; x: number; y: number }
/** The plain numbers of a picture that stand in a column (a y axis) or a row (an x axis) of three or more, as the axes' numbers. */
function ticksOf(svg: string): { axis: string; ticks: Tick[] }[] {
  const words: Tick[] = [];
  for (const m of svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
    const a = m[1]!, t = unesc(m[2]!).replace(/−/g, '-').trim();
    if (/ transform="/.test(a) || / stroke="/.test(a) || / data-reading="/.test(a) || !/^-?\d+(\.\d+)?$/.test(t)) continue;
    const x = num(a, 'x'), y = num(a, 'y'), size = num(a, 'font-size'), an = str(a, 'text-anchor') ?? 'start';
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    // (the column's key is the edge the numbers align on: right for a left axis, left for a right axis, centre for a row)
    words.push({ v: Number(t), text: t, x: an === 'middle' ? x : x, y: Math.round(y * 2) / 2 - (str(a, 'dominant-baseline') === 'central' ? -0.35 * size : 0) });
  }
  const out: { axis: string; ticks: Tick[] }[] = [];
  const group = (key: (w: Tick) => number, name: string, along: (w: Tick) => number): void => {
    const by = new Map<number, Tick[]>();
    for (const w of words) { const k = Math.round(key(w)); (by.get(k) ?? by.set(k, []).get(k)!).push(w); }
    for (const [k, g] of by) if (g.length >= 3) out.push({ axis: `${name}@${k}`, ticks: [...g].sort((a, b) => along(a) - along(b)) });
  };
  group((w) => w.x, 'column', (w) => w.y);
  group((w) => w.y, 'row', (w) => w.x);
  return out;
}
/** Faults of one picture's axes: unequal decimals among evenly spaced ticks, and evenly spaced ticks that are not evenly valued. */
export function axisFaults(svg: string): string[] {
  const bad: string[] = [];
  for (const { axis, ticks } of ticksOf(svg)) {
    const dp = (t: Tick): number => t.text.split('.')[1]?.length ?? 0;
    // (a run of ticks the same distance apart on the page; the origin's lone 0 is let off its decimals)
    const along = (t: Tick): number => (axis.startsWith('column') ? t.y : t.x);
    const run = ticks;
    // (an axis runs one way: a row of readings that happens to stand evenly is not one)
    const sg = run.slice(1).map((t, i) => Math.sign(t.v - run[i]!.v));
    if (run.length < 3 || !sg.every((q) => q !== 0 && q === sg[0])) continue;
    const gaps = run.slice(1).map((t, i) => along(t) - along(run[i]!));
    const even = gaps.every((g) => Math.abs(g - gaps[0]!) < 1.6);
    if (!even) continue;
    const steps = run.slice(1).map((t, i) => t.v - run[i]!.v);
    const mean = steps.reduce((a, b) => a + b, 0) / steps.length;
    // (steps that differ by under half of one are a scale printed rounded; larger differences are a different thing)
    if (!steps.every((s) => Math.abs(s - steps[0]!) < 1e-6) && steps.every((s) => Math.abs(s - mean) < 0.5 * Math.abs(mean))) { bad.push(`${axis}: ticks ${run.map((t) => t.text).join(', ')} stand evenly but are not evenly valued`); continue; }
    const body = run.filter((t) => !(t.v === 0 && dp(t) === 0));
    if (new Set(body.map(dp)).size > 1) bad.push(`${axis}: ticks ${run.map((t) => t.text).join(', ')} have different decimals`);
  }
  return bad;
}
/** Faults of one picture's ink: a word paler than 4.5 to 1 on white (a word on a dark ground is let off), a word outside the picture's box. */
export function inkFaults(svg: string): string[] {
  const bad: string[] = [];
  for (const m of svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
    const a = m[1]!, fill = str(a, 'fill'), op = str(a, 'opacity');
    if (!fill || !m[2]!.trim() || (op != null && Number(op) === 0)) continue;
    const eff = onWhite(fill, op == null ? 1 : Number(op));
    if (!eff) continue;
    const l = 0.2126 * ((eff[0] / 255) ** 2.2) + 0.7152 * ((eff[1] / 255) ** 2.2) + 0.0722 * ((eff[2] / 255) ** 2.2);
    if (l > 0.45) continue;
    if (contrastOnWhite(...eff) < PAPER_TEXT_CONTRAST - 0.02) bad.push(`"${unesc(m[2]!)}" is ${contrastOnWhite(...eff).toFixed(2)} to 1 (${fill})`);
  }
  return bad;
}

test('one count of decimals for an axis, and ticks that are exact', () => {
  assert.equal(tickDecimals([0, 5, 10]), 0);
  assert.equal(tickDecimals([10.5, 11, 11.5]), 1);
  assert.equal(tickDecimals([3.5, 3.75, 4]), 2);
  assert.deepEqual([0.5, 1, 1.5, 2].map((v) => axisNumber(v, tickDecimals([0.5, 1, 1.5, 2]))), ['0.5', '1.0', '1.5', '2.0']);
  assert.equal(axisNumber(-2.5, 1), '−2.5');
});
test('the checker finds mixed decimals and a rounded tick, and leaves a clean axis alone', () => {
  const t = (y: number, s: string) => `<text x="30" y="${y}" font-size="12" font-weight="500" text-anchor="end" dominant-baseline="alphabetic" fill="#000">${s}</text>`;
  const svg = (...v: string[]) => `<svg viewBox="0 0 100 300">${v.map((s, i) => t(20 + i * 40, s)).join('')}</svg>`;
  assert.deepEqual(axisFaults(svg('2.0', '1.5', '1.0', '0.5')), []);
  assert.equal(axisFaults(svg('11.5', '11', '10.5')).length, 1, 'mixed decimals');
  assert.equal(axisFaults(svg('4.8', '4.3', '4', '3.8')).length, 1, 'rounded ticks');
  assert.deepEqual(axisFaults(svg('100', '75', '50', '25')), []);
  const cells = svg('90', '88', '83'), marked = cells.replace(/<text /g, '<text x-none="" data-reading="1" ');
  assert.deepEqual([axisFaults(cells).length, axisFaults(marked).length], [1, 0], 'readings set in a line are no axis, and unmarked ones are still judged');
});
test('words are inked to 4.5 to 1 on paper, hue kept, and a word on a dark ground is left alone', () => {
  const t = (fill: string, extra = '') => `<text x="5" y="20" font-size="12" ${extra} fill="${fill}">Ascites</text>`;
  assert.ok(inkFaults(`<svg>${t('rgba(201,133,0,1)')}</svg>`).length === 1, 'amber is pale');
  assert.deepEqual(inkFaults(inkWords(`<svg>${t('rgba(201,133,0,1)')}${t('rgba(27,23,16,0.5)', 'opacity="0.7"')}${t('rgba(34,195,142,1)')}</svg>`)), []);
  assert.equal(inkWords(`<svg>${t('rgba(255,255,255,1)')}</svg>`), `<svg>${t('rgba(255,255,255,1)')}</svg>`, 'white on a dark bar');
  const [r, g, b] = inkFor([201, 133, 0]);
  assert.ok(r > g && g > b, 'amber stays amber');
});

/** Pictures known to fail, each to be fixed (one reading in one chart; a new fault anywhere else fails the test). */
const OPEN_AXES: string[] = [];

test('every printed chart of every talk: one scale per axis, exact ticks, ink that reads', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
  const axes: string[] = [], ink: string[] = [], out: string[] = [];
  let n = 0;
  for (const id of ids) {
    const d = await reg.loadBuiltin(id);
    if (!d) continue;
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    for (const [sid, pics] of charts) for (const raw of pics) {
      n++;
      const svg = raw.replace(/data-(tall|strip)="[^"]*" /g, '');
      const f = axisFaults(svg);
      if (f.length && !OPEN_AXES.includes(`${id}/${sid}`)) axes.push(`${id}/${sid}: ${f.slice(0, 2).join('; ')}`);
      const k = inkFaults(svg);
      if (k.length) ink.push(`${id}/${sid}: ${k.slice(0, 2).join('; ')}`);
      // (a word inside its picture: a monitor's head is cropped by a translate, so a picture with a group's transform is left to its own check)
      if (!/<g transform=/.test(svg)) {
        const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
        // (a word set from its top, dominant-baseline hanging, has no box here)
        if (vb) for (const b of wordBoxes(svg.replace(/<text [^>]*dominant-baseline="hanging"[^>]*>[^<]*<\/text>/g, ''))) if (b.x0 < -0.5 || b.y0 < -0.5 || b.x1 > Number(vb[1]) + 0.5 || b.y1 > Number(vb[2]) + 0.5) out.push(`${id}/${sid}: "${b.s}" runs off the picture`);
      }
    }
  }
  assert.ok(n >= 200, `${n} pictures walked`);
  assert.deepEqual(axes, []);
  assert.deepEqual(ink, []);
  assert.deepEqual(out, []);
});
