// The Chart's header and the chart words, by the approved rules (4 Dec UI review, verified/06-charts-instruments.md and 03-colour.md):
// I-09 no unit after the dash, I-10 Beats | Mean is the one raised control (Seg), I-15 a slide card's chart words take the screen's data size on a Mac or an iPad,
// I-06 the splenic vein and SMV colours come from the one origin table in every look, C-03 the WHVP line wears the WHVP's colour on the talk chart.
import { SlideSize, wordsLost } from '../src/ui/charts/slide-size.ts';
import type { Frame, Shape } from '../src/ui/charts/scene.ts';
import type { ChartCtx } from '../src/ui/charts/Chart.tsx';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heroOf, NOT_SHOWN } from '../src/ui/bigtime/hero.ts';
import { chartType, slideType, SLIDE_SM_CAP, slideSmCap } from '../src/ui/charts/type.ts';
import { typeFor } from '../src/ui/layout/device.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { LENS_SHARED } from '../src/scene/lenses/tokens.ts';
import { parseColour } from '../src/ui/charts/colour.ts';
import { WEDGE_C, HVPG_C, LINES } from '../src/ui/charts/trace/model.ts';
import { READING_COLOUR } from '../src/ui/charts/plot/reading-colours.generated.js';

/** the value the rule whose selector is exactly `sel` declares for `prop` (the last wins) */
const decl = (css: string, sel: string, prop: string): string | undefined => {
  let v: string | undefined;
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (m[1]!.trim() === sel) for (const d of m[2]!.split(';')) { const i = d.indexOf(':'); if (i > 0 && d.slice(0, i).trim() === prop) v = d.slice(i + 1).trim(); }
  return v;
};
const noComments = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

test('no unit after the dash: the header marks its unit off whenever the number is the dash, and the unit fades (I-09)', () => {
  assert.equal(heroOf(0, new Set(['hvBlocked']), null, null, null).num, NOT_SHOWN);
  assert.equal(heroOf(0, new Set(['trueHVPG']), null, null, null).num, NOT_SHOWN);
  const css = noComments(readFileSync('src/ui/bigtime/chart-head.css', 'utf8'));
  assert.ok(decl(css, '.ch-hero small', 'transition')?.startsWith('opacity'), 'the unit fades');
  assert.equal(decl(css, '.ch-hero small[data-off]', 'opacity'), '0');
});

test('Beats | Mean is the one raised control, Seg, with no corner or fill of its own (I-10)', () => {
  const css = noComments(readFileSync('src/ui/bigtime/chart-head.css', 'utf8'));
  let n = 0;
  for (const m of css.matchAll(/([^{}]*\.ch-beats[^{}]*)\{([^{}]*)\}/g)) { n++; assert.ok(!/border-radius|background/.test(m[2]!), m[1]!); }
  assert.ok(n >= 1, 'the Seg is placed by its own rules only');
});

test('a slide card\'s chart words: the screen\'s data size on a Mac or an iPad up to the cap, never under the class size; a phone unchanged (I-15)', () => {
  for (const [w, h, d] of [[1440, 900, 'desktop'], [1280, 800, 'desktop'], [1728, 1117, 'desktop'], [834, 1112, 'tablet-portrait'], [1194, 834, 'desktop']] as const) {
    const t = slideType(w, h, d), base = chartType(d);
    assert.ok(t.sm >= base.sm && t.sm <= Math.max(base.sm, slideSmCap(w, h)), `${w}x${h}: ${t.sm}`);
    assert.equal(t.sm, Math.max(base.sm, Math.min(slideSmCap(w, h), Math.round(typeFor(w, h).data * 10) / 10)));
  }
  assert.equal(slideSmCap(1440, 900), SLIDE_SM_CAP); assert.equal(slideSmCap(1032, 1376), SLIDE_SM_CAP); assert.equal(slideSmCap(1920, 1080), SLIDE_SM_CAP + 3, 'a lecture room (23 Dec)');
  assert.ok(slideType(1440, 900, 'desktop').sm > chartType('desktop').sm, 'a Mac\'s ticks grow toward its 18 px data');
  for (const [w, h, d] of [[402, 874, 'phone-portrait'], [440, 956, 'phone-portrait'], [874, 402, 'phone-landscape']] as const) assert.deepEqual(slideType(w, h, d), chartType(d), `${w}x${h}`);
});

test('the splenic vein and the SMV draw the figure\'s origin colours in every look, from the one table (I-06)', () => {
  for (const id of LOOK_IDS) {
    const p = paletteOf(id);
    assert.deepEqual(p.tok('tr-sv'), parseColour(LENS_SHARED.origin[2]), id);
    assert.deepEqual(p.tok('tr-smv'), parseColour(LENS_SHARED.origin[0]), id);
  }
  const css = noComments(readFileSync('src/ui/styles/tokens.css', 'utf8'));
  assert.equal(decl(css, ':root', '--tr-sv'), 'var(--origin-spleen)');
  assert.equal(decl(css, ':root', '--origin-spleen')?.toUpperCase(), LENS_SHARED.origin[2].toUpperCase());
  assert.equal(decl(css, ':root', '--origin-smv')?.toUpperCase(), LENS_SHARED.origin[0].toUpperCase());
});

test('the talk chart: the WHVP line wears the WHVP\'s colour, the HVPG band and its row the HVPG\'s (C-03, L13)', () => {
  const RC = READING_COLOUR as Record<string, string>;
  assert.equal(WEDGE_C, RC.whvp);
  assert.equal(HVPG_C, RC.hvpg);
  assert.equal(LINES.find(([k]) => k === 'whvp')![2], RC.whvp);
  assert.equal(LINES.find(([k]) => k === 'pv')![2], RC.pv);
});

test('a slide\'s chart keeps the laptop\'s words on a lecture-room screen where the larger ones would leave a word or a value out, and keeps them while its numbers move (Mohammad, 23 Dec)', () => {
  const small = { sm: 16, val: 27, name: 20 }, large = { sm: 19, val: 32, name: 24 };
  const text = (s: string, weight = 400): Shape => ({ k: 'text', x: 0, y: 0, s, size: 12, weight, color: [0, 0, 0, 1] });
  const frame = (...shapes: Shape[]): Frame => ({ w: 100, h: 100, label: '', shapes });
  assert.equal(wordsLost(frame(text('PPG 10 mmHg'), text('5'), text('8 mm')), frame(text('PPG'), text('10 mmHg'), text('8 mm'))), 0, 'wrapped otherwise, and a tick fewer: nothing lost');
  assert.equal(wordsLost(frame(text('8 mm'), text('10 mm')), frame(text('8 mm'))), 1);
  assert.equal(wordsLost(frame(text('17.5', 600)), frame()), 1, 'a bold number is a reading');
  const ctx = { w: 100, type: large } as unknown as ChartCtx, drawn: number[] = [];
  let tight = false;
  const build = (c: ChartCtx): Frame => { drawn.push(c.type.sm); return frame(text('Healthy'), ...(tight && c.type.sm > 16 ? [] : [text('8 mm')])); };
  const s = new SlideSize();
  s.build(build, ctx, small, 'a'); assert.equal(s.now!.sm, 19); assert.equal(drawn.at(-1), 19, 'the size drawn is built last');
  tight = true; s.build(build, ctx, small, 'a'); assert.equal(s.now!.sm, 16); assert.equal(drawn.at(-1), 16);
  tight = false; s.build(build, ctx, small, 'a'); assert.equal(s.now!.sm, 16, 'it stays');
  s.build(build, ctx, small, 'b'); assert.equal(s.now!.sm, 19, 'another box is judged again');
  drawn.length = 0; s.build(build, { ...ctx, type: small }, small, 'b'); assert.deepEqual(drawn, [16], 'a laptop builds once');
});
