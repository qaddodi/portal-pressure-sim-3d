import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { figureRowsOwner, usesBottomBar } from '../src/ui/shell/room.ts';
import type { DeviceClass } from '../src/ui/layout/device.ts';

// iPhone, 19 Nov 2026 (bf442b6): in the Lobule the Layers sheet drew twice, two panels over each other. The top bar's Layers popover and the foot's Layers sheet both open on
// `sheet === 'layers'`; the top bar's button is hidden on a phone but its popover was still mounted. One owner per layout.
const DEVICES: DeviceClass[] = ['phone-portrait', 'phone-landscape', 'tablet-portrait', 'desktop'];

test('the Show rows have one owner per layout: the foot sheet with the bottom bar, the top bar\'s popover without it', () => {
  for (const d of DEVICES) assert.equal(figureRowsOwner(d), usesBottomBar(d) ? 'sheet' : 'topbar', d);
  assert.equal(figureRowsOwner('phone-portrait'), 'sheet');
  assert.equal(figureRowsOwner('desktop'), 'topbar');
});

test('the top bar\'s popover is not mounted when the sheet owns the rows, and the sheet is mounted only then', () => {
  const menu = readFileSync('src/ui/shell/FigureMenu.tsx', 'utf8'), sheets = readFileSync('src/ui/shell/Sheets.tsx', 'utf8');
  assert.ok(menu.includes("figureRowsOwner(useUi((s) => s.device)) === 'sheet'") && menu.includes('if (bottom) return <button'), 'FigureMenu returns its (hidden) button alone before it reaches its <Menu>');
  assert.ok(menu.indexOf("if (bottom) return") < menu.indexOf('<Menu id="blood"'));
  assert.ok(/figureRowsOwner\(device\) === 'sheet' && !talk && <LayersSheet \/>/.test(sheets));
});

test('no sheet kind is shown by two components at once (one Frame or Menu per kind)', () => {
  const files = ['src/ui/shell/FigureMenu.tsx', 'src/ui/shell/Sheets.tsx', 'src/ui/shell/TopBar.tsx', 'src/ui/shell/PlayBar.tsx', 'src/ui/shell/HelpSheets.tsx', 'src/ui/settings/SettingsSheet.tsx', 'src/ui/history/HistorySheet.tsx', 'src/ui/compare/CompareUi.tsx', 'src/ui/why/WhySheet.tsx'];
  const seen = new Map<string, number>();
  for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/<Frame kind="(\w+)"|<Menu id="(\w+)"/g)) { const k = (m[1] ?? m[2])!; seen.set(k, (seen.get(k) ?? 0) + 1); }
  // one Show menu (owner, 1 Dec 2026): the top bar's is `<Menu id="blood">`, the foot's `<Menu id="layers">`; the owner rule above keeps one of them out
  assert.equal(seen.get('layers'), 1);
  assert.equal(seen.get('blood'), 1);
  for (const [k, n] of seen) assert.equal(n, 1, `${k} is mounted once`);
});

// One Show menu in every view (owner, 1 Dec 2026, "1B 2a 3a 4a 5a"; docs/approved/show-menu.md): a link or the right-click row that names either the old Blood or Layers menu
// opens the one sheet this device keeps the Show rows in, in every view and on every device class.
test('Blood and Layers both open the one Show menu where the device keeps it', async () => {
  const { figureSheet } = await import('../src/ui/shell/room.ts');
  for (const d of DEVICES) assert.equal(figureSheet(d), figureRowsOwner(d) === 'sheet' ? 'layers' : 'blood', d);
  const cm = readFileSync('src/ui/shell/context-menu/ContextMenu.tsx', 'utf8'), share = readFileSync('src/ui/shell/share-wire.ts', 'utf8'), bar = readFileSync('src/ui/shell/TopBar.tsx', 'utf8');
  // (the right-click menu's Figure row opens its submenu in place, 2 Dec 2026: tests/context-menu-submenus.test.ts; a link still names the one Show menu)
  assert.match(cm, /if \(id in SUBMENUS\) \{ setPage\(id\); setLast\(id\); setHot\(1\); return; \}/);
  assert.match(share, /sheet === 'blood' \|\| sheet === 'layers' \? figureSheet\(/);
  assert.equal(bar.match(/<FigureMenu\b/g)?.length, 1, 'one Show button on the top bar, in every view');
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
