// Cards is shelved (owner, 1 Dec 2026, 7:44 PM ET: "let's switch off for now and delete later"; PLAN /mnt/project-files/reviews/2026-12-02-shelve-widgets/PLAN.md option 1).
// Settings › Diagnostics › Cards is off by default, and while it is off: no Cards button, tab, key, guide row or Search row; nothing opens Cards, nothing is pinned, no card is in use
// (so no widget puts a device on the figure and the clicked card stands in the left column again), nothing is saved over the pins kept on this device, and the cards' own code is never
// read in. Turned on, everything comes back as it was, the kept pins with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() };
// (pins kept from an earlier visit, as an owner who used Cards on 1 Dec has them)
store.set('pps3d.widgets.v1', JSON.stringify({ pinned: ['profile', 'doppler'], tune: { fibroscan: { organ: 'spleen' } } }));

const { DEFAULTS, parseSettings, useSettings } = await import('../src/state/settings.ts');
const { useWidgets, cardsOn } = await import('../src/ui/widgets/store.ts');
const src = (p: string) => readFileSync(p, 'utf8');

test('Cards is off by default, with no saved choice, a damaged one or a save from before the switch', () => {
  assert.equal(DEFAULTS.showCards, false);
  assert.equal(parseSettings(null).showCards, false);
  assert.equal(parseSettings('{not json').showCards, false);
  assert.equal(parseSettings(JSON.stringify({ look: 'dark', lookChosen: true })).showCards, false);
  assert.equal(parseSettings(JSON.stringify({ showCards: 'yes' })).showCards, false, 'only a real boolean counts');
  assert.equal(parseSettings(JSON.stringify({ showCards: true })).showCards, true, 'a choice is kept');
  assert.equal(cardsOn(), false);
});

test('while off: nothing opens Cards, nothing is pinned or in use, and the kept pins are not touched', () => {
  const kept = store.get('pps3d.widgets.v1');
  const w = useWidgets.getState();
  assert.deepEqual(w.pinned, [], 'the pins kept on this device do not stand');
  w.toggle(); assert.equal(useWidgets.getState().open, false, 'Cards does not open (the C key and Search call this)');
  w.show('doppler'); assert.equal(useWidgets.getState().open, false);
  w.pin('fibroscan'); assert.deepEqual(useWidgets.getState().pinned, []);
  w.setInUse('fibroscan'); assert.equal(useWidgets.getState().inUse, null, 'no widget card is in use, so none puts its device on the figure (probes/bind-tests.ts)');
  w.setTune('fibroscan', { organ: 'liver' }); w.unpin('profile');
  assert.equal(store.get('pps3d.widgets.v1'), kept, 'nothing is saved over the kept pins and backs');
});

test('turned on, the kept pins come back; turned off again, Cards shuts and every card leaves without saving', () => {
  useSettings.getState().set('showCards', true);
  assert.deepEqual(useWidgets.getState().pinned, ['profile', 'doppler']);
  assert.equal(useWidgets.getState().tune.fibroscan?.organ, 'spleen');
  useWidgets.getState().toggle(); assert.equal(useWidgets.getState().open, true);
  const kept = store.get('pps3d.widgets.v1');
  useSettings.getState().set('showCards', false);
  const s = useWidgets.getState();
  assert.deepEqual({ open: s.open, pinned: s.pinned, inUse: s.inUse, worked: s.worked }, { open: false, pinned: [], inUse: null, worked: null });
  assert.equal(store.get('pps3d.widgets.v1'), kept);
  assert.equal(parseSettings(store.get('pps3d.settings.v1') ?? null).showCards, false, 'the choice is saved');
  useSettings.getState().set('showCards', true); useSettings.getState().reset();
  assert.equal(useSettings.getState().showCards, false, 'Reset everything shelves Cards again');
});

test('while off, no way into Cards shows: top bar, phone tab, guide row, Search rows', async () => {
  for (const [file, fn] of [['src/ui/shell/TopBar.tsx', 'CardsAct'], ['src/ui/shell/ThumbBar.tsx', 'CardsTab']] as const) {
    const body = src(file).split(`function ${fn}()`)[1]!.split('\n}\n')[0]!;
    assert.match(body, /if \(!useSettings\(\(s\) => s\.showCards\)\) return null;/, `${fn} stands only while Cards is on`);
  }
  assert.match(src('src/ui/shell/HelpSheets.tsx'), /!\(s\.keys === 'C' && !cardsOn\)/, 'the guide leaves out C');
  const { buildCommands } = await import('../src/ui/search/commands.ts');
  (await import('../src/engine/store.ts')).setParams((await import('../src/engine/hales/portal/scenario.js')).defaultParams());
  const off = buildCommands(() => undefined);
  assert.ok(!off.some((c) => c.group === 'Cards' || (c.group === 'View' && c.title === 'Cards')), 'no Cards rows in Search');
  useSettings.setState({ showCards: true });
  assert.ok(buildCommands(() => undefined).some((c) => c.group === 'View' && c.title === 'Cards'), 'they come back when it is on');
  useSettings.setState({ showCards: false });
});

test('while off the cards\' code is never read in: the layer is not in the boot entry and comes only once Cards is on', () => {
  const layer = src('src/ui/widgets/WidgetsLayer.tsx');
  assert.match(layer, /const want = useWidgets\(\(s\) => s\.open \|\| s\.pinned\.length > 0\);/);
  assert.match(layer, /return seen \? <CardBoundary/);
  // (warmWidgets is the only other reader, and only the Cards button and tab call it, which do not stand while Cards is off)
  for (const [file, fn] of [['src/ui/shell/TopBar.tsx', 'CardsAct'], ['src/ui/shell/ThumbBar.tsx', 'CardsTab']] as const) {
    const [head, rest] = src(file).split(`function ${fn}()`) as [string, string];
    const body = rest.split('\n}\n')[0]!, after = rest.slice(body.length);
    assert.ok(/warmWidgets/.test(body), `${fn} warms the cards`);
    assert.ok(!/warmWidgets/.test(after) && !/^\s*(?!const warmWidgets)[^\n]*warmWidgets/m.test(head), `${file} calls warmWidgets only in ${fn}`);
    assert.match(head, /const warmWidgets = \(\): void => \{ void import\('\.\.\/widgets\/WidgetsLayer\.tsx'\)/, `${file} reads the layer in only when asked`);
    assert.doesNotMatch(head, /^import[^\n]*widgets\/WidgetsLayer/m);
  }
  // (Shell reads the layer in only once Cards has been on in this visit, so it is not in the boot entry: tests/boot-entry.test.ts counts the files)
  const shell = src('src/ui/shell/Shell.tsx');
  assert.doesNotMatch(shell, /^import[^\n]*widgets\/WidgetsLayer/m);
  assert.match(shell, /if \(cardsOn && !cardsSeen\) setCardsSeen\(true\);/);
  assert.match(shell, /\{cardsSeen && <Suspense fallback=\{null\}><WidgetsLayer thumb=\{thumb\} \/><\/Suspense>\}/);
});

test('the switch sits in Settings › Diagnostics on every build', () => {
  assert.match(src('src/ui/settings/SettingsSheet.tsx'), /\{sec\.title === 'Diagnostics' \? <CardsRow \/> : null\}/);
});
