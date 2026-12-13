// Camera audit D2 (3 Dec): a body slide's room was chosen for the whole plate's shape (0.62 wide to 1 tall), so a wide subject took the tall column beside the card and was drawn up to
// 1.57 times smaller than the screen could hold it on a Mac (Gastric varices 5 smaller than the overview). The room is now chosen for the slide's own shot (figureAspect with the shot,
// CardLayer.tsx). Swept over every body view of every talk, on every screen the talks are given on (but projectors): the subject is never drawn smaller than before, never smaller than the
// whole-figure overview in the same room unless the slide is the overview, and the room is the one of the planner's that holds the shot largest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf, viewAt } from '../src/ui/deck/presenter-machine.ts';
import { FOV, SHOTS, DECK_WHOLE_FILL, halfFor, type Shot } from '../src/scene/camera/shots.ts';
import { effectiveDistance, FILL } from '../src/scene/camera/room.ts';
import { planLayout, figureAspect, FIGURE_ASPECT, type Need } from '../src/ui/layout/plan.ts';
import { camPlan } from '../src/decks/hp/cams.ts';

const TAN = Math.tan((FOV * Math.PI) / 360);
const SCREENS = [
  { name: 'Mac', w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  { name: 'Mac full screen', w: 1913, h: 1188, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  { name: 'Mac short', w: 1440, h: 780, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  { name: 'iPad sideways', w: 1180, h: 820, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'iPad upright', w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'iPhone upright', w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  { name: 'iPhone Max upright', w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  { name: 'iPhone sideways', w: 874, h: 402, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
] as const;
const whole = (camPlan('fit') as { shot: Shot }).shot;
// (the overview as the whole torso drawn whole: on a phone it is cropped to the room's width since 13 Dec, shots.ts `crop`, so it is drawn larger than a part's frame that must hold all of its subject)
const uncropped: Shot = { ...whole, crop: undefined };
const isWhole = (s: Shot) => Math.abs(s.half[0] - whole.half[0]) < 1e-9 && Math.abs(s.half[1] - whole.half[1]) < 1e-9;
const pxPerUnit = (shot: Shot, room: { w: number; h: number }, vp: { w: number; h: number }) => vp.h / (2 * TAN) / effectiveDistance(shot, room, vp.h, vp.w);

const views: { at: string; shot: Shot; data: boolean }[] = [];
for (const d of UI.decks as readonly { id: string }[]) {
  const deck = await loadBuiltin(d.id); if (!deck) continue;
  const stops = stopsOf(deck);
  stops.forEach((s, i) => {
    if (s.kind !== 'slide') return;
    const v = viewAt(stops, { stop: i, beat: 0 });
    if (!v.scene || v.scene.view !== 'body') return;
    views.push({ at: `${deck.id}/${s.slide.id}`, shot: typeof v.shot === 'string' ? SHOTS[v.shot] : v.shot, data: !!v.data });
  });
}

test('a body slide\'s room is chosen for its own subject: never smaller than the plate\'s room drew it, never smaller than the overview but on the overview', () => {
  assert.ok(views.length > 400, `every body slide (${views.length})`);
  let larger = 0;
  const smaller: string[] = [], underWhole: string[] = [];
  for (const vp of SCREENS) for (const v of views) {
    const needs: Need[] = [{ id: 'teach', slot: 'words', h: 300 }, ...(v.data ? [{ id: 'ladder' as const, slot: 'data' as const, h: 260 }] : [])];
    const before = planLayout(vp, needs, 'words', 0, false, FIGURE_ASPECT).free;
    const now = planLayout(vp, needs, 'words', 0, false, figureAspect('body', vp, v.shot)).free;
    const k = pxPerUnit(v.shot, now, vp) / pxPerUnit(v.shot, before, vp);
    if (k < 0.999) smaller.push(`${v.at} ${vp.name} ${k.toFixed(2)}x`);
    if (k > 1.1) larger++;
    // (a subject that stands inside the overview's frame is drawn at least as large as the overview: on a phone the overview frames the torso organs (S4, shots.ts torsoHalf), so a subject taller
    //  than that, the heart to the liver, is not held to the torso's scale; and a part keeps the ordinary share of its room, FILL 0.92, where the overview takes 0.96; and a slide that labels stations keeps each 40 px inside its room, F3, which pulls it back past the overview's frame)
    const mine = halfFor(v.shot, now.w), its = halfFor(whole, now.w), inside = mine[0] <= its[0] + 1e-9 && mine[1] <= its[1] + 1e-9, kept = !!v.shot.keep?.length;
    if (inside && !kept && !isWhole(v.shot) && pxPerUnit(v.shot, now, vp) < pxPerUnit(uncropped, planLayout(vp, needs, 'words', 0, false, figureAspect('body', vp, whole)).free, vp) * (FILL / DECK_WHOLE_FILL) * 0.999) underWhole.push(`${v.at} ${vp.name}`);
  }
  assert.deepEqual(smaller, [], 'no subject is drawn smaller than the plate\'s room drew it');
  assert.deepEqual(underWhole, [], 'no slide draws its subject smaller than the overview');
  // (since 4 Dec, "Figure fills the free room", a Mac's or a sideways iPad's room is the whole space right of the cards whatever the subject's shape, so the shape no longer chooses there:
  //  the gain D2 measured over the plate's column is now the whole room's, pinned by tests/wide-figure-fills-room.test.ts)
  assert.equal(larger, 0, `the shape chooses no other room on any screen now (${larger} views over 1.1x)`);
});

test('the lobule, the sinusoid and a slide with no shot keep their own shapes', () => {
  const vp = { w: 1440, h: 900 };
  assert.equal(figureAspect('lobule', vp, SHOTS.route), figureAspect('lobule', vp));
  assert.equal(figureAspect('sinusoid', vp, SHOTS.route), figureAspect('sinusoid', vp));
  assert.equal(figureAspect('body', vp), FIGURE_ASPECT);
  assert.equal(figureAspect('circuit', vp, SHOTS.route), FIGURE_ASPECT);
});
