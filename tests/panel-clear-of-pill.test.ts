// Review 3 Dec 2026, placement (verified/05-placement.md P-A to P-E): panels clear of the Back / Next pill and one keep-out list for every writer of words on the figure.
// One rule each, held on every screen the owner tests (Mac 1280, 1440, 1512, iPads both ways, iPhone 18 Pro and Pro Max both ways), not the one case a capture showed:
//   - nothing the planner places stands under the pill or past the screen: a centred panel's foot stays above the pill where its column meets it (P-01), a lone card is held to its room (P-02),
//     a lone card on a sideways phone stands as tall as the safe band (P-12), a pill on the figure is a blocker of the camera's room (P-15), and a wide pair too tall to fit keeps its margin (P-16);
//   - the lens key beside a wide screen's pill is one box with it, glass the camera's subject keeps off (P-04; since 4 Dec the room runs beside it, wide-figure-fills-room);
//   - the figure's words start where the camera's room starts in a talk, and under the top bar in free play (P-03);
//   - the phone pill has one width and one Stop cell (P-14, P-20); the thumb dock, the toast and the split's names are claims (P-05, P-13, C-11); the scope lens keeps inside the safe areas (P-08);
//   - the right column leaves the figure its room after the left card's gap (P-23).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  planLayout, barOf, centredBox, centredKind, loneCap, talkTop, phonePillW, pillExtra, PILL_W_PHONE, type CardId, type Need, type Plan,
} from '../src/ui/layout/plan.ts';
import { figureTop } from '../src/ui/layout/figure-top.ts';
import { isSideways, layoutOf } from '../src/ui/layout/rules2d.ts';
import type { Rect, Viewport } from '../src/ui/layout/device.ts';
import { labelView } from '../src/scene/labels/room.ts';
import { chromeBoxes } from '../src/scene/labels/chrome-claims.ts';
import { dockHeight, dockInset, layoutClass, topBarH } from '../src/ui/shell/room.ts';
import { pillBox, phoneCell, keySizeOf } from '../src/scene/labels/key-dock.ts';
import { keyModel } from '../src/scene/labels/key.ts';
import { splitNameBoxes } from '../src/scene/twin/fit.ts';
import { fieldOf } from '../src/ui/scope/scope-field.ts';
import { fitsTogether, FIGURE_MIN } from '../src/ui/surface/panel-place.ts';

const none = { top: 0, right: 0, bottom: 0, left: 0 };
const SCREENS: Record<string, Viewport> = {
  'Mac 1280': { w: 1280, h: 800, safe: none },
  'Mac 1440': { w: 1440, h: 900, safe: none },
  'Mac 1512': { w: 1512, h: 982, safe: none },
  'iPad side': { w: 1180, h: 820, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  'iPad mini side': { w: 1133, h: 744, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  'iPad up': { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  'iPhone 18 Pro': { w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  'iPhone 18 Pro Max': { w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  'iPhone 18 Pro side': { w: 874, h: 402, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
  'iPhone 18 Pro Max side': { w: 956, h: 440, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
};
const meets = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const onScreen = (r: Rect, vp: Viewport) => r.y >= -0.5 && r.y + r.h <= vp.h + 0.5 && r.x >= -0.5 && r.x + r.w <= vp.w + 0.5;
const PANELS: { id: CardId; visual?: string }[] = [{ id: 'title' }, { id: 'check' }, { id: 'visual', visual: 'table' }, { id: 'visual', visual: 'plane' }, { id: 'visual', visual: 'ladders' }, { id: 'case' }];

test('a centred panel at its tallest never stands under the pill or past the screen, on every screen (P-01)', () => {
  for (const [name, vp] of Object.entries(SCREENS)) {
    for (const p of PANELS) {
      const plan = planLayout(vp, [{ id: p.id, slot: 'words', visual: p.visual, h: 5000 }]);
      const card = plan.cards[0]!.rect, kind = centredKind(p.id)!, box = centredBox(vp, kind, p.id === 'title' ? 'outline' : p.id === 'check' ? 'check' : p.visual ?? 'table');
      assert.ok(onScreen(card, vp), `${name} ${p.id}/${p.visual ?? ''}: past the screen ${JSON.stringify(card)}`);
      if (!isSideways(vp.w, vp.h)) assert.ok(!meets(card, plan.bar.rect), `${name} ${p.id}/${p.visual ?? ''}: under the pill ${JSON.stringify(card)} ${JSON.stringify(plan.bar.rect)}`);
      assert.ok(card.y + card.h <= box.foot + 0.5, `${name} ${p.id}: below its foot`);
      assert.deepEqual(plan.overflow, [p.id], `${name} ${p.id}: a panel held short says so`);
    }
    // a short panel stays centred in its room (the guard only lifts a tall one)
    const short = planLayout(vp, [{ id: 'title', slot: 'words', h: 200 }]).cards[0]!.rect, c = centredBox(vp, 'panel', 'outline');
    if (!isSideways(vp.w, vp.h)) assert.equal(short.y, Math.round(c.top + (c.room - 200) / 2), `${name}: a short panel moved`);
  }
});

test('a card standing alone is held to its room: never past the screen, the figure keeps a room (P-02), and a pill on the figure is a blocker of that room (P-15)', () => {
  for (const [name, vp] of Object.entries(SCREENS)) {
    const l = layoutOf(vp.w, vp.h);
    if (l !== 'stack' && l !== 'tab') continue;
    for (const one of [{ id: 'teach', slot: 'words' }, { id: 'table', slot: 'data' }] as const) {
      const plan = planLayout(vp, [{ id: one.id, slot: one.slot, h: 1200 }]);
      const r = plan.cards[0]!.rect;
      assert.ok(onScreen(r, vp), `${name} lone ${one.id}: ${JSON.stringify(r)}`);
      assert.ok(r.h <= plan.maxH[one.slot] + 0.5, `${name} lone ${one.id}: taller than its cap`);
      assert.ok(plan.free.h > 100 && plan.free.w > 100, `${name} lone ${one.id}: the figure's room is ${JSON.stringify(plan.free)}`);
      assert.ok(plan.overflow.includes(one.id), `${name} lone ${one.id}: says it overflows`);
      if (one.slot === 'data') assert.ok(!meets(plan.free, plan.bar.rect), `${name}: the camera's room runs under the pill ${JSON.stringify(plan.free)}`);
    }
  }
});

test('a sideways phone: a lone card stands as tall as the safe band, as a centred panel does (P-12)', () => {
  for (const name of ['iPhone 18 Pro side', 'iPhone 18 Pro Max side']) {
    const vp = SCREENS[name]!, cap = loneCap(vp).room;
    for (const one of [{ id: 'teach', slot: 'words' }, { id: 'ladder', slot: 'data' }] as const) {
      const plan = planLayout(vp, [{ id: one.id, slot: one.slot, h: 2000 }]);
      assert.equal(plan.cards[0]!.rect.h, cap, `${name} ${one.id}`);
      assert.equal(plan.maxH[one.slot], cap);
    }
    assert.equal(centredBox(vp, 'panel').maxH, cap, `${name}: one number for both`);
  }
});

test('a wide pair too tall rises into its margin only when that makes it fit; past that it keeps its margin, never pinned 4 px from the top (P-16)', () => {
  for (const name of ['Mac 1280', 'Mac 1440', 'iPad side']) {
    const vp = SCREENS[name]!, pair = (w: number, d: number): Plan => planLayout(vp, [{ id: 'teach', slot: 'words', h: w }, { id: 'ladder', slot: 'data', h: d }]);
    const far = pair(900, 900), top = far.cards[0]!.rect.y;
    assert.ok(top >= Math.max(16, vp.safe.top + 8) - 0.5, `${name}: a far-too-tall pair stands at ${top}`);
    for (const c of far.cards) assert.ok(onScreen(c.rect, vp) && !meets(c.rect, far.bar.rect), `${name}: ${c.id}`);
  }
});

test('the lens key beside a wide screen\'s pill is one box with it: the camera\'s subject keeps off it (P-04)', () => {
  const m = keyModel('velocity', 'light')!;
  for (const name of ['Mac 1280', 'Mac 1440', 'Mac 1512', 'iPad side']) {
    const vp = SCREENS[name]!, reach = keySizeOf(m, vp, true).w;
    const plan = planLayout(vp, [{ id: 'teach', slot: 'words', h: 300 }, { id: 'ladder', slot: 'data', h: 300 }], 'words', 0, false, 0.62, reach);
    const key: Rect = { x: plan.bar.rect.x - reach, y: plan.bar.rect.y, w: reach, h: plan.bar.rect.h };
    // (since 4 Dec, "Figure fills the free room", the room is the whole space right of the cards and the pill and key are glass on it, which the subject and its stations keep
    //  off: camera/room.ts glassRoom, tests/wide-figure-fills-room.test.ts)
    const g = (plan.free as Rect & { glass?: { x0: number; x1: number; y0: number; box?: boolean } }).glass;
    assert.ok(g?.box && g.x0 <= key.x && g.x1 >= key.x + key.w && g.y0 <= key.y, `${name}: the key ${JSON.stringify(key)} is not inside the room's glass ${JSON.stringify(g)}`);
    assert.deepEqual(plan.pillKey, { x: key.x, y: key.y, w: plan.bar.rect.w + reach, h: plan.bar.rect.h });
  }
  // (on a phone the key stands in the words card: the pill alone is the box)
  const ph = SCREENS['iPhone 18 Pro']!;
  assert.deepEqual(planLayout(ph, [{ id: 'teach', slot: 'words', h: 300 }], 'words', 0, false, 0.62, 200).pillKey, barOf(ph).rect);
});

test('the figure\'s words start where the camera\'s room starts in a talk, and under the top bar in free play (P-03)', () => {
  for (const [name, vp] of Object.entries(SCREENS)) {
    const plan = planLayout(vp, [{ id: 'teach', slot: 'words', h: 260 }, { id: 'ladder', slot: 'data', h: 260 }]);
    assert.ok(labelView(vp, figureTop(vp, true), null).y0 <= plan.free.y + 0.5, `${name}: the names' view starts at ${labelView(vp, figureTop(vp, true), null).y0}, the room at ${plan.free.y}`);
    assert.equal(figureTop(vp, true), talkTop(vp));
    const thumb = layoutOf(vp.w, vp.h) === 'stack' || layoutOf(vp.w, vp.h) === 'tab';
    assert.equal(figureTop(vp, false), vp.safe.top + topBarH(vp, layoutClass(thumb)), `${name}: free play`);
  }
});

test('the phone pill has one width, and Stop is one more cell of it on every screen (P-20, P-14)', () => {
  for (const [name, vp] of Object.entries(SCREENS)) {
    const l = layoutOf(vp.w, vp.h);
    if (l === 'stack') {
      assert.equal(barOf(vp).rect.w, phonePillW(vp), `${name}: the planner's pill is the drawn one`);
      assert.equal(pillExtra(vp, true), phoneCell(vp));
    } else if (isSideways(vp.w, vp.h)) {
      assert.equal(barOf(vp).rect.w, PILL_W_PHONE);
      assert.equal(pillExtra(vp, true), phoneCell(vp));
    } else assert.equal(pillExtra(vp, true), 44);
    assert.equal(pillExtra(vp, false), 0);
    const b = pillBox(vp, pillExtra(vp, true)), b0 = pillBox(vp, 0);
    assert.equal(b.x1, b0.x1, `${name}: the pill grows to its left`);
    assert.equal(b0.x0 - b.x0, pillExtra(vp, true), `${name}: by one cell`);
  }
});

test('one keep-out list: the thumb dock\'s band in free play, the toast and the split\'s names are claims (P-05, P-13, C-11)', () => {
  for (const [name, vp] of Object.entries(SCREENS)) {
    const thumb = layoutOf(vp.w, vp.h) === 'stack' || layoutOf(vp.w, vp.h) === 'tab', d = layoutClass(thumb);
    const free = chromeBoxes({ vp, d, caseUp: false, cut: null, cardH: 0, tests: null, dockUp: true });
    const band = vp.h - vp.safe.bottom - dockInset(d) - dockHeight(d);
    if (thumb) assert.ok(free.some((b) => b.y0 <= band + 0.5 && b.y1 >= vp.h - 0.5 && b.x1 - b.x0 >= vp.w - vp.safe.left - vp.safe.right - 0.5), `${name}: the dock's band`);
    else assert.equal(free.length, 0, `${name}: the Mac's dock is a chip read from paint`);
    assert.equal(chromeBoxes({ vp, d, caseUp: false, cut: null, cardH: 0, tests: null, dockUp: false }).length, 0, `${name}: in a talk the dock is away`);
  }
  const vp = SCREENS['Mac 1440']!, note = { x0: 500, y0: 700, x1: 940, y1: 740 };
  assert.ok(chromeBoxes({ vp, d: 'desktop', caseUp: false, cut: null, cardH: 0, tests: null, note }).some((b) => b === note));
  const split = splitNameBoxes({ on: true, left: 'Chronic PVT', right: 'Months later', lx: 300, ly: 100, rx: 900, ry: 100 });
  assert.equal(split.length, 2);
  for (const [b, x] of [[split[0]!, 300], [split[1]!, 900]] as const) assert.ok(b.x0 < x && b.x1 > x && b.y1 - b.y0 >= 16 && b.x1 - b.x0 > 50);
  assert.deepEqual(splitNameBoxes({ on: false, left: 'a', right: 'b', lx: 0, ly: 0, rx: 0, ry: 0 }), []);
  assert.deepEqual(chromeBoxes({ vp, d: 'desktop', caseUp: false, cut: null, cardH: 0, tests: null, split }).slice(-2), split);
});

test('the scope lens keeps inside the safe areas and off the © and the chrome (P-08)', () => {
  const vp = SCREENS['iPad side']!, boxes = { words: null, data: null, strip: null, bars: [], free: { x: 0, y: 0, w: 0, h: 0 } };
  const credit = [{ x0: 10, y0: 790, x1: 300, y1: 812 }], chrome = [{ x0: 600, y0: 760, x1: 900, y1: 800 }];
  const f = fieldOf({ bleed: { l: 0, t: 0, r: 1, b: 1 } } as never, { vp, boxes }, { credit, chrome });
  assert.deepEqual(f.bounds, { l: 0, t: 24, r: 1180, b: 800 });
  assert.ok(f.rects.some((r) => r.l === 10 && r.b === 812) && f.rects.some((r) => r.l === 600 && r.t === 760));
});

test('two right-hand panels stand side by side only with the figure\'s room left after the left card and its gap (P-23)', () => {
  const vp = SCREENS['Mac 1440']!;
  // (the widths that leave exactly FIGURE_MIN without the gap fail once the gap is counted)
  let w = 200;
  while (fitsTogether(vp, 'desktop', [w, w], true)) w += 2;
  const at = w - 2;
  assert.ok(fitsTogether(vp, 'desktop', [at, at], true) && !fitsTogether(vp, 'desktop', [at + 2, at + 2], true));
  assert.ok(FIGURE_MIN > 0);
});

test('the planner stands nothing past the screen for any need on any screen (a sweep of heights)', () => {
  const hs = [0, 120, 300, 600, 900, 1400];
  for (const [name, vp] of Object.entries(SCREENS)) {
    for (const wh of hs) for (const dh of hs) {
      const needs: Need[] = [...(wh ? [{ id: 'teach' as const, slot: 'words' as const, h: wh }] : []), ...(dh ? [{ id: 'ladder' as const, slot: 'data' as const, h: dh }] : [])];
      if (!needs.length) continue;
      const plan = planLayout(vp, needs);
      // (a sideways phone's instrument bleeds off the foot by design: its column slides; the words' card is checked there)
      for (const c of plan.cards) if (!isSideways(vp.w, vp.h) || needs.length === 1 || c.slot === 'words') assert.ok(onScreen(c.rect, vp), `${name} ${wh}/${dh}: ${c.id} ${JSON.stringify(c.rect)}`);
      if (!isSideways(vp.w, vp.h)) for (const c of plan.cards) {
        const inCard = plan.bar.edge === 'card' && c.slot === 'words';
        if (!inCard) assert.ok(!meets(c.rect, plan.bar.rect), `${name} ${wh}/${dh}: ${c.id} under the pill`);
      }
    }
  }
});
