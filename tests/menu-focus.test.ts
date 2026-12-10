import { test } from 'node:test';
import assert from 'node:assert/strict';
import { menuFocusTarget } from '../src/ui/surface/dialog-fit.ts';

// Audit 10 Dec, 7.2: a menu took no focus as it opened and gave none back as it closed. Now focus goes to its first row as it opens (never a text field: a phone would raise its
// keyboard for a menu that only opened), else to the menu's own box; Menu.tsx useMenuFocus gives it back to the opener as it closes.
const el = (tagName: string, type?: string) => ({ tagName, getAttribute: (n: string) => (n === 'type' ? type ?? null : null) });

test('focus goes to the first row that is not a text field, else to the menu itself', () => {
  const box = el('DIV'), search = el('INPUT'), row = el('BUTTON'), tick = el('INPUT', 'checkbox');
  assert.equal(menuFocusTarget([search, row], box), row, 'the main menu\'s Search is passed over');
  assert.equal(menuFocusTarget([tick, row], box), tick, 'a switch is a row');
  assert.equal(menuFocusTarget([el('TEXTAREA')], box), box);
  assert.equal(menuFocusTarget([], box), box);
});
