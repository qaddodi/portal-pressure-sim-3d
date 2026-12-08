// "when i draw lobule as portal or acinus, we should maybe recenter the camera/fit view?" (Mohammad, 8 Dec 2026).
// Root cause: a pick framed the room a talk's cards leave (`boxes.free`), empty in free play, so no move was asked: the picks now frame the figure's own room
// (view-actions.ts freePlayRoom).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const ROOT = '../src';

test('free play: a pick of Lobule drawn as glides the camera in the figure\'s own room (a talk\'s room is empty here)', async () => {
  const { sceneApi } = await import(`${ROOT}/scene/api.ts`);
  const { useShell } = await import(`${ROOT}/ui/shell/store.ts`);
  const { useUi, noBoxes } = await import(`${ROOT}/ui/ui-store.ts`);
  const { setUnitPick } = await import(`${ROOT}/ui/shell/figure-switch.ts`);
  const asked: [string, { w: number; h: number }, string][] = [];
  const api = sceneApi as unknown as Record<string, unknown>;
  const was = { showView: api.showView, setLobuleUnit: api.setLobuleUnit, setLobuleLayers: api.setLobuleLayers };
  api.showView = (v: string, room: { w: number; h: number }, cam: string) => { asked.push([v, room, cam]); };
  api.setLobuleUnit = () => {}; api.setLobuleLayers = () => {};
  try {
    useUi.setState({ boxes: noBoxes() });
    useShell.setState({ view: 'lobule' });
    for (const u of ['portal', 'acinus', 'classic'] as const) {
      setUnitPick(u);
      const [v, room, cam] = asked.at(-1)!;
      assert.equal(v, 'lobule'); assert.equal(cam, `lobule:unit-${u}`);
      assert.ok(room.w > 0 && room.h > 0, `${u}: framed in a room of ${room.w} x ${room.h}`);
    }
    const n = asked.length;
    useShell.setState({ view: 'anatomic' });
    setUnitPick('acinus');
    assert.equal(asked.length, n, 'off the Lobule nothing moves the camera');
  } finally {
    Object.assign(api, was);
    useShell.getState().setFigure({ unit: 'classic' });
  }
});
