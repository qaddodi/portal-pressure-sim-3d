// Wedge routes was removed on Mohammad's word (8 Dec 2026: "remove the entirity of this wedge routes; it SUCKS"; docs/approved/wedge-routes.md).
// This fails if the layer, its Show switch, its stored switch or a slide's ask for it comes back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { VIEW_ROWS, ROW_LABEL } from '../src/ui/shell/show-rows.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { LAYER_KEYS, SLIDE_OWNED_LAYERS } from '../src/ui/deck/procs-plan.ts';
import { LAYER_SWITCHES } from '../src/ui/shell/figure-switch.ts';
import { DECK as hvpg } from '../src/decks/hp/data/hvpg.copied.ts';
import { DECK as lobuleDeck } from '../src/decks/hp/data/lobule.copied.ts';

const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the lobule has no wedge layer: no file, no Show row, no stored switch, no layer key', () => {
  assert.equal(existsSync(new URL('../src/scene/lobule/wedge.ts', import.meta.url)), false, 'the layer\'s file is gone');
  for (const [view, rows] of Object.entries(VIEW_ROWS)) assert.ok(!(rows as readonly string[]).includes('wedge'), `${view} has no wedge row`);
  assert.ok(!('wedge' in ROW_LABEL), 'no row label');
  assert.ok(!('wedge' in FIGURE_DEFAULTS), 'no stored switch');
  assert.ok(!(LAYER_KEYS as readonly string[]).includes('wedge'), 'no layer key');
  assert.ok(!(SLIDE_OWNED_LAYERS as readonly string[]).includes('wedge'), 'no slide-owned layer');
  assert.ok(!(LAYER_SWITCHES as readonly string[]).includes('wedge'), 'no figure switch');
});

test('no slide asks for it and no source names it', () => {
  for (const deck of [hvpg, lobuleDeck]) for (const s of (deck as { slides: { id: string; layers?: string[] }[] }).slides) assert.ok(!(s.layers ?? []).includes('wedge'), `${s.id} asks for the wedge layer`);
  for (const f of ['src/scene/lobule/view.ts', 'src/scene/lobule/strands.ts', 'src/ui/shell/Shell.tsx', 'src/ui/shell/ShowMenu.tsx', 'src/ui/shell/icon-paths.ts', 'src/ui/shell/context-menu/model.ts', 'src/ui/shell/context-menu/ContextMenu.tsx']) {
    const t = read(f);
    assert.ok(!/WedgeRoutes|septumTones|Wedge routes|lobule\/wedge/.test(t), `${f} still names the layer`);
  }
  assert.ok(!read('src/ui/strings.generated.ts').includes('Wedge routes'), 'no menu string');
});
