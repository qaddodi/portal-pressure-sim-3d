// The kidney's data-card tiles (11 Dec 2026, deck review feature 4): urine sodium, renin, renal perfusion pressure and renal blood flow, read like every other tile.
// The numbers are the engine's own kidney record (metrics.kidney, kidney.js kidneyRead) carried in each state's fingerprint, so a slide's tile, the live model's tile and Tests > Kidney print
// one number. Held here: the fingerprint carries them, the tile prints what the Kidney card prints, the words and bars follow the card's rules, a slide that lists the keys gets four tiles
// from its own state, and the tile is rendered (react-dom/server through Vite, no browser) with its name, number, unit, word and bar. No slide uses them yet (Mohammad picks which).
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { computeMetrics } from '../src/engine/hales/portal/metrics.js';
import { fingerprintOf } from '../src/engine/hales/portal/fingerprint.js';
import { KIDNEY_CUTS } from '../src/engine/hales/portal/kidney-cuts.js';
import { kidneyView } from '../src/ui/tests/kidney/model.ts';
import { tilesAt, tileView, type Fp } from '../src/ui/cards/tile-model.ts';
import { TILE, SCALE, UNA_TARGET } from '../src/ui/deck/kit/table-marks.js';
import { NO_NORMAL } from '../src/ui/cards/ratings.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';
import { memo } from './disk-memo.ts';

const KEYS = ['una', 'renin', 'renalPerf', 'rbf'] as const;
interface M { kidney: Record<string, number>; ascites: { volume: number; iap: number } }
const held = new Map<string, { fp: Fp; m: M }>();
// A preset's settled state is the same every run: kept per process and on disk by the engine's code (PPS_NO_MEMO=1 runs it live).
const stateOf = (preset: string, days = 0): { fp: Fp; m: M } => {
  const key = `${preset}-${days}`;
  let got = held.get(key);
  if (!got) {
    got = memo(`kidney-state-${key}`, ['src/engine/hales/portal/engine.js', 'src/engine/hales/portal/metrics.js', 'src/engine/hales/portal/fingerprint.js'], () => {
      const e = new Engine(); e.loadPreset(preset);
      if (days) { e.advanceDays(days, { noRupture: true, silent: true }); e.settle(); }
      const m = computeMetrics(e);
      return { fp: Object.fromEntries(Object.entries(fingerprintOf(m)).filter(([, v]) => typeof v === 'number' || v === null)) as Fp, m: m as M };
    });
    held.set(key, got);
  }
  return got;
};

test('the fingerprint carries the kidney readings, the same numbers Tests > Kidney reads', () => {
  for (const id of ['healthy', 'cirr-decomp', 'budd-chiari']) {
    const { fp, m } = stateOf(id);
    const k = m.kidney;
    assert.equal(fp.una, k.una, `${id}: urine sodium`);
    assert.equal(fp.renin, k.renin, `${id}: renin`);
    assert.equal(fp.renalPerf, k.perf, `${id}: renal perfusion pressure`);
    assert.equal(fp.rbf, k.rbf, `${id}: renal blood flow`);
    for (const key of KEYS) assert.ok(Number.isFinite(fp[key]!), `${id}: ${key} is a number`);
    // (the tile and the Kidney card print one number)
    const view = kidneyView(k, m.ascites.volume, false, m.ascites.iap)!;
    assert.equal(tileView('una', fp).text, view.una, `${id}: urine sodium, tile and card`);
    assert.equal(tileView('renin', fp).text, view.renin, `${id}: renin, tile and card`);
    assert.equal(tileView('renalPerf', fp).text, view.blood!.perf.n, `${id}: perfusion, tile and card`);
  }
  assert.equal(UNA_TARGET, KIDNEY_CUTS.unaNeed, 'the tile reads the target from the engine\'s cuts file');
});

test('urine sodium: under the target by more than the card\'s 3 mmol retains, else meets it; the bar turns at the same number', () => {
  const t = (v: number) => tileView('una', { una: v });
  assert.deepEqual([t(78).word, t(78).rate], ['Meets target', 'ok']);
  assert.deepEqual([t(75).word, t(75).rate], ['Meets target', 'ok']);
  assert.deepEqual([t(74).word, t(74).rate], ['Retaining', 'mid']);
  assert.deepEqual([t(120).word, t(120).rate], ['Meets target', 'ok'], 'a diuretic or a TIPS can pass the target; that is not a warning');
  const z = t(60).bar!.zones.map((b) => b.rate);
  assert.deepEqual(z, ['mid', 'ok'], 'retaining, then meeting');
  assert.equal(t(60).unit, 'mmol/day'); assert.equal(t(60).text, '60');
  assert.deepEqual(t(60).bar!.labels.map((l) => l.text), [String(UNA_TARGET - 3)]);
});

test('renin: 1.0 is the healthy reading, above it is raised, below it is gray information', () => {
  const t = (v: number) => tileView('renin', { renin: v });
  assert.deepEqual([t(1).word, t(1).rate], ['Normal', 'ok']);
  assert.deepEqual([t(5.97).word, t(5.97).rate, t(5.97).text, t(5.97).unit], ['Raised', 'mid', '6.0', '× normal']);
  assert.deepEqual([t(0.6).word, t(0.6).rate], ['Low', 'info']);
  assert.deepEqual(t(5).bar!.zones.map((b) => b.rate), ['info', 'ok', 'mid']);
});

test('renal perfusion pressure and renal blood flow carry their numbers only: a plain track, no word, listed with the reason', () => {
  for (const k of ['renalPerf', 'rbf']) {
    assert.ok(NO_NORMAL[k], `${k} is listed in NO_NORMAL`);
    const v = tileView(k, { renalPerf: 72, rbf: 0.77 });
    assert.equal(v.word, ''); assert.equal(v.bar!.zones.length, 0, `${k}: a plain track`);
    assert.ok(v.bar!.now != null, `${k}: the number's place on the track`);
  }
  assert.equal(tileView('renalPerf', { renalPerf: 72.4 }).text, '72'); assert.equal(tileView('renalPerf', { renalPerf: 72.4 }).unit, 'mmHg');
  // (an instrument card's header row prints the same readings short: name, number, unit)
  assert.deepEqual(tileView('renalPerf', { renalPerf: 72.4 }).head, { name: 'Renal perfusion', text: '72', unit: 'mmHg' });
  assert.deepEqual(tileView('una', { una: 41.2 }).head, { name: 'Urine Na', text: '41', unit: 'mmol/day' });
  assert.equal(tileView('rbf', { rbf: 0.774 }).text, '0.8'); assert.equal(tileView('rbf', { rbf: 0.774 }).unit, 'L/min');
  // the ranges hold every patient the engine has
  for (const id of ['healthy', 'cirr-decomp', 'budd-chiari', 'rhf', 'pregnancy', 'sos']) {
    const { fp } = stateOf(id);
    for (const k of KEYS) assert.ok(tileView(k, fp).text !== '—', `${id}: ${k} prints`);
    const [lo, hi] = SCALE.renalPerf as [number, number];
    assert.ok(fp.renalPerf! > lo && fp.renalPerf! < hi, `${id}: renal perfusion ${fp.renalPerf} is on its bar`);
    assert.ok(fp.rbf! >= 0 && fp.rbf! < (SCALE.rbf as number[])[1]!, `${id}: renal flow ${fp.rbf} is on its bar`);
  }
});

test('every key has a name, a short name and a unit; no two tiles share a name', () => {
  const seen = new Set<string>();
  for (const k of KEYS) {
    const T = TILE[k] as { t: string; n?: string; u: string; long?: string };
    assert.ok(T.t && T.n && T.u && T.long, `${k} is fully named`);
    for (const name of [T.t, T.n]) { assert.ok(!seen.has(name) || name === T.t, `${k}: "${name}" is another tile's name`); }
    seen.add(T.t); seen.add(T.n!);
  }
});

test('a slide that lists the keys gets the four tiles from its own state, and counts the change from the slide before', () => {
  const slides = [{ id: 'a', tiles: [...KEYS] }, { id: 'b', tiles: [...KEYS], delta: true, days: 7 }] as unknown as CopiedSlide[];
  const a = stateOf('cirr-decomp').fp, b = { ...a, una: 40, renin: 9.5 };
  const t = tilesAt(slides, [{ fp: a }, { fp: b }], 1, false)!;
  assert.deepEqual(t.keys, [...KEYS]);
  assert.deepEqual(t.tiles.map((x) => x.k), [...KEYS]);
  const una = t.tiles[0]!, renin = t.tiles[1]!;
  assert.deepEqual([una.text, una.word, una.delta], ['40', 'Retaining', 'from 78']);
  assert.deepEqual([renin.text, renin.word, renin.delta], ['9.5', 'Raised', `from ${tileView('renin', a).text}`]);
  // (before any state the tiles stand with dashes: the card keeps its height)
  const none = tilesAt(slides, undefined, 0, true)!;
  assert.deepEqual(none.tiles.map((x) => x.text), ['—', '—', '—', '—']);
});

test('the kidney tile is rendered: name, number, unit and word in fixed slots, the bar drawn', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  try {
    const { Tile } = await server.ssrLoadModule('/src/ui/cards/TilesCard.tsx');
    const { fp } = stateOf('cirr-decomp');
    const html = (k: string, f: Fp) => renderToString(createElement(Tile, { t: tileView(k, f) }));
    const una = html('una', { ...fp, una: 41.2 });
    assert.match(una, /Urine sodium/); assert.match(una, />41</); assert.match(una, /mmol\/day/); assert.match(una, /Retaining/); assert.match(una, /pzb-z/);
    const renin = html('renin', fp);
    assert.match(renin, /Renin/); assert.match(renin, /× normal/); assert.match(renin, /Raised/);
    const perf = html('renalPerf', fp);
    assert.match(perf, /Renal perfusion pressure/); assert.match(perf, /mmHg/); assert.match(perf, /pzb-now/);
    // the same slots whatever the number: a state with no kidney yet draws the same markup with dashes
    const slots = (s: string) => s.replace(/>[^<>]*</g, '><').replace(/ style="[^"]*"/g, '').replace(/data-(rate|fade)="[^"]*"/g, '').replace(/ inert=""/g, '');
    assert.equal(slots(html('una', {})), slots(html('una', fp)), 'built once: only the numbers differ');
  } finally { await server.close(); }
});

test('a slide that lists the keys mounts in the card layer: the data card draws the four tiles in their places, on a Mac and an iPhone', { timeout: 180_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const stackNow = {
    name: 'stack-now', enforce: 'pre' as const,
    load(id: string) {
      if (!id.split('?')[0]!.endsWith('/src/ui/cards/useStack.ts')) return undefined;
      return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
    },
  };
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  let restore: (() => void) | null = null;
  try {
    const { CardLayer } = await server.ssrLoadModule('/src/ui/cards/CardLayer.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/copied-of.ts');
    const { stopsOf } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const deck = await reg.loadBuiltin('masld');
    const copied = copiedOf('masld') as { slides: { id: string; tiles?: string[]; tool?: unknown }[] };
    // (a slide that carries a tiles card and no instrument, the MASLD talk's "alcohol": its tiles are swapped for the four in memory, for this test only, and put back; no talk is changed)
    const at = copied.slides.findIndex((s) => s.id === 'alcohol');
    assert.ok(at >= 0 && !copied.slides[at]!.tool && (copied.slides[at]!.tiles?.length ?? 0) > 0, 'a tiles-card slide to stand in');
    const was = copied.slides[at]!.tiles;
    copied.slides[at]!.tiles = [...KEYS];
    restore = () => { copied.slides[at]!.tiles = was; };
    const stops = stopsOf(deck) as { kind: string; slide?: { id: string }; beats?: number }[];
    const pos = { stop: stops.findIndex((s) => s.kind === 'slide' && s.slide?.id === 'alcohol'), beat: 0 };
    pos.beat = Math.max(0, (stops[pos.stop]?.beats ?? 1) - 1);   // (she opens on her case card since 23 Dec: her tiles come with the answer)
    assert.ok(pos.stop >= 0, 'the slide has a stop');
    for (const size of [{ w: 1440, h: 900 }, { w: 402, h: 874 }]) {
      useUi.getState().setViewport({ ...size, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
      useUi.getState().setStops(stops);
      useUi.setState({ pos });
      const html = renderToString(createElement(CardLayer, { deck }));
      const m = /<div class="pz-tiles"[^>]*data-keys="([^"]*)"/.exec(html);
      assert.ok(m, `${size.w}: the tiles card is drawn`);
      assert.equal(m![1], KEYS.join(), `${size.w}: the four kidney tiles, in the slide's order`);
      for (const name of ['Urine sodium', 'Renin', 'Renal perfusion pressure', 'Renal blood flow']) assert.match(html, new RegExp(name), `${size.w}: ${name}`);
    }
  } finally {
    restore?.();
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
});
