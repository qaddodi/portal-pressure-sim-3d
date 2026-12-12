// Detailed neighbours, and the sharp copies of the lobule a unit's outline touched, were removed on Mohammad's word (8 Dec 2026: "The detailed lobules is just too
// much, I think. Let's revert back to using these vague lobules. It's fine."; docs/approved/lobule-units.md). Every unit keeps the blurred neighbours.
// This fails if the switch, its stored flag, its menu row or the copies come back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { VIEW_ROWS, ROW_LABEL } from '../src/ui/shell/show-rows.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { LAYER_SWITCHES } from '../src/ui/shell/figure-switch.ts';
import { FIGURE_FLAGS } from '../src/ui/debug/packet/state.ts';
import { ORDER } from '../src/scene/compositor.ts';
import * as field from '../src/scene/lobule/field.ts';
import * as geometry from '../src/scene/lobule/geometry.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';

test('no Detailed neighbours: no Show row, no stored switch, no figure switch, no link flag', () => {
  for (const [view, rows] of Object.entries(VIEW_ROWS)) assert.ok(!(rows as readonly string[]).includes('neighbours'), `${view} has no Detailed neighbours row`);
  assert.ok(!('neighbours' in ROW_LABEL), 'no row label');
  assert.ok(!('neighbours' in FIGURE_DEFAULTS), 'no stored switch');
  assert.ok(!(LAYER_SWITCHES as readonly string[]).includes('neighbours'), 'no figure switch');
  assert.ok(!FIGURE_FLAGS.includes('neighbours'), 'the share link carries no such flag');
});

test('no copies of the lobule: every unit keeps the blurred neighbours', () => {
  assert.ok(!('LobuleCopies' in field) && !('LOBULE_COPIES_FS' in field), 'the copies are gone from field.ts');
  assert.ok(!('touchedLobules' in geometry), 'no list of lobules a unit touches');
  assert.ok(!('lobuleCopies' in ORDER), 'no draw band for them');
  assert.equal(existsSync(new URL('./lobule-copies.test.ts', import.meta.url)), false);
  const v = new LobuleView({} as never, { canvas: () => null });
  try {
    assert.ok(!('copies' in v), 'the Lobule has no copies');
    for (const u of geometry.UNIT_IDS) {
      v.setUnit(u); v.setVisible(true); v.update(0);
      const meshes: string[] = []; v.group.traverse((o) => { if ((o as { isMesh?: boolean }).isMesh) meshes.push(o.name); });
      assert.ok(meshes.includes('lobule/field') && !meshes.includes('lobule/copies'), `${u}: the blurred field and nothing in its place`);
    }
  } finally { v.dispose(); }
});
