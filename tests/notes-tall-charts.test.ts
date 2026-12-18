// A chart that carries itself drawn taller (notes-charts.ts `data-tall`): the page sets it in a column that would end with a blank under it (owner, 15 Dec: "if gaps are big make
// the figure bigger to fill"). The general rule, over every picture of the decks walked: each drawing is a taller shape than the picture, they step up in height, every one at the picture's own layout width
// (one type scale: the words of a chart print at one size wherever its page sets it), and the words stay within the page's type: none larger than the key line's, none smaller than a figure's least. No browser: the server render the notes tests use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { sheetBox, GAP } from '../src/ui/deck/notes-pages.ts';
import { TYPE } from '../src/ui/deck/notes-type.ts';

const BOXES = [sheetBox()];
const cols = BOXES.map((b) => (b.w - 2 * b.pad[1] - GAP) / 2);
const WIDEST = Math.max(...cols), NARROW = Math.min(...cols);
const PT = 72 / 25.4, KEY_PT = Number.parseFloat(TYPE.key), MIN_PT = 6;
const DECKS = ['outflow', 'circulation', 'hvpg', 'sites', 'circuit'];
const box = (svg: string): { w: number; h: number } => { const m = /^<svg [^>]*viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg); return { w: Number(m?.[1]), h: Number(m?.[2]) }; };

test('every drawing a chart carries taller is a taller shape, in steps, with its words inside the page\'s type', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const bad: string[] = [];
    let tall = 0, pictures = 0, stretched = 0;
    const carry = new Set<string>();
    for (const id of DECKS) {
      const d = await reg.loadBuiltin(id);
      for (const s of d.slides as { id: string }[]) {
        for (const pic of nc.slideCharts(d, s) as string[]) {
          pictures++;
          const m = /^<svg data-tall="([^"]*)"/.exec(pic) ?? /^<svg [^>]*? data-tall="([^"]*)"/.exec(pic);
          if (!m) continue;
          const alts: string[] = JSON.parse(m[1]!.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
          const at = `${id}/${s.id}`, base = box(pic);
          carry.add(at);
          let was = base.h / base.w;
          const wasW = base.w;
          assert.ok(alts.length > 0 && alts.length <= nc.STRETCH.length, `${at}: a chart that carries a tall drawing carries at least one`);
          for (const a of alts) {
            tall++;
            const b = box(a), sizes = [...a.matchAll(/font-size="([\d.]+)"/g)].map((x) => Number(x[1]));
            if (!(b.h / b.w > was + 0.0199)) bad.push(`${at}: a drawing no taller than the one before it`);
            was = b.h / b.w;
            // (every drawing is the picture stretched, its words kept: decisions.md, figures take the blank)
            stretched++;
            if (b.h / b.w > nc.STRETCH_MAX_RATIO + 0.001) bad.push(`${at}: a stretched drawing taller than ${nc.STRETCH_MAX_RATIO} of its width`);
            if (Math.abs(b.w - wasW) > 0.5) bad.push(`${at}: laid out ${b.w} px, not the picture's ${wasW} px (one type scale)`);
            const big = Math.max(...sizes) * (WIDEST / b.w) * PT, small = Math.min(...sizes) * (NARROW / b.w) * PT;
            if (big > KEY_PT + 0.05) bad.push(`${at}: a word prints at ${big.toFixed(1)} pt, over the key line's ${KEY_PT} pt`);
            if (small < MIN_PT) bad.push(`${at}: a word prints at ${small.toFixed(1)} pt`);
          }
        }
      }
    }
    assert.deepEqual(bad, []);
    // (the meal chart's card is held to the room the screen leaves it, which the page's ask is not: it is drawn taller on paper like the pressure profile)
    assert.ok(carry.has('circuit/meal') && carry.has('circuit/both'), 'the meal charts carry taller drawings, as the profile does');
    assert.ok(carry.has('circuit/parallel'), 'the where-it-goes bar carries a thicker drawing');
    assert.ok(pictures >= 20 && tall >= 10 && stretched >= 1, `the walk is not vacuous (${pictures} pictures, ${tall} tall drawings, ${stretched} stretched)`);
  } finally { await server.close(); }
});

test('on paper a chart family that sizes itself from its own height takes the taller height the page asks, and never a shorter one', async () => {
  const { paperAsk } = await import('../src/ui/charts/scene.ts');
  assert.equal(paperAsk(200, { paper: true, paperH: 260 }), 260);
  assert.equal(paperAsk(200, { paper: true, paperH: 150 }), 200);
  assert.equal(paperAsk(200, { paperH: 260 }), 200);
});

test('a pressure monitor on paper is drawn at the taller height the page asks (Carvedilol p4, Fig. 6), and at its own height when none is asked', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const { createElement } = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { Monitor } = await server.ssrLoadModule('/src/ui/tests/ir/Monitor.tsx');
    const { ChartEnv } = await server.ssrLoadModule('/src/ui/charts/Chart.tsx');
    const heights: number[] = [];
    const src = { id: 'mon', label: () => 'monitor', active: () => false, frame: (w: number, h: number) => { heights.push(h); return { w, h, label: 'monitor', shapes: [{ k: 'rect', x: 0, y: 0, w, h, fill: '#000' }] }; } };
    const draw = (print: { w: number; h?: number }): void => { renderToStaticMarkup(createElement(ChartEnv.Provider, { value: { print } }, createElement(Monitor, { src, h: 190, deps: [] }))); };
    draw({ w: 420 });
    draw({ w: 420, h: 300 });
    draw({ w: 420, h: 120 });
    assert.deepEqual(heights.filter((h, i) => i === 0 || h !== heights[i - 1]).slice(0, 3), [190, 300, 190]);
  } finally { await server.close(); }
});
