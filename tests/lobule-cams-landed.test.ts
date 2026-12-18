// Every lobule camera frames at the lobule's own landing distance or nearer (Mohammad 8 Dec 2026, Mac, Voronoi: "keep showing the unfocused hepatocytes and keep the focused one in focus
// don't blur it"). The dive's whole-screen blur (post-dof.ts diveBlur), the neighbours' softening (camera/dive.ts fieldSoft) and their breadth, which dissolves the lobule's own detail
// (field.ts fieldWide, lobule3d lobuleStays), are all functions of the camera's distance against that landing; the Voronoi frame once sat at twice it, so the lobule in focus was blurred and
// the neighbours dissolved. A shot a slide or a pick lands on must leave all three at nothing, on every screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOBULE_CAMS, lobuleShot } from '../src/scene/lobule/shots.ts';
import { effectiveDistance } from '../src/scene/camera/room.ts';
import { diveBlur } from '../src/scene/post-dof.ts';
import { fieldSoft } from '../src/scene/camera/dive.ts';
import { fieldWide } from '../src/scene/lobule/field.ts';

// (iPhone 18 Pro and Pro Max, iPad portrait and landscape, a laptop and a desktop)
const SIZES: [number, number][] = [[402, 874], [440, 956], [1024, 1366], [1366, 1024], [1440, 900], [1920, 1080]];

test('no lobule camera blurs the lobule, softens its neighbours or dissolves either, on any screen', () => {
  for (const cam of LOBULE_CAMS) {
    if (cam === 'sinusoid') continue;
    for (const [w, h] of SIZES) {
      const room = { w, h }, base = effectiveDistance(lobuleShot('lobule'), room, h, w), d = effectiveDistance(lobuleShot(cam), room, h, w);
      // (the wide field frame lands further out and says so: its `field` share moves the dive's rest to it, parts/dive.ts restNow, and widens the field on purpose)
      const wideFrame: boolean = lobuleShot(cam).field === 1, rest: number = wideFrame ? d : base;
      const where: string = `${cam} at ${w}x${h} (${(d / rest).toFixed(2)} of the landing distance)`;
      assert.equal(diveBlur(d, rest, 2 * rest, 20 * rest), 0, `${where}: the dive's blur`);
      assert.equal(fieldSoft(d, rest), 0, `${where}: the neighbours softened`);
      if (!wideFrame) assert.equal(fieldWide(d, rest), 0, `${where}: the field widened, the lobule's detail dissolving`);
    }
  }
});

test('the wide field frame stands past the lobule in every room and is the only one that locks the field', () => {
  for (const cam of LOBULE_CAMS) assert.equal(lobuleShot(cam).field ?? 0, cam === 'lobule:field' ? 1 : 0, cam);
  for (const [w, h] of SIZES) {
    const room = { w, h }, base = effectiveDistance(lobuleShot('lobule'), room, h, w), d = effectiveDistance(lobuleShot('lobule:field'), room, h, w);
    assert.ok(d > 1.2 * base, `${w}x${h}: the field frame frames ${(d / base).toFixed(2)} of the lobule's distance`);
  }
});
