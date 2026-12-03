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
  assert.equal(base.get('border-radius'), 'var(--r-inner)', 'the card\'s radius');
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
