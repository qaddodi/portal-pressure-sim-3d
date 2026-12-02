// More ways into Cards (owner's pick 18, 1 Dec 2026; /mnt/project-files/reviews/2026-12-01-cards-fable/RECS.md): Search finds every card by its name and opens Cards on it (the gallery on
// its group with that card in use on a Mac, the sheet on that card on a phone), the C key opens and closes Cards (Shift C stays the lens key), and the guide lists it.
import './cards-on.ts';   // (Cards is shelved, off by default: this tests the cards themselves, so it turns them on first)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decideKey, type KeyCtx } from '../src/ui/keys/keymap.ts';
import { CARDS } from '../src/ui/widgets/catalogue-list.ts';
import { useWidgets } from '../src/ui/widgets/store.ts';
import { isWiredCommand } from '../src/ui/search/wired.ts';
import { search } from '../src/ui/search/match.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { defaultParams } from '../src/engine/hales/portal/scenario.js';

const ctx = (o: Partial<KeyCtx> = {}): KeyCtx => ({ target: 'page', searchOpen: false, sheetOpen: false, talk: false, keysOn: true, ...o });

test('C opens and closes Cards; Shift C is still the lens; not in a field, a talk, a sheet or with shortcuts off', () => {
  assert.deepEqual(decideKey({ key: 'c' }, ctx()), { type: 'cards' });
  assert.deepEqual(decideKey({ key: 'C', shiftKey: true }, ctx()), { type: 'lens', dir: 1 });
  for (const c of [ctx({ target: 'text' }), ctx({ talk: true }), ctx({ sheetOpen: true }), ctx({ keysOn: false })]) assert.equal(decideKey({ key: 'c' }, c), null);
  assert.match(readFileSync('src/ui/keys/useKeys.ts', 'utf8'), /case 'cards': useWidgets\.getState\(\)\.toggle\(\); break;/);
  assert.ok(UI.shortcuts.some((s) => s.keys === 'C' && /Cards/.test(s.what)), 'the guide lists it');
});

test('every card is a wired Search row found by its own name first, and choosing it opens Cards on that card', async () => {
  const { buildCommands } = await import('../src/ui/search/commands.ts');
  const { useShell } = await import('../src/ui/shell/store.ts');
  const { useReadings } = await import('../src/ui/widgets/readings-store.ts');
  (await import('../src/engine/store.ts')).setParams(defaultParams());
  const cmds = buildCommands(() => undefined);
  assert.ok(isWiredCommand('Cards', CARDS[0]!.name) && isWiredCommand('View', 'Cards'));
  for (const c of CARDS) {
    const row = cmds.find((x) => x.group === 'Cards' && x.title === c.name);
    assert.ok(row?.wired, `${c.name} is a row`);
    const top = search(cmds, c.name, UI.search.emptyOrder)[0]!.c;
    assert.equal(top.title, c.name, `"${c.name}" finds its card first (found ${top.group}/${top.title})`);
    useWidgets.setState({ open: false, worked: null, seek: null }); useReadings.getState().setSection('readings'); useShell.getState().set({ sheet: 'search' });
    row!.run(null);
    const s = useWidgets.getState();
    assert.deepEqual({ open: s.open, card: s.card, group: s.group, worked: s.worked, seek: s.seek }, { open: true, card: c.id, group: c.group, worked: c.id, seek: c.id }, c.name);
    assert.equal(useReadings.getState().section, 'cards'); assert.equal(useShell.getState().sheet, null, 'the search closes');
  }
  const cards = cmds.find((x) => x.group === 'View' && x.title === 'Cards')!;
  useWidgets.setState({ open: false }); cards.run(null); assert.equal(useWidgets.getState().open, true);
});

test('the gallery eases the asked-for card into view once (no jump), then lets it go', () => {
  const ui = readFileSync('src/ui/widgets/WidgetsUi.tsx', 'utf8');
  assert.match(ui, /scrollIntoView\(\{ block: 'nearest', behavior: 'smooth' \}\);\s+useWidgets\.setState\(\{ seek: null \}\);/);
});
