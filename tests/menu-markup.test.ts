import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (p: string) => readFileSync(p, 'utf8');
const baseCss = Object.fromEntries(['app-02-controls', 'app-03-layouts', 'app-07-floating'].map((f) => [f, src(`src/ui/styles/${f}.css`)]));
const allCss = Object.values(baseCss).join('\n');

test('Settings, Help and Search are on the original\'s own markup, which its stylesheet styles', () => {
  const settings = src('src/ui/settings/SettingsSheet.tsx'), menu = src('src/ui/shell/Menu.tsx'), search = src('src/ui/search/SearchSheet.tsx'), help = src('src/ui/shell/HelpSheets.tsx');
  // (the rows themselves are the one Row, surface/Row.tsx, since the UI production audit of 2 Dec: tests/surface-row.test.ts)
  for (const c of ['menu-group', 'menu-title', 'menu-item', '<Row ', 'look-grid', 'look-tile', 'look-chip', 'look-half', 'look-card', 'fig-mp']) assert.ok((settings + menu).includes(c), `${c} in the Settings markup`);
  for (const c of ['menu-group', 'menu-title', 'menu-item', 'look-grid', 'look-tile']) assert.ok(new RegExp(`\\.${c.split(' ')[0]}\\b`).test(allCss), `.${c} is in the original's stylesheet`);
  // (the palette's backdrop, original .pal-back, is the dialog shell's layer since 27 Nov: surface/Dialog.tsx; the box keeps the original's .pal)
  assert.match(search, /<Dialog id="search"[^>]*className="pal"/);
  // lint-ok long-line: as it stood, one word changed
  for (const c of ['pal-top', 'pal-input', 'pal-list', 'pal-item', 'pal-g', 'pal-t', 'pal-h', 'pal-foot', 'pal-empty']) { assert.ok(search.includes(c), `${c} in the palette markup`); assert.ok(new RegExp(`\\.${c}\\b`).test(allCss), `.${c} is in the base stylesheets`); }
  assert.ok(help.includes('menu-credit') && help.includes('<Menu id="help"'), 'Help is an original menu (the one menu shell) with the author\'s credit');
  // the shell keeps the original menu's own classes: `.menu` and the menu's class, `.as-sheet`, `.leaving`, `.sheet-head` > `.sheet-t`, the sheet's `.um-scrim`
  const shell = src('src/ui/surface/Menu.tsx'), skins = src('src/ui/surface/menu-head.ts');
  assert.ok(/menu: \{ base: 'menu', sheet: 'as-sheet from-dock', leaving: 'leaving', head: 'sheet-head', title: 'sheet-t'/.test(skins));
  assert.ok(shell.includes('[s.base, cls, sheet && s.sheet, leaving && s.leaving') && shell.includes('um-scrim'));
  for (const old of ['sh-row', 'sh-find', 'sh-hit-row', 'sh-list', 'sh-fig']) assert.ok(!(settings + search + help).includes(old), `${old} (a 3D-only class) is gone from the Settings, Search and Help markup`);
});
test('the menu is in the page only while it is open, and always leaves by .leaving, never by popping out', () => {
  const menu = src('src/ui/surface/Menu.tsx');
  assert.ok(/usePresence\(open, leaveMs\('menu', mode\)\)/.test(menu) && /leaving && s\.leaving/.test(menu));
  assert.ok(/inert=\{!open\}/.test(menu), 'a menu leaving takes no tap and no focus');
});
