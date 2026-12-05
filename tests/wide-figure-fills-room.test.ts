// Mohammad, 4 Dec (a 1913 x 1019 Mac, Variceal bleed 3: "the space available here is way more than used; should use the right space too"; card: "Figure fills the free room"). On a wide screen
// the pill and its lens key stand in the lower right corner of the room right of the cards; as a blocker they cut that room to the column left of the pill (every subject taller than about
// 1.4 wide took it) or the band above it, so the subject stood up to 301 px left of the room's middle and the right of the screen stood empty (203 of 514 slides at 1913 wide, 407 at 21:9).
// Now the room is the whole of the space right of the cards and the pill is glass on it (plan.ts glassWide, camera/room.ts glassRoom). His pick 4 Dec, "Centred, full size, behind glass":
// the subject stands centred at full size and its unnamed parts may pass behind the frosted pill; a labelled station never does (the phone's nudge: the picture pans up, then backs off,
// only as far as a station needs). Swept over every slide of every talk at every wide size: the room is the whole space right of the cards, the subject is centred across it and
// never cropped at its sides, no station stands under the pill or its key, and the subject fills the room as the framing rules ask (full size wherever no station is under the glass).
// Phones keep their own plan. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf, viewAt } from '../src/ui/deck/presenter-machine.ts';
import { FOV, SHOTS, halfFor, type Shot } from '../src/scene/camera/shots.ts';
import { effectiveDistance, fitDistance, glassRoom, subjectBox, FILL, type Room } from '../src/scene/camera/room.ts';
import { planLayout, figureAspect, type Need } from '../src/ui/layout/plan.ts';
import { budgets } from './budgets.ts';

const Z = { top: 0, right: 0, bottom: 0, left: 0 };
const WIDE = [
  { name: 'Mac 1440 x 900', w: 1440, h: 900, safe: Z },
  { name: 'Mac 1728 x 1117', w: 1728, h: 1117, safe: Z },
  { name: 'Mac 1920 x 1080', w: 1920, h: 1080, safe: Z },
  { name: 'his Mac display 1913 x 1019', w: 1913, h: 1019, safe: Z },
  { name: '21:9 2560 x 1080', w: 2560, h: 1080, safe: Z },
  { name: 'iPad on its side 1180 x 820', w: 1180, h: 820, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
] as const;
const PHONES = [
  { name: 'iPhone 18 Pro', w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  { name: 'iPhone 18 Pro Max', w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
] as const;
/** The lens key's reach left of the pill (the widest key, "Pressure mmHg 0 to 30", about 270 px; none). */
const REACHES = [0, 270];
/** The most a station under the pill may take off the subject's size against the whole room's fit (the nudge pans first; measured 4 Dec, see the test's message). */
const GLASS_SHRINK_MAX = budgets(import.meta.url).GLASS_SHRINK_MAX;
const GAP = 16;

const views: { at: string; view: string; shot: Shot; data: boolean }[] = [];
for (const d of UI.decks as readonly { id: string }[]) {
  const deck = await loadBuiltin(d.id); if (!deck) continue;
  const stops = stopsOf(deck);
  stops.forEach((s, i) => {
    if (s.kind !== 'slide') return;
    const v = viewAt(stops, { stop: i, beat: 0 });
    if (!v.scene) return;
    views.push({ at: `${deck.id}/${s.slide.id}`, view: v.scene.view, shot: typeof v.shot === 'string' ? SHOTS[v.shot] : v.shot, data: !!v.data });
  });
}
/** Where a shot's kept stations stand on screen in a room (the pinhole projection, face on or turned, as tests/sideways-glass.test.ts), at the distance the room fits it at. */
function stations(shot: Shot, room: Room, vp: { w: number; h: number }): { x: number; y: number }[] {
  const d = effectiveDistance(shot, room, vp.h, vp.w), k = vp.h / (2 * Math.tan((FOV * Math.PI) / 360)), t = shot.target, cp = Math.cos(shot.pitch ?? 0), yaw = shot.yaw ?? 0, pitch = shot.pitch ?? 0;
  const e = [t[0] + Math.sin(yaw) * cp * d, t[1] + Math.sin(pitch) * d, t[2] + Math.cos(yaw) * cp * d];
  const fw = [(t[0] - e[0]!) / d, (t[1] - e[1]!) / d, (t[2] - e[2]!) / d], rl = Math.hypot(fw[2]!, fw[0]!), r = [-fw[2]! / rl, 0, fw[0]! / rl];
  const u = [r[1]! * fw[2]! - r[2]! * fw[1]!, r[2]! * fw[0]! - r[0]! * fw[2]!, r[0]! * fw[1]! - r[1]! * fw[0]!];
  return (shot.keep ?? []).map((p) => {
    const q = [p[0] - e[0]!, p[1] - e[1]!, (p[2] ?? 0.03) - e[2]!], Z = q[0]! * fw[0]! + q[1]! * fw[1]! + q[2]! * fw[2]!;
    return { x: room.x + room.w / 2 + (k * (q[0]! * r[0]! + q[2]! * r[2]!)) / Z, y: room.y + room.h / 2 - (k * (q[0]! * u[0]! + q[1]! * u[1]! + q[2]! * u[2]!)) / Z };
  });
}
const needsOf = (data: boolean): Need[] => [{ id: 'teach', slot: 'words', h: 336 }, ...(data ? [{ id: 'ladder' as const, slot: 'data' as const, h: 382 }] : [])];

test('wide screens: the subject is centred at full size in the whole room right of the cards, whole across, and no station stands under the pill', () => {
  assert.ok(views.length > 450, `every slide (${views.length})`);
  const bad: string[] = [];
  let n = 0, full = 0, panned = 0, worst = 1;
  for (const vp of WIDE) for (const reach of REACHES) for (const v of views) {
    const plan = planLayout(vp, needsOf(v.data), 'words', 0, false, figureAspect(v.view, vp, v.shot), reach);
    const free = plan.free as Room, tag = `${v.at} ${vp.name} key ${reach}`;
    if (!plan.cards.length) continue;
    n++;
    // (the room: everything right of the cards, top to foot, the pill and key inside it as glass)
    const right = Math.max(...plan.cards.map((c) => c.rect.x + c.rect.w)) + GAP;
    if (Math.abs(free.x - right) > 0.5 || Math.abs(free.x + free.w - (vp.w - vp.safe.right)) > 0.5) bad.push(`${tag}: room ${Math.round(free.x)} to ${Math.round(free.x + free.w)}, not ${right} to the right edge`);
    const g = free.glass;
    if (!g) { bad.push(`${tag}: no glass for the pill`); continue; }
    const pk = plan.pillKey;
    if (g.x0 > pk.x || g.x1 < pk.x + pk.w || g.y0 > pk.y) bad.push(`${tag}: the glass does not cover the pill and key`);
    const out = glassRoom(v.shot, free, vp.h, vp.w), box = subjectBox(v.shot, out, vp.h, vp.w), mid = free.x + free.w / 2;
    if (Math.abs((box.x0 + box.x1) / 2 - mid) > 0.5) bad.push(`${tag}: centred ${Math.round((box.x0 + box.x1) / 2 - mid)} px off the room's middle`);
    if (box.x0 < free.x - 0.5 || box.x1 > free.x + free.w + 0.5) bad.push(`${tag}: subject cropped at a side`);
    const under = stations(v.shot, out, vp).filter((p) => p.y > g.y0 && p.x > g.x0 && p.x < g.x1);
    if (under.length) bad.push(`${tag}: ${under.length} station(s) under the pill`);
    if (out !== free) panned++;
    // (full size: what the whole room fits it at, unless a station under the glass made the nudge back off)
    const k = effectiveDistance(v.shot, free, vp.h, vp.w) / effectiveDistance(v.shot, out, vp.h, vp.w);
    worst = Math.min(worst, k);
    if (k < 1 - GLASS_SHRINK_MAX) bad.push(`${tag}: ${(100 * (1 - k)).toFixed(1)} % smaller for a station under the pill`);
    if (out === free) {
      if (Math.abs(k - 1) > 1e-9) bad.push(`${tag}: not full size`);
      const half = halfFor(v.shot, free.w), fit = fitDistance(half, free, vp.h, v.shot.fill);
      if (Math.abs(effectiveDistance(v.shot, free, vp.h, vp.w) - fit) < 1e-6) {
        const share = Math.max((box.x1 - box.x0) / free.w, (box.y1 - box.y0) / free.h);
        if (Math.abs(share - (v.shot.fill ?? FILL)) > 0.002) bad.push(`${tag}: fills ${share.toFixed(3)} of the room's limiting side`);
        full++;
      }
    }
  }
  const kinds = new Map<string, number>(); for (const b of bad) { const k = b.replace(/^\S+ /, '').replace(/[-\d.]+/g, '#'); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} problems: ${JSON.stringify([...kinds])}`);
  assert.ok(full > n / 3, `most subjects fill their room in full (${full} of ${n}); ${panned} nudged for a station; the least is ${(100 * worst).toFixed(1)} %`);
  console.log(`views ${n}, full ${full}, nudged ${panned}, least ${(100 * worst).toFixed(1)} %`);
});

test('phones keep their own plan: no glass upright', () => {
  for (const vp of PHONES) for (const v of views.slice(0, 60)) {
    const plan = planLayout(vp, needsOf(v.data), 'words', 0, false, figureAspect(v.view, vp, v.shot), 0);
    assert.ok(!(plan.free as Room).glass, `${v.at} ${vp.name}`);
  }
});
