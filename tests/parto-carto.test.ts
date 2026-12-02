// PARTO and CARTO (2 Dec 2026, owner: "Yes should get everything"): the gastrorenal shunt closed by a vascular plug and gelatin sponge, or by coils and sclerosant, on BRTO's route, with no balloon.
// What each does is from the papers in the gastric varices talk's notes (Cho 2025: PARTO plug plus gelatin sponge, no balloon dwell; Yamamoto 2020 and Lee 2014: CARTO coils then sclerosant). Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fadeFrames } from './device-clock.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { PLUGS, PROCS, procFrame, procKindOf, procBlocked, procOffered, specOf, stepAt } from '../src/scene/procedures/copied/proc-anim.js';
import { defaultParams, PRESETS } from '../src/engine/hales/portal/scenario.js';
import { ProcedureLayer } from '../src/scene/procedures/layer.ts';
import { route3d } from '../src/scene/procedures/route3d.ts';
import { PLUG_LEN_K, plugProfile } from '../src/scene/devices/catheters/proc-catheter.ts';
import type { ProcCatheter } from '../src/scene/devices/catheters/proc-catheter.ts';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const gv = (): Any => PRESETS.find((x: { id: string }) => x.id === 'gastric-varix')!.apply(defaultParams());

test('PARTO and CARTO are plays of their own on BRTO\'s route: no balloon, a device that stays, the fill behind it', () => {
  for (const [kind, device] of [['parto', 'plug'], ['carto', 'coil']] as const) {
    const sp = specOf(kind) as Any;
    assert.equal(sp.route, 'brto', `${kind} runs BRTO's route`);
    assert.equal(sp.device, device);
    assert.equal(procKindOf(kind), kind);
    assert.ok((PLUGS as Any)[kind] && !(PROCS as Any)[kind], 'they stay out of PROCS (the 2D treatment table)');
    assert.deepEqual(sp.steps.map((s: string[]) => s[0]), ['enter', device === 'plug' ? 'plug' : 'coil', 'fill', 'done']);
    const T = sp.T;
    let balloon = 0, dev = 0, devEnd = 0, col = 0;
    for (let t = 0; t <= T.end; t += 100) {
      const f = (procFrame as Any)(kind, t, null, {}) as Any;
      balloon = Math.max(balloon, f.balloon); col = Math.max(col, f.column);
      dev = Math.max(dev, device === 'plug' ? f.plug : f.coil);
      assert.equal(device === 'plug' ? f.coil : f.plug ?? 0, 0, `${kind}: only its own device`);
      if (t === T.back) devEnd = device === 'plug' ? f.plug : f.coil;
    }
    assert.equal(balloon, 0, `${kind}: no balloon`);
    assert.ok(dev > 0.99 && devEnd > 0.99 && col > 0.99, `${kind}: the device opens fully, stays while the catheter comes out, and the fill goes all the way`);
    assert.ok(stepAt(kind, T.dev1) === 1 && stepAt(kind, T.fill1) === 2, `${kind}: the steps follow the work`);
  }
});

test('they close the same vessel BRTO does, and record how (PARTO and CARTO apply, undo, and are offered and blocked as BRTO is)', () => {
  for (const [kind, how] of [['parto', 'parto'], ['carto', 'carto']] as const) {
    const sp = specOf(kind) as Any, p0 = gv();
    assert.equal(sp.had(p0), false);
    const p1 = sp.apply(structuredClone(p0));
    assert.equal(p1.occluded.C5, true); assert.equal(p1.occludedBy.C5, how);
    assert.equal(sp.had(p1), true);
    const p2 = sp.undo(structuredClone(p1));
    assert.equal(p2.occluded.C5, false); assert.equal(p2.occludedBy?.C5, undefined);
    assert.equal(procBlocked(kind, p1), 'The gastrorenal shunt is already closed.');
    assert.equal(procBlocked(kind, { ...p0, spontaneous: { ...p0.spontaneous, C5: false } }), 'There is no gastrorenal shunt.');
    assert.equal(procOffered(kind, p0), true);
  }
});

test('BRTO\'s route carries the site of a device in the shunt, up from the tip, and the figure draws the plug or the coils there and neither for BRTO', () => {
  const r3 = route3d('brto')!, at = r3.route.coilAt!;
  assert.ok(at, 'the shunt has a device site');
  assert.equal(at.id, 'C5');
  assert.ok(at.f > 0 && at.f < 1);
  const pr = new ProcedureLayer(createShared());
  const shown = (): ProcCatheter => (pr as Any).shown;
  const visible = (c: ProcCatheter, k: 'plug' | 'coil'): boolean => !!(c as Any)[k]?.group.visible;
  for (const [kind, plug, coil] of [['parto', true, false], ['carto', false, true], ['brto', false, false]] as const) {
    pr.seek(kind, (specOf(kind) as Any).T.dev1);
    fadeFrames();
    assert.equal(visible(shown(), 'plug'), plug, `${kind}: plug`);
    assert.equal(visible(shown(), 'coil'), coil, `${kind}: coils`);
  }
  // the fill is the sclerosant's (a warm white) for CARTO and BRTO, gelatin sponge (pale gray, not a sclerosant) for PARTO
  const tone = (kind: string): string => { pr.seek(kind, (specOf(kind) as Any).T.fill1 - 10); return (shown() as Any).column.deviceTone; };
  assert.equal(tone('parto'), 'ptfe'); assert.equal(tone('carto'), 'trScler'); assert.equal(tone('brto'), 'trScler');
  pr.stop(); fadeFrames();
});

test('the plug is a three-lobed cylinder no wider than the lumen, closed at both ends, about four lumens long', () => {
  const lobes = Array.from({ length: 101 }, (_, i) => plugProfile(i / 100));
  assert.ok(Math.max(...lobes) <= 1 + 1e-9 && Math.min(...lobes) >= 0);
  assert.ok(lobes[0]! < 0.05 && lobes[100]! < 0.05, 'closed in at both ends');
  const peaks = lobes.filter((v, i) => i > 0 && i < 100 && v > lobes[i - 1]! && v >= lobes[i + 1]! && v > 0.9).length;
  assert.equal(peaks, 3, 'three lobes');
  assert.ok(PLUG_LEN_K >= 3 && PLUG_LEN_K <= 6);
});
