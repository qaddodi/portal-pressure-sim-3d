// The Show menu's one table (owner, 2 Dec 2026, "keep it, but fix three faults"; docs/approved/show-menu.md): what each view can draw, and where each control lives on a screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VIEWS } from '../src/ui/shell/views.ts';
import { VIEW_ROWS, ROW_LABEL, showRows, showWords } from '../src/ui/shell/show-rows.ts';
import { stainPillOn, STAIN_PILL_MIN_H } from '../src/ui/shell/room.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { groupsFor, flatRows } from '../src/ui/shell/context-menu/model.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const HEIGHTS = [320, 390, 499, 500, 667, 844, 1080];

test('the table names every view, and every row it lists has words in the strings', () => {
  assert.deepEqual(Object.keys(VIEW_ROWS).sort(), VIEWS.map((v) => v.id).sort(), 'a new view has a row list the day it is added');
  const words = new Set<string>([...UI.menus.blood, ...UI.menus.lobule].map((r) => r.label));
  for (const rows of Object.values(VIEW_ROWS)) for (const r of rows) if (r !== 'stain' && r !== 'unit') assert.ok(words.has(ROW_LABEL[r]), `${r} has its words in strings.generated.ts`);
  assert.equal(UI.menus.stain.length, 4, 'the stain is one pick of four');
  // (Lobule drawn as: one pick, its words a section of their own; Mohammad, 8 Dec 2026, docs/approved/lobule-units.md)
  assert.ok(UI.menus.unit.length >= 3 && UI.menus.unit.every((r) => r.section === ROW_LABEL.unit), 'the way the lobule is drawn is one pick');
});

test('Circuit and Anatomy hold the collateral routes, the Lobule its layers and stain, the Sinusoid nothing', () => {
  assert.deepEqual(VIEW_ROWS.circuit, ['collaterals']);
  assert.deepEqual(VIEW_ROWS.anatomic, ['collaterals']);
  assert.deepEqual(VIEW_ROWS.lobule, ['zones', 'lymph', 'bile', 'neighbours', 'unit', 'stain']);
  assert.deepEqual(VIEW_ROWS.sinusoid, []);
});

test('a view with no rows has no Show button, no Show menu on any screen and no Show row in the right-click menu', () => {
  const emptyViews = VIEWS.map((v) => v.id).filter((v) => VIEW_ROWS[v].length === 0);
  assert.deepEqual(emptyViews, ['sinusoid']);
  // the top bar's button: hidden by the stylesheet while the view is the sinusoid (#app.sin-focus), and that class is the shell's for exactly that view
  assert.match(read('src/ui/styles/app-03-layouts.css'), /#app\.sin-focus :is\([^)]*#btnBlood[^)]*\)\s*\{\s*display: none !important/);
  assert.match(read('src/ui/shell/Shell.tsx'), /view === 'sinusoid' \? ' sin-focus' : ''/);
  // the phone's Show tab leaves the sinusoid for the lobule instead of opening a sheet
  assert.match(read('src/ui/shell/ThumbBar.tsx'), /view === 'sinusoid' && \(c\.id === 'treat' \|\| c\.id === 'tests' \|\| c\.id === 'show'\)\) goToView\('lobule'\)/);
  // and no menu is mounted for it where nothing else is in it (the zoom pill's Fit and Turn are the phone's)
  assert.match(read('src/ui/shell/ShowMenu.tsx'), /if \(!rows\.length && !own\) return null;/);
  for (const h of HEIGHTS) {
    assert.deepEqual(showRows('sinusoid', h), []);
    const groups = groupsFor({ kind: 'empty', view: 'sinusoid', verbs: new Set(), show: showRows('sinusoid', h) });
    assert.ok(!flatRows(groups).some((r) => r.id === 'show'), `no Show row in the sinusoid at ${h} px`);
  }
});

test('the stain has one home on a screen: the pill where it stands, the Show menu where it does not', () => {
  for (const view of VIEWS.map((v) => v.id)) {
    for (const h of HEIGHTS) {
      const inShow = showRows(view, h).includes('stain'), onPill = stainPillOn(view, h);
      assert.ok(!(inShow && onPill), `${view} at ${h} px: the stain is in Show and on the pill`);
      if (VIEW_ROWS[view].includes('stain')) assert.ok(inShow || onPill, `${view} at ${h} px: the stain has a home`);
      else assert.ok(!inShow && !onPill, `${view} at ${h} px: a view with no stain shows none`);
    }
  }
  assert.deepEqual(showRows('lobule', STAIN_PILL_MIN_H), ['zones', 'lymph', 'bile', 'neighbours', 'unit'], 'the pill is up: Show holds five switches and the way the lobule is drawn');
  assert.deepEqual(showRows('lobule', STAIN_PILL_MIN_H - 1), ['zones', 'lymph', 'bile', 'neighbours', 'unit', 'stain'], 'a phone on its side has no pill: Show keeps the stain');
});

test('the right-click Figure row says what Show holds on this screen', () => {
  assert.equal(showWords(showRows('lobule', 844)), 'Zones, Lymph, Bile, Neighbours, Units');
  assert.equal(showWords(showRows('lobule', 390)), 'Zones, Lymph, Bile, Neighbours, Units, Stain');
  assert.equal(showWords(showRows('anatomic', 844)), 'Collateral routes');
});

test('Show carries no section header, and ends with a row that goes to Settings (labels, flow arrows)', () => {
  const menu = read('src/ui/shell/ShowMenu.tsx');
  assert.ok(!/title = lobule/.test(menu) && !/On the figure/.test(menu), 'no "On the figure" or "On the lobule" header over a one-group menu');
  assert.match(menu, /onClick=\{\(\) => useShell\.getState\(\)\.open\('settings'\)\}/);
  assert.deepEqual(UI.menus.showMore.map((r) => r.label), ['Labels and flow arrows']);
  assert.ok(!UI.topbar.find((b) => b.id === 'btnBlood')!.title!.includes('what the figure draws'), 'the tooltip does not claim the labels and arrows');
});
