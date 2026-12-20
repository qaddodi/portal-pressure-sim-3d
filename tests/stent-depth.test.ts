// The TIPS / DIPS stent and the vein stent hide behind a vessel nearer the camera (Mohammad, 30 Nov: "it feels like it is ALWAYS ON TOP of other blood vessels").
// ROOT CAUSE: every DeviceObject drew with depthTest = false (the original rule "devices over the vessels"), so the stent's fill, ink and shadow ignored the vessels' depth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';
import { indexOf } from '../src/engine/vessel-data.ts';
import { stentDepthPush, STENT_DEPTH_PUSH } from '../src/scene/devices/stent/stent-device.ts';
import { UNITS_PER_SCENE } from '../src/scene/figure-frame.ts';

test('every part of the TIPS and DIPS stent is depth tested, writes no depth, and carries the depth push in its shaders', () => {
  const s = new CelScene();
  const k = indexOf('TIPS'), D = new Float32Array(400); D[k] = 8;
  s.procs.syncStents({ D }, { stentGeom: { TIPS: { len: 8, waist: 2, trans: 0, red: 0.4 } } }, true);
  for (const id of ['TIPS', 'DIPS'] as const) {
    const st = s.procs.stents.get(id)!;
    for (const o of st.objects) {
      for (const m of [o.toon, o.ink]) {
        assert.equal(m.depthTest, true, `${id} ${o.deviceTone} depthTest`);
        assert.equal(m.depthWrite, false);
        assert.ok(m.uniforms.depthPush, 'depthPush uniform');
        assert.match(m.vertexShader, /uniform float depthPush;/);
        assert.match(m.vertexShader, /gl_Position\.z = dz\.z \/ dz\.w \* gl_Position\.w/);
      }
      if (o.shadow) {
        assert.equal(o.shadow.material.depthTest, true);
        assert.match(o.shadow.material.vertexShader, /uniform float depthPush;/);
      }
    }
  }
  // the push is clear of the stent's own tube (its far wires and its tube's front wall) and is the same number on every part
  const tips = s.procs.stents.get('TIPS')!, vals = tips.objects.map((o) => o.toon.uniforms.depthPush!.value as number);
  assert.ok(vals.every((v) => v === vals[0]) && vals[0]! > 0.03 && vals[0]! < 0.06, `push ${vals[0]}`);
  assert.ok(Math.abs(stentDepthPush(0.0192) - STENT_DEPTH_PUSH * (0.0192 + 0.25 / UNITS_PER_SCENE)) < 1e-9);
  assert.ok(STENT_DEPTH_PUSH >= 2, 'at least a tube radius (front wall) plus the stent radius (far wires)');
});
