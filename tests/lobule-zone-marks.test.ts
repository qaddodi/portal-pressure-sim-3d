// The Lobule's zone marks (Mohammad, 8 Dec 2026, option 4 of the Lobule 2 mocks): the numbers 1 2 3 and an arrow from each to the next, shown only whole. Pure numbers, no browser:
// the sinusoid shot holds all three clear of the room's edge, the hexagon's edge and the cards on every screen; the triad shot holds none, so no lone number ever stands.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOV } from '../src/scene/camera/shots.ts';
import { effectiveDistance } from '../src/scene/camera/room.ts';
import { LOBULE_SCALE, lobuleWorld } from '../src/scene/lobule/frames.ts';
import { LOBULE_R, lobuleShot, type LobuleCam } from '../src/scene/lobule/shots.ts';
import { ZONE_MARK_X, ZONE_MARK_Y, zoneMarkPlan, zoneMarksShown } from '../src/scene/lobule/captions.ts';
import { layersWant } from '../src/ui/deck/procs-plan.ts';
import { lobuleRoom } from '../src/ui/shell/room.ts';
import { DECK as lobule } from '../src/decks/hp/data/lobule.copied.ts';

const roomOf = (W: number, H: number) => lobuleRoom({ w: W, h: H, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, { topSafe: 47 + 44, cmpH: 0, pzT: 0, pzB: 0, pzL: 0, pzR: 0, botOcc: 34 + 150, presenting: false });
const SCREENS = [[1440, 900], [1024, 768], [390, 844], [440, 956], [402, 874], [1180, 820]] as const;
/** A projection of the plate for a lobule shot on a screen: the room's middle is the shot's aim, pxR pixels to a lobule radius (the triad-frame test's own arithmetic). */
function projOf(cam: LobuleCam, W: number, H: number) {
  const room = roomOf(W, H), shot = lobuleShot(cam), D = effectiveDistance(shot, room, H, W);
  const pxR = (H / (2 * Math.tan((FOV * Math.PI) / 360)) / D) * LOBULE_SCALE * LOBULE_R;
  const x0 = lobuleWorld([0, 0, 0])[0], aim = (shot.target[0] - x0) / (LOBULE_SCALE * LOBULE_R);
  const proj = (x: number, y: number): [number, number] => [room.x + room.w / 2 + (x - aim) * pxR, room.y + room.h / 2 + y * pxR];
  return { room, pxR, proj, view: { x0: 0, y0: room.y, x1: W, y1: room.y + room.h } };
}
import { LS, ZONE_NUM_K, fontPx } from '../src/scene/labels/type.ts';
/** The marks' half size on a screen, as the layer takes it (LobuleCaptions.tsx): the name's size, 1.75 x, 0.6 of it. */
const halfOf = (W: number, H: number) => fontPx(LS.NAME.size, { w: W, h: H }) * ZONE_NUM_K * 0.6;

test('the sinusoid shot shows all three marks on every screen, each inside the hexagon and clear of the room\'s edge', () => {
  for (const [W, H] of SCREENS) {
    const { proj, view, pxR } = projOf('lobule:sinusoid-close', W, H);
    const HALF = halfOf(W, H), plan = zoneMarkPlan(proj, HALF);
    assert.ok(zoneMarksShown(plan, view, []), `${W}x${H}: the marks must show on the sinusoid beat (${plan.nums.map((n) => `${n.x.toFixed(0)},${n.y.toFixed(0)}`).join(' ')} in ${JSON.stringify(view)})`);
    // inside the hexagon: its flat top and bottom (0.866 R) and its two slanted edges at the left
    for (const [i, x] of ZONE_MARK_X.entries()) {
      const half = HALF / pxR;
      assert.ok(Math.abs(ZONE_MARK_Y) + half < 0.866, `${W}x${H}: mark ${i + 1} under the hexagon's top`);
      assert.ok(Math.abs(ZONE_MARK_Y) + half < (x + 1) * Math.tan(Math.PI / 3) - 0.02, `${W}x${H}: mark ${i + 1} inside the tract's slanted edges (${x})`);
    }
    assert.equal(plan.arrows.length, 2);
    for (const a of plan.arrows) assert.ok(a.len >= 22 && Math.abs(a.angle) < 0.05, `${W}x${H}: an arrow of ${a.len.toFixed(0)} px along the row`);
  }
});

test('the overview shows the marks on an iPhone 18 Pro, Pro Max, iPad and Mac, and never part of them; the first slide goes portal venule, sinusoid, central vein, overview', () => {
  for (const [W, H] of SCREENS) {
    const { proj, view } = projOf('lobule:fit', W, H), plan = zoneMarkPlan(proj, halfOf(W, H)), shown = zoneMarksShown(plan, view, []);
    if (W >= 1000 || W === 440 || W === 402) assert.ok(shown, `${W}x${H}: the overview shows the marks ${plan.arrows.map((a) => a.len.toFixed(1))} ${plan.nums.map((n) => n.x.toFixed(0) + ',' + n.y.toFixed(0))} ${JSON.stringify(view)}`);
    if (shown) assert.ok(plan.arrows.every((a) => a.len >= 14), `${W}x${H}: shown whole`);
  }
  const s = lobule.slides.find((x) => x.id === 'lobule')!;
  assert.deepEqual([s.cam, ...(s.beats as { cam: string }[]).map((b) => b.cam)], ['lobule:triad-close', 'lobule:sinusoid-close', 'lobule:central-close', 'lobule:fit']);
});

test('the triad shot shows none: a lone number never stands', () => {
  for (const [W, H] of SCREENS) {
    const { proj, view } = projOf('lobule:triad-close', W, H);
    assert.equal(zoneMarksShown(zoneMarkPlan(proj, halfOf(W, H)), view, []), false, `${W}x${H}`);
  }
});

test('a card over any one mark hides all three', () => {
  const { proj, view } = projOf('lobule:sinusoid-close', 390, 844);
  const plan = zoneMarkPlan(proj, halfOf(390, 844)), n = plan.nums[1]!;
  assert.equal(zoneMarksShown(plan, view, [{ x0: n.x - 20, y0: n.y - 20, x1: n.x + 20, y1: n.y + 20 }]), false);
});

test('the numbers run left to right with zone 1 at the tract and zone 3 at the central vein', () => {
  const plan = zoneMarkPlan((x, y) => [x * 100, y * 100], halfOf(1440, 900));
  assert.ok(plan.nums[0]!.x < plan.nums[1]!.x && plan.nums[1]!.x < plan.nums[2]!.x);
  assert.ok(plan.nums[0]!.x < -50 && plan.nums[2]!.x > -30);
});

test('the Lobule deck\'s first slide asks for the marks and the zone tint; a slide that names none leaves them off', () => {
  const s = lobule.slides.find((x) => x.id === 'lobule')!;
  const want = layersWant({ lymph: true, zones: false, bile: true, trichrome: false, reticulin: false, hne: false }, s);
  assert.equal(want.zonemarks, true); assert.equal(want.zones, true);
  assert.equal(layersWant({ lymph: true, zones: true, bile: true, trichrome: false, reticulin: false, hne: false }, {}).zonemarks, false);
  const z = lobule.slides.find((x) => x.id === 'zones')!;
  assert.equal(layersWant({ lymph: true, zones: false, bile: true, trichrome: false, reticulin: false, hne: false }, z).zonemarks, false, 'the zones slide keeps its names');
});
