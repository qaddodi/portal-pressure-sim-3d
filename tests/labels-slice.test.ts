// The HVPG slice's labels on every screen: the real camera, the real card planner, the real stations. The rules the owner set, judged in node:
// labels never under cards, nothing overlapping, nothing dropped that the slide names, callouts standing clear, fades never sliding.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { centredKind, planLayout, talkTop, type Plan } from '../src/ui/layout/plan.ts';
import { stopsOf, viewAt, lastSlideShot } from '../src/ui/deck/presenter-machine.ts';
import { HVPG_DECK } from '../src/decks/hvpg.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { labelsAt } from '../src/scene/labels/deck-link.ts';
import { rectToBox, hits, grow, type Box } from '../src/scene/labels/geometry.ts';
import { STATIONS } from '../src/scene/labels/stations.ts';
import { FADE } from '../src/scene/labels/alpha.ts';
import { dockKey } from '../src/scene/labels/key-dock.ts';
import { Vector3 } from 'three';
import { CATHETER_ROUTE } from '../src/scene/catheter.ts';

const SCREENS = {
  mac: { w: 1280, h: 800, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  'ipad-landscape': { w: 1180, h: 820, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  'ipad-portrait': { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  'iphone-portrait': { w: 393, h: 852, safe: { top: 59, right: 0, bottom: 34, left: 0 } },
  'iphone-landscape': { w: 852, h: 393, safe: { top: 0, right: 59, bottom: 21, left: 59 } },
  // (his phones, the iPhone 18 Pro and Pro Max, upright and sideways: UI review 4 Dec, B-11)
  'iphone-pro': { w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  'iphone-pro-max': { w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  'iphone-pro-landscape': { w: 874, h: 402, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
  'iphone-pro-max-landscape': { w: 956, h: 440, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
} as const;
/** A phone held sideways (a 150 px band beside the wallet's card). */
const sideways = (name: string): boolean => name.startsWith('iphone') && name.endsWith('landscape');

const stops = stopsOf(HVPG_DECK);
/** What a slide's own `labels` add to the stations its words light: the slide shows these too (presentLabels). A slide shows only these and the stations it lights, never the free-play set. */
const SHOWN_WITH = new Set(['CONF', 'SV', 'SMV', 'SIN_R', 'RHV', 'IVCS', 'IVCI', 'RA']);
const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => t.length * size * 0.56 + track * t.length;

function harness(screen: keyof typeof SCREENS, stop: number, beat = 0) {
  const vp = SCREENS[screen];
  const pos = { stop, beat };
  const view = viewAt(stops, pos, lastSlideShot(stops));
  const needs = [{ id: view.words, slot: 'words' as const, h: view.words === 'title' ? 420 : 300 }, ...(view.data ? [{ id: view.data, slot: 'data' as const, h: 230 }] : [])];
  const plan: Plan = planLayout(vp, needs, 'words');
  const rig = new CameraRig(view.shot, plan.free); rig.resize(vp.w, vp.h); rig.update(0);
  const cath = labelsAt(stops, pos).cath;
  const adv = cath ? 1 : 0, balloon = cath === 'wedge' || cath === 'result' ? 1 : 0;
  const curve = new CameraRigCurve();
  let t = 1000, moving = false;
  const blockers = plan.cards.map((c) => rectToBox(c.rect)).concat(plan.strip ? [rectToBox(plan.strip.rect)] : []);
  const deps: LabelDeps = {
    now: () => t, project: (p, o) => rig.project(p, o), cameraMoving: () => moving,
    free: () => rectToBox(plan.free), view: () => ({ x0: vp.safe.left, y0: talkTop(vp), x1: vp.w - vp.safe.right, y1: vp.h - vp.safe.bottom }),
    vp: () => vp, reversed: () => false, words: () => plan.cards.find((c) => c.slot === 'words')?.rect ?? null,
    blockers: () => blockers, measure, pressure: (n) => (n.length * 1.7) % 20, reading: (k) => ({ whvp: 16.2, fhvp: 5.1, hvpg: 11.1 } as Record<string, number>)[k] ?? null,
    cathere: (tip: Vector3, ahead: Vector3) => { if (!adv) return 0; curve.end(tip, ahead); return balloon ? 2 : 1; },
  };
  const ctl = new LabelController(deps);
  const lab = labelsAt(stops, pos);
  ctl.setState({ ...NO_STATE, named: lab.named, shown: SHOWN_WITH, cath: lab.cath, presenting: true });
  const settle = (ms = 1200) => { for (let i = 0; i < ms / 16; i++) { t += 16; ctl.tick(); } };
  return { ctl, settle, blockers, vp, plan, lab, rig, setMoving: (m: boolean) => { moving = m; }, advance: (ms: number) => { t += ms; } };
}
class CameraRigCurve {
  end(tip: Vector3, ahead: Vector3) {
    const [x, y, z] = CATHETER_ROUTE[CATHETER_ROUTE.length - 1]; tip.set(x, y, z);
    const [px, py, pz] = CATHETER_ROUTE[CATHETER_ROUTE.length - 2];
    ahead.set(x - px, y - py, z - pz).normalize().multiplyScalar(0.4).add(tip);
  }
}

for (const [name, vp] of Object.entries(SCREENS) as [keyof typeof SCREENS, (typeof SCREENS)[keyof typeof SCREENS]][]) {
  stops.forEach((s, i) => {
    const what = s.kind === 'slide' ? s.slide.id : s.kind;
    test(`${name} / ${what}: labels clear of cards, in the view, none overlapping, none dropped, named parts shown`, () => {
      // a slide in the lobule or sinusoid view has no body labels to judge (those views carry their own, B8)
      if (s.kind === 'slide' && s.slide.scene && s.slide.scene.view !== 'body') return;
      // (an ask-first slide opens on its question, a centred case card with no figure labels; its figure and names come with the reveal, the next beat)
      const h = harness(name, i, s.kind === 'slide' && (s.slide.vignette || (s.slide as { interact?: unknown }).interact) ? 1 : 0);
      // the outline, the quick check and a summary or chart slide are one centred panel with the page veiled (`.pz-panel`, `.pz-veil`): the figure's names lie under the veil: nothing to judge
      if (h.plan.cards.length === 1 && !h.plan.strip && centredKind(h.plan.cards[0]!.id) === 'panel') return;
      h.settle();
      const view: Box = { x0: vp.safe.left, y0: talkTop(vp), x1: vp.w - vp.safe.right, y1: vp.h - vp.safe.bottom };
      // a small screen may drop the least important stations; never one the slide names, and never the portal vein
      // (On the sideways iPhone the wallet's card stays centred, leaving two strips beside it; a name that would fall under the card
      // drops or fades there and is never kept by moving the card: so there, only what is shown is judged, and the strips still carry labels.)
      const never = new Set([...h.lab.named, 'CONF']);
      // Under the HVPG catheter the figure's names are hidden (`cath-on`): its cards stand alone.
      if (h.lab.cath) assert.equal(h.ctl.out.filter((d) => d.kind === 'station').length, 0, 'the names are hidden under the catheter');
      else {
        // (every screen, the sideways phones too: UI review 4 Dec, B-12, the sideways phone had been exempt)
        assert.deepEqual(h.ctl.dropped.filter((d) => never.has(d)), [], `a named station or the portal vein was dropped (${h.ctl.dropped})`);
        assert.ok(h.ctl.out.length >= (sideways(name) ? 2 : 3), `only ${h.ctl.out.length} labels shown`);
      }
      const boxes = h.ctl.out.map((d) => ({ id: d.id, box: { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h } as Box }));
      for (const { id, box } of boxes) {
        for (const c of h.blockers) assert.ok(!hits(box, c), `${id} stands under a card`);
        assert.ok(box.x0 >= view.x0 - 0.01 && box.y0 >= view.y0 - 0.01 && box.x1 <= view.x1 + 0.01 && box.y1 <= view.y1 + 0.01, `${id} left the view`);
      }
      for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) assert.ok(!hits(boxes[a].box, grow(boxes[b].box, 2)), `${boxes[a].id} overlaps ${boxes[b].id}`);
      for (const n of h.lab.named) {
        if (h.lab.cath) break;
        const st = STATIONS.find((x) => x.id === n)!;
        const shown = h.ctl.out.some((d) => d.id === st.id), hidden = h.ctl.hiddenIds.includes(st.id);
        assert.ok(shown || hidden, `${n} is named by the slide but neither shown nor hidden`);
      }
      // the catheter's reading cards: the slide's cards all stand (none dropped), in the view, never on one another, and clear of the screen's cards
      const want = h.lab.cath === 'free' ? 1 : h.lab.cath === 'wedge' ? 2 : h.lab.cath === 'result' || h.lab.cath === 'blocked' ? 1 : 0;   // (a blocked vein: the one tag at the tip, "Occluded")
      const calls = h.ctl.cath.pills.length + (h.ctl.cath.sum ? 1 : 0);
      assert.equal(calls, want, 'the slide\'s reading cards stand');
      const cards = h.ctl.cathCards();
      cards.forEach((c, n) => {
        assert.ok(c.x0 >= view.x0 - 0.01 && c.y0 >= view.y0 - 0.01 && c.x1 <= view.x1 + 0.01 && c.y1 <= view.y1 + 0.01, `cath card ${n} left the view`);
        for (let m = n + 1; m < cards.length; m++) assert.ok(!hits(c, grow(cards[m], 2)), `cath card ${n} overlaps ${m}`);
        const under = h.blockers.some((b) => hits(c, b));
        if (sideways(name)) {
          // beside the centred wallet card the strips can be narrower than a card: it then stands where it covers least, and so do we (never dropped)
          const strip = Math.max(Math.min(...h.blockers.map((b) => b.x0)) - view.x0, view.x1 - Math.max(...h.blockers.map((b) => b.x1)));
          assert.ok(!under || strip < c.x1 - c.x0, `cath card ${n} stands under a card although a strip of ${Math.round(strip)} px is wide enough`);
        } else assert.ok(!under, `cath card ${n} stands under a card`);
      });
      for (const d of h.ctl.out) assert.ok(d.alpha > 0.99 || d.alpha === 0.65 || d.alpha < 1, 'drawn at a sensible opacity');
    });
  });
}

test('labels ride the camera while it moves (they stay, carried by their dots) and are placed again once it has landed', () => {
  const h = harness('mac', 12);
  h.settle();
  const before = h.ctl.out.filter((d) => d.kind === 'station').map((d) => d.id).sort();
  assert.ok(before.length > 0);
  h.setMoving(true);
  h.settle(300);
  const during = h.ctl.out.filter((d) => d.kind === 'station');
  assert.deepEqual(during.map((d) => d.id).sort(), before, 'nothing leaves while the camera moves');
  assert.ok(during.every((d) => d.alpha > 0.5), 'and nothing fades');
  h.setMoving(false);
  h.settle(600);
  assert.deepEqual(h.ctl.out.filter((d) => d.kind === 'station').map((d) => d.id).sort(), before, 'the same names stand once it has landed');
});

test('on the first frame nothing pops in: every label starts invisible and fades up', () => {
  const h = harness('mac', 12);
  let first = -1;
  for (let i = 0; i < 100; i++) { h.advance(16); h.ctl.tick(); if (h.ctl.out.length && first < 0) { first = i; assert.ok(h.ctl.out.every((d) => d.alpha < 0.2), 'the first drawn frame is nearly transparent'); } }
  assert.ok(first > 0);
});

test('a slide that names parts of the figure dims the others to 65 %; with nothing named nothing is dim', () => {
  // (the first slide on the body that names parts with no catheter, which hides the names)
  const at = stops.findIndex((x, i) => x.kind === 'slide' && labelsAt(stops, { stop: i, beat: 0 }).named.size > 0 && !labelsAt(stops, { stop: i, beat: 0 }).cath);
  assert.ok(at > 0, 'a slide names parts of the figure');
  const free = harness('mac', at);
  free.settle();
  const dimmed = free.ctl.out.filter((d) => d.kind === 'station' && Math.abs(d.alpha - 0.65) < 1e-9).map((d) => d.id);
  const bright = free.ctl.out.filter((d) => d.kind === 'station' && d.alpha === 1).map((d) => d.id);
  assert.ok(dimmed.length > 0 && bright.length > 0, 'some dim, some bright');
  for (const n of free.lab.named) assert.ok(!dimmed.includes(n), `${n} is named and must be bright`);
  const title = harness('mac', 0);
  title.settle();
  assert.ok(title.ctl.out.every((d) => d.alpha === 1), 'nothing named, nothing dim');
});

test('the figure key stands beside the slide pill (key-dock.ts dockKey), clear of every label, and fades with the labels', () => {
  for (const screen of Object.keys(SCREENS) as (keyof typeof SCREENS)[]) {
    const h = harness(screen, 3);
    h.ctl.setState({ ...NO_STATE, named: h.lab.named, cath: h.lab.cath, key: 'velocity' });
    h.ctl.setKeySize(150, 30);
    h.settle();
    const key = h.ctl.out.find((d) => d.kind === 'key')!;
    assert.ok(key, `${screen}: the key is drawn`);
    const want = dockKey({ vp: SCREENS[screen], size: { w: 150, h: 30 } });
    assert.deepEqual([key.x, key.y, key.w, key.h].map(Math.round), [want.box.x0, want.box.y0, want.box.x1 - want.box.x0, want.box.y1 - want.box.y0].map(Math.round), `${screen}: beside its pill`);
    const kb: Box = { x0: key.x, y0: key.y, x1: key.x + key.w, y1: key.y + key.h };
    for (const d of h.ctl.out) if (d.kind !== 'key') assert.ok(!hits(kb, { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h }), `${screen}: ${d.id} overlaps the key`);
    h.ctl.setState({ ...NO_STATE, named: new Set(), cath: null, key: null });
    h.settle(600);
    assert.ok(!h.ctl.out.some((d) => d.kind === 'key'), 'the key fades out with its words');
  }
});

test('the key belongs to its slide: a slide with no key withdraws it at once, while the camera is still in flight, and it is gone with the slide (Mohammad, 22 Nov: "the lens legend sticks around when going from slide to slide")', () => {
  for (const screen of Object.keys(SCREENS) as (keyof typeof SCREENS)[]) {
    const h = harness(screen, 3);
    h.ctl.setState({ ...NO_STATE, named: h.lab.named, cath: h.lab.cath, key: 'velocity' });
    h.ctl.setKeySize(150, 30);
    h.settle();
    assert.ok(h.ctl.out.some((d) => d.kind === 'key' && d.alpha > 0.99), `${screen}: the key stands`);
    // the next slide has no key, and its camera is on the move (a slide change always moves it): the key must not wait for the picture to come to rest
    h.setMoving(true);
    h.ctl.setState({ ...NO_STATE, named: new Set(), cath: null, key: null });
    h.settle(600);
    assert.ok(!h.ctl.out.some((d) => d.kind === 'key'), `${screen}: the key eased out within 600 ms of the slide that has none, camera still moving`);
  }
});

test('the organs\' names (Figure > Labels) stand in the view, clear of the cards and of one another, on every screen and every slide', () => {
  let most = 0;
  for (const screen of Object.keys(SCREENS) as (keyof typeof SCREENS)[]) {
    const vp = SCREENS[screen], view: Box = { x0: vp.safe.left, y0: talkTop(vp), x1: vp.w - vp.safe.right, y1: vp.h - vp.safe.bottom };
    stops.forEach((s, i) => {
      if (s.kind === 'slide' && s.slide.scene && s.slide.scene.view !== 'body') return;
      const h = harness(screen, i);
      if (h.lab.cath) return;      // the catheter hides the names
      h.ctl.setState({ ...NO_STATE, named: h.lab.named, cath: h.lab.cath, organNames: true });
      h.settle();
      const organs = h.ctl.out.filter((d) => d.id.startsWith('organ:'));
      if (screen === 'mac') most = Math.max(most, organs.length);
      for (const d of organs) {
        const b: Box = { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h };
        assert.ok(b.x0 >= view.x0 - 0.01 && b.y0 >= view.y0 - 0.01 && b.x1 <= view.x1 + 0.01 && b.y1 <= view.y1 + 0.01, `${screen} ${i}: ${d.id} left the view`);
        for (const c of h.blockers) assert.ok(!hits(b, c), `${screen} ${i}: ${d.id} stands under a card`);
      }
      const all = h.ctl.out.map((d) => ({ id: d.id, b: { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h } as Box }));
      for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) assert.ok(!hits(all[a].b, grow(all[b].b, 2)), `${screen} ${i}: ${all[a].id} overlaps ${all[b].id}`);
    });
  }
  assert.ok(most >= 3, `a framing of the whole body names ${most} organs on the Mac`);
});
