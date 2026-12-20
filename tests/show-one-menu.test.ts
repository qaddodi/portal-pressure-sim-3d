import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { zoomPillUp } from '../src/ui/shell/room.ts';
import { LAYOUT_CLASSES } from '../src/ui/layout/card-rules.ts';
import { SURFACES } from '../src/ui/surface/kinds.ts';
import { sheetName, cleanExtras } from '../src/ui/debug/packet/state.ts';

// iPhone, 19 Nov 2026 (bf442b6): in the Lobule the Layers sheet drew twice, two panels over each other. The top bar's popover and the foot's sheet both opened on the same kind while one of them
// was hidden. Since 2 Dec ("Show everywhere", the UI production audit's W7) there is ONE surface, `show`, and ONE `<Menu id="show">` (shell/ShowMenu.tsx), mounted with the sheets on every screen:
// the menu shell makes it a float under the Show button on a laptop and a sheet from the foot on a phone, so there is no owner to pick and nothing to be mounted twice.

test('Blood and Layers are one surface, `show`, in the one table of surfaces', () => {
  assert.ok('show' in SURFACES && SURFACES.show.kind === 'menu');
  assert.ok(!('blood' in SURFACES) && !('layers' in SURFACES), 'the two old ids are gone');
});

test('the one Show menu is mounted once, with the sheets, and its buttons come from the bar table', () => {
  const code = (p: string) => readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const menu = code('src/ui/shell/ShowMenu.tsx'), sheets = code('src/ui/shell/Sheets.tsx'), bar = code('src/ui/shell/TopBar.tsx');
  assert.equal(menu.match(/<Menu id="show"/g)?.length, 1);
  assert.ok(/!talk && <ShowMenu \/>/.test(sheets), 'mounted with the sheets on every screen, not a talk');
  assert.ok(!/ShowMenu/.test(bar), 'the top bar mounts no menu of its own for Show: its button is generated from the table');
  assert.ok(!/figureRowsOwner|figureSheet|LayersSheet|FigureMenu/.test(menu + sheets + bar), 'no owner rule, no second sheet');
});

test('Fit to screen and Turn upright are Show\'s rows exactly where the zoom pill is not up', () => {
  for (const l of LAYOUT_CLASSES) assert.equal(zoomPillUp(l), l === 'wide' || l === 'phone-side', l);
  const menu = readFileSync('src/ui/shell/ShowMenu.tsx', 'utf8');
  assert.ok(/const own = !zoomPillUp\(useLayout\(\)\);/.test(menu));
  assert.ok(/\{own && <Row lead="fit"/.test(menu));
  assert.ok(/\{own && view === 'circuit' && <Row lead="rotate"/.test(menu));
});

test('no sheet kind is shown by two components at once (one Frame or Menu per kind)', () => {
  const files = ['src/ui/shell/ShowMenu.tsx', 'src/ui/shell/Sheets.tsx', 'src/ui/shell/TopBar.tsx', 'src/ui/shell/PlayBar.tsx', 'src/ui/shell/HelpSheets.tsx', 'src/ui/settings/SettingsSheet.tsx', 'src/ui/compare/CompareUi.tsx', 'src/ui/why/WhySheet.tsx'];
  const seen = new Map<string, number>();
  for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/<Frame kind="(\w+)"|<Menu id="(\w+)"/g)) { const k = (m[1] ?? m[2])!; seen.set(k, (seen.get(k) ?? 0) + 1); }
  assert.equal(seen.get('show'), 1);
  assert.ok(!seen.has('layers') && !seen.has('blood'));
  for (const [k, n] of seen) assert.equal(n, 1, `${k} is mounted once`);
});

// A link made before 2 Dec, or one the right-click row opened, names the old Blood or Layers menu: it opens the one Show menu, on every device class.
test('an old link that names Blood or Layers opens Show', () => {
  assert.equal(sheetName('blood'), 'show');
  assert.equal(sheetName('layers'), 'show');
  assert.equal(sheetName('lens'), 'lens');
  for (const old of ['blood', 'layers', 'show']) assert.equal(cleanExtras({ sheet: old }).sheet, 'show', old);
  assert.equal(cleanExtras({ sheet: 'nonsense' }).sheet, undefined);
  const cm = readFileSync('src/ui/shell/context-menu/ContextMenu.tsx', 'utf8'), share = readFileSync('src/ui/shell/share-wire.ts', 'utf8');
  // (the right-click menu's Show row opens its submenu in place, 2 Dec 2026: tests/context-menu-submenus.test.ts; a link still names the one Show menu)
  assert.ok(/if \(id in SUBMENUS\) \{ setPage\(id\); setLast\(id\); setHot\(1\); return; \}/.test(cm));
  assert.ok(/const name = sheetName\(sheet\);/.test(share));
});

test('the flow arrows are one three-way choice over the two stored switches', async () => {
  const { flowOf } = await import('../src/ui/shell/figure-switch.ts');
  assert.equal(flowOf({ chevrons: false, keyChevrons: false }), 'off');
  assert.equal(flowOf({ chevrons: false, keyChevrons: true }), 'off');
  assert.equal(flowOf({ chevrons: true, keyChevrons: true }), 'main');
  assert.equal(flowOf({ chevrons: true, keyChevrons: false }), 'all');
  const { UI } = await import('../src/ui/strings.generated.ts');
  assert.deepEqual(UI.menus.flow.map((r) => r.label), ['Off', 'Main routes', 'All vessels'], 'the flow arrows live in Settings');
  assert.ok(!UI.menus.blood.some((r) => /Off|Main routes|All vessels/.test(r.label)), 'and no longer in the Show menu');
  assert.deepEqual(UI.menus.labels.map((r) => r.label), ['Key', 'All', 'None', 'Organ names', 'Pressures'], 'the labels live in Settings > Labels');
  assert.ok(!UI.menus.blood.some((r) => /Organ names|Pressure|Key|None/.test(r.label)), 'and no longer in the Show menu');
});

test('flow arrows start on Main routes, and a save from before that default moves to it once (owner, 1 Dec 2026, 3:28 PM ET)', async () => {
  const store: Record<string, string> = { 'pps3d.blood': JSON.stringify({ chevrons: true, keyChevrons: false, chips: false, collaterals: true, labels: true }) };
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } } });
  const before = '../src/scene/blood/options.ts?before-main', after = '../src/scene/blood/options.ts?after-main';   // (a query makes node evaluate the module again)
  const old = (await import(before)) as typeof import('../src/scene/blood/options.ts');
  const b = old.useBlood.getState();
  assert.deepEqual([b.chevrons, b.keyChevrons, b.chips, b.collaterals], [true, true, false, true], 'Main routes; the other choices kept');
  old.useBlood.getState().set({ keyChevrons: false });
  assert.equal(JSON.parse(store['pps3d.blood']!).flowMain, true);
  const again = (await import(after)) as typeof import('../src/scene/blood/options.ts');
  assert.equal(again.useBlood.getState().keyChevrons, false, 'a choice made since is kept');
});
