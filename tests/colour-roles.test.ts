import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LOOKS } from '../src/looks/looks.ts';

// R9 (3 Dec, mock A): time and progress are ink, never the accent; accent is for values you set, text actions and focus.
const rule = (css: string, sel: string) => { const m = css.match(new RegExp(`^${sel.replace(/[.]/g, '\\.')} \\{[^}]*\\}`, 'm')); assert.ok(m, sel); return m![0]; };
const over = readFileSync(new URL('../src/ui/css3d-over-2d.css', import.meta.url), 'utf8');

test('the procedure rail is ink: disc, fill, done and current dots, ring', () => {
  for (const sel of ['.pz-prail-go', '.pz-prail-fill', '.pz-prail-dot.done', '.pz-prail-dot.on', '.pz-prail-at > i']) {
    const r = rule(over, sel);
    assert.ok(r.includes('var(--text)'), `${sel} is ink`);
    assert.ok(!/background[^;]*var\(--accent\)|border(-color)?:[^;]*var\(--accent\)/.test(r), `${sel} has no accent paint`);
  }
});

test('From readings and .progress progress are ink', () => {
  const fr = readFileSync(new URL('../src/ui/styles/from-readings.css', import.meta.url), 'utf8');
  const c = readFileSync(new URL('../src/ui/styles/app-02-controls.css', import.meta.url), 'utf8');
  assert.match(rule(fr, '.fr-prog i::after'), /var\(--text\)/);
  assert.match(rule(c, '.progress i.on'), /var\(--text\)/);
  assert.doesNotMatch(rule(c, '.progress i.cur'), /accent/);
});

// Round 2 (his pick A, 3 Dec 2026, mock /mnt/project-files/mocks/2026-12-03-colour-roles-r9/): every copy of each rule, so no stylesheet order brings the old colour back.
const css = (p: string) => readFileSync(new URL(`../src/ui/${p}`, import.meta.url), 'utf8');
const rulesOf = (src: string, sel: string) => [...src.matchAll(new RegExp(`(^|[},]\\s*)${sel.replace(/[.]/g, '\\.')}[^{]*\\{[^}]*\\}`, 'gm'))].map((m) => m[0]);

test('Compare: a rise and a fall are ink in every stylesheet that paints them (the arrow tells the way)', () => {
  for (const p of ['compare/compare.css', 'styles/app-03-layouts.css']) {
    const rs = rulesOf(css(p), '.cmp-table td.d.up');
    assert.ok(rs.length, p);
    for (const r of rs) assert.ok(r.includes('var(--text)') && !/danger|accent/.test(r), `${p}: ${r}`);
    assert.ok(!/td\.d\.down \{[^}]*(accent|danger)/.test(css(p)), `${p}: a fall is not blue`);
  }
});

test('the time-lapse bar and the action card meter are ink on a grey track', () => {
  const pres = css('styles/app-04-presenter.css');
  assert.match(rule(pres, '.pzl-bar'), /background: var\(--border-strong\)/);
  assert.match(rule(pres, '.pzl-bar i'), /background: var\(--text\)/);
  for (const p of ['action/action.css', 'styles/app-03-layouts.css']) {
    const r = rule(css(p), '.ac-meter-fill');
    assert.ok(r.includes('background: var(--text)') && !r.includes('accent'), p);
  }
});

test('Over time draws stays and medicines in ink, never the accent', () => {
  const src = css('bigtime/frame.ts').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
  assert.ok(!/tok\('accent'\)|inkOf\(pal, 'accent'\)/.test(src), 'no accent paint in the Over time frame');
});

test('chart series wear their reading colour, not the accent', async () => {
  const { STENT } = await import('../src/ui/charts/looks2d/chart-looks/stent.js');
  const { SAAG } = await import('../src/ui/charts/looks2d/chart-looks/saag.js');
  const said = (e: unknown) => JSON.stringify(e);
  for (const k of ['stent.tr.area.pressure', 'stent.tr.line.pressure', 'stent.tr.dot.pressure']) assert.ok(said((STENT as any)[k]).includes('"tr-ppg"'), k);
  for (const k of ['stent.drop.s.wall', 'stent.key.dot.wall']) assert.ok(said((STENT as any)[k]).includes('"tr-cav"'), k);
  assert.ok(!said((STENT as any)['stent.gate.band']).includes('accent'), 'gate band');
  assert.ok(said((SAAG as any)['saag.pt']).includes('"text-3"'), 'other SAAG patients');
});

test("Soft's third ink is a visible step from its second, in every copy of the Soft palette", () => {
  const lum = (h: string) => {
    const c = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
  assert.ok(ratio('#463E31', '#585043') >= 1.32, 'a visible step from the second ink');
  assert.ok(ratio('#585043', '#F0E9DC') >= 4.5, 'still AA on the card');
  assert.equal(LOOKS.soft.text3.toUpperCase(), '#585043', 'the figure\'s cards read the new one');
  // (looks.ts reads its UI colours from the look table since 4 Dec, and the key's dead copy in names.copied.ts is gone: tests/palette-one-source.test.ts holds every reader to the table)
  for (const p of ['../src/ui/styles/tokens.css', '../src/ui/charts/looks2d/theme-tokens.js', '../index.html']) {
    const s = readFileSync(new URL(p, import.meta.url), 'utf8');
    assert.ok(!s.includes('514838'), `${p} keeps no old Soft third ink`);
    assert.ok(s.includes('585043'), `${p} has the new one`);
  }
});
