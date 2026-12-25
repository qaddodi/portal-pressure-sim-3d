import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fold, filterRows, emptyNoteOf, stepRow, wordsOf, GROUP_WHERE } from '../src/ui/menu/umenu-logic.ts';
import { stylesheets, parseCss } from './css-parse.ts';
// (the two-list emptyNote is gone, review 4 Dec E-33: the menu's one note is emptyNoteOf; a two-list case is three lists with no histories)
const emptyNote = (tab: 'present' | 'patients', here: number, there: number, q: string) => {
  const { show, text, other } = emptyNoteOf(tab, tab === 'present' ? { present: here, patients: there, histories: 0 } : { present: there, patients: here, histories: 0 }, q);
  return { show, text, other };
};

const src = (p: string) => readFileSync(p, 'utf8');

test('fold and the search match as the menu does', () => {
  assert.equal(fold('Prehepatic'), 'prehepatic');
  assert.equal(fold('Cirrhosis — Décompensated'), 'cirrhosisdecompensated');
  const rows = [{ k: 'a', find: fold('Healthy Normal'), more: fold('Normal adult at rest') }, { k: 'b', find: fold('Cirrhosis'), more: fold('Scarred liver, healthy spleen') }];
  assert.deepEqual([...filterRows(rows, 'cirr')].map((r) => r.k), ['b']);
  assert.deepEqual([...filterRows(rows, '')].map((r) => r.k), ['a', 'b']);
  assert.deepEqual([...filterRows(rows, 'pre hep')].map((r) => r.k), [], 'no row says it');
  // names first: "healthy" is in a's name, so b (whose summary says healthy) is not pulled in
  assert.deepEqual([...filterRows(rows, 'healthy')].map((r) => r.k), ['a']);
  // only when no name matches does the search reach into the summaries
  assert.deepEqual([...filterRows(rows, 'spleen')].map((r) => r.k), ['b']);
  assert.deepEqual(wordsOf('  A  b '), ['a', 'b']);
});

test('the menu forgives a typo and spells out an abbreviation, as Search does (21 Dec, docs/approved/search.md)', () => {
  const rows = [{ k: 't', find: fold('TIPS'), more: '' }, { k: 'p', find: fold('Portal vein thrombosis'), more: '' }, { k: 'c', find: fold('Carvedilol'), more: '' }];
  assert.deepEqual([...filterRows(rows, 'tisp')].map((r) => r.k), ['t']);
  assert.deepEqual([...filterRows(rows, 'carvedilo')].map((r) => r.k), ['c']);
  assert.deepEqual([...filterRows(rows, 'pvt')].map((r) => r.k), ['p']);
  assert.deepEqual([...filterRows(rows, 'xyzzy')].map((r) => r.k), []);
});

test('the "nothing here" note counts the other tab, as its words say', () => {
  assert.deepEqual(emptyNote('present', 0, 2, 'x'), { show: true, text: 'No presentation matches.', other: '2 patients match' });
  assert.equal(emptyNote('patients', 0, 1, 'x').other, '1 presentation matches');
  assert.equal(emptyNote('present', 0, 1, 'x').other, '1 patient matches');
  assert.equal(emptyNote('present', 3, 1, 'x').show, false);
  assert.equal(emptyNote('present', 0, 0, '').show, false, 'an empty field never says nothing matches');
});

test('arrow keys step over the visible rows, and Up from the first goes to the search field', () => {
  assert.equal(stepRow(0, -1, 5), -1);
  assert.equal(stepRow(0, 1, 5), 1);
  assert.equal(stepRow(4, 1, 5), 4);
  assert.equal(stepRow(2, -1, 5), 1);
});

test('every patient group has its words', () => {
  for (const g of ['Yours', 'Normal', 'Prehepatic', 'Presinusoidal', 'Sinusoidal', 'Postsinusoidal', 'Posthepatic', 'Cardiac']) assert.ok(GROUP_WHERE[g], g);
});

test('the main menu is on the .umenu markup and the old sh-* menu is gone', () => {
  const menu = src('src/ui/menu/UMenu.tsx');
  // its frame (.umenu, .sheet, .out), head row (.um-top with .um-x) and scrim are the menu shell's, on the same classes (surface/menu-head.ts MENU_SKINS)
  const shell = src('src/ui/surface/Menu.tsx') + src('src/ui/surface/menu-head.ts');
  const css = ['app-07-floating', 'app-02-controls', 'app-03-layouts'].map((f) => src(`src/ui/styles/${f}.css`)).join('\n');
  for (const c of ['umenu', 'um-top', 'um-search', 'um-q', 'um-x', 'um-tabs', 'um-tab', 'um-cols', 'um-col', 'um-g', 'um-gl', 'um-row', 'um-t', 'um-m', 'um-info', 'um-inline', 'um-foot', 'um-esc', 'um-empty', 'um-link', 'um-pv', 'um-scrim']) {
    assert.ok(menu.includes(c) || shell.includes(c), `${c} in the menu markup`);
    assert.ok(new RegExp(`\\.${c}\\b`).test(css), `.${c} is in the stylesheet`);
  }
  assert.ok(/umenu: \{ base: 'umenu', sheet: 'sheet', leaving: 'out', head: 'um-top', title: '', x: 'um-x' \}/.test(shell));
  // the second grab bar (.um-grab) is gone: it was hidden wherever the menu is a sheet (`html.thumb-ui .umenu.sheet .um-grab`), and the shell draws the one bar
  // (the hiding rule left with the dead-code sweep, 3 Dec 2026: nothing draws .um-grab, so no stylesheet needs it)
  assert.ok(!menu.includes('um-grab'));
  for (const old of ['sh-row', 'sh-tabs', 'sh-lrow', 'sh-pv', 'sh-title', 'Frame']) assert.ok(!menu.includes(old), `${old} (the old menu's markup) is gone`);
  assert.ok(/<Menu id="menu" ctl=\{ctl\} skin="umenu"/.test(menu) && /inert=\{!open\}/.test(shell), 'the menu leaves by .out and takes no tap while it goes');
  assert.ok(/Sheets/.test(src('src/ui/shell/Sheets.tsx')) && src('src/ui/shell/Sheets.tsx').includes('<UMenu />'));
});

test('Help and the other pages are pushed inside Settings, on the .menu-page markup (History is the Chart\'s Story now)', () => {
  const pop = src('src/ui/surface/Menu.tsx'), settings = src('src/ui/settings/SettingsSheet.tsx');
  const css = src('src/ui/styles/app-02-controls.css');
  for (const c of ['menu-root', 'menu-page', 'menu-back', 'pushed']) { assert.ok(pop.includes(c), `${c} in the markup`); assert.ok(new RegExp(`\\.${c}\\b`).test(css), `.${c} is in the stylesheet`); }
  assert.ok(/push\('help'\)/.test(settings) && /push\('advanced'\)/.test(settings), 'the Help and Advanced rows push a page');
  assert.ok(!/openChart/.test(settings) && !/push\('history'\)/.test(settings), 'Settings has no Chart row: the play bar has the one Chart button');
  assert.ok(!/runFeature\('history'/.test(settings) && !/sheet: 'help'/.test(settings), 'neither closes Settings to open its own sheet');
  assert.ok(/inert=\{pushed\}/.test(pop) && /inert=\{!pushed\}/.test(pop), 'the rows under a page take no touch, and a page that has gone takes none');
});

test('a group\'s accent words (New, Import) keep full ink: at rest .76 they fell to 4.06 : 1 in Soft', () => {
  const rules = stylesheets().flatMap(([f, css]) => parseCss(f, css)).filter((r) => r.sel === '.um-gl .um-link');
  assert.equal(rules.flatMap((r) => r.decls).find((d) => d.prop === '--ink-rest')?.value, '1');
});
