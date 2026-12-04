// The colour roles as rules over every stylesheet and every chart look, not one selector at a time (4 Dec UI review, verified/03-colour.md and 06-charts-instruments.md:
// C-02, C-05, C-06, C-07, C-08, C-11, C-16, I-08). Roles: HUMANIZED "Colour roles" and docs/approved/colour-roles.md round 2: a change is ink, time and progress are ink, medicines
// are ink, red is failure only, words wear the `-ink` twin of a status colour, and colour always comes with a word or a shape.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { look } from '../src/ui/charts/looks.ts';
import { ctxOf } from './charts-helpers.ts';
import { toneTok } from '../src/ui/timeline/story.ts';
import { notchW } from '../src/ui/case/strip.ts';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const noComments = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, '');
const SHEETS = walk('src').filter((p) => p.endsWith('.css')).map((p) => [p, noComments(readFileSync(p, 'utf8'))] as const);
/** every rule as [selector, body] (nested at-rules are flattened: their inner rules are matched by the same pattern) */
const rules = (css: string): [string, string][] => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1]!.trim(), m[2]!]);
/** the value a stylesheet declares for `prop` in the rule whose selector is exactly `sel` (the last one wins), or undefined */
const decl = (css: string, sel: string, prop: string): string | undefined => {
  let v: string | undefined;
  for (const [s2, body] of rules(css)) if (s2 === sel) for (const d of body.split(';')) { const i = d.indexOf(':'); if (i > 0 && d.slice(0, i).trim() === prop) v = d.slice(i + 1).trim(); }
  return v;
};
/** every value any rule of the sheet declares for `prop` */
const declsOf = (css: string, prop: string): string[] => rules(css).flatMap(([, body]) => body.split(';').flatMap((d) => { const i = d.indexOf(':'); return i > 0 && d.slice(0, i).trim() === prop ? [d.slice(i + 1).trim()] : []; }));
const STATUS_OR_ACCENT = /var\(--(danger|ok|caution|critical|accent)(-ink)?\b/;

test('a change, time, progress and a medicine never paint a status colour or the accent, in any stylesheet (C-02, C-07, I-08)', () => {
  const roleSel = /\[data-dir="(up|down)"\]|\[data-k="(up|down)"\]|\.(up|down)\b|\.lapse\b|\[data-tone="change"\]|\[data-kind="med"\]|\.ms-dot b/;
  // (one named exception: the Ascites card's rate, "Filling" or "Draining", is a rating of the fluid's course told by its word and arrow, not a number's change)
  const EXEMPT = /^src\/ui\/tests\/abdomen\/abdomen\.css: \.ab-rate/;
  const bad: string[] = [];
  for (const [p, css] of SHEETS) for (const [sel, body] of rules(css)) if (roleSel.test(sel) && STATUS_OR_ACCENT.test(body)) bad.push(`${p}: ${sel}`);
  for (let i = bad.length - 1; i >= 0; i--) if (EXEMPT.test(bad[i]!)) bad.splice(i, 1);
  assert.deepEqual(bad, []);
  // (the time-lapse's own token is ink: its play key and speed read it)
  const tokens = noComments(readFileSync('src/ui/styles/tokens.css', 'utf8'));
  for (const prop of ['--lapse', '--lapse-ink']) {
    const vs = declsOf(tokens, prop);
    assert.ok(vs.length >= 1 && vs.every((v) => v === 'var(--text)'), `${prop}: ${vs.join(', ')} (no look gives the time-lapse a colour of its own)`);
  }
});

test('a word wears a status colour\'s -ink twin, never the raw status colour, in any stylesheet (C-11)', () => {
  const bad: string[] = [];
  for (const [p, css] of SHEETS) for (const m of css.matchAll(/(?:^|[;{\s])color:\s*var\(--(ok|caution|danger|critical)\)/g)) bad.push(`${p}: ${m[0].trim()}`);
  assert.deepEqual(bad, []);
});

test('a lit term inside the liver takes its own colour, never the accent (C-16)', () => {
  const css = noComments(readFileSync('src/ui/styles/app-09-tests.css', 'utf8'));
  const terms = [...css.matchAll(/\[data-target="([^"]+)"\] \{ --term-c: ([^;]+); \}/g)];
  assert.ok(terms.length >= 16, `${terms.length} terms`);
  for (const [, t, v] of terms) assert.ok(!v!.includes('accent'), t!);
});

test('the dead colour rules are gone: no zone name, no change twin on the play bar\'s metric, no filled rating badge (C-16, C-02)', () => {
  for (const [p, css] of SHEETS) {
    for (const [sel] of rules(css)) {
      assert.ok(!sel.split(/[\s,>:()]+/).includes('.lz-zone'), `${p}: .lz-zone has no writer (${sel.slice(0, 60)})`);
      assert.ok(!/\.metric \.cmp\.(up|down)/.test(sel), `${p}: ${sel}`);
    }
  }
  const cards = noComments(readFileSync('src/ui/styles/app-05-presenter-cards.css', 'utf8'));
  for (const [sel, body] of rules(cards)) if (sel.includes('.pzt-r')) assert.ok(!/background: var\(--(danger|ok|caution)\)/.test(body), `the filled badge under humanized.css is gone: ${sel}`);
});

test('every chart that marks a moment draws a change in ink (C-07): one tone table', () => {
  assert.equal(toneTok('change'), 'text');
  assert.equal(toneTok('danger'), 'danger');
  assert.equal(toneTok('info'), 'text-3');
});

test('a high cut-off and a danger moment have a shape of their own, not only a colour (C-06, HUMANIZED s4)', () => {
  for (const id of LOOK_IDS) {
    const c = ctxOf(id, 330);
    for (const host of ['talk', 'curve', 'small', 'prof']) {
      const mid = look(c, { host }, 'plot.grid.line', { cut: true, rate: 'mid' }).width!, hi = look(c, { host }, 'plot.grid.line', { cut: true, rate: 'hi' }).width!;
      assert.ok(hi >= mid + 0.5, `${id} ${host}: a high cut line ${hi} px against amber ${mid} px`);
    }
  }
  assert.ok(notchW('danger') > notchW('caution') && notchW('caution') === notchW('ok'), 'the case bar\'s danger notch is wider');
});

test('a blocked level is a neutral ink hatch, never red, on slide charts and on the level rail (C-08)', () => {
  const c = ctxOf('light', 330), ink = c.pal.tok('text'), red = c.pal.tok('danger');
  const same = (a: readonly number[] | undefined, b: readonly number[]) => !!a && a.slice(0, 3).every((v, i) => Math.abs(v - b[i]!) < 0.02);
  for (const k of ['card.hatch.bg', 'card.hatch.stripe']) { const f = look(c, { host: 'card' }, k).fill; assert.ok(same(f, ink) && !same(f, red), k); }
  for (const k of ['prof.blk', 'card.drop']) { const s = look(c, { host: 'prof' }, k).stroke; assert.ok(same(s, ink) && !same(s, red), k); }
  const rail = rules(noComments(readFileSync('src/ui/deck-ui.css', 'utf8'))).find(([s]) => s === '.pz-rail-blk')!;
  assert.ok(rail && !/danger/.test(rail[1]) && /var\(--text\)/.test(rail[1]), 'the rail\'s block');
});

test('the TIPS figure\'s stent bracket and its name are ink (C-07)', () => {
  const c = ctxOf('light', 330), ink = c.pal.tok('text');
  const br = look(c, { host: 'tf' }, 'tf.brk.stent').stroke!, lb = look(c, { host: 'tf' }, 'tf.lab.stent').fill!;
  for (const x of [br, lb]) x.slice(0, 3).forEach((v, i) => assert.ok(Math.abs(v - ink[i]!) < 1e-6, 'ink'));
});

test('words on glass: the third ink is deepened in the dark looks only, enough for 4.5 : 1 over the darkest organ under the frost; the glass is unchanged (C-05)', () => {
  const css = noComments(readFileSync('src/ui/glass.css', 'utf8'));
  assert.equal(decl(css, ':where([data-glass]), .dk-bar', '--text-3'), 'var(--glass-ink-3)');
  assert.equal(decl(css, ':root', '--glass-ink-3'), 'var(--text-3)', 'the light looks keep their ink');
  assert.equal(decl(css, ':root[data-theme="dark"]', '--glass-ink-3'), 'color-mix(in srgb, var(--text-3) 80%, var(--text))');
  assert.equal(decl(noComments(readFileSync('src/ui/styles/app-03-layouts.css', 'utf8')), ':root', '--pz-frost'), '66%', 'the frost is unchanged (glass.md)');
  // (the review's ground: the liver at .72 over the plate, under the surface at 66 %, Dark #846F67; every dark look over it)
  const hex = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255);
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (c: number[]) => 0.2126 * lin(c[0]!) + 0.7152 * lin(c[1]!) + 0.0722 * lin(c[2]!);
  const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v * k + b[i]! * (1 - k));
  const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
  const fig = hex('#846F67');
  const dark: Record<string, [string, string, string]> = { dark: ['#242321', '#EEEBE5', '#A69E95'], navy: ['#161E30', '#E9EDF6', '#8F99B3'], black: ['#0D0D0E', '#F4F4F5', '#9C9CA4'] };
  for (const [id, [s, t, t3]] of Object.entries(dark)) {
    const ground = mix(hex(s), fig, 0.66);
    assert.ok(ratio(mix(hex(t3), hex(t), 0.8), ground) >= 4.5, `${id}: the glass ink reads at 4.5 : 1`);
  }
});

test('the Chart\'s change of the HVPG is ink both ways, the arrow tells the way (I-08)', () => {
  const css = noComments(readFileSync('src/ui/bigtime/chart-head.css', 'utf8'));
  assert.equal(decl(css, '.ch-delta:is([data-dir="up"], [data-dir="down"])', 'color'), 'var(--text)');
});
