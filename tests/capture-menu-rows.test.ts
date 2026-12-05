// The captures wait for the menu's rows by one selector (capture-settle.ts MENU_ROWS). It named the Settings and Help menus' rows (`.menu-group, .menu-item`, shell/Menu.tsx), not the main menu's, so every capture's wait for
// the menu ran to its limit and said "the menu has not opened yet" over a menu that stood open (daily picture check, 5 Dec 2026). This pins the selector to a class the menu renders,
// and that no capture names its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { MENU_ROWS } from '../src/ui/menu/menu-rows.ts';

test('the captures wait for a class the menu renders', () => {
  const menu = readFileSync(new URL('../src/ui/menu/UMenu.tsx', import.meta.url), 'utf8');
  assert.ok(/^\.[a-z-]+$/.test(MENU_ROWS), 'one class');
  assert.ok(new RegExp(`className="${MENU_ROWS.slice(1)}[" ]`).test(menu), `${MENU_ROWS} is not a class UMenu.tsx renders`);
});

test("no capture waits on the Settings rows for the main menu", () => {
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.ts') ? [`${d}/${e.name}`] : []));
  const dirs = ['../src/ui/debug', '../src/debug'].map((d) => new URL(d, import.meta.url).pathname);
  const hits = dirs.flatMap(walk).filter((f) => /\.menu-group|\.menu-item/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});
