// The scope comes out of the esophagus's upper fade, never from off screen (owner, 4 Dec 2026: "the scope shouldn't come from off screen. Should come from the upper fade of the esophagus,
// that's the highest we can see the scope on anatomy figure"). Every job the one scope does (the plain endoscopy card and its slides, the Stomach site's retroflexion, the EUS-PPG and its
// slides, the glue slide, a slide that stands it at its station, and the way back out) is walked frame by frame: no part of it (shaft, bending section, tip, lens and lights, needle, the tip's
// light) is ever drawn stronger than the esophagus itself is at that height, so nothing of it shows above the fade; from rest the tip is laid at the fade at once and advances out of it.
// The scope is one class (EndoScope) wherever it runs, so the walk holds for every talk, slide, look and screen size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShared } from '../src/scene/materials/cel.ts';
import { EndoScope, scopeEntryD, scopeWay, glueScopeWay, retroScopeWay, topFadeU } from '../src/scene/devices/probes/scope.ts';
import { esoFadeAt, y3, yPlane } from '../src/scene/figure-frame.ts';

const DT = 16, TOL = 0.06;
type Ask = { on: boolean; mode: 'scope' | 'eus' | 'glue'; site?: 'eso' | 'gas'; place?: boolean; station?: 'pv' | 'hv' };

/** The tail ramp a part wears at uv.x `u` (device-object.ts TAIL_GLSL, the linear branch), times its fade. */
function alphaAt(part: any, u: number): number {
  const U = part.toon.uniforms, to = U.tailFade.value as number, from = U.tailFrom.value as number, lin = U.tailLin.value as number;
  let k = 1;
  if (to > 0) k = lin > 0.5 ? Math.min(1, Math.max(0, (u - from) / Math.max(to - from, 1e-5))) : (() => { const x = Math.min(1, Math.max(0, (u - from) / (to - from))); return x * x * (3 - 2 * x); })();
  return k * (U.fade.value as number);
}

/** The worst excess of the scope's drawn alpha over the esophagus's own at the same height, this frame, and the highest height (figure y, smaller is higher) where anything of it shows. */
function frame(sc: any): { excess: number; top: number } {
  let excess = 0, top = Infinity;
  const look = (a: number, y: number, _what = ""): void => { const e = esoFadeAt(yPlane(y)); excess = Math.max(excess, a - e); if (a > 0.01) top = Math.min(top, yPlane(y)); };
  const p = sc.parts_;
  if (!(sc.d > 0.5)) return { excess, top };
  const sh = sc.shaft, n = sh.n;
  for (let i = 0; i <= Math.min(n - 1, sc.pose.shaftRings + 1); i++) look(alphaAt(p.shaft, i / (sc.N - 1)), sh.rings[i].c.y, "shaft" + i);
  if (sc.bendOn) for (let i = 0; i < sc.bend.n; i++) look(alphaAt(p.bend, i / (sc.bend.n - 1)), sc.bend.rings[i].c.y, "bend" + i);
  for (let i = 0; i < sc.tip.n; i++) look(alphaAt(p.tip, i / (sc.tip.n - 1)), sc.tip.rings[i].c.y, "tip" + i);
  // the small parts at the tip end, and the tip's light
  for (const o of [p.lens, p.needle, p.face, p.port, p.array, p.chan, ...p.lights]) look(o.toon.uniforms.fade.value, sc.pose.tip.y, "small");
  if (sc.glowMesh.visible) look(sc.glowMat.opacity, sc.pose.tip.y, "glow");
  return { excess, top };
}

function walk(asks: Ask[], ms = 9000): { excess: number; top: number; firstD: number | null } {
  const sc: any = new EndoScope(createShared());
  let now = 0, excess = 0, top = Infinity, firstD: number | null = null;
  for (const a of asks) {
    for (let t = 0; t < ms; t += DT) {
      now += DT;
      const moving = sc.update(DT, a.on, a.mode, a.station ?? 'pv', undefined, undefined, null, now, a.place ?? false, a.site ?? 'eso', false);
      if (firstD === null && sc.d > 0.5) firstD = sc.d;
      const f = frame(sc); excess = Math.max(excess, f.excess); top = Math.min(top, f.top);
      if (!moving && t > 1000) break;
    }
  }
  return { excess, top, firstD };
}

const CASES: [string, Ask[]][] = [
  ['the plain scope (Endoscopy card, every endoscopy slide)', [{ on: true, mode: 'scope' }, { on: false, mode: 'scope' }]],
  ['the Stomach site (retroflexion) and back', [{ on: true, mode: 'scope' }, { on: true, mode: 'scope', site: 'gas' }, { on: true, mode: 'scope' }, { on: false, mode: 'scope' }]],
  ['the EUS echoendoscope at the portal vein, then the hepatic vein', [{ on: true, mode: 'eus' }, { on: true, mode: 'eus', station: 'hv' }, { on: false, mode: 'eus', station: 'hv' }]],
  ['the glue slide\'s scope', [{ on: true, mode: 'glue' }, { on: false, mode: 'glue' }]],
  ['a slide that stands the scope at its station', [{ on: true, mode: 'scope', place: true }, { on: false, mode: 'scope' }]],
];

for (const [name, asks] of CASES) {
  test(`${name}: nothing of the scope shows above the esophagus's upper fade, going in or out`, () => {
    const r = walk(asks);
    assert.ok(r.excess <= TOL, `the scope is drawn ${r.excess.toFixed(3)} stronger than the esophagus at its height`);
    assert.ok(r.top >= -40 - 1e-6, `the highest point of the scope that shows is at the figure y ${r.top.toFixed(1)}, above where the esophagus is gone (-40)`);
  });
}

test('from rest the tip is laid at the fade (where nothing shows) and advances out of it: it never travels in from off the figure', () => {
  for (const way of [scopeWay(), glueScopeWay(), retroScopeWay()]) {
    const e = scopeEntryD(way);
    assert.ok(Math.abs(e - topFadeU(way)[0]) < 1e-9);
    assert.ok(esoFadeAt(way.at(way, e).p[1]) < 0.02, 'at the entry the esophagus is gone');
  }
  const r = walk([{ on: true, mode: 'scope' }], 300);
  assert.ok(r.firstD !== null && Math.abs(r.firstD - scopeEntryD(scopeWay())) < 5, `the first frame lays the tip at the fade (${r.firstD?.toFixed(1)} against ${scopeEntryD(scopeWay()).toFixed(1)})`);
});

test('the EUS-PPG run that drives the scope (Tests card and its slides) from the mouth: nothing shows above the fade', () => {
  const sc: any = new EndoScope(createShared());
  let excess = 0, top = Infinity;
  for (let i = 0; i <= 200; i++) {
    const u = Math.min(1, i / 150), aim = i > 150 ? (i - 150) / 50 : 0;
    sc.update(DT, true, 'eus', 'pv', undefined, undefined, { u, aim, fan: 0, needle: 0, tgt: 0, flash: 0, read: 0 }, i * DT, false, 'eso', false);
    const f = frame(sc); excess = Math.max(excess, f.excess); top = Math.min(top, f.top);
  }
  assert.ok(excess <= TOL, `drawn ${excess.toFixed(3)} stronger than the esophagus`);
  assert.ok(top >= -40 - 1e-6, `highest shown at the figure y ${top.toFixed(1)}`);
});

test('a travelling scope writes its shaft once: it lies on its way, so going in and out shows more or less of one mesh, and another way writes it once more, on that way', () => {
  const sc: any = new EndoScope(createShared()), pos = () => sc.shaft.geometry.getAttribute('position') as { version: number };
  let now = 0;
  const go = (a: Ask): { writes: number; shown: number } => {
    const v = pos().version, shown = new Set<number>(), what = `${a.mode} ${a.site ?? a.station ?? ''}`;
    for (let i = 0; i < 500; i++) {
      sc.update(DT, a.on, a.mode, a.station ?? 'pv', undefined, undefined, null, (now += DT), false, a.site ?? 'eso', false);
      shown.add(sc.shaft.geometry.drawRange.count);
    }
    const writes = pos().version - v;
    // (written for a way, each ring that shows is on that way; a way taken up at the hold, where the two share their path, is written at its next lay as it always was)
    for (let i = 0; writes > 0 && i <= sc.pose.shaftRings; i++) assert.ok(Math.abs(sc.shaft.rings[i].c.y - y3(sc.way.pts[i][1])) < 1e-9, `ring ${i} is on the way for ${what}`);
    return { writes, shown: shown.size };
  };
  const first = go({ on: true, mode: 'scope' });
  assert.equal(first.writes, 1, `the shaft was written ${first.writes} times on the way in`);
  assert.ok(first.shown > 20, `it travelled: ${first.shown} lengths of the shaft were shown`);
  const hv = { mode: 'eus', station: 'hv' } as const;
  for (const a of [{ on: true, mode: 'scope', site: 'gas' }, { on: true, mode: 'scope' }, { on: true, mode: 'glue' }, { on: true, ...hv }, { on: false, ...hv }] as Ask[]) {
    const r = go(a);
    assert.ok(r.writes <= 1, `${a.mode} ${a.site ?? a.station ?? ''}: the shaft was written ${r.writes} times, at most once for a new way`);
  }
  // (made ahead by the quiet background, probes/layer.ts prepareJobs, the scope's first frame writes none)
  const ahead: any = new EndoScope(createShared()), ver = () => ahead.shaft.geometry.getAttribute('position').version as number;
  ahead.layShaft(); const v = ver();
  ahead.update(DT, true, 'scope', 'pv', undefined, undefined, null, DT, false, 'eso', false);
  assert.ok(ahead.d > 0.5 && ver() === v, 'a shaft made ahead is not written again in the scope\'s first frame');
});
