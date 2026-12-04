// Mohammad, 4 Dec (card: "D. Nudge up"; mock /mnt/project-files/mocks/2026-12-04-sideways-glass/; review 4 Dec F-05): on a phone on its side the pill and the lens key on it stand over the
// figure's foot, glass on the picture. A labelled station that would stand under them is cleared by panning the picture up only as far as it needs, never pushing a top station within 40 px of
// the room's top; only then does the camera back off. Every talk slide, iPhone 18 Pro and Pro Max on their side. Node only: the planner, the room solver and the station dots.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf, viewAt } from '../src/ui/deck/presenter-machine.ts';
import { FOV, SHOTS, type Shot } from '../src/scene/camera/shots.ts';
import { effectiveDistance, glassRoom, KEEP_PX, type Room } from '../src/scene/camera/room.ts';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { planLayout, figureAspect, type CardId } from '../src/ui/layout/plan.ts';
import { keyStackH } from '../src/scene/labels/key-dock.ts';

const SIDE = [
  { name: 'iPhone 18 Pro on its side', w: 874, h: 402, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
  { name: 'iPhone 18 Pro Max on its side', w: 956, h: 440, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
] as const;
const needs = [{ id: 'teach' as CardId, slot: 'words' as const, h: 300 }, { id: 'ladder' as CardId, slot: 'data' as const, h: 240 }];
const decks = (await Promise.all((UI.decks as readonly { id: string }[]).map((d) => loadBuiltin(d.id)))).filter((d) => !!d);

/** Where a shot's kept stations stand on screen in a room (the pinhole projection, face on or turned). */
function stations(shot: Shot, room: Room, vp: { w: number; h: number }): { x: number; y: number }[] {
  const d = effectiveDistance(shot, room, vp.h, vp.w), f = vp.h / (2 * Math.tan((FOV * Math.PI) / 360)), t = shot.target, cp = Math.cos(shot.pitch);
  const e = [t[0] + Math.sin(shot.yaw) * cp * d, t[1] + Math.sin(shot.pitch) * d, t[2] + Math.cos(shot.yaw) * cp * d];
  const fw = [(t[0] - e[0]!) / d, (t[1] - e[1]!) / d, (t[2] - e[2]!) / d], rl = Math.hypot(fw[2]!, fw[0]!), r = [-fw[2]! / rl, 0, fw[0]! / rl];
  const u = [r[1]! * fw[2]! - r[2]! * fw[1]!, r[2]! * fw[0]! - r[0]! * fw[2]!, r[0]! * fw[1]! - r[1]! * fw[0]!];
  return (shot.keep ?? []).map((p) => {
    const q = [p[0] - e[0]!, p[1] - e[1]!, (p[2] ?? 0.03) - e[2]!], Z = q[0]! * fw[0]! + q[1]! * fw[1]! + q[2]! * fw[2]!;
    return { x: room.x + room.w / 2 + (f * (q[0]! * r[0]! + q[2]! * r[2]!)) / Z, y: room.y + room.h / 2 - (f * (q[0]! * u[0]! + q[1]! * u[1]! + q[2]! * u[2]!)) / Z };
  });
}

test('every talk slide on a phone on its side: no labelled station under the pill and key; the picture pans up only as far as needed and keeps its size where it can', () => {
  let views = 0, cleared = 0, kept = 0, smallest = 1, at = '';
  for (const vp of SIDE) {
    const key = { w: 118, h: keyStackH(2, vp, false) };
    for (const deck of decks) {
      const stops = stopsOf(deck);
      stops.forEach((st, i) => {
        if (st.kind !== 'slide') return;
        const v = viewAt(stops, { stop: i, beat: 0 });
        if (!v.scene || v.scene.view !== 'body') return;
        const shot = typeof v.shot === 'string' ? SHOTS[v.shot] : v.shot;
        if (!shot.keep?.length) return;
        views++;
        const room = planLayout(vp, needs, 'words', 0, false, figureAspect('body', vp, shot), 0, key).free as Room;
        assert.ok(room.glass, `${deck.id}/${st.slide.id}: the room carries its glass`);
        const g = room.glass!, out = glassRoom(shot, room, vp.h, vp.w), tag = `${deck.id}/${st.slide.id} ${vp.name}`;
        const under = (r: Room) => stations(shot, r, vp).filter((p) => p.y > g.y0 && p.x > g.x0 && p.x < g.x1).length;
        assert.equal(under(out), 0, `${tag}: a station under the glass`);
        if (out === room) { assert.equal(under(room), 0, `${tag}: left as it was only when nothing is under the glass`); return; }
        cleared++;
        const size = effectiveDistance(shot, room, vp.h, vp.w) / effectiveDistance(shot, out, vp.h, vp.w);
        if (size > 0.999) {
          kept++;
          // (the pan alone: the least that clears, one pixel less leaves a station under the glass)
          assert.ok(out.y < room.y && under({ ...room, y: out.y + 1 }) > 0, `${tag}: panned ${room.y - out.y} px, more than it needs`);
        } else {
          // (a back-off only where the pan alone could not: panned until a top station would come within 40 px of the room's top, the slide at its own size still has one under the glass)
          let r = room;
          while (under(r) && stations(shot, { ...r, y: r.y - 1 }, vp).every((p) => p.y >= room.y + KEEP_PX) && r.y > room.y - room.h / 2) r = { ...r, y: r.y - 1 };
          assert.ok(under(r) > 0, `${tag}: backed off where the pan alone clears it`);
        }
        if (size < smallest) { smallest = size; at = tag; }
      });
    }
  }
  console.log(`# ${views} sideways views with stations; ${cleared} cleared, ${kept} by the pan alone; the smallest ${(smallest * 100).toFixed(0)} % (${at})`);
  assert.ok(views > 300 && cleared > 10, `the sweep reached the talks (${views}, ${cleared})`);
  assert.ok(smallest > 0.75, 'no slide drawn under 75 % of its size (the mock: 79 to 92 % where it backs off)');
});

test('an upright phone has no glass, a wide screen\'s keeps the subject\'s box off it too; the rig frames a glass room where glassRoom puts it, and a room change keeps it', () => {
  assert.equal((planLayout({ w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, needs).free as Room).glass, undefined, 'an upright phone: no glass');
  // (a Mac and an iPad on its side: the room is the whole space right of the cards, the pill glass on it, Mohammad 4 Dec "Figure fills the free room"; tests/wide-figure-fills-room.test.ts)
  for (const vp of [{ w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, { w: 1180, h: 820, safe: { top: 24, right: 0, bottom: 20, left: 0 } }]) {
    assert.equal((planLayout(vp, needs).free as Room).glass?.box, true, `${vp.w}x${vp.h}: the pill is glass the subject keeps off`);
  }
  for (const vp of SIDE) assert.ok(!(planLayout(vp, needs, 'words', 0, false, undefined, 0, { w: 118, h: 40 }).free as Room).glass?.box, `${vp.name}: stations only, as approved`);
  const vp = SIDE[0], deck = decks.find((d) => d.id === 'varices')!, shot = deck.slides.find((s) => s.id === 'eso')!.scene!.shot;
  const room = planLayout(vp, needs, 'words', 0, false, figureAspect('body', vp, shot), 0, { w: 118, h: 40 }).free as Room, want = glassRoom(shot, room, vp.h, vp.w);
  assert.notEqual(want, room, 'Varices 1 has a station under the glass');
  const rig = new CameraRig('play', room); rig.resize(vp.w, vp.h); rig.goTo(shot, room, 0, 0); rig.update(0);
  const t = rig.targetRoom;
  assert.ok(Math.abs(t.y - want.y) < 1e-6 && Math.abs(t.h - want.h) < 1e-6, `the rig frames the cleared room (${t.y} vs ${want.y})`);
  rig.setRoom(room, 100, 0); rig.update(100);
  assert.ok(Math.abs(rig.targetRoom.y - want.y) < 1e-6, 'and a room change to the same cards keeps it');
});
