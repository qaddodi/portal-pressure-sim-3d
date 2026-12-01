// Add shunt: a tap on a lit target makes the shunt (owner, 1 Dec 2026: "I'm not able to add shunts; i click add shunt from here, and when i click on a good target nothing happens").
// Root cause: the target tap went to the scene's pick (sceneApi.pick -> the base layer), and while vessels are lit the reconciler applies no pick (reconcile.ts: the lit set hides the pick), so the
// pick never came back to the shunt waiting for it. Every way in (the card's button, the right-click menu's Treat row, the search's orders) waits through the same hold, in every view and on every device.
// Now a held tap goes to the shunt directly (selection.ts passScenePick). This drives the whole path with the real reconciler and the real scene API's pick.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reconcile } from '../src/scene/reconcile.ts';
import { resolve, EMPTY_INTENT } from '../src/scene/intent.ts';
import { defaultParams } from '../src/engine/hales/portal/scenario.js';

test('the cause, pinned: with the targets lit, a pick sent through the layers reaches no scene call', () => {
  const calls: string[] = [];
  const to = new Proxy({}, { get: (_t, k) => (...a: unknown[]) => { calls.push(`${String(k)} ${JSON.stringify(a)}`); } }) as Parameters<typeof reconcile>[2];
  let at = reconcile(EMPTY_INTENT, resolve({ base: { picked: null }, tool: { marked: ['IVC_IS_1', 'V_KID_L_1'] } }), to);
  calls.length = 0;
  at = reconcile(at, resolve({ base: { picked: 'V_KID_L_1' }, tool: { marked: ['IVC_IS_1', 'V_KID_L_1'] } }), to);
  assert.deepEqual(calls, [], 'so the shunt must not wait on the scene pick');
});

test('Add shunt from the splenic vein, a tap on the left renal vein: the distal splenorenal shunt is made and selected; a tap on another vessel keeps waiting; a tap on nothing calls it off', async () => {
  // (node has no window: the shunt's Esc listener needs one to stand on)
  const g = globalThis as { window?: unknown };
  g.window ??= { addEventListener() {}, removeEventListener() {} };
  const { setParams } = await import('../src/engine/store.ts');
  setParams(defaultParams());
  const { currentParams } = await import('../src/ui/action/params.ts');
  const { startShunt, useShunting } = await import('../src/ui/action/shunt.ts');
  const { tapSelect } = await import('../src/ui/action/tap-select.ts');
  const { selectStructure, useSelection } = await import('../src/ui/action/selection.ts');
  const { sceneApi } = await import('../src/scene/api.ts');
  const io = { picked: null, pick: (id: string | null) => sceneApi.pick(id), body: true };
  selectStructure({ type: 'edge', id: 'SV_CONF' });
  assert.equal(startShunt(), true, 'it starts from the selected vessel');
  assert.ok(useShunting.getState().now?.targets.has('V_KID_L_1'));
  tapSelect({ type: 'organ', id: 'liver' }, io);
  assert.ok(useShunting.getState().now, 'an organ is no target and changes nothing');
  tapSelect({ type: 'edge', id: 'SV_CONF' }, io);
  assert.ok(useShunting.getState().now, 'not a target: still waiting');
  tapSelect({ type: 'edge', id: 'V_KID_L_1' }, io);
  assert.equal(useShunting.getState().now, null);
  assert.equal(currentParams().dsrs, true, 'the shunt is made');
  assert.deepEqual(useSelection.getState().sel, { type: 'edge', id: 'S_DSR' });
  // and a tap on nothing calls it off
  selectStructure({ type: 'edge', id: 'SV_CONF' });
  assert.equal(startShunt(), true);
  tapSelect(null, io);
  assert.equal(useShunting.getState().now, null);
});
