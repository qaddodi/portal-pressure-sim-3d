import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Mohammad, 23 Nov 2026, step-disc mocks, "go with 4": a step's number is the numeral alone (bold, the names' halo, centred), on the figure and in the words. docs/approved/step-markers.md
const strip = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// (the selector may head a list: `.cl[data-fig="step"] .cl-k, .zm-n {` is the lobule's zone numbers sharing the step numeral's look, 8 Dec)
const rule = (css: string, sel: string) => {
  const m = new RegExp(`(^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(,[^{}]*)? \\{`).exec(css);
  assert.ok(m, `${sel} is gone`); const i = m.index + m[1]!.length; return css.slice(i, css.indexOf('}', i));
};

test('a figure step is a bold numeral centred in its box with the names\' halo, and has no face', () => {
  const css = strip('src/scene/labels/labels.css');
  assert.match(rule(css, '.cl[data-fig="step"]'), /align-items: center/, 'centred up and down (the base rule\'s baseline alignment put the numeral at the top)');
  assert.match(rule(css, '.cl[data-fig="step"]'), /justify-content: center/);
  const k = rule(css, '.cl[data-fig="step"] .cl-k');
  assert.match(k, /font-weight: 700/);
  assert.match(k, /-webkit-text-stroke: calc\(var\(--lb-halo-w[^;]*var\(--lb-halo/, 'the names\' halo');
  assert.match(k, /paint-order: stroke fill/);
  assert.doesNotMatch(k, /background|box-shadow|border/, 'no face');
  assert.ok(!css.includes('cl-disc'), 'the round face is gone');
  for (const f of ['src/scene/labels/tag-dom.ts', 'src/scene/labels/figure-cards.ts', 'src/ui/glass.css']) assert.ok(!/cl-disc/.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')), `${f} still builds or lists the disc`);
});

test('a step marker in the words is the numeral alone: no disc, no pill, bold, the text colour', () => {
  const r = rule(strip('src/ui/styles/app-04-presenter.css'), '.pz-step');
  assert.match(r, /font-weight: 700/); assert.match(r, /display: inline/); assert.match(r, /color: var\(--text\)/);
  assert.doesNotMatch(r, /background|box-shadow|outline|border-radius|border:/, 'no disc, no face: the source sheet does not draw one');
});

test('a step marker beside a stop sits against it: proportional numerals (not the tabular cell) and no end margin or padding (capture f23a4c59, Circulation 3: "1 ," and "2 .")', () => {
  const src = strip('src/ui/styles/app-04-presenter.css'), deck = strip('src/ui/numbers.css');
  assert.match(rule(src, '.pz-step'), /font-variant-numeric: proportional-nums/);
  assert.match(src, /\.pz-stop \.pz-step \{ padding-inline-end: 0; \}/);
  assert.doesNotMatch(strip('src/ui/base-overrides.css'), /\.pz-stop \.pz-step \{ margin/, 'no end margin: the marker has none');
  assert.doesNotMatch(deck, /:is\(\.dk-num, \.pz-val, \.pz-step,/, 'the words\' tabular rule no longer takes the step marker');
  assert.match(deck, /:is\(\.pz-step, \.pz-step \*\) \{ font-variant-numeric: proportional-nums/);
});
