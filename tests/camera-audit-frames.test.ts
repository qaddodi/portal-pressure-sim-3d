// Camera audit, 3 Dec (Mohammad: "Do all except projector ... 4. sure whole figure"; /mnt/project-files/reviews/2026-12-03-camera/RECS.md). Swept over every talk:
// Q4/item 15: every summary table shows the whole figure; item 17: a held slide shows the slide before's picture; D5: no slide change moves the camera less than a tenth of a screen (it holds);
// items 1 to 14: the frames the report picked, each on its subject.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { loadSource } from '../src/decks/source.ts';
import { stopsOf, viewAt } from '../src/ui/deck/presenter-machine.ts';
import { SHOTS, type Shot } from '../src/scene/camera/shots.ts';
import { camPlan, FRAME_FIXES } from '../src/decks/hp/cams.ts';
import { HOLD } from '../src/decks/overlay/frames.ts';
import { frameReach, HOLD_REACH } from '../src/scene/camera/slide-time.ts';

const whole = (camPlan('fit') as { shot: Shot }).shot;
const same = (a: Shot, b: Shot) => frameReach(a, b) < 1e-9;
const decks = (await Promise.all((UI.decks as readonly { id: string }[]).map((d) => loadBuiltin(d.id)))).filter((d) => !!d);
const shotOf = (v: ReturnType<typeof viewAt>): Shot => (typeof v.shot === 'string' ? SHOTS[v.shot] : v.shot);

test('Q4: every talk\'s summary table shows the whole figure', () => {
  let n = 0;
  for (const deck of decks) deck.slides.forEach((s) => {
    if (s.visual !== 'table') return;
    n++;
    assert.ok(s.scene && s.scene.view === 'body' && same(s.scene.shot, whole), `${deck.id}/${s.id} is on the whole figure`);
  });
  assert.ok(n >= 37, `every summary (${n})`);
});

test('D5: no slide or beat change moves the camera less than a tenth of a screen: a near frame is held', () => {
  const twitch: string[] = [];
  for (const deck of decks) {
    const stops = stopsOf(deck);
    let prev: Shot | null = null, prevAt = '';
    stops.forEach((st, i) => {
      if (st.kind !== 'slide') return;
      for (let b = 0; b <= (st.slide.beats?.length ?? 0); b++) {
        const v = viewAt(stops, { stop: i, beat: b }), at = `${deck.id}/${st.slide.id}${b ? '#' + b : ''}`;
        if (!v.scene || v.scene.view !== 'body') { prev = null; continue; }
        const sh = shotOf(v), r = prev ? frameReach(prev, sh) : 0;
        if (r > 1e-9 && r < HOLD_REACH) twitch.push(`${prevAt} -> ${at} ${r.toFixed(3)}`);
        prev = sh; prevAt = at;
      }
    });
  }
  assert.deepEqual(twitch, []);
});

test('item 17: a held slide shows the picture of the slide before it, so the camera holds still', async () => {
  const held = Object.entries(FRAME_FIXES).filter(([, f]) => f.cam === HOLD).map(([k]) => k);
  assert.ok(held.length >= 8, `the held slides (${held.length})`);
  for (const k of held) {
    const [id, slide] = k.split('/') as [string, string];
    const deck = decks.find((d) => d.id === id)!, i = deck.slides.findIndex((s) => s.id === slide);
    assert.ok(i > 0, `${k} has a slide before it`);
    const a = deck.slides[i - 1]!.scene!.shot, b = deck.slides[i]!.scene!.shot;
    assert.ok(same(a, b), `${k} holds ${deck.slides[i - 1]!.id}'s frame`);
    assert.notEqual((await loadSource(id))!.slides[i]!.frame?.cam, HOLD, `${k}: the hold is resolved when the deck loads`);
  }
});

test('items 1 to 14: the picked slides are framed on their subjects', () => {
  const shot = (k: string) => { const [id, slide] = k.split('/'); return decks.find((d) => d.id === id)!.slides.find((s) => s.id === slide)!.scene!.shot; };
  // (Budd-Chiari 1, 6 and 7 and Doppler 8 on the Budd-Chiari frame of slides 2 to 5)
  for (const k of ['budd-chiari/bcs', 'budd-chiari/stent', 'budd-chiari/stent-lumen', 'doppler/a3']) assert.ok(frameReach(shot('budd-chiari/dx'), shot(k)) < HOLD_REACH, k);
  // (the stent slides on the stent: the same frame as the other stent slides of their talks)
  assert.ok(same(shot('tips-complete/diameter'), shot('carvedilol/tips')), 'tips-complete/diameter on the stent');
  assert.ok(same(shot('tips-doppler/alias'), shot('tips-doppler/narrow')), 'tips-doppler/alias on the stent');
  // (the spleen slides hold the spleen with the portal vein: Encephalopathy 5's frame)
  for (const k of ['circulation/inflow', 'meso-rex/months']) assert.ok(same(shot(k), shot('encephalopathy/srs')), `${k} on the splenic and portal frame`);
  assert.ok(same(shot('ncph/path-psvdscope'), shot('ncph/patient')), 'NCPH 9 on slide 1\'s frame');
  assert.ok(same(shot('ten-years/rebleed'), shot('ten-years/path-secprop')), 'Ten years 11 stays on the varices');
  assert.ok(same(shot('tips-complete/he'), shot('tips-complete/waist-2')), 'TIPS complete 19 holds the stent close-up');
  for (const k of ['tips-complete/price', 'tips-complete/workup', 'landmark-trials/earlytips', 'landmark-trials/lvtips', 'landmark-trials/monescillo', 'landmark-trials/rifaximin']) assert.ok(same(shot(k), whole), `${k} on the whole figure`);
});
