// The Endoscopy instrument owns its look (R4, 3 Dec; docs/approved/instruments-own-look.md) and its parts stand in the approved order (R6; docs/approved/instrument-layout.md).
// One sheet, src/ui/tests/endo/endo.css, names the instrument's classes; its type steps come from a container query on its own root; no selector is more than two deep.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCss, splitSel, stylesheets } from './css-parse.ts';

const OWN = 'ui/tests/endo/endo.css';
const PREFIX = /\.(?:endo|eus)-[\w-]/;

test('the instrument\'s sheet is the only style sheet that names .endo- or .eus-', () => {
  const sheets = stylesheets();
  assert.ok(sheets.some(([f]) => f === OWN), 'endo.css is shipped');
  const others = sheets.filter(([f, css]) => f !== OWN && parseCss(f, css).some((r) => PREFIX.test(r.sel))).map(([f]) => f);
  assert.deepEqual(others, []);
});

test('no selector in the sheet is more than two compounds deep, and the type steps are set by the root\'s container, never by a host', () => {
  const rules = parseCss(OWN, readFileSync('src/' + OWN, 'utf8'));
  const deep = rules.flatMap((r) => splitSel(r.sel)).filter((s) => s.replace(/\([^()]*\)|\[[^\]]*\]/g, '').trim().split(/\s*[>+~]\s*|\s+/).length > 2);
  assert.deepEqual(deep, []);
  const steps = rules.filter((r) => r.decls.some((d) => /^--endo-(reading|label|caption)$/.test(d.prop)));
  assert.ok(steps.some((r) => r.ctx.includes('@container endo')), 'a step changes with the instrument\'s own width');
  assert.deepEqual(steps.filter((r) => !r.sel.startsWith('.endo')).map((r) => r.sel), [], 'only the instrument\'s own elements set its steps');
  const root = rules.find((r) => r.sel === '.endo' && !r.ctx)!;
  assert.equal(root.decls.find((d) => d.prop === 'container')?.value, 'endo / inline-size');
});

test('the Tests pane\'s parts stand in the sheet\'s order: head, screen (grade and red signs, disc, position), figures, action (EUS-PPG then the primary)', () => {
  const at = (src: string, parts: string[]) => parts.map((p) => { const i = src.indexOf(p); assert.ok(i >= 0, p); return i; });
  const inOrder = (xs: number[]) => xs.every((x, i) => i === 0 || x > xs[i - 1]!);
  const pane = readFileSync('src/ui/tests/endo/EndoPane.tsx', 'utf8');
  assert.ok(inOrder(at(pane, ['className="endo-head"', 'className="endo-views"'])));
  for (const f of ['EndoPane.tsx', 'GastricView.tsx']) {
    const src = readFileSync('src/ui/tests/endo/' + f, 'utf8');
    const body = src.slice(src.indexOf('className={\'endo-body\''));
    const gr = f === 'EndoPane.tsx' ? ["grade('endo-grade'", "red('endo-red'"] : ['className="endo-grade"', 'className="endo-red"'];
    const parts = ['className="endo-screen"', 'className="endo-top"', ...gr, 'className="endo-disc"', 'className="endo-pos"',
      '<Figures', 'W.tiles.diameter', 'W.tiles.wall', '<ActionRow className="endo-act">', '<EusButton />', '<Button kind="primary"'];
    assert.ok(inOrder(at(body, parts)), f);
  }
  assert.ok(inOrder(at(pane.slice(pane.indexOf('<Figures')), ['W.tiles.bands', 'W.figs.cherry'])), 'Bands placed above Cherry spots');
});

test('a slide card\'s scope stands on the Tests card\'s dark screen (his pick C, 22 Dec)', () => {
  const rules = parseCss(OWN, readFileSync('src/' + OWN, 'utf8'));
  const ground = (sel: string) => rules.filter((r) => !r.ctx && splitSel(r.sel).includes(sel)).flatMap((r) => r.decls).find((d) => d.prop === 'background')?.value;
  assert.equal(ground('.endo[data-fill]'), ground('.endo-screen'));
  assert.equal(ground('.endo-screen'), 'var(--scope-bg)');
});
