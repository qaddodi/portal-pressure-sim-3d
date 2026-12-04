// One palette source (4 Dec UI review C-01, C-10, C-15). Every colour that changes with the look is written once, in the look table: src/ui/charts/looks2d/theme-tokens.js,
// with the figure's own tones (Blush, organs, Soft's vessels, the pressure ramp's flat stops) laid over it by src/looks/looks.ts. The stylesheet's block is printed from it
// (scripts/gen-theme.mjs), and the charts, the lens ramps, the device materials and looks.ts's UI colours read it. Before this, seven copies drifted: Light's amber was
// #8F6208 on the page and #B07A0A in the baked chart table, so every "moderate" chart word was a second amber; the fluid chart drew the pre-Blush organs; the HVPG-PPG
// plane's key swatches mixed the 2D violet. This file fails on any second value. Node only, no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LOOKS, LOOK_IDS, lookVars, type LookId } from '../src/looks/looks.ts';
import { tokensOfLook } from '../src/ui/charts/looks2d/theme-tokens.js';
import { withVarsResolved } from '../src/ui/charts/looks2d/chart-looks/resolve.js';
import { parseCssColor } from '../src/ui/charts/looks2d/css-color.js';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { contrast, mix, parseColour, type Rgba } from '../src/ui/charts/colour.ts';
import { LENS_SHARED, LENS_TOKENS } from '../src/scene/lenses/tokens.copied.ts';
import { DEVICE_TOKENS } from '../src/scene/procedures/copied/device-tokens.copied.ts';
import { LABEL_NAMES } from '../src/scene/labels/names.copied.ts';
import { colourOf } from '../src/ui/bigtime/frame.ts';
import { printedCss } from '../scripts/gen-theme.mjs';
import { parseCss } from './css-parse.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const tokensCss = src('src/ui/styles/tokens.css');
const c8 = (c: ArrayLike<number> | null): number[] => (c ? [0, 1, 2].map((i) => Math.round(c[i]! * 255)).concat(Math.round(c[3]! * 1000) / 1000) : []);
const near = (a: number[], b: number[], tol = 1) => a.length === 4 && b.length === 4 && a.every((x, i) => Math.abs(x - b[i]!) <= (i < 3 ? tol : 0.002));

/** The page's custom properties on <html> for a look: tokens.css and css3d-over-2d.css by the cascade, then the properties applyLook writes inline. */
const SEL: Record<LookId, string[]> = {
  light: [':root'], soft: [':root', ':root[data-theme="soft"]'], dark: [':root', ':root[data-theme="dark"]'],
  navy: [':root', ':root[data-theme="dark"]', ':root[data-theme="dark"][data-palette="navy"]'], black: [':root', ':root[data-theme="dark"]', ':root[data-theme="dark"][data-palette="black"]'],
};
const FROM_2D = new Set(['--bg', '--surface', '--glass', '--text', '--text-2', '--text-3', '--accent', '--accent-soft', '--ok', '--caution', '--danger']);
const rules = [...parseCss('t', tokensCss), ...parseCss('o', src('src/ui/css3d-over-2d.css'), 100000)];
function page(id: LookId): Record<string, string> {
  const m: Record<string, string> = {};
  const hits = rules.filter((r) => !r.ctx && SEL[id].includes(r.sel)).sort((a, b) => SEL[id].indexOf(a.sel) - SEL[id].indexOf(b.sel) || a.order - b.order);
  for (const h of hits) for (const d of h.decls) if (d.prop.startsWith('--')) m[d.prop.slice(2)] = d.value;
  for (const [k, v] of Object.entries(lookVars(id))) if (!FROM_2D.has(k)) m[k.slice(2)] = v;
  return withVarsResolved(m) as Record<string, string>;
}

test('the stylesheet\'s generated block is printed from the look table (npm run gen:theme), with no hand edit inside it', async () => {
  assert.equal(await printedCss(tokensCss), tokensCss, 'run npm run gen:theme');
  assert.match(tokensCss, /BEGIN generated: theme-tokens\.js \(do not edit between the markers: edit src\/ui\/charts\/looks2d\/theme-tokens\.js/);
  assert.ok(src('package.json').includes('"gen:theme": "node scripts/gen-theme.mjs"'), 'the banner\'s command exists');
});

test('no second copy of the palette: the baked chart table and the dead key table are gone', () => {
  assert.ok(!existsSync(new URL('../src/ui/charts/tokens.generated.ts', import.meta.url)), 'the charts read the look table (palette.ts chartTokens), never a baked copy');
  assert.ok(!('KEY_COLOURS' in (LABEL_NAMES as Record<string, unknown>)), 'the figure key draws the legend\'s colours (key-colours.test.ts), never a table of its own');
  assert.doesNotMatch(src('src/ui/charts/palette.ts'), /#[0-9a-f]{6}/i, 'palette.ts types no colour');
});

test('every look: the charts draw each token in the page\'s colour (within 1/255), Light\'s amber and every ink mixed from it included', () => {
  // (the surface tints keep the 2D app's distance from the 3D card, palette.ts TINT_RATIOS: a chart's own grounds, not the page's)
  const TINTS = new Set(['surface-2', 'surface-3', 'border', 'border-strong']);
  const bad: string[] = [];
  let n = 0;
  for (const id of LOOK_IDS) {
    const p = page(id), pal = paletteOf(id).table();
    for (const [k, v] of Object.entries(pal)) {
      if (TINTS.has(k) || !(k in p)) continue;
      const want = c8(parseCssColor(p[k]!));
      if (!want.length) continue;
      n++;
      if (!near(c8(v), want)) bad.push(`${id} ${k}: chart ${c8(v)} page ${want}`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(n > 1000, `${n} pairs compared`);
  assert.deepEqual(c8(paletteOf('light').tok('caution')), [143, 98, 8, 1]);
  assert.deepEqual(c8(paletteOf('light').tok('caution-ink')), [108, 76, 10, 1], 'the chart\'s moderate ink is the page\'s, mixed from #8F6208');
});

test('every look: the lobule, the lens, the devices and looks.ts read the same table (one value per name)', () => {
  const bad: string[] = [];
  const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
  for (const id of LOOK_IDS) {
    const t = withVarsResolved(tokensOfLook(id)) as Record<string, string>, p = page(id);
    // the figure's tones: page (inline from LOOKS) and table agree
    for (const k of ['organ-liver', 'organ-spleen', 'organ-gut', 'organ-stomach', 'organ-heart', 'vein-portal', 'vein-systemic', 'ramp-violet', 'ramp-wine', 'og-liver-1', 'og-liver-2', 'caution', 'text-3']) {
      if (!(k in p)) continue;
      if (!near(c8(parseCssColor(t[k]!)), c8(parseCssColor(p[k]!)), 0)) bad.push(`${id} ${k}: table ${t[k]} page ${p[k]}`);
    }
    const l = LOOKS[id];
    for (const [f, k] of [['bg', 'bg'], ['card', 'surface'], ['text', 'text'], ['text2', 'text-2'], ['text3', 'text-3'], ['accent', 'accent'], ['ok', 'ok'], ['caution', 'caution'], ['danger', 'danger'], ['liver', 'organ-liver'], ['portal', 'vein-portal']] as const) {
      if (!near(c8(parseCssColor(l[f])), c8(parseCssColor(t[k]!)), 0)) bad.push(`${id} LOOKS.${f} ${l[f]} vs table ${k} ${t[k]}`);
    }
    const lt = LENS_TOKENS[id];
    for (const [f, k] of [['artery', 'artery'], ['flowNormal', 'flow-normal'], ['flowReversed', 'flow-reversed'], ['trPv', 'tr-pv'], ['trIvc', 'tr-ivc'], ['trVar', 'tr-var']] as const) {
      if (lt[f].toUpperCase() !== t[k]!.toUpperCase()) bad.push(`${id} lens ${f} ${lt[f]} vs ${k} ${t[k]}`);
    }
    for (const r of ['pressure', 'flow', 'velocity', 'heat', 'drop', 'oxygen'] as const) {
      const css = lt[r].map(([c, at]) => `${c} ${at}`).join(', ').toUpperCase(), table = t[`ramp-${r}`]!.replace(/(^|\s)\./g, '$10.').toUpperCase();
      if (css !== table) bad.push(`${id} lens ramp ${r}: ${css} vs ${table}`);
    }
    for (const [f, v] of Object.entries(DEVICE_TOKENS[id])) if (v !== (t[`dev-${kebab(f)}`] ?? t[kebab(f)])) bad.push(`${id} device ${f}`);
  }
  // the colours that are the same in every look and still live in tokens.css's hand-written block: the lens's mirror holds the same values
  const css = page('light');
  const SHARED: Record<string, string> = { deltaLow: 'delta-low', deltaMid: 'delta-mid', deltaHigh: 'delta-high', firstPassRaw: 'fp-raw', firstPassClear: 'fp-clear', neutral: 'lens-neutral',
    chevron: 'blood-chevron', chevronLight: 'blood-chevron-light', bloodInkLight: 'blood-ink-light', dye: 'blood-dye' };
  for (const [f, k] of Object.entries(SHARED)) {
    const v = (LENS_SHARED as Record<string, unknown>)[f] as string;
    if (!near(c8(parseCssColor(v)), c8(parseCssColor(css[k]!)), 0)) bad.push(`LENS_SHARED.${f} ${v} vs --${k} ${css[k]}`);
  }
  ['origin-smv', 'origin-imv', 'origin-spleen', 'origin-artery', 'origin-systemic'].forEach((k, i) => { if (LENS_SHARED.origin[i] !== css[k]!.toUpperCase()) bad.push(`origin ${k}`); });
  assert.deepEqual(bad, []);
});

test('Over time\'s readings with no trace token wear the table\'s colours in all five looks (no Light/Dark pair typed in frame.ts)', () => {
  for (const id of LOOK_IDS) {
    const pal = paletteOf(id), t = tokensOfLook(id) as Record<string, string>;
    for (const [m, k] of [['shunt', 'ot-shunt'], ['lsm', 'ot-lsm'], ['asc', 'ot-asc'], ['tr-sv', 'origin-spleen'], ['tr-smv', 'origin-smv']] as const) {
      assert.deepEqual(c8(colourOf(pal, m)), c8(parseCssColor(t[k]!)), `${id} ${m}`);
    }
  }
  assert.doesNotMatch(src('src/ui/bigtime/frame.ts'), /0x[0-9a-f]{2} \/ 255/i);
  assert.doesNotMatch(src('src/ui/talk/table-wave-frame.ts'), /#[0-9a-f]{6}|rgb\(/i);
});

test('the © credit reads at 4.5:1 or more in every look, on the flat ground and in the vignette\'s darkest corner (C-10)', () => {
  assert.match(src('src/ui/shell/chrome-3d.css'), /\.stage-credit \{\s*color: var\(--text-2\);/);
  const bad: string[] = [];
  for (const id of LOOK_IDS) {
    const t = tokensOfLook(id) as Record<string, string>, ink = paletteOf(id).tok('text-2');
    const ground = parseColour(t['stage-bg']!), keep = parseFloat(t['vg-keep']!);
    const corner: Rgba = mix('srgb', ground, keep, parseColour(t['vg-tint'] ?? '#000000'), 100 - keep);
    for (const [where, g] of [['flat', ground], ['corner', corner]] as const) { const r = contrast(ink, g); if (r < 4.5) bad.push(`${id} ${where} ${r.toFixed(2)}:1`); }
  }
  assert.deepEqual(bad, []);
});
