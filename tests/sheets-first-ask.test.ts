// The first ask (15 Dec 2026, owner: "if I open a menu as soon as the app loads, it doesn't open, and then never opens at all"). A tap before the sheets' chunk is read in changes the shell's state and shows nothing
// (a busy boot: seconds). The person taps again, and that second tap used to CLOSE what the first had asked for: the menu then came up closed, or not at all, by the luck of the count. The rule, for every opener of every
// sheet and panel (they all go through the store's toggle): while the sheets are not in, a tap on what is already asked is the same ask again, asks the chunk once more, and never closes it; once they are in, a tap
// toggles as ever. Node only (the chunk's read is stood in for).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { useShell, type Place } from '../src/ui/shell/store.ts';
import { sheetsPart, slotStands, sheetsPending, askedWord } from '../src/ui/shell/sheets-load.ts';

const PLACES: Place[] = ['menu', 'settings', 'search', 'help', 'guide', 'show', 'lens', 'speed', 'jump', 'readings', 'timeline', 'compare', 'why'];
const up = (p: Place) => (p === 'compare' || p === 'why' ? useShell.getState().panels[p] : useShell.getState().sheet === p);
const realLoad = sheetsPart.load;
afterEach(() => { sheetsPart.load = realLoad; slotStands(false); sheetsPart.reset(); useShell.getState().closeAll(); });

test('while the sheets are not in, a second tap on an opener keeps what the first asked for and asks the chunk again, for every sheet and panel', () => {
  let asks = 0;
  sheetsPart.load = () => { asks++; return Promise.resolve(false); };
  slotStands(true);
  assert.equal(sheetsPending(), true);
  for (const p of PLACES) {
    useShell.getState().closeAll();
    useShell.getState().toggle(p);
    assert.equal(up(p), true, `${p}: the first tap asks`);
    const before = asks;
    useShell.getState().toggle(p);
    assert.equal(up(p), true, `${p}: the second tap, before the sheets are in, is the same ask, not a close`);
    assert.equal(asks, before + 1, `${p}: and it asks the chunk again`);
  }
});

test('once the sheets are in, or where no slot stands, a tap on an open opener closes it as ever', () => {
  for (const p of PLACES) {
    useShell.getState().closeAll();
    useShell.getState().toggle(p); useShell.getState().toggle(p);
    assert.equal(up(p), false, `${p}: no slot, so the second tap closes`);
  }
  // (the sheets in: the part is held, so nothing is pending)
  slotStands(true);
  (sheetsPart as { get(): unknown }).get = () => ({});
  const ready = sheetsPart.ready;
  sheetsPart.ready = () => true;
  assert.equal(sheetsPending(), false);
  for (const p of PLACES) {
    useShell.getState().closeAll();
    useShell.getState().toggle(p); useShell.getState().toggle(p);
    assert.equal(up(p), false, `${p}: the sheets are in, so the second tap closes`);
  }
  sheetsPart.ready = ready;
});

test('the cue names what is being prepared', () => {
  assert.equal(askedWord('menu'), 'the menu');
  assert.equal(askedWord('settings'), 'Settings');
  assert.equal(askedWord('timeline'), 'this');
  assert.equal(askedWord(null), 'this');
});
