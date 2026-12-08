// The right-click menu's submenus (owner, 2 Dec 2026: "submenus in right click menus don't work"; docs/approved/context-menu.md). A row with a chevron opens its submenu IN PLACE of the list, under a
// Back row. The rule pinned here is general: a chevron is only ever on a row that SUBMENUS can open, in every view, on every screen height, and the submenu has rows to show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIEWS } from '../src/ui/shell/views.ts';
import { showRows } from '../src/ui/shell/show-rows.ts';
import { BACK_ROW, SUBMENUS, STAIN_ORDER, flatRows, groupsFor, showAct, submenuKey, type CmKind, type CmShowState } from '../src/ui/shell/context-menu/model.ts';
import { readFileSync } from 'node:fs';
import { STAIN_ID } from '../src/ui/shell/figure-switch.ts';
import { UI } from '../src/ui/strings.generated.ts';

const HEIGHTS = [390, 500, 844];
const KINDS: CmKind[] = ['empty', 'lobule', 'organ', 'edge'];
const OFF: CmShowState = { collaterals: false, zones: false, lymph: true, bile: true, wedge: false, stain: 'gross' };

test('every chevron row has a submenu with rows, in every view, kind and height', () => {
  let chevs = 0;
  for (const v of VIEWS.map((x) => x.id)) for (const h of HEIGHTS) for (const kind of KINDS) {
    const show = showRows(v, h);
    const rows = flatRows(groupsFor({ kind, view: v, verbs: new Set(), show, organ: 'liver', edge: 'PV' }));
    for (const r of rows.filter((x) => x.chev)) {
      chevs++;
      assert.ok(r.id in SUBMENUS, `${v}/${kind}/${h}: "${r.label}" has a chevron but no submenu`);
      assert.ok(flatRows(SUBMENUS[r.id]!(show, OFF)).length > 0, `${v}/${kind}/${h}: "${r.label}" opens an empty submenu`);
    }
  }
  assert.ok(chevs > 0, 'the walk met the Figure row');
});

test('the Figure submenu lists what Show holds here, every switch says its state on and off, and Settings is not in it', () => {
  const lobule = flatRows(SUBMENUS.show!(showRows('lobule', 844), { ...OFF, zones: true, bile: false })).filter((r) => !r.id.startsWith('show:unit:'));
  assert.deepEqual(lobule.map((r) => r.id), ['show:zones', 'show:lymph', 'show:bile', 'show:wedge']);
  assert.deepEqual(lobule.map((r) => r.on), [true, true, false, false], 'a switch carries true or false, never nothing');
  // (Lobule drawn as: one pick under its own heading, as the stain, the one picked marked "on"; docs/approved/lobule-units.md)
  const units = SUBMENUS.show!(showRows('lobule', 844), { ...OFF, unit: 'acinus' }).find((g) => g.title === 'Lobule drawn as')!;
  assert.deepEqual(units.rows.map((r) => [r.id, r.hint]), [['show:unit:classic', undefined], ['show:unit:portal', undefined], ['show:unit:acinus', 'on']]);
  // (a phone on its side has no pill: the stain pick is in the submenu, one row per stain, the chosen one "on")
  const side = flatRows(SUBMENUS.show!(showRows('lobule', 390), { ...OFF, stain: 'hne' }));
  assert.deepEqual(side.filter((r) => r.id.startsWith('show:stain:')).map((r) => r.id), STAIN_ORDER.map((s) => `show:stain:${s}`));
  assert.equal(side.find((r) => r.id === 'show:stain:hne')!.hint, 'on');
  assert.equal(side.find((r) => r.id === 'show:stain:gross')!.hint, undefined);
  assert.deepEqual(flatRows(SUBMENUS.show!(showRows('anatomic', 844), OFF)).map((r) => [r.id, r.on]), [['show:collaterals', false]]);
  for (const v of VIEWS.map((x) => x.id)) for (const h of HEIGHTS) assert.ok(!flatRows(SUBMENUS.show!(showRows(v, h), OFF)).some((r) => r.id === 'show:settings'), 'no Settings row in the right-click submenu');
});

test('the stain picks in the submenu are the stain pill\'s own, in the same order and words', () => {
  assert.deepEqual(UI.menus.stain.map((r) => STAIN_ID[r.label]), [...STAIN_ORDER]);
});

test('keys: right arrow and Enter open a chevron row, left arrow and Esc go back out of a submenu', () => {
  const figure = { id: 'show' as const, label: 'x', chev: true }, plain = { id: 'reset' as const, label: 'y' };
  assert.equal(submenuKey('ArrowRight', { page: false, hot: figure }), 'open');
  assert.equal(submenuKey('Enter', { page: false, hot: figure }), 'open');
  assert.equal(submenuKey('ArrowRight', { page: false, hot: plain }), null);
  assert.equal(submenuKey('Enter', { page: false, hot: plain }), null, 'Enter on a plain row runs it as before');
  assert.equal(submenuKey('ArrowLeft', { page: true, hot: BACK_ROW }), 'back');
  assert.equal(submenuKey('Escape', { page: true }), 'back', 'Esc leaves the submenu first; a second Esc puts the menu away');
  assert.equal(submenuKey('Escape', { page: false, hot: figure }), null);
  assert.equal(submenuKey('ArrowRight', { page: true, hot: BACK_ROW }), null);
});

test('a Show row flips its switch to the other state or picks its stain', () => {
  assert.deepEqual(showAct('zones', OFF), { do: 'switch', key: 'zones', on: true });
  assert.deepEqual(showAct('lymph', OFF), { do: 'switch', key: 'lymph', on: false });
  assert.deepEqual(showAct('collaterals', { ...OFF, collaterals: true }), { do: 'switch', key: 'collaterals', on: false });
  for (const s of STAIN_ORDER) assert.deepEqual(showAct(`stain:${s}`, OFF), { do: 'stain', pick: s });
  assert.deepEqual(showAct('unit:portal', OFF), { do: 'unit', pick: 'portal' });
  assert.equal(showAct('unit:nope', OFF), null);
  assert.equal(showAct('settings', OFF), null, 'the Settings row is gone from this menu');
  assert.equal(showAct('stain:nope', OFF), null);
  assert.equal(showAct('chevrons', OFF), null, 'only the Show rows');
  // every row id the submenu draws is one showAct knows
  for (const v of VIEWS.map((x) => x.id)) for (const h of HEIGHTS) for (const r of flatRows(SUBMENUS.show!(showRows(v, h), OFF))) assert.ok(showAct(r.id.slice(5), OFF), `${v}/${h}: ${r.id}`);
});

test('every switch row of the menu says on or off: the card\'s switches in Treat and the Show switches, on every target', () => {
  const toggles = new Set(['stent', 'balloon-gas', 'balloon']);
  for (const state of [new Set<string>(), new Set(['stent', 'balloon-gas'])]) {
    const rows = flatRows(groupsFor({ kind: 'edge', view: 'anatomic', verbs: new Set(['stent', 'shunt', 'band', 'balloon-gas', 'balloon', 'occlude', 'remove']), toggles, on: state, edge: 'PV' }));
    for (const r of rows.filter((x) => toggles.has(x.id))) assert.equal(r.on, state.has(r.id), `${r.id} says ${state.has(r.id) ? 'on' : 'off'}`);
    for (const r of rows.filter((x) => !toggles.has(x.id))) assert.equal(r.on, undefined, `${r.id} is a button, not a switch`);
  }
});

test('a switch row wears the one switch (Switch, surface/Row.tsx), the same as Show\'s and every card\'s, not a copy', () => {
  const tsx = readFileSync('src/ui/shell/context-menu/ContextMenu.tsx', 'utf8'), own = readFileSync('src/ui/shell/context-menu/context-menu.css', 'utf8');
  assert.ok(tsx.includes('r.on !== undefined && <Switch on={r.on} />'), 'drawn for every row that carries on, true or false');
  assert.ok(!own.replace(/\/\*[\s\S]*?\*\//g, '').includes('.sw'), 'the menu\'s own stylesheet does not restyle the switch');
  assert.ok(!own.includes('fcm-state'), 'no on and off words');
});
