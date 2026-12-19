// One press, one off state, one corner and one icon ladder for every button (4 Dec UI review K-08, K-09, K-18, K-20; docs/approved/buttons.md "Moves", icons.md).
// Read from the stylesheets, no browser: a rule that writes its own press scale, its own disabled dim, its own button corner or an icon size off the ladder fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const walk = (d: string, ext: RegExp): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p, ext) : ext.test(f) ? [p] : []; });
const CSS = walk('src', /\.css$/).map((f) => ({ f, t: strip(readFileSync(f, 'utf8')) }));
/** The plain rules (selector list, declarations) of a stylesheet's text, at-rule wrappers left aside. */
const rulesOf = function* (f: string, t: string) {
  for (const m of t.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sels = m[1]!.split(/,(?![^(]*\))/).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    yield { f, sels, body: m[2]! };
  }
};
/** Every plain rule of every stylesheet. */
const rules = function* () { for (const { f, t } of CSS) yield* rulesOf(f, t); };
/** The declarations of the rules in `f` (or in its text `t`) whose selector list holds `sel`. */
const ruleBodies = (f: string, sel: string, t = strip(readFileSync(f, 'utf8'))) => [...rulesOf(f, t)].filter((r) => r.sels.includes(sel)).map((r) => r.body);
const decls = (body: string, prop: string) => [...body.matchAll(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, 'g'))].map((d) => d[1]!.replace(/!important\s*$/, '').trim());
/** The last compound of a selector (what the rule styles). */
const lastOf = (s: string) => s.split(/ (?![^(]*\))|>|\+|~/).pop()!.trim();
test('the press and the off state are tokens: --press .97 and --dim-off .45', () => {
  const root = ruleBodies('src/ui/styles/tokens.css', ':root').join(';');
  assert.deepEqual([decls(root, '--press'), decls(root, '--dim-off')], [['.97'], ['.45']]);
});

test('every press scale reads --press (K-09: .92, .94, .96, .97 and .98 were chosen per surface)', () => {
  const bad: string[] = [];
  let seen = 0;
  for (const { f, sels, body } of rules()) {
    if (!sels.some((s) => /:active/.test(s))) continue;
    for (const v of decls(body, 'scale')) { seen++; if (v !== 'var(--press)' && v !== 'none') bad.push(`${f}: ${sels[0]} { scale: ${v} }`); }
  }
  assert.ok(seen >= 6, `the walk found ${seen} press scales`);
  assert.deepEqual(bad, []);
});

test('under Reduce Motion one rule drops every button\'s press scale (K-09: .ac-btn and .order-btn still sank)', () => {
  const reduced = strip(readFileSync('src/ui/a11y/reduced.css', 'utf8'));
  const media = reduced.slice(reduced.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.deepEqual(ruleBodies('src/ui/a11y/reduced.css', ':is(button, [role="button"]):active', media).flatMap((b) => decls(b, 'scale')), ['none']);
  // (no surface keeps a reduce rule of its own for its press: the one rule covers it)
  const own = CSS.filter(({ f, t }) => f !== 'src/ui/a11y/reduced.css' && /prefers-reduced-motion: reduce\)[^{]*\{[^{}]*:active[^{}]*\{\s*scale: none/.test(t)).map((x) => x.f);
  assert.deepEqual(own, []);
});

test('every button kind answers a press in colour outside the hover query (K-08: primary, secondary and danger had only the scale on touch)', () => {
  const css = strip(readFileSync('src/ui/surface/button.css', 'utf8'));
  const outside = css.replace(/@media \(hover: hover\) \{[^{}]*\{[^{}]*\}\s*\}/g, '');
  for (const kind of ['primary', 'secondary', 'text', 'icon', 'danger']) {
    const sel = [`.ui-b.ui-b-${kind}:not(:disabled):active`, `.ui-b-${kind}:not(:disabled):active`];
    const bg = sel.flatMap((x) => ruleBodies('src/ui/surface/button.css', x, outside)).flatMap((b) => decls(b, 'background'));
    assert.equal(bg.length, 1, `${kind} has a press colour on touch`);
  }
});

test('every disabled control dims by --dim-off (K-09: .35, .4, .45 and .5 were chosen per surface)', () => {
  // (an opacity of 1 restores a control that shows its off state another way; the icons inside a disabled Treat tile stay a shade under their words)
  const KEEP = new Set(['src/ui/styles/app-10-thumb-dock.css::is(.ac-btn, .ac-toggle, .drug, .order-chip, .order-btn):disabled :is(svg, .ic)']);
  const bad: string[] = [];
  let seen = 0;
  for (const { f, sels, body } of rules()) {
    const off = sels.filter((s) => /:disabled|\[aria-disabled="true"\]/.test(s.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '')));
    if (!off.length) continue;
    for (const v of decls(body, 'opacity')) {
      seen++;
      if (v !== 'var(--dim-off)' && v !== '1' && !off.some((s) => KEEP.has(`${f}:${s}`))) bad.push(`${f}: ${off[0]} { opacity: ${v} }`);
    }
  }
  assert.ok(seen >= 10, `the walk found ${seen} disabled dims`);
  assert.deepEqual(bad, []);
});

test('the buttons in cards and menus take the one button corner, --r-control (K-18, buttons.md "one radius")', () => {
  // (bars and the One Play keys keep theirs: buttons.md "Bars are unchanged", one-play.md; the Seg-like tracks and a text button with no paint are not in this list)
  const IN_CARD = ['pz-abb', 'bt-act', 'reset-btn', 'chg-go', 'pz-zbtn', 'ui-b'];
  const bad: string[] = [];
  const seen = new Set<string>();
  for (const { f, sels, body } of rules()) {
    for (const s of sels) {
      const last = lastOf(s), c = IN_CARD.find((k) => new RegExp(`\\.${k}(?![\\w-])`).test(last));
      if (!c || /::(before|after)|:focus/.test(last)) continue;
      for (const v of decls(body, 'border-radius')) {
        seen.add(c);
        if (!/^(calc\()?var\(--r-control\)( \/ var\(--pz-z, 1\)\))?$/.test(v) && v !== 'inherit') bad.push(`${f}: ${s} { border-radius: ${v} }`);
      }
    }
  }
  assert.deepEqual([...IN_CARD].filter((c) => !seen.has(c)), [], 'the walk found each button\'s corner');
  assert.deepEqual(bad, []);
});

test('every icon a stylesheet sizes stands on the ladder: 12 (a mark in a dot), 16, 20 or 24 px (K-20, icons.md)', () => {
  const ICON = /(^|[\s>+~(])(svg|\.sh-ic|\.ic|\.rw-check|\.ac-chev|\.ui-b-ic|\.ac-ic|\.bt-tick-ic)(?![\w-])/;
  const bad: string[] = [];
  let seen = 0;
  for (const { f, sels, body } of rules()) {
    const hit = sels.find((s) => ICON.test(' ' + lastOf(s)));
    if (!hit) continue;
    for (const prop of ['width', 'height']) for (const v of decls(body, prop)) {
      seen++;
      const px = [...v.matchAll(/(\d+(?:\.\d+)?)px/g)].map((x) => Number(x[1]));
      if (px.some((n) => ![12, 16, 20, 24].includes(n))) bad.push(`${f}: ${hit} { ${prop}: ${v} }`);
    }
  }
  assert.ok(seen > 40, `the walk found ${seen} icon sizes`);
  assert.deepEqual(bad, []);
});

test('the Chart\'s tick is the family\'s check, not a check drawn with a rotated border (K-20)', () => {
  assert.ok(readFileSync('src/ui/bigtime/Chooser.tsx', 'utf8').includes('<span className="bt-tick" aria-hidden="true"><Icon n="check" className="bt-tick-ic" /></span>'));
  assert.deepEqual(ruleBodies('src/ui/bigtime/bigtime.css', '.bt-tick::after'), [], 'the border tick is gone');
  const ic = ruleBodies('src/ui/bigtime/bigtime.css', '.bt-tick > .bt-tick-ic').join(';');
  assert.deepEqual([decls(ic, 'width'), decls(ic, 'height')], [['var(--ic-mark)'], ['var(--ic-mark)']]);
});

test('Treat\'s procedures and fluids are ruled rows, never tiles: no corner, no box border, no fill on .order-btn (his pick "Rows only", 19 Dec)', () => {
  const own = [...rules()].filter(({ sels }) => sels.includes('.order-btn'));
  const base = own.flatMap(({ body }) => [...decls(body, 'border-radius'), ...decls(body, 'border'), ...decls(body, 'background')]);
  assert.ok(base.length >= 3, 'the walk found the row\'s own declaration');
  const flat = base.includes('0') && base.includes('none'), boxed = base.some((v) => v.includes('px solid'));
  assert.ok(flat, `${base.join(' | ')}`);
  assert.ok(!boxed, 'no all-round box border');
});
