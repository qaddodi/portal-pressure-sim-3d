// The controls audit's rules (2 Dec 2026), pinned across every place the same code runs: the drain's − and + at 44 px on touch, Figure detail as Soft | Standard | Sharp, one text field,
// the chosen vessel's check, and Help > Touch reading its times from the gesture table.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { HOLD_MS, DOUBLE_TAP_MS } from '../src/ui/surface/gesture.ts';
import { FIGURE_DETAIL } from '../src/state/settings.ts';

const read = (p: string): string => readFileSync(p, 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

test('the drain and the serum albumin steppers are two icon Buttons at --hit (44 on touch, 36 with a mouse) with the value between, one line at every width', () => {
  // (the one instrument layout, 3 Dec 2026: the stepper sits at the right of a settings row; the old 140 px drain column and its stacked 320 px variant went with the drain block)
  const ab = read('src/ui/tests/abdomen/AbdomenPane.tsx');
  assert.equal((ab.match(/<Stepper /g) ?? []).length, 2, 'the drain and the serum albumin share the one Stepper');
  assert.match(ab, /<Button kind="icon" icon="minus" className="ui-b-secondary"/);
  assert.match(ab, /<Button kind="icon" icon="plus" className="ui-b-secondary"/);
  assert.match(read('src/ui/surface/button.css'), /\.ui-b-icon \{ width: var\(--hit\);/, 'an icon button is --hit square');
  const css = read('src/ui/tests/abdomen/abdomen.css');
  assert.match(css, /\.ab-step \{ display: inline-flex; align-items: center;/);
  assert.ok(!/grid-template-areas/.test(css), 'never stacked');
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
  // (the rows live in touch-gestures.ts since 3 Dec, plain data the Guide renders)
  const rows = read('src/ui/shell/touch-gestures.ts');
  assert.match(rows, /\$\{sec\(HOLD_MS\)\}/);
  assert.match(rows, /\$\{sec\(DOUBLE_TAP_MS\)\}/);
  assert.equal(`${(HOLD_MS / 1000).toFixed(1)} s`, '0.4 s');
  assert.equal(`${(DOUBLE_TAP_MS / 1000).toFixed(1)} s`, '0.3 s');
  assert.match(read('src/ui/shell/store.ts'), /helpSection: 'keys' \| 'touch' \| 'present' \| null/);
});
