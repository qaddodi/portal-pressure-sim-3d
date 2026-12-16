// 16 Dec review item 16 (06-ui-chrome CHROME-01, CHROME-03, 19-product-ux): the general rules, pinned.
//  1. A menu opened from inside another menu (Help or From readings from the main menu's foot or from Settings) stands by the opener of that chain, never by a fixed button:
//     the shell's `openedFrom` is the first menu of the chain; a key, a link or a panel starts a new chain.
//  2. Help is a row of Settings on every device (it was phone-only; Mac and iPad on its side had it only in the main menu's foot).
//  3. Everything the menus open is findable in Search, and no Search entry is a stand-in: "Home" does something.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultParams } from '../src/engine/hales/portal/scenario.js';

test('a menu opened from a menu is anchored by the first opener of the chain', async () => {
  const { useShell } = await import('../src/ui/shell/store.ts');
  const sh = () => useShell.getState();
  sh().closeAll();
  sh().open('menu');
  assert.equal(sh().openedFrom, null, 'the main menu opened by its own button has nothing before it');
  sh().open('help');
  assert.equal(sh().openedFrom, 'menu', 'Help from the main menu stands by the main menu button');
  sh().open('readings');
  assert.equal(sh().openedFrom, 'menu', 'the chain keeps its first opener through a second hop');
  sh().closeAll();
  sh().open('settings'); sh().open('help');
  assert.equal(sh().openedFrom, 'settings', 'Help from Settings stands by the gear');
  sh().closeAll();
  sh().open('help');
  assert.equal(sh().openedFrom, null, 'Help from a key or a link has no chain: it stands by its own fallback');
  sh().open('search');
  assert.equal(sh().openedFrom, null, 'a dialog starts no chain');
  sh().closeAll();
});

test('Help is a Settings row on every device', async () => {
  const { SECTIONS } = await import('../src/ui/settings/rows.ts');
  const help = SECTIONS.flatMap((s) => s.rows).find((r) => r.row.label === 'Help');
  assert.ok(help, 'the Help row exists');
  assert.ok(!help!.phone, 'and is not phone-only');
});

test('every destination the menus open is findable in Search, and every entry does something', async () => {
  const { buildCommands } = await import('../src/ui/search/commands.ts');
  const { search } = await import('../src/ui/search/match.ts');
  const { HISTORIES } = await import('../src/ui/histories/index.generated.ts');
  const { useShell } = await import('../src/ui/shell/store.ts');
  (await import('../src/engine/store.ts')).setParams(defaultParams());
  const cmds = buildCommands(() => undefined);
  const has = (group: string, title: string) => cmds.some((c) => c.group === group && c.title === title && c.wired);
  for (const h of HISTORIES) {
    assert.ok(has('History', h.name), `history "${h.name}" is in Search`);
    assert.equal(search(cmds, h.name, ['History'])[0]?.c.title, h.name, `"${h.name}" finds itself first`);
  }
  for (const [g, t] of [['App', 'From readings'], ['App', 'Complete Book: Core 12 talks'], ['App', 'Complete Book: All talks'], ['View', 'Over time']] as const) assert.ok(has(g, t), `${t} is in Search`);
  // every wired entry runs something: none is the "not in the app yet" stand-in
  const stand = cmds.filter((c) => c.wired && /not (in|here)|yet/.test(c.hint));
  assert.deepEqual(stand.map((c) => c.title), []);
  // Home: sheets close and the figure is the body again
  const home = cmds.find((c) => c.group === 'App' && c.title === 'Home')!;
  assert.ok(home.wired);
  useShell.getState().open('settings'); useShell.getState().setView('lobule');
  home.run(null);
  assert.equal(useShell.getState().sheet, null);
  assert.equal(useShell.getState().view, 'anatomic', 'Home takes the figure back to the body');
});
