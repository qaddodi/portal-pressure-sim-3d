// The controls audit's rules (2 Dec 2026), pinned across every place the same code runs: the drain's − and + at 44 px on touch, Figure detail as Soft | Standard | Sharp, one text field,
// the chosen vessel's check, and Help > Touch reading its times from the gesture table.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { HOLD_MS, DOUBLE_TAP_MS } from '../src/ui/surface/gesture.ts';
import { FIGURE_DETAIL } from '../src/state/settings.ts';
import { fitPlace } from '../src/ui/tests/pane-need.ts';

const read = (p: string): string => readFileSync(p, 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

test('the drain stepper on touch is one line like the serum albumin one: a 140 px column, both buttons --hit, the litres between; only a 320 px phone stacks it', () => {
  const css = read('src/ui/styles/app-08-cards.css');
  const at = css.indexOf("The drain's − and + on touch");
  assert.ok(at > 0, 'the touch rule is there');
  const block = css.slice(at, css.indexOf('/* A 320 px phone', at));
  const [wide, narrow] = block.split('@container ab-pane (max-width: 281px)');
  assert.ok(narrow, 'the narrow variant is a container query on the Tests pane (no raw width query: layout-class ratchet)');
  assert.match(wide, /@media \(pointer: coarse\)/);
  assert.match(wide, /minmax\(140px, 1fr\)/, 'the column holds two 44 px buttons and "10.0 L"');
  assert.match(wide, /\.ab-dp-sb, [^{]*\.ab-dp-sb \{ min-width: 44px; min-height: var\(--hit\); \}/);
  assert.match(wide, /\.ab-dp-vol \{ min-height: var\(--hit\); \}/);
  assert.ok(!/grid-template-areas/.test(wide), 'one line: no stacking above 340 px');
  assert.match(narrow, /grid-template-areas: "v v" "m p"/, 'the 320 px phone: litres over the two buttons');
  assert.match(narrow, /minmax\(88px, 1fr\)/);
  assert.match(wide, /\.ab-dp-vol\.ab-sa \{ width: 150px; \}/);
  const ab = read('src/ui/tests/abdomen/AbdomenPane.tsx');
  assert.equal((ab.match(/<Stepper /g) ?? []).length, 2, 'the drain and the serum albumin share the one Stepper');
});

test('the pane the narrow drain stepper queries: 281 px is the Tests sheet of a phone under 340 px, from the layout code', () => {
  const pane = (w: number, h: number): number => {
    const vp = { w, h, safe: { top: 0, bottom: 0, left: 0, right: 0 } } as Parameters<typeof fitPlace>[0];
    const r = fitPlace(vp, 'phone-portrait', { sheetSize: 0 }, 'abdomen', 'liver').place;
    assert.equal(r.kind, 'sheet');
    return r.rect.w - 40;   // (.dock-pane padding 20 + 20, app-06-plate.css)
  };
  assert.equal(pane(320, 568), 264, 'a 320 px phone: the pane is 264 px wide, under 281 (stacked)');
  assert.ok(pane(339, 700) <= 283 && pane(339, 700) > 281 - 3, 'the edge');
  for (const [w, h] of [[360, 740], [375, 667], [390, 844], [430, 932]] as const) assert.ok(pane(w, h) > 281, `${w} px phone: one line`);
  for (const w of [320, 330, 335]) assert.ok(pane(w, 600) <= 281, `${w} px phone: stacked`);
  assert.match(read('src/ui/styles/app-08-cards.css'), /dock-pane:has\(> \.instrument-view\.ab\) \{ container-name: ab-pane; \}/);
  assert.match(read('src/ui/styles/app-08-cards.css'), /@container ab-pane \(max-width: 281px\)/);
});

test('the vessel picker loads its own look: VesselMenu imports flip.css, so Tests > Doppler never draws it bare', () => {
  assert.match(read('src/ui/cards/back/VesselMenu.tsx'), /import '\.\/flip\.css';/);
  const css = read('src/ui/cards/back/flip.css');
  assert.match(css, /\.wg-vbtn svg \{ width: 16px; height: 16px;/);
  assert.match(css, /\.wg-vbtn \{[^}]*border: 0; background: none/);
});

test('Figure detail is the one Seg of the three steps, in every place Settings draws it', () => {
  const sheet = read('src/ui/settings/SettingsSheet.tsx');
  assert.match(sheet, /<Seg className="fig-mp" label="Figure detail" options=\{options\}/);
  assert.ok(!sheet.includes('ts-reset'), 'the − name + stepper is gone');
  assert.deepEqual(FIGURE_DETAIL.map((f) => f.name), ['Soft', 'Standard', 'Sharp']);
  assert.match(sheet, /FIGURE_DETAIL\.map\(\(f, i\) => \(\{ value: String\(i\)/, 'a part for every step, none skipped');
});

test('one text field: no source file types into a bare <input type="text|search"> but surface/parts.tsx', () => {
  const bad = walk('src').filter((p) => /\.tsx$/.test(p) && p !== 'src/ui/surface/parts.tsx').filter((p) => /<input[^>]*type="(text|search)"/.test(read(p)));
  assert.deepEqual(bad, [], 'use <Field> (surface/parts.tsx)');
  const parts = read('src/ui/surface/parts.tsx');
  for (const a of ['autoComplete="off"', 'autoCorrect="off"', 'spellCheck={false}']) assert.ok(parts.includes(a), a);
  for (const p of ['src/ui/search/SearchSheet.tsx', 'src/ui/menu/UMenu.tsx', 'src/ui/deck/DeckDialogs.tsx']) assert.match(read(p), /<Field /, p);
});

test('the chosen vessel carries the one check (aria-current), as every list', () => {
  const v = read('src/ui/cards/back/VesselMenu.tsx');
  assert.match(v, /aria-current=\{v\.id === value \? 'true' : undefined\}/);
  assert.ok(v.includes('{CHECK}') && v.includes("from '../../surface/Row.tsx'"));
});

test('Help > Touch: a row under the keys, a section, and its times are the gesture table\'s', () => {
  const help = read('src/ui/shell/HelpSheets.tsx');
  assert.match(help, /label === 'Keyboard shortcuts' \? \[<MenuItem key="Touch"/);
  assert.match(help, /data-sec="touch"/);
  assert.match(help, /\$\{sec\(HOLD_MS\)\}/);
  assert.match(help, /\$\{sec\(DOUBLE_TAP_MS\)\}/);
  assert.equal(`${(HOLD_MS / 1000).toFixed(1)} s`, '0.4 s');
  assert.equal(`${(DOUBLE_TAP_MS / 1000).toFixed(1)} s`, '0.3 s');
  assert.match(read('src/ui/shell/store.ts'), /helpSection: 'keys' \| 'touch' \| 'present' \| null/);
});
