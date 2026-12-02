// One menu at a time (UI production audit, 2 Dec 2026): the figure's right-click menu kept a store of its own, so Settings or the lens menu could stand open under it,
// and opening one of them left it up. It now takes the place of a menu in the shell's slot and of the slide list, and either of them puts it away. A panel stays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openContextMenu, closeContextMenu, useContextMenu } from '../src/ui/shell/context-menu/store.ts';
import { useShell } from '../src/ui/shell/store.ts';
import { useUi } from '../src/ui/ui-store.ts';

const target = { sel: null, open: () => {} };
const up = () => !!useContextMenu.getState().at;

test('opening the figure menu puts away the menu in the slot and the slide list, and leaves a panel (the Chart) up', () => {
  useShell.getState().open('settings');
  openContextMenu(10, 10, false, target);
  assert.equal(useShell.getState().sheet, null, 'Settings went away');
  assert.ok(up());
  closeContextMenu();
  useUi.getState().setJump(true);
  openContextMenu(10, 10, false, target);
  assert.equal(useUi.getState().jump, false, 'the slide list went away');
  closeContextMenu();
  useShell.getState().open('timeline');
  openContextMenu(10, 10, false, target);
  assert.equal(useShell.getState().sheet, 'timeline', 'a panel in the slot stays');
  closeContextMenu(); useShell.getState().close();
});

test('opening a menu, or the slide list, puts the figure menu away', () => {
  openContextMenu(10, 10, true, target);
  useShell.getState().open('lens');
  assert.ok(!up(), 'the lens menu took its place');
  useShell.getState().close();
  openContextMenu(10, 10, true, target);
  useUi.getState().setJump(true);
  assert.ok(!up(), 'the slide list took its place');
  useUi.getState().setJump(false);
});
