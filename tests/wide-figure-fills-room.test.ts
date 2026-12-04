// Mohammad, 4 Dec (a 1913 x 1019 Mac, Variceal bleed 3: "the space available here is way more than used; should use the right space too"; card: "Figure fills the free room"). On a wide screen
// the pill and its lens key stand in the lower right corner of the room right of the cards; as a blocker they cut that room to the column left of the pill (every subject taller than about
// 1.4 wide took it) or the band above it, so the subject stood up to 301 px left of the room's middle and the right of the screen stood empty (203 of 514 slides at 1913 wide, 407 at 21:9).
// Now the room is the whole of the space right of the cards and the pill is glass on it (plan.ts glassWide, camera/room.ts glassRoom with `box`). Swept over every slide of every talk at
// every wide size: the room is the whole space right of the cards, the subject is centred across it, it is never cropped and never under the pill or its key, and it fills the room's
// limiting side as the framing rules ask, less only what clearing the pill takes. Phones keep their own plan (no box glass). Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf, viewAt } from '../src/ui/deck/presenter-machine.ts';
import { FOV, SHOTS, halfFor, type Shot } from '../src/scene/camera/shots.ts';
import { effectiveDistance, fitDistance, glassRoom, subjectBox, FILL, type Room } from '../src/scene/camera/room.ts';
import { planLayout, figureAspect, type Need } from '../src/ui/layout/plan.ts';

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
/** The most clearing the pill may take off the subject's size against the whole room's fit (the tallest subjects, the whole figure on an iPad on its side, give 10.0 %). */
const GLASS_SHRINK_MAX = 0.105;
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
const needsOf = (data: boolean): Need[] => [{ id: 'teach', slot: 'words', h: 336 }, ...(data ? [{ id: 'ladder' as const, slot: 'data' as const, h: 382 }] : [])];

test('wide screens: the subject is centred in the whole room right of the cards, whole, clear of the pill and as large as clearing the pill allows', () => {
  assert.ok(views.length > 450, `every slide (${views.length})`);
  const bad: string[] = [];
  let n = 0, full = 0, worst = 1;
  for (const vp of WIDE) for (const reach of REACHES) for (const v of views) {
    const plan = planLayout(vp, needsOf(v.data), 'words', 0, false, figureAspect(v.view, vp, v.shot), reach);
    const free = plan.free as Room, tag = `${v.at} ${vp.name} key ${reach}`;
    if (!plan.cards.length) continue;
    n++;
    // (the room: everything right of the cards, top to foot, the pill and key inside it as glass)
    const right = Math.max(...plan.cards.map((c) => c.rect.x + c.rect.w)) + GAP;
    if (Math.abs(free.x - right) > 0.5 || Math.abs(free.x + free.w - (vp.w - vp.safe.right)) > 0.5) bad.push(`${tag}: room ${Math.round(free.x)} to ${Math.round(free.x + free.w)}, not ${right} to the right edge`);
    if (!free.glass?.box) { bad.push(`${tag}: no glass for the pill`); continue; }
    const out = glassRoom(v.shot, free, vp.h, vp.w), box = subjectBox(v.shot, out, vp.h, vp.w), pk = plan.pillKey;
    const mid = free.x + free.w / 2;
    if (Math.abs((box.x0 + box.x1) / 2 - mid) > 0.5) bad.push(`${tag}: centred ${Math.round((box.x0 + box.x1) / 2 - mid)} px off the room's middle`);
    if (box.x0 < free.x - 0.5 || box.x1 > free.x + free.w + 0.5 || box.y0 < free.y - 0.5 || box.y1 > free.y + free.h + 0.5) bad.push(`${tag}: subject cropped`);
    if (box.y1 > pk.y - GAP + 0.5 && box.x1 > pk.x - GAP && box.x0 < pk.x + pk.w + GAP) bad.push(`${tag}: subject under the pill`);
    // (the size: what the whole room fits it at, less what clearing the pill takes)
    const k = effectiveDistance(v.shot, free, vp.h, vp.w) / effectiveDistance(v.shot, out, vp.h, vp.w);
    worst = Math.min(worst, k);
    if (k < 1 - GLASS_SHRINK_MAX) bad.push(`${tag}: ${(100 * (1 - k)).toFixed(1)} % smaller to clear the pill`);
    // (a subject the fit alone sizes fills FILL of the room's limiting side when nothing is in its way)
    const half = halfFor(v.shot, free.w), fit = fitDistance(half, free, vp.h, v.shot.fill);
    if (k > 0.999 && Math.abs(effectiveDistance(v.shot, free, vp.h, vp.w) - fit) < 1e-6) {
      const share = Math.max((box.x1 - box.x0) / free.w, (box.y1 - box.y0) / free.h);
      if (Math.abs(share - (v.shot.fill ?? FILL)) > 0.002) bad.push(`${tag}: fills ${share.toFixed(3)} of the room's limiting side`);
      full++;
    }
  }
  const kinds = new Map<string, number>(); for (const b of bad) { const k = b.replace(/^\S+ /, "").replace(/[-\d.]+/g, "#"); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} problems: ${JSON.stringify([...kinds])}`);
  assert.ok(full > n / 3, `most subjects fill their room in full (${full} of ${n}); the least is ${(100 * worst).toFixed(1)} %`);
});

test('phones keep their own plan: no box glass, the room is what it was', () => {
  for (const vp of PHONES) for (const v of views.slice(0, 60)) {
    const plan = planLayout(vp, needsOf(v.data), 'words', 0, false, figureAspect(v.view, vp, v.shot), 0);
    assert.ok(!(plan.free as Room).glass, `${v.at} ${vp.name}`);
  }
});
