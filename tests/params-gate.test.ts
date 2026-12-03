// One gate for a patient's parameters (external codebase review, 3 Dec 2026, item 1; owner: yes, build it).
//
// The engine takes parameters through several messages; `setParams` and `preset` always checked them (sanitizeParams) and the `sequence` that makes a slide's and a table row's numbers did
// not, so one row read HVPG 23.1 one way and 17.0 the other, and `occludedBy` (which way the gastrorenal shunt was closed: PARTO, CARTO or BRTO) was dropped as no parameter, so a PARTO placed
// live read BRTO after the first frame. The engine now has ONE gate, acceptParams, on every message that takes parameters (hales-engine test/accept-params.mjs pins that), and `occludedBy` is a parameter.
// This file pins the app's side: every patch a deck, a table row, an order or a procedure hands the engine passes the gate with nothing repaired, so nothing is silently dropped, and the page's own copy
// keeps `occludedBy`. Node only.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, defaultParams, deepMerge, acceptParams, acceptParamsReport, acceptRampReport, rampAt } from '../src/engine/hales/portal/scenario.js';
import { setParams } from '../src/engine/store.ts';
import { currentParams, presetStarted } from '../src/ui/action/params.ts';
import { SURGICAL, drugChips, procedures, type Env } from '../src/ui/treat/orders.ts';
import { occludedHow } from '../src/scene/procedures/copied/procedure-names.js';
import { PROCS, PLUGS } from '../src/scene/procedures/copied/proc-anim.js';
import { loadBuiltin } from '../src/decks/registry.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';
import { chainOf } from '../src/decks/hp/numbers.ts';
import { ownStepOf } from '../src/ui/talk/table-own.ts';
import { UI } from '../src/ui/strings.generated.ts';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const presetOf = (id: string): Any => (PRESETS as { id: string; apply(p: unknown): unknown }[]).find((x) => x.id === id)!.apply(defaultParams());
const spy = (): Env => ({ say: () => {}, select: () => {}, action: () => {} });
const load = (id: string) => { const p = presetOf(id); setParams(p); presetStarted(id, p); };
const repairsOf = (patch: unknown, base: unknown): string[] => acceptParamsReport(patch as Any, base as Any).repairs.map((r) => `${r.path} (${JSON.stringify(r.was)} → ${r.now})`);
beforeEach(() => load('healthy'));

test('every parameter patch of every talk passes the gate with nothing repaired: a slide, a table row of its own, a before, a ramp', async () => {
  const bad: string[] = [];
  let seen = 0;
  for (const d of UI.decks) {
    const c = copiedOf(d.id) ?? (await loadBuiltin(d.id), copiedOf(d.id));
    if (!c) continue;
    // the chain as the host plays it: a preset starts the patient over, a slide with none stands on the slide before
    let base: Any = defaultParams();
    chainOf(c.slides).forEach((st, i) => {
      if (st.preset) base = presetOf(st.preset);
      for (const [what, patch] of [['params', st.params], ['before', st.before]] as const) {
        if (!patch || typeof patch !== 'object') continue;
        seen++;
        const r = repairsOf(patch, base); if (r.length) bad.push(`${d.id} step ${i} ${what}: ${r.join(', ')}`);
        if (what === 'params') base = acceptParams(patch as Any, base);
      }
      if (st.ramp && typeof st.ramp === 'object') {
        // (a time-lapse's ramp: the host holds both ends to the gate; a switch ramped as numbers, tips.on 0 to 1, is a switch coming on and passes whole)
        seen++;
        const r = acceptRampReport(Object.entries(st.ramp as Record<string, [number, number]>), base);
        if (r.repairs.length || r.ramp.length !== Object.keys(st.ramp as object).length) bad.push(`${d.id} step ${i} ramp: ${r.repairs.map((x) => x.path).join(', ') || 'a key left out'}`);
      }
    });
    // a summary table's rows of their own: the patient is a preset and its changes (table-own.ts)
    for (const s of c.slides) for (const sp of (s.visual === 'table' && Array.isArray(s.of) ? s.of : []) as Any[]) {
      if (typeof sp === 'string' || sp.id || !sp.preset) continue;
      const st = ownStepOf(sp);
      if (!st.params) continue;
      seen++;
      const r = repairsOf(st.params, presetOf(st.preset!)); if (r.length) bad.push(`${d.id} table row "${sp.title ?? sp.preset}": ${r.join(', ')}`);
    }
  }
  assert.ok(seen > 100, `the walk reached the patches (${seen})`);
  assert.deepEqual(bad, [], `patches the engine would repair or drop:\n${bad.join('\n')}`);
});

test('the circuit talk\'s "Advanced cirrhosis, no collaterals" row closes all ten collaterals with switches, not numbers', () => {
  const c = copiedOf('circuit')!;
  const row = (c.slides.flatMap((s) => (Array.isArray(s.of) ? s.of : [])) as Any[]).find((r) => r && r.key === 'nocoll');
  assert.ok(row, 'the row is in the table');
  assert.deepEqual(Object.keys(row.params.occluded), ['C1a', 'C1b', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9']);
  for (const v of Object.values(row.params.occluded)) assert.equal(v, true);
  assert.equal(acceptParams(row.params, presetOf('cirr-decomp')).occluded.C9, true, 'and the gate keeps them closed');
});

test('every order and procedure leaves a patient the gate takes whole, and the gastrorenal closures keep their names (PARTO, CARTO, BRTO)', () => {
  const bad: string[] = [];
  for (const pr of PRESETS as { id: string }[]) {
    for (const o of procedures()) {
      load(pr.id);
      try { o.run(spy()); } catch (e) { bad.push(`${pr.id} / ${o.id}: threw ${(e as Error).message}`); continue; }
      const r = repairsOf(currentParams(), defaultParams()); if (r.length) bad.push(`${pr.id} / ${o.id}: ${r.join(', ')}`);
    }
    for (const chip of drugChips()) { load(pr.id); const p = structuredClone(currentParams()); chip.set(p, true); const r = repairsOf(p, defaultParams()); if (r.length) bad.push(`${pr.id} / ${chip.id}: ${r.join(', ')}`); }
    for (const s of SURGICAL) { const p = presetOf(pr.id); const q = s.apply(structuredClone(p)); const r = repairsOf(q, defaultParams()); if (r.length) bad.push(`${pr.id} / ${s.id}: ${r.join(', ')}`); }
  }
  assert.deepEqual(bad, []);
  for (const how of ['brto', 'parto', 'carto'] as const) {
    load('gastric-varix');
    procedures().find((o) => o.id === how)!.run(spy());
    assert.equal(currentParams().occluded.C5, true, how);
    assert.equal(occludedHow(currentParams(), 'C5'), how, `${how}: the page's own copy keeps how the shunt was closed (it was dropped as no parameter)`);
  }
});

test('a procedure the figure plays (apply, undo) hands the gate a patient it takes whole, and an undo leaves no record of the closure behind', () => {
  const bad: string[] = [];
  for (const [kind, spec] of [...Object.entries(PROCS), ...Object.entries(PLUGS)] as [string, Any][]) {
    for (const id of ['healthy', 'cirr-decomp', 'gastric-varix']) {
      if (typeof spec.apply !== 'function') continue;
      const done = spec.apply(structuredClone(presetOf(id)));
      const r1 = repairsOf(done, defaultParams()); if (r1.length) bad.push(`${id} / ${kind} apply: ${r1.join(', ')}`);
      if (typeof spec.undo === 'function') { const back = spec.undo(structuredClone(done)); const r2 = repairsOf(back, defaultParams()); if (r2.length) bad.push(`${id} / ${kind} undo: ${r2.join(', ')}`); }
    }
  }
  assert.deepEqual(bad, []);
  const closed = PLUGS.parto.apply(presetOf('gastric-varix'));
  assert.equal(acceptParams(closed).occludedBy.C5, 'parto');
  assert.equal(acceptParams(PLUGS.parto.undo(structuredClone(closed))).occludedBy.C5, undefined);
});

test('the gate drops what is not a parameter: a number is not a switch, a way of closing it has no name for is reported, and a record of an open vessel just goes', () => {
  assert.deepEqual(repairsOf({ occluded: { C5: 1 } }, defaultParams()), ['occluded.C5 (1 → dropped)']);
  assert.deepEqual(repairsOf({ occluded: { C5: true }, occludedBy: { C5: 'balloon' } }, defaultParams()), ['occludedBy.C5 ("balloon" → dropped)']);
  assert.deepEqual(repairsOf({ occluded: { C5: true }, occludedBy: { C5: 'carto' } }, defaultParams()), []);
  // a procedure's "before" opens the shunt again over a state that has its record: the record goes, and that is not a repair
  const closed = acceptParams({ occluded: { C5: true }, occludedBy: { C5: 'parto' } }, defaultParams());
  assert.deepEqual(repairsOf({ occluded: { C5: false } }, closed), []);
  assert.equal(acceptParams({ occluded: { C5: false } }, closed).occludedBy.C5, undefined);
  assert.deepEqual(deepMerge(defaultParams(), {}).occludedBy, {}, 'occludedBy is in the default patient');
});

test('a slide that records how a vessel was closed also closes it (the record is read with the switch)', async () => {
  const bad: string[] = [];
  for (const d of UI.decks) {
    const c = copiedOf(d.id) ?? (await loadBuiltin(d.id), copiedOf(d.id));
    for (const s of c?.slides ?? []) { const p = s.params as Any; for (const id of Object.keys(p?.occludedBy ?? {})) if (p.occluded?.[id] !== true) bad.push(`${d.id} / ${s.id}: ${id}`); }
  }
  assert.deepEqual(bad, []);
});

test('a ramp over a switch (choose-treatment a2: tips.on 0 to 1) is the switch coming on the first day, as it has always read', () => {
  const ramp = Object.entries({ 'tips.on': [0, 1] }) as [string, [number, number]][];
  assert.deepEqual(rampAt(ramp, 0, 28), { tips: { on: false } });
  assert.deepEqual(rampAt(ramp, 1, 28), { tips: { on: true } });
  assert.deepEqual(rampAt(ramp, 28, 28), { tips: { on: true } });
  assert.deepEqual(rampAt([['albumin', [4, 2]]], 14, 28), { albumin: 3 });
  const r = acceptRampReport([...ramp, ['nonsense', [0, 1]], ['splanchnicTone', [1, 9]]], defaultParams());
  assert.deepEqual(r.ramp, [['tips.on', [0, 1]], ['splanchnicTone', [1, 2.5]]], 'a key with no parameter is left out and an end out of range is held to it');
  assert.deepEqual(r.repairs.map((x) => x.path).sort(), ['nonsense', 'splanchnicTone']);
});
