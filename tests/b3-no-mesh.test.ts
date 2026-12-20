// "REMOVE THEM" (Mohammad, 20 Nov): no pink or red mesh over the cavernoma, the varices or the rectal varices. The root cause: the plexuses were drawn twice, once by the vessels (their own
// strands, vessels/shape.ts) and once by the disease StrandLayer in the portal tone, over them; and the varix's own trunk tube, a solid fill the width of the bundle, lay behind its strands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';
import { StrandLayer, strandsDrawnByVessels } from '../src/scene/disease/strands.ts';
import { STRANDS } from '../src/scene/disease/kit/anatomy-b4.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { coursesOf, REST } from '../src/scene/vessels/shape.ts';
import { presetState } from './b4-presets.ts';

test('every plexus the original figure has is a vessel here, so the strand layer draws none (no second pink copy over the first)', async () => {
  for (const host of Object.keys(STRANDS)) assert.ok(strandsDrawnByVessels(host), `${host} is drawn by its vessel`);
  const s = new CelScene(); const d = s.disease;
  d.feed((await presetState('cirr-decomp')).frame as never, {}, null, { instant: true, presence: () => 1, recruit: () => 1 }, true); d.update(1000);
  assert.deepEqual(d.strands.drawn(), {}, 'the layer draws nothing');
  assert.ok(d.strands instanceof StrandLayer);
  s.dispose?.();
});

test('a varix is a few separate strands and no fill: the trunk tube is not drawn, the cavernoma keeps its own channels', () => {
  for (const id of ['C1a', 'C2', 'C4', 'C7']) {
    const cs = coursesOf(NETWORK_BY_ID.get(id)!, REST);
    assert.equal(cs[0]!.radius, 0, `${id}: no solid fill behind the strands`);
    assert.ok(cs.length - 1 >= 2 && cs.length - 1 <= 3, `${id}: ${cs.length - 1} strands`);
  }
  const c8 = coursesOf(NETWORK_BY_ID.get('C8')!, REST);
  assert.ok(c8.length > 2, 'the cavernoma channels are the vessel\'s own');
  assert.equal(c8[0]!.radius, 0, 'and its trunk tube is not drawn: a hard violet block beside the clot');
});

test('the rectal varices run on further down the rectum than the original course and fade out over the extra stretch (Mohammad: "rectal varices should reach more")', async () => {
  const { yPlane } = await import('../src/scene/figure-frame.ts');
  const { fadeOf } = await import('../src/scene/vessels/fades.ts');
  const c4 = NETWORK_BY_ID.get('C4')!, last = c4.pts[c4.pts.length - 1]!;
  assert.ok(yPlane(last[1]) >= 1000, `ends at y ${yPlane(last[1]).toFixed(0)}, past the original figure's 928`);
  const f = fadeOf('C4', false)!;
  assert.ok(f.mode === 2 && f.a1 === 0, 'faded out down the figure');
});

test('the arterioportal shunts are never drawn, in any preset or view (Mohammad, 20 Nov: "remove the arterioportal fistulas completely no matter what")', async () => {
  const { NETWORK, DRAWN_EDGE_IDS } = await import('../src/scene/vessels/network.ts');
  assert.ok(!NETWORK.some((v) => v.id.startsWith('AP_') || v.host.startsWith('AP_')), 'no AP vessel in the network');
  assert.ok(!DRAWN_EDGE_IDS.some((id) => id.startsWith('AP_')), 'no AP edge is drawn');
});

test('the cavernoma channels run into the trunk\'s centre at both ends (no round caps standing out of the trunk\'s side as a knot)', async () => {
  const { coursesOf, REST } = await import('../src/scene/vessels/shape.ts');
  const { NETWORK_BY_ID: N } = await import('../src/scene/vessels/network.ts');
  const trunk = N.get('PV_TRUNK_1')!.radius, cs = coursesOf(N.get('C8')!, { ...REST, rec: 1, strandsOn: true });
  assert.ok(cs.length > 2, 'channels');
  for (const c of cs.slice(1)) for (const at of [0, c.pts.length - 1]) {
    const p = c.pts[at]!, own = cs[0]!.pts[at]!;
    assert.ok(Math.hypot(p[0] - own[0], p[1] - own[1]) < trunk * 0.15, 'a channel end is on the vessel\'s own end, inside the trunk');
  }
});
