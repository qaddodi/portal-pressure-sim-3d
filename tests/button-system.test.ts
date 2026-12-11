// The one button system (owner's pick B "Ink", 2 Dec 2026; docs/approved/buttons.md). The root causes were no primitive, looks picked by proximity, no place for actions,
// two closes and sizes set by hand; these rules pin the general fix: the kind decides the look and the device the size, one primary at most on a surface, the X is the one
// close. The raw `<button>` count outside the shared layer is the lint rule raw-button (scripts/lint-rules.mjs), whose allowance only goes down.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';
import { BUTTON_KINDS } from '../src/ui/surface/button-kinds.ts';

const read = (p: string) => readFileSync(p, 'utf8');
const walk = (dir: string, out: string[] = []): string[] => {
  for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) walk(p, out); else if (/\.tsx?$/.test(n)) out.push(p); }
  return out;
};
// (top level: a sheet's rules sit in its one @layer)
const rules = (css: string): Map<string, Map<string, string>> => {
  const out = new Map<string, Map<string, string>>();
  postcss.parse(css).walkRules((r) => { const p = r.parent as { type?: string; name?: string; parent?: { type?: string } } | undefined; if (!(p?.type === 'root' || (p?.type === 'atrule' && p.name === 'layer' && p.parent?.type === 'root'))) return; const m = out.get(r.selector) ?? new Map<string, string>(); r.walkDecls((d) => { m.set(d.prop, d.value); }); out.set(r.selector, m); });
  return out;
};

test('five kinds, one height per device, one radius, one type: a kind sets colour only, never its own size', () => {
  assert.deepEqual([...BUTTON_KINDS], ['primary', 'secondary', 'text', 'icon', 'danger']);
  const css = read('src/ui/surface/button.css'), r = rules(css);
  // (the height is the shared tap token, styles/tokens.css: 36 px with a mouse, 44 px on touch)
  const tokens = read('src/ui/styles/tokens.css');
  let mouse = '', touch = '';
  postcss.parse(tokens).walkDecls('--hit', (d) => { if (d.parent?.parent?.type === 'atrule' && (d.parent.parent as { name?: string }).name !== 'layer') touch = d.value; else if (!mouse) mouse = d.value; });
  assert.equal(mouse, '36px', 'a mouse: 36 px');
  assert.equal(touch, '44px', 'touch: 44 px, visible');
  assert.ok(!css.includes('--ui-b-h') && !/--hit\s*:/.test(css), 'the button sets no height token of its own');
  const base = r.get('.ui-b')!;
  assert.equal(base.get('height'), 'var(--hit)');
  assert.equal(base.get('border-radius'), 'var(--r-control)', 'the icon buttons\' 6 px corner (his pick, 4 Dec)');
  assert.match(base.get('font') ?? '', /^600 var\(--t-body\)/, 'Inter 600 at the body size');
  for (const k of BUTTON_KINDS) {
    const own = r.get(`.ui-b-${k}`);
    assert.ok(own, `${k} has its look`);
    for (const p of ['height', 'min-height', 'font', 'font-size', 'border-radius']) assert.ok(!own!.has(p), `${k} sets its own ${p}`);
  }
  // (the icon kind is a square of the one height)
  assert.equal(r.get('.ui-b-icon')?.get('width'), 'var(--hit)');
  // the one two-part control stands on the same height
  assert.match(r.get('.ui-seg > button')?.get('height') ?? '', /var\(--hit\)/);
});

test('one primary at most on a surface, and the X is the one close: no file that draws the X also says Done', () => {
  for (const f of walk('src/ui').filter((p) => !p.includes('/debug/'))) {
    const src = read(f);
    // (an action row holds one surface's actions: one primary in it at most; outside a row a file draws one surface's lone action)
    const rows = src.match(/<ActionRow\b[^]*?<\/ActionRow>/g) ?? [];
    for (const r of rows) assert.ok((r.match(/kind="primary"/g) ?? []).length <= 1, `${f}: an action row with more than one primary`);
    const rest = rows.reduce((t, r) => t.replace(r, ''), src);
    assert.ok((rest.match(/kind="primary"/g) ?? []).length <= 1, `${f}: more than one primary`);
    if (src.includes('<CloseX')) assert.ok(!/>Done<|\.done\}|'Done'/.test(src), `${f}: a Done beside the X`);
  }
});

test('a surface that draws the X says Done nowhere in it, and a card drawn once per item carries no primary (3 Dec review 06 B-19, B-20, T-03)', () => {
  // (a surface is the file that draws its X and every file it imports from its own folder down: the stent rows' Done sat in action/stent/StentPanel.tsx, under the action card's X)
  const imports = (f: string, seen = new Set<string>()): Set<string> => {
    if (seen.has(f)) return seen;
    seen.add(f);
    const dir = f.slice(0, f.lastIndexOf('/'));
    for (const m of read(f).matchAll(/from '(\.\/[^']+\.tsx?)'/g)) imports(join(dir, m[1]!), seen);
    return seen;
  };
  const xs = walk('src/ui').filter((p) => !p.includes('/debug/') && !p.includes('/surface/') && read(p).includes('<CloseX'));
  assert.ok(xs.includes('src/ui/action/ActionCard.tsx'), 'the action card draws the one close');
  for (const x of xs) for (const f of imports(x)) assert.ok(!/>Done<|'Done'|\.done\}/.test(read(f)), `${f}: a Done under ${x}'s X`);
  // (a card drawn once per item never carries the primary: From readings drew one on every open scenario card, so several stood at once; its steps' own Next stays the one primary)
  // (the scenario cards are results-view.js's since the results were rebuilt, option A of 11 Dec 2026; tests/from-readings-results.test.ts checks the mounted buttons)
  const fr = read('src/ui/readings/results-view.js'), card = fr.indexOf("'Open as patient'");
  assert.ok(card > 0 && fr.includes("class: 'frr-card'"), 'the scenario card is where it was');
  assert.match(fr.slice(fr.lastIndexOf("h('button'", card), card), /ui-b-secondary/, 'Open as patient is secondary on every scenario card');
});

test('the old button, switch and 2D toast classes are gone from every sheet and every source: one Button, one Seg, one toast (.sh-toast)', () => {
  const cssFiles = (dir: string, out: string[] = []): string[] => {
    for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) cssFiles(p, out); else if (n.endsWith('.css')) out.push(p); }
    return out;
  };
  const old = /(^|[^-\w])\.(btn|ps-btn|pressure-switch|toast|toast-wrap)(?![-\w])/;
  // (glass.css names .toast in its lists of glass surfaces: the glass tokens are another thread's)
  for (const f of cssFiles('src/ui').filter((p) => p !== 'src/ui/glass.css')) {
    postcss.parse(read(f)).walkRules((r) => { if (r.selectors.some((s) => old.test(s))) assert.fail(`${f}: ${r.selector} styles a class that no source draws`); });
  }
  // (a source that still draws one: JSX class strings, and the copied wizard's own markup)
  for (const f of [...walk('src/ui').filter((p) => !p.includes('/debug/')), 'src/ui/readings/copied/from-readings.copied.js']) {
    const src = read(f);
    assert.ok(!/class(Name)?[:=]\s*\{?[`'"][^`'"]*(^|\s)(btn|ps-btn|pressure-switch)(\s|[`'"])/.test(src), `${f}: draws an old button class`);
  }
  assert.match(read('src/ui/shell/Toast.tsx'), /className="sh-toast"/, 'the one toast is .sh-toast');
});

// A Seg that takes its words' width (.inst-seg, .ch-beats) once cut its parts equal from the sum of the words, so the longer word ran past its part's padding and sat off centre
// (Mohammad, 7 Dec 2026, the Kidney pane: "The sodium fluid not centered well"). Every Seg's part is at least its word and its padding, and no sheet lets one shrink below it.
test('a Seg part is never narrower than its word: min-width max-content in the one Seg sheet, and no sheet sets it back to 0', () => {
  const seg = rules(read('src/ui/surface/button.css')).get('.ui-seg > button');
  assert.equal(seg?.get('min-width'), 'max-content');
  const css = (dir: string, out: string[] = []): string[] => { for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) css(p, out); else if (n.endsWith('.css')) out.push(p); } return out; };
  const back: string[] = [];
  for (const f of css('src')) postcss.parse(read(f)).walkRules((r) => { if (/\.ui-seg[^,{]*>\s*button/.test(r.selector)) r.walkDecls('min-width', (d) => { if (d.value !== 'max-content') back.push(`${f}: ${r.selector}`); }); });
  assert.deepEqual(back, []);
});
