// The type ladder's 4 Dec review rows (T-01, T-03, T-11, T-12, I-14): one table for the role clamps, bold at the ladder's 600, chart looks on the ladder's weights and trackings,
// the slider and stent editor at their approved sizes inside a slide tool, and the Doppler caliper at the 12 px floor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TYPE_ROLES, ROLE_FROM, ROLE_SPAN, rolePx, type TypeRole } from '../src/shared/type-roles.ts';
import { LS as LABEL_STYLE } from '../src/scene/labels/type.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = read('src/ui/styles/tokens.css') + read('src/ui/shell/global.css');

test('every --t-* clamp in the stylesheets is the one table\'s (T-11)', () => {
  for (const [role, [lo, hi, k]] of Object.entries(TYPE_ROLES) as [TypeRole, readonly [number, number, number]][]) {
    const m = new RegExp(`--t-${role}:\\s*([^;]+);`).exec(css);
    assert.ok(m, `--t-${role} is written`);
    const v = m![1]!.trim();
    if (lo === hi) { assert.equal(v, `${lo}px`); continue; }
    const c = /^clamp\((\d+)px,\s*calc\((\d+)px \+ \(100vmin - (\d+)px\) \* ([\d.]+)\),\s*(\d+)px\)$/.exec(v);
    assert.ok(c, `--t-${role}: ${v}`);
    assert.deepEqual([+c![1]!, +c![2]!, +c![3]!, +c![5]!], [lo, lo, ROLE_FROM, hi], `--t-${role}`);
    assert.equal(+c![4]!, k, `--t-${role} slope`);
    assert.ok(Math.abs(k - (hi - lo) / ROLE_SPAN) < 5e-5, `--t-${role}: the slope reaches the Mac size at ${ROLE_FROM + ROLE_SPAN} px`);
    assert.equal(rolePx(role, ROLE_FROM), lo); assert.ok(Math.abs(rolePx(role, ROLE_FROM + ROLE_SPAN) - hi) < 0.01);
  }
  assert.deepEqual([LABEL_STYLE.FLUID_FROM, LABEL_STYLE.FLUID_SPAN], [ROLE_FROM, ROLE_SPAN], 'the figure labels grow over the same span');
  for (const f of ['src/ui/layout/rules2d.ts', 'src/scene/labels/key-dock.ts']) assert.ok(!/0\.0(0392|1176|2353|3137)/.test(read(f)), `${f} types no clamp slope of its own`);
});

test('bold is the ladder\'s 600 at the base, so a <b> or <strong> with no rule of its own is never 700 (T-01)', () => {
  assert.match(read('src/ui/styles/app-01-chrome.css'), /\bb, strong, h1, h2, h3, h4, th, summary \{ font-weight: 600; \}/);
});

test('chart looks draw at 400, 500 or 600 and track at 0, the caps tracking or the tight one (T-03)', () => {
  const dir = 'src/ui/charts/looks2d/chart-looks/';
  for (const f of readdirSync(new URL(`../${dir}`, import.meta.url)).filter((n) => n.endsWith('.js') && n !== 'resolve.js' && n !== 'dsl.js')) {
    const src = read(dir + f).replace(/\/\/.*$/gm, '');
    for (const m of src.matchAll(/(?:weight:\s*|font:\s*\[\s*|lab\()(\d{3})/g)) assert.ok(['400', '500', '600'].includes(m[1]!), `${f}: weight ${m[1]}`);
    for (const m of src.matchAll(/letterSpacing:\s*([^,}]+)/g)) assert.ok(/^(0|own\(0\.06\)|em\(0\.06\)|own\(-0\.015\))\s*$/.test(m[1]!.trim()), `${f}: letterSpacing ${m[1]}`);
  }
});

test('inside a slide tool the slider and the stent editor keep their approved 12 and 14 px (sliders.md, tips-settings.md; T-12)', () => {
  const slider = read('src/ui/styles/slider-row.css'), stent = read('src/ui/action/stent/stent-editor.css');
  assert.ok(!/var\(--fs-1[24]\)/.test(slider) && !/var\(--fs-1[24]\)/.test(stent), 'neither reads the --fs-12/--fs-14 a slide tool redefines');
  assert.match(slider, /\.sl-n \{ font: 500 var\(--t-cap\)/);
  assert.match(slider, /\.sl-row \.sl-v\.ui-b \{[^}]*font: 600 14px/);
});

test('the Doppler caliper\'s speeds are at the 12 px floor (I-14, T-15)', () => {
  const src = read('src/ui/tests/doppler/model.ts');
  assert.match(src, /const CAL_PX = 12;/);
  assert.ok(!/size: (\d|1[01])\b/.test(src), 'no Doppler text under 12 px');
});

test('a short last word of a title is glued to the word before it; one or two words, or a long pair, are left alone (T-05)', async () => {
  const { glueLastWord, titleText } = await import('../src/ui/cards/title-breaks.ts');
  assert.equal(glueLastWord('Portal pressure falls'), 'Portal pressure falls');
  assert.equal(glueLastWord('Two words'), 'Two words');
  assert.equal(glueLastWord('A title ending in decompensation'), 'A title ending in decompensation');
  assert.equal(titleText('Right heart failure (Rt HF): every pressure rises'), 'Right heart failure (Rt HF): every pressure rises');
  const card = read('src/ui/cards/TeachingCard.tsx');
  assert.ok(!/tieAbbreviations\(/.test(card) && (card.match(/titleText\(/g) ?? []).length === 2, 'every title the card prints goes through titleText');
});
