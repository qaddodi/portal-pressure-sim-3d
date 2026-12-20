// B10's parity claims (src/parity/b10.ts) held against what the app really does: the look tables a chart reads, the options a chart honours, the mounts the presenter has, the treatment menu, the tiles the card prints.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { CHARTS } from '../src/ui/charts/registry.ts';
import { LOOKS_ASKED } from '../src/ui/charts/looks.ts';
import { CATALOG } from '../src/ui/charts/gallery/catalog.generated.ts';
import { CHART_TOOLS } from '../src/decks/charts.ts';
import { ctxOf } from './charts-helpers.ts';
import {  menuPoints, menuSteps, baseName, ratingTok } from '../src/ui/charts/menu/menu-pure.generated.js';
import { menuOptionsOf } from '../src/ui/charts/menu/menu-types.ts';
import { menuFrame } from '../src/ui/charts/menu/frame.ts';
import { featureOf, CARD_LANDED } from '../src/decks/hp/hooks.ts';
import { ownKeys } from '../src/ui/deck/kit/card-tiles.js';
import { keysFor, tileRows } from '../src/decks/hp/tiles-model.ts';






test('the treatment menu offers what the original rules offer, and draws one dot for each', () => {
  const all = (menuOptionsOf({}) as { id: string }[]).map((m) => m.id);
  assert.ok(all.includes('carvedilol') && all.includes('tips8') && all.includes('warren'));
  assert.ok(!all.includes('recanalization'), 'no clot, nothing to recanalize');
  const clot = (menuOptionsOf({ thrombus: { PV_TRUNK: 0.9 } }) as { id: string }[]).map((m) => m.id);
  assert.ok(clot.includes('recanalization') && !clot.includes('tips8') && !clot.includes('tips10'), 'a clotted trunk: recanalization, no TIPS');
  assert.deepEqual((menuOptionsOf({}, ['carvedilol', 'tips8', 'nope']) as { id: string }[]).map((m) => m.id), ['carvedilol', 'tips8']);
  const opts = menuOptionsOf({}) as { id: string; name: string }[];
  assert.equal((menuSteps(opts) as unknown[]).length, opts.length);
  assert.equal(baseName({ drugs: { carvedilol: true } }), 'As now');
  assert.equal(baseName({}), 'No treatment');
  assert.equal(ratingTok(4), 'ok'); assert.equal(ratingTok(9), 'caution');
  // (PPG red from 10 on its own number (Mohammad, 4 Dec 2026, engine PPG_CUTS); its 12 stays the post-TIPS target only (ruling Q11 A, 3 Dec 2026))
  assert.equal(ratingTok(14), 'danger'); assert.equal(ratingTok(9.9), 'caution'); assert.equal(ratingTok(10), 'danger'); assert.equal(ratingTok(11.9, true), 'ok'); assert.equal(ratingTok(12, true), 'danger');
  const dots = menuPoints(opts, opts.map((_, i) => ({ fp: { ppg: 8 + i, liver: 60 - i, shunt: 0.1 } }))) as unknown[];
  assert.equal(dots.length, opts.length);
  assert.equal(menuPoints(opts, [] as never), null, 'a run that came back short draws nothing');
  const c = ctxOf('light', 330, 'desktop');
  const f = menuFrame({ dots: dots as never, base: { ppg: 14, liver: 62, shunt: 0 }, baseLabel: 'No treatment' }, c).frame;
  assert.equal(f.shapes.filter((s) => s.k === 'circle').length, opts.length + 1, 'a dot for each treatment and the ring');
  assert.match(f.label, /Treatment menu/);
});

test('the features this batch landed are in the readiness table, each held to the thing that does it', () => {
  for (const h of ['tiles', 'tool:menu', 'tool:course']) assert.equal(featureOf(h)?.landed, true, h);
  for (const h of ['tool:menu', 'tool:course']) assert.equal(featureOf(h)?.landed, true, `hook ${h}`);
  for (const h of ['card:chart-foot', 'card:cohort', 'data:graph', 'visual:plane-options']) assert.ok(h in CARD_LANDED, `${h} is held to the file that prints it`);
  assert.ok(readFileSync('src/ui/talk/ToolCard.tsx', 'utf8') + readFileSync('src/ui/talk/ToolCardBody.tsx', 'utf8').includes('<MenuCard'));
  assert.ok(readFileSync('src/ui/cards/CardLayer.tsx', 'utf8').includes('<TilesCard'));
});

test('the tiles card leaves out what the slide\'s own chart shows (ownKeys): a flow-time chart\'s lines on every screen, keepTiles or not (4 Dec: the chart prints them)', () => {
  const s = { tiles: ['pvFlow', 'lsm'], tool: { kind: 'flowtime', lines: ['pv', 'pvFlow'] } };
  assert.deepEqual(ownKeys(s, false), ['lsm']);
  assert.deepEqual(ownKeys(s, true), ['lsm']);
  assert.deepEqual(ownKeys({ ...s, tool: { ...s.tool, keepTiles: true } }, false), ['lsm']);
  // (the FibroScan's liver bar says the platelets when the tiles name them: 4 Dec UI review I-12)
  assert.deepEqual(ownKeys({ tiles: ['lsm', 'plt'], tool: { kind: 'fibroscan' } }, true), []);
  assert.deepEqual(ownKeys({ tiles: ['lsm', 'plt'], tool: { kind: 'fibroscan', bar: false } }, true), ['plt']);
  const spec = { deck: 'd', slide: 's', keys: s.tiles, key: [], delta: null, own: { wide: ownKeys(s, false), phone: ownKeys(s, true) } };
  assert.deepEqual(tileRows(spec, { pvFlow: 1, lsm: 9 }, null, keysFor(spec, false)).map((r) => r.key), ['lsm']);
  assert.deepEqual(tileRows(spec, { pvFlow: 1, lsm: 9 }, null, keysFor(spec, true)).map((r) => r.key), ['lsm']);
});

