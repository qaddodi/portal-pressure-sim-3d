// A tap on a PIECE of a split vein selects the vein (plan 17, Mohammad 22 Nov: "the mural cast disappears inside the blood vessel"). The engine reads thrombus, stenosis and stent under the
// vein's own key (`partOf`), so a card that wrote the piece's key did nothing to the patient and drew the clot on that piece alone.
import type { Params } from '../src/shared/params-type.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JUNCTION_PIECES, partOf } from '../src/engine/hales/portal/topology.js';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { cardFor, normalizeSel, type Verb } from '../src/ui/action/cards.ts';
import { migratePieceKeys } from '../src/ui/action/piece-keys.ts';
import { clotPhases } from '../src/scene/disease/clot-field.ts';
import { clotUniforms, pieceRanges } from '../src/scene/disease/clots.ts';
import { drawnHost, swellsOf } from '../src/scene/disease/host.ts';
import { presetState } from './b4-presets.ts';

type J = any;
const pieces = Object.entries(JUNCTION_PIECES as Record<string, string[]>);
const sliderOf = (id: string, key: string): Extract<Verb, { type: 'slider' }> => {
  const sel = normalizeSel({ type: 'edge', id })!;
  const card = cardFor(sel) as J;
  return (card.verbs as Verb[]).find((v) => v.type === 'slider' && (v as J).key === key) as J;
};

test('every piece of every split vein selects the vein, and its sliders and stent write the vein\'s key', () => {
  let walked = 0;
  for (const [host, ids] of pieces) {
    for (const id of ids) {
      assert.equal(partOf(id), host);
      const sel = normalizeSel({ type: 'edge', id }) as J;
      assert.equal(sel.id, host, `${id} selects ${host}`);
      for (const [key, set] of [['thrombus', 0.66], ['stenosis', 0.5]] as const) {
        const s = sliderOf(id, key);
        if (!s) continue;   // (a vein whose card has no such slider)
        const p: J = { thrombus: {}, stenosis: {} };
        s.set(p, set);
        assert.deepEqual(Object.keys(p[key]), [host], `${id}: ${key} is written under ${host}`);
        assert.equal(s.get(p), set);
        walked++;
      }
    }
  }
  assert.ok(walked >= 18, `walked ${walked}`);
});

test('"Stent open" (the hepatic artery and its branches: no vein carries the verb now) deletes that vessel\'s narrowing and clot, and no other', () => {
  for (const id of ['A_HEP', 'A_HR', 'A_HL']) {
    const card = cardFor(normalizeSel({ type: 'edge', id })!) as J;
    const stent = (card.verbs as J[]).find((v) => v.id === 'stent');
    assert.ok(stent, `${id}: the card offers it`);
    let out: J = null;
    stent!.run({ update: (fn: J) => { out = fn({ thrombus: { [id]: 0.66, PV_TRUNK: 0.5 }, stenosis: { [id]: 0.4 } }); } });
    assert.deepEqual(out, { thrombus: { PV_TRUNK: 0.5 }, stenosis: {} }, id);
  }
});

test('migration: params saved with a piece key load under the vein (the larger value when both are there)', () => {
  assert.deepEqual(migratePieceKeys({ thrombus: { PV_TRUNK_1: 0.66 } } as object as Params), { thrombus: { PV_TRUNK: 0.66 } });
  assert.deepEqual(migratePieceKeys({ stenosis: { PV_TRUNK_1: 0.3, PV_TRUNK: 0.5, A_HEP: 0.2 } } as object as Params).stenosis, { PV_TRUNK: 0.5, A_HEP: 0.2 });
  const same = { thrombus: { PV_TRUNK: 0.66 }, stenosis: {} };
  assert.equal(migratePieceKeys(same as object as Params), same);
});

test('a 0.66 thrombus from a tap on the lower portal vein narrows both pieces by its share (the drawn width times sqrt(1 - 0.9 x 0.66), give or take the tube\'s distension), and its clot runs the whole vein across both pieces with no step', async () => {
  const st = await presetState('healthy');
  const p: J = structuredClone(st.params);
  sliderOf('PV_TRUNK_1', 'thrombus').set(p, 0.66);
  assert.equal(p.thrombus.PV_TRUNK, 0.66);
  assert.equal(p.thrombus.PV_TRUNK_1, undefined);
  const settled = async (params: J): Promise<J> => {
    const out: J[] = [];
    const core = createCore((m: never) => out.push(m));
    await core.handle({ type: 'init' });
    await core.handle({ type: 'run', running: false });
    await core.handle({ type: 'preset', id: 'healthy', reqId: 1 });
    await core.handle({ type: 'setParams', params, settle: true });
    core.dispose();
    return out.filter((m) => m.type === 'frame').pop() as J;
  };
  const frame = await settled(p), open = await settled(st.params);
  const { EDGES } = await import('../src/engine/hales/portal/topology.js');
  const at = (f: J, id: string) => f.D[(EDGES as J[]).findIndex((e) => e.id === id)] as number;
  const D = (id: string) => at(frame, id);
  // The clot narrows each piece's drawn width by its share, sqrt(1 - 0.9 x 0.66) = 0.636 of the open vein, and the tube distends with the pressure the clot leaves behind it,
  // so the ratio is held to that share within the distension (it read 0.675 with the ring-law clot, 0.650 since engine d08b71d's wall clot: 5 Dec 2026, not a pinned millimetre,
  // which the engine's physiology moves). The piece before the coronary vein's mouth sits upstream of the clot and distends at least as much.
  const share = Math.sqrt(1 - 0.9 * 0.66);
  for (const id of ['PV_TRUNK', 'PV_TRUNK_1']) {
    const r = D(id) / at(open, id);
    assert.ok(r > share * 0.97 && r < share * 1.12, `${id}: ${D(id).toFixed(2)} mm of ${at(open, id).toFixed(2)} open, ratio ${r.toFixed(3)}, the share is ${share.toFixed(3)}`);
  }
  assert.ok(D('PV_TRUNK_1') >= D('PV_TRUNK') - 0.05, `PV_TRUNK_1 ${D('PV_TRUNK_1')} distends at least as the trunk's ${D('PV_TRUNK')}`);
  const h = drawnHost('PV_TRUNK')!, sw = swellsOf(h, frame.D), us = clotUniforms(h, 0.66, sw.cava ?? 1, 'PV_TRUNK');
  assert.equal(us.length, h.pieces.length, 'every piece of the vein carries the clot');
  // the clot's span across all the pieces is clotSpan(0.66) of the whole vein: share f runs 0 at 0.2548 and 1 at 0.7452 of the vein (plan 26)
  const rs = pieceRanges(h);
  assert.ok(Math.abs(us[0]!.f0 * ((0.7452 - 0.2548) * h.length) + 0.2548 * h.length - rs[0]![0]) < 1e-6);
  for (let k = 1; k < us.length; k++) assert.ok(Math.abs((us[k - 1]!.f0 + us[k - 1]!.df) - us[k]!.f0) < 1e-9, `no gap or step at the joint of pieces ${k - 1} and ${k}`);
});
