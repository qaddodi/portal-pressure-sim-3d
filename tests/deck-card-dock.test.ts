import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createClock } from '../src/clock/frame.ts';
import { createDock, closedPx, downPx, shows, settleOf, translateAt, DOCK_MS, FADE_MS } from '../src/ui/cards/dock.ts';
import { planLayout, wordsOnTop, footReserve, barOf, credTop } from '../src/ui/layout/plan.ts';
import { pillBox, dockKey, keyFoot, keyTransform, pillReach, phoneCell, phoneIcon, keySizeOf } from '../src/scene/labels/key-dock.ts';
import { keyModel, keyPlace, KEY_LENSES } from '../src/scene/labels/key.ts';
import { footCredit, talkLine } from '../src/ui/shell/credit-foot.ts';
import { interWidth } from '../src/scene/labels/inter-width.ts';
import { tabName, SHORT_TAB } from '../src/decks/outline.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';

// Mohammad, 20 Nov, mobile "when I swipe up the instrument card doesn't move up slowly and hide except a little handle, then I can swipe anywhere down to open it". The dock (presenter.js dockTouch):
// the card follows the finger, a flick (0.5 px/ms) or past half decides, it glides to its handle (GRIP 34) or back.
const el = () => { const v: Record<string, string> = {}; return { v, style: { setProperty: (n: string, x: string) => { v[n] = x; }, removeProperty: (n: string) => { delete v[n]; return ''; } } }; };
const world = () => {
  let t = 1000, cb: ((t: number) => void) | null = null;
  const clock = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => { cb = null; }, now: () => t });
  const dock = createDock(clock);
  return { dock, tick: (ms: number) => { t += ms; const f = cb; cb = null; f?.(t); } };
};

test('the numbers: the card goes all but its 34 px edge, its words fade over the last third, a flick or past half decides', () => {
  assert.equal(closedPx(300), 266);
  assert.equal(shows(0), 1); assert.equal(shows(1), 0); assert.ok(shows(0.9) > 0 && shows(0.9) < 1, 'the words fade over the last third');
  assert.equal(translateAt(1, 266), '0 -266.00px');
  assert.equal(settleOf(0.2, -0.6), 1, 'a quick flick up closes it, even from a short way');
  assert.equal(settleOf(0.9, 0.6), 0, 'a quick flick down opens it, even from nearly shut');
  assert.equal(settleOf(0.6, 0.1), 1); assert.equal(settleOf(0.4, -0.1), 0, 'slow: by how far it got');
});

test('the card follows the finger, then glides to where it was heading and lands', () => {
  const { dock, tick } = world();
  const pos = el(), inner = el();
  dock.begin({ pos, inner }, 266, 0);
  dock.move(-133, 0);   // (half way up)
  assert.equal(pos.v.translate, '0 -133.00px');
  dock.move(-250, 0);
  assert.ok(parseFloat(inner.v.opacity!) < 0.5, 'its words fade as it goes');
  dock.move(-133, 0);
  assert.equal(pos.v.transition, 'none', 'no CSS transition fights the finger');
  let done = 0;
  dock.glide(1, DOCK_MS, () => { done++; });
  tick(16); tick(16);
  assert.ok(Math.abs(parseFloat(pos.v.translate!.split(' ')[1]!)) > 133, 'on its way up from where the finger left it');
  for (let i = 0; i < 30; i++) tick(16);
  assert.equal(done, 1); assert.equal(pos.v.translate, '0 -266.00px'); assert.equal(inner.v.opacity, '0.000');
  // and back: a pull down lands open and leaves nothing written
  dock.begin({ pos, inner }, 266, 1);
  dock.glide(0, 380, () => { done++; });
  for (let i = 0; i < 40; i++) tick(16);
  assert.equal(done, 2); assert.equal(pos.v.translate, undefined); assert.equal(inner.v.opacity, undefined); assert.equal(pos.v.transition, undefined);
});

test('Reduce Motion cross-fades the card (out at its place, in at the new one) instead of jumping in one frame (HUMANIZED-DESIGN.md section 2; audit 10 Dec, dock.ts:71)', () => {
  const { dock, tick } = world();
  const pos = el(), inner = el();
  dock.begin({ pos, inner }, 266, 0);
  let done = 0, moved = 0;
  dock.onGlide = () => { moved++; };
  dock.glide(1, DOCK_MS, () => { done++; }, true);
  assert.equal(done, 0, 'not landed in the same frame');
  tick(16); tick(16);
  const op = parseFloat(pos.v.opacity!);
  assert.ok(op > 0 && op < 1, 'fading out');
  assert.equal(pos.v.translate, '0 0.00px', 'still at its place while it fades out');
  for (let i = 0; i < 9; i++) tick(16);   // (past half way: faded out, now at the closed place, fading in)
  assert.equal(pos.v.translate, '0 -266.00px');
  assert.ok(parseFloat(pos.v.opacity!) < 0.5);
  for (let i = 0; i < Math.ceil(FADE_MS / 16) + 2; i++) tick(16);
  assert.equal(done, 1); assert.equal(pos.v.translate, '0 -266.00px'); assert.equal(pos.v.opacity, undefined, 'nothing left written on the card once it is in');
  assert.equal(moved, 0, 'no camera glide under Reduce Motion');
  assert.ok(FADE_MS >= 240 && FADE_MS <= 420);
});

test('a stalled frame never throws the glide to its end', () => {
  const { dock, tick } = world();
  const pos = el(); dock.begin({ pos, inner: null }, 200, 0);
  dock.glide(1, DOCK_MS, () => undefined);
  tick(1000);
  assert.ok(parseFloat(pos.v.translate!.split(' ')[1]!) > -200, 'still on its way');
});

test('the plan keeps the docked card up where it was, and the layer slides it away; a push up anywhere is the dock\'s, not a wallet swap', () => {
  const phone = { w: 393, h: 852, safe: { top: 59, right: 0, bottom: 34, left: 0 } };
  const plan = planLayout(phone, [{ id: 'teach', slot: 'words', h: 260 }, { id: 'ladder', slot: 'data', h: 220 }], 'words', 0, true);
  assert.equal(plan.docked, true);
  assert.ok(plan.tucked && plan.tucked.h === 220, 'the card keeps its own place and size');
  assert.ok(!plan.cards.some((c) => c.slot === 'data'), 'the figure has the room it left');
  const layer = readFileSync(new URL('../src/ui/cards/CardLayer.tsx', import.meta.url), 'utf8');
  assert.match(layer, /useDockSwipe\(\{\s+enabled: dockable/);
  assert.doesNotMatch(layer, /setDocked\(true\); return; \}/, 'the old release-only dock is gone');
  const frame = readFileSync(new URL('../src/ui/cards/CardFrame.tsx', import.meta.url), 'utf8');
  assert.match(frame, /atTop \? -downPx\(rect\.h, footReserve\(vp\)\) : -closedPx\(rect\.h\)/);   // (snapped to a device pixel: snap-px.ts)
});

// Settings › Teaching card on top (Mohammad, 21 Dec): in a talk on an iPhone or an upright iPad the words stand on top, the instrument at the foot with the pill, and it tucks downward.
test('words on top: the controls in the words\' top line, the instrument on the foot, docking there with the words still up', () => {
  const safe = { top: 62, right: 0, bottom: 34, left: 0 };
  for (const [w, h] of [[402, 874], [440, 956], [440, 736], [834, 1194]] as const) {
    const vp = { w, h, safe, wordsTop: true };
    assert.ok(wordsOnTop(vp), `${w}x${h}`);
    const needs = [{ id: 'teach', slot: 'words', h: 220 }, { id: 'ladder', slot: 'data', h: 280, keeps: true }] as const;
    const plan = planLayout(vp, [...needs]);
    const words = plan.cards.find((c) => c.slot === 'words')!.rect, data = plan.cards.find((c) => c.slot === 'data')!.rect;
    const bar = plan.bar.rect, mid = bar.y + bar.h / 2 - words.y;
    assert.ok(plan.bar.edge === 'head' && bar.y >= safe.top && words.y === safe.top + 8, 'the words at the very top');
    assert.ok(mid >= 14 && mid <= 18 && bar.h === 44, 'the icons level in its first line, each a 44 px touch');
    assert.ok(bar.x > words.x && bar.x + bar.w <= words.x + words.w, 'the controls inside the card');
    assert.equal(data.y + data.h, h - footReserve(vp), 'the instrument stands on the foot');
    assert.ok(words.y + words.h < data.y, 'never over each other');
    const away = planLayout(vp, [...needs], 'words', 0, true);
    assert.ok(away.docked);
    assert.deepEqual(away.cards.map((c) => c.slot), ['words'], 'the words stay up');
    assert.equal(away.strip!.rect.y + away.strip!.rect.h, h, 'its edge is at the screen\'s foot');
    assert.ok(away.tucked!.y - downPx(away.tucked!.h, footReserve(vp)) === away.strip!.rect.y, 'the card slides down to that edge');
    assert.ok(away.free.y >= words.y + words.h, 'the figure stands under the words');
    // with no instrument card the credit floats at the foot: the figure's room (the names' and the camera's) ends above its row
    const bare = planLayout(vp, [needs[0]]).free, row = footCredit({ vw: w, vh: h, safe, h: 25, margin: 8 }).y;
    assert.equal(bare.y + bare.h, credTop(vp)); assert.ok(credTop(vp) <= row, `${w}x${h}: the credit at ${row} is under the names`);
    // the cards that stand alone in the middle start under the controls; a lone teaching card holds them
    for (const id of ['teach', 'title', 'check', 'case'] as const) {
      const lone = planLayout(vp, [{ id, slot: 'words', h: 2000 }]), r = lone.cards[0]!.rect;
      const under = id === 'teach' ? safe.top : lone.bar.rect.y + lone.bar.rect.h;
      assert.ok(r.y >= under && r.y + r.h <= h, `${w}x${h} ${id}: clear of the controls, on the screen`);
    }
  }
});

test('words on top is for a stacked screen only, and off it changes nothing', () => {
  const safe = { top: 0, right: 0, bottom: 0, left: 0 };
  for (const [w, h] of [[1440, 900], [956, 440], [1194, 834]] as const) assert.equal(wordsOnTop({ w, h, safe, wordsTop: true }), false, `${w}x${h}`);
  assert.equal(wordsOnTop({ w: 402, h: 874, safe }), false);
});

test('words on top: the lens key stands on the figure over the instrument card, the controls never move for it, and every talk\'s name clears them', async () => {
  const safe = { top: 62, right: 0, bottom: 34, left: 0 };
  for (const [w, h] of [[402, 874], [440, 956], [834, 1194]] as const) {
    const vp = { w, h, safe, wordsTop: true }, pill = pillBox(vp);
    assert.equal(barOf(vp).rect.x, pill.x0, 'one place, whatever key stands');
    for (const lens of KEY_LENSES) {
      if (keyPlace(lens) !== 'dock') continue;
      const size = keySizeOf(keyModel(lens, 'light')!, vp, true), card = 600, d = dockKey({ vp, size, foot: keyFoot(vp, card) }), away = dockKey({ vp, size, foot: keyFoot(vp, null) });
      assert.ok(d.at === 'on-figure' && d.box.x0 >= 0 && d.box.x1 <= w && d.box.y1 < card, `${w} ${lens}: on the screen, over the card`);
      assert.ok(away.box.y1 > d.box.y1 && away.box.y1 <= h - safe.bottom - 20, `${w} ${lens}: down with the tucked card, clear of the credit`);
      assert.deepEqual(pillReach(vp, size), { l: 0, t: 0 }, 'the controls take no key in');
      assert.match(keyTransform(d.box, d.at), /translate\(0,-100%\)$/, 'held by its lower left corner');
    }
  }
  const vp = { w: 402, h: 874, safe, wordsTop: true }, words = planLayout(vp, [{ id: 'teach', slot: 'words', h: 200 }]).cards[0]!.rect;
  const room = barOf(vp).rect.x + (phoneCell(vp) - phoneIcon(vp)) / 2 - words.x;
  const heads = new Map((UI.decks as readonly { id: string; head?: string | null }[]).map((d) => [d.id, d.head]));
  const talks = (await Promise.all(deckOrder().map(loadBuiltin))).filter((d) => !!d);
  assert.ok(talks.length > 30);
  for (const deck of talks) {
    const t = (SHORT_TAB[deck.id] ?? tabName(deck, heads.get(deck.id))).toUpperCase(), wide = interWidth(t, 12, 600) + t.length * 0.72 + 1.05 * 22.2;
    assert.ok(wide <= room, `${deck.id}: ${t} is ${Math.round(wide)} px in ${room}`);
  }
  assert.match(readFileSync('src/ui/deck-ui.css', 'utf8'), /\.dk-card\[data-card="teach"\] \.pz-h \{ text-align: center; \}/);
});

test('a card at the foot follows the finger down to its edge and back', () => {
  const { dock, tick } = world();
  const pos = el(), px = downPx(300, 8);
  assert.equal(px, -274);
  dock.begin({ pos, inner: null }, px, 0);
  dock.move(137, 0);   // (half way down)
  assert.equal(pos.v.translate, '0 137.00px');
  dock.glide(1, DOCK_MS, () => undefined);
  for (let i = 0; i < 30; i++) tick(16);
  assert.equal(pos.v.translate, '0 274.00px');
});

test('a credit a card carries claims no room on the figure (its hidden line stood over the names behind a tucked card, 22 Dec); with none it floats at the foot', () => {
  for (const lay of ['stack', 'tab']) {
    assert.equal(talkLine({ talk: true, lay, inCard: true, row: 20 }), 'carried');
    assert.equal(talkLine({ talk: true, lay, inCard: false, row: 20 }), 'floats');
    assert.equal(talkLine({ talk: true, lay, inCard: true, row: 0 }), null, 'a short phone: no row in the card');
  }
  assert.equal(talkLine({ talk: false, lay: 'stack', inCard: false, row: 20 }), null); assert.equal(talkLine({ talk: true, lay: 'wide', inCard: true, row: 0 }), null);
});
