// The closer cameras of Inside the lobule, slide 2 (Mohammad, 8 Dec 2026: "we should zoom more portal venule -> sinusoid -> central vein -> overview"): each is closer than the shared shot it
// replaces on this slide, centred on its subject, with the subject whole and clear of the room's edge on every screen. Pure numbers; the shared shots are untouched (tests/scene-lobule-triad-frame.test.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOV } from '../src/scene/camera/shots.ts';
import { effectiveDistance } from '../src/scene/camera/room.ts';
import { LOBULE_SCALE, lobuleWorld } from '../src/scene/lobule/frames.ts';
import { LOBULE_R, lobuleShot, type LobuleCam } from '../src/scene/lobule/shots.ts';
import { DISC_R } from '../src/scene/lobule/widths.ts';
import { TRIAD_D, TRIAD_A } from '../src/scene/lobule/geometry.ts';
import { TRACT_RING_R } from '../src/scene/lobule/callout-spot.ts';
import { lobuleRoom } from '../src/ui/shell/room.ts';
import { DECK } from '../src/decks/hp/data/lobule.copied.ts';

const roomOf = (W: number, H: number) => lobuleRoom({ w: W, h: H, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, { topSafe: 47 + 44, cmpH: 0, pzT: 0, pzB: 0, pzL: 0, pzR: 0, botOcc: 34 + 150, presenting: false });
const SCREENS = [[440, 956], [402, 874], [1180, 820], [1024, 768], [1440, 900]] as const;
function on(cam: LobuleCam, W: number, H: number) {
  const room = roomOf(W, H), shot = lobuleShot(cam), D = effectiveDistance(shot, room, H, W);
  const pxR = (H / (2 * Math.tan((FOV * Math.PI) / 360)) / D) * LOBULE_SCALE * LOBULE_R;
  const x0 = lobuleWorld([0, 0, 0])[0], aim = (shot.target[0] - x0) / (LOBULE_SCALE * LOBULE_R);
  return { room, pxR, aim };
}
const PAIRS: [LobuleCam, LobuleCam, number][] = [['lobule:triad-close', 'lobule:triad', 1.3], ['lobule:sinusoid-close', 'lobule:sinusoid', 1.3], ['lobule:central-close', 'lobule:central', 1.7]];

test('each close camera is closer than the shared one, by the stated share, on every screen', () => {
  for (const [W, H] of SCREENS) for (const [close, base, by] of PAIRS) {
    const r = on(close, W, H).pxR / on(base, W, H).pxR;
    assert.ok(r >= by && r < by + 0.5, `${W}x${H} ${close}: ${r.toFixed(2)} x closer than ${base}, wanted ${by}`);
  }
});

test('the close cameras aim where the shared ones do: the tract, the middle of the run, the central vein', () => {
  for (const [W, H] of SCREENS) for (const [close, base] of PAIRS) assert.ok(Math.abs(on(close, W, H).aim - on(base, W, H).aim) < 1e-6, `${W}x${H} ${close}`);
});

test('the venule, arteriole and ductule and the callout ring stand whole in the room with 12 px of air on every screen', () => {
  const X = DISC_R.lv + TRIAD_D, Y = TRIAD_D * Math.sin(TRIAD_A) + DISC_R.bd;
  for (const [W, H] of SCREENS) {
    const { room, pxR, aim } = on('lobule:triad-close', W, H);
    const left = room.w / 2 / pxR + (aim + 1), right = room.w / 2 / pxR - (aim + 1), vert = room.h / 2 / pxR;
    for (const [what, x, y] of [['the triad', X, Y], ['the ring', TRACT_RING_R, TRACT_RING_R]] as const) {
      const air = Math.min(left - x, right - x, vert - y) * pxR;
      assert.ok(air >= 12, `${W}x${H}: ${what} ${air.toFixed(0)} px from the room's edge`);
    }
  }
});

test('the central vein, its disc and its first spokes stand whole in the room on every screen', () => {
  for (const [W, H] of SCREENS) {
    const { room, pxR, aim } = on('lobule:central-close', W, H);
    assert.ok(Math.abs(aim) < 0.01, `${W}x${H}: aimed at the central vein`);
    const reach = 0.2;   // the vein's disc and the first branches' roots, lobule radii
    assert.ok((room.w / 2 - reach * pxR) >= 12 && (room.h / 2 - reach * pxR) >= 12, `${W}x${H}: the vein within the room`);
  }
});

test('the slide goes portal venule, sinusoid, central vein, overview on the close cameras', () => {
  const s = DECK.slides.find((x) => x.id === 'lobule')!;
  assert.deepEqual([s.cam, ...(s.beats as { cam: string }[]).map((b) => b.cam)], ['lobule:triad-close', 'lobule:sinusoid-close', 'lobule:central-close', 'lobule:fit']);
});
