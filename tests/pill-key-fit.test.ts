// The slide pill and the lens key fit on every iPhone, iPad and Mac (Mohammad, 2 Dec 2026: "the slide pill on iPhone doesn't fit correctly, especially the lens legend ... if it sucks on Mac and iPad fix it").
// Root cause: the key dock stood against a typed pill width (172, the pill of 28 Nov, before Exit joined it) while the phone's pill is drawn at 190 to 191 px (Back and Exit 28 px slots,
// Next and the gear 44, the count 3.7 em of --t-lab, the border), so the key stood 18 px over Back, and where its row is narrower than Velocity's scale (an iPhone SE) the scale's words did not fit.
// Now ONE function, key-dock.ts phonePillW, is the pill's width: PresenterBar draws the pill at it and the dock stands against it. This test walks every iPhone from the SE to the largest Pro Max,
// upright and on its side, with the iPad and Mac sizes, every lens in both looks, named and not, and every talk's slide count.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { keyModel, KEY_LENSES } from '../src/scene/labels/key.ts';
import { PHONE_COUNT_EM, PHONE_PILL_FIXED, keyFontPx, keyPadX, keyRoom, keyWidthLimit, keyTransform, dockKey, pillReach, stageReach, GLASS_STEP_MS, keyVars, keySizeOf, phonePillW, pillBox, pillWidth, scaleMinW, scaleRows, tLab } from '../src/scene/labels/key-dock.ts';
import { interWidth } from '../src/scene/labels/inter-width.ts';
import { barOf, cardColumn } from '../src/ui/layout/plan.ts';
import { isSideways, layoutOf, pzh, clamp } from '../src/ui/layout/rules2d.ts';
import { ALL_SCREENS, PHONES, keyFaults, type AnyScreenName } from './key-dock-helpers.ts';
import { dockLensesAt, keyRiseAt, controlNamesOf, copiedSlideOf } from '../src/scene/labels/deck-link.ts';
import { dataKeys } from '../src/ui/cards/keep.ts';
import { gatedSlide } from '../src/ui/cards/proc-gate.ts';
import type { Reach } from '../src/scene/labels/key-dock.ts';
import { ALL_TALKS } from './core-walk.ts';

const NAMES = Object.keys(ALL_SCREENS) as AnyScreenName[];
const PHONE_NAMES = Object.keys(PHONES) as (keyof typeof PHONES)[];
const deck = readFileSync('src/ui/deck-ui.css', 'utf8');

test("the pill's width is one number: the CSS it is drawn with says what key-dock.ts counts, and PresenterBar draws it at that width", () => {
  // (Back and Exit: a 44 px box reaching 8 px over its neighbour each side leaves a 28 px slot; Next and the gear 44; the count's minimum 3.7 em; the pill's border 1 px each side)
  for (const l of ['phone', 'phone-side']) {
    assert.match(deck, new RegExp(`\\[data-layout="${l}"\\] \\.dk-bar\\.phone \\.ib \\{ width: 44px; height: 44px;`));
    assert.match(deck, new RegExp(`\\[data-layout="${l}"\\] \\.dk-bar\\.phone > \\.ib:is\\(:first-child, :last-child\\) \\{ --tap-ox: 8px; \\}`));
    assert.match(deck, new RegExp(`\\[data-layout="${l}"\\] \\.dk-bar\\.phone > button\\.pzb-n \\{ min-width: ${PHONE_COUNT_EM}em;`));
  }
  assert.equal(PHONE_PILL_FIXED, 2 * (44 - 16) + 2 * 44 + 2);
  // (PresenterBar draws the pill at pillWidth, which is the dock's own pill box: the same number)
  for (const n of PHONE_NAMES) assert.ok(Math.abs(pillWidth(PHONES[n], 0) - phonePillW(PHONES[n])) < 1e-6, n);
  // (the planner's own 190 stays within 1.2 px of the drawn pill on every iPhone: its rect is only where the pill's right edge stands)
  for (const n of PHONE_NAMES) { const w = phonePillW(PHONES[n]); assert.ok(Math.abs(w - 190) <= 1.2, `${n}: ${w}`); }
});

test('every iPhone, upright and on its side: the pill is whole on the screen, 44 tall, and the count fits its box at every talk length', async () => {
  let longest = 0;
  for (const id of ALL_TALKS) longest = Math.max(longest, stopsOf((await loadBuiltin(id))!).length);
  const widest = `${longest} / ${longest}`;
  for (const n of PHONE_NAMES) {
    const vp = PHONES[n], pill = pillBox(vp), tl = tLab(vp);
    assert.ok(pill.x0 >= -0.5 && pill.x1 <= vp.w + 0.5 && pill.y0 >= -0.5 && pill.y1 <= vp.h + 0.5, `${n}: pill off the screen`);
    assert.equal(pill.y1 - pill.y0, 44, `${n}: pill height`);
    assert.ok(Math.abs(pill.x1 - pill.x0 - phonePillW(vp)) < 0.01 || !isSideways(vp.w, vp.h) === false, `${n}: pill width`);
    // (the count is a 3.7 em box with no padding; its words, in tabular figures at the semibold weight, plus 2 px slack, fit it)
    assert.ok(interWidth(widest, tl, 600) + 2 <= PHONE_COUNT_EM * tl, `${n}: "${widest}" is ${interWidth(widest, tl, 600).toFixed(1)} px in a ${(PHONE_COUNT_EM * tl).toFixed(1)} px count`);
  }
});

test('every iPhone: the key stands beside the pill in the card\'s row or on the pill on its side, the scale\'s words fit (beside the bar or under it), and no word is given up', () => {
  for (const n of PHONE_NAMES) {
    const vp = PHONES[n], room = keyWidthLimit(vp);
    if (room == null) continue;
    for (const lens of KEY_LENSES) {
      const m = keyModel(lens, 'light')!, px = keyFontPx(vp, !!m.scale), inner: number = room - keyPadX(vp) - 2;
            if (!m.scale) continue;
      const rows = scaleRows(m, vp, room), sc = m.scale, mid = sc.mid ? interWidth(sc.mid, px) : 0, ends = Math.max(interWidth(sc.lo, px), interWidth(sc.hi, px));
      if (rows === 1) assert.ok(scaleMinW(m, px) <= inner, `${n} ${lens}: the scale's words do not fit beside the bar`);
      // (under the bar: the ends on one row, each end beside half the middle word, or the middle on a row of its own)
      else if (rows === 2) assert.ok(2 * ends + mid + px <= inner, `${n} ${lens}: the words (${(2 * ends + mid).toFixed(0)} px) do not fit under the bar in ${inner.toFixed(0)} px`);
      else assert.ok(2 * ends + px <= inner && mid <= inner, `${n} ${lens}: the ends and the middle do not fit in ${inner.toFixed(0)} px`);
      assert.ok(keySizeOf(m, vp, true).w <= room + 0.5, `${n} ${lens}: key wider than its room`);
    }
  }
});

test('every screen (iPhone SE to Pro Max upright and sideways, iPad, Mac), every lens, both looks, named and not: the key is joined to the pill, whole, and clear of the pill, the credit row and the cards', () => {
  const bad: string[] = [];
  for (const name of NAMES) for (const look of ['dark', 'light'] as const) for (const lens of KEY_LENSES) {
    const m = keyModel(lens, look)!;
    for (const controls of [[], [m.name.toLowerCase()]]) bad.push(...keyFaults(name, lens, look, controls).map((f) => `${name} ${look} ${lens}${controls.length ? ' (unnamed)' : ''}: ${f}`));
  }
  assert.deepEqual([...new Set(bad.map((b) => b.replace(/ (dark|light) /, " ").replace(/ \(unnamed\)/, "").replace(/ \(cards.*$/, "")))].slice(0, 40), [], `${bad.length} faults`);
});

test('Mac and iPad: the pill is drawn at the planner\'s box and the key stands against it, the pill\'s buttons fill it, and the iPad\'s room for the key is the card\'s', () => {
  for (const n of NAMES) {
    const vp = ALL_SCREENS[n], l = layoutOf(vp.w, vp.h);
    if (l === 'stack' || isSideways(vp.w, vp.h)) continue;
    const pill = pillBox(vp), r = barOf(vp).rect;
    assert.equal(pill.x1 - pill.x0, r.w, `${n}: pill box`);
    if (l === 'tab') assert.ok(keyRoom(vp)! >= 100, `${n}: room ${keyRoom(vp)} and the card starts at ${cardColumn(vp).left}`);
    // (a wide pill's buttons: Back, Next, the gear and Exit 44 each, less the 2 px the ends reach over the border; the count 5.4 em at the pill's type, clamp(14, 1.6 pzh, 17))
    if (l === 'wide') {
      const content = 4 * 44 - 2 + 2 + 5.4 * clamp(1.6 * pzh(vp.w, vp.h), 14, 17);
      assert.ok(content <= r.w + 0.5, `${n}: the pill's buttons need ${content.toFixed(1)} px of ${r.w}`);
    }
  }
});

test('every lens\'s key leaves a tap target alone: the pill\'s buttons stay 44 px and the key takes none of their cells', () => {
  for (const n of PHONE_NAMES) {
    const vp = PHONES[n], pill = pillBox(vp);
    for (const lens of KEY_LENSES) {
      const m = keyModel(lens, 'dark')!, size = keySizeOf(m, vp, true);
      if (isSideways(vp.w, vp.h)) assert.ok(vp.h - pill.y1 >= 0 && pill.y0 - size.h >= 0, `${n} ${lens}: key above the pill leaves the screen`);
      else assert.ok(pill.x0 - size.w >= 0, `${n} ${lens}: key left of the pill leaves the screen`);
    }
  }
});

test('every talk, every slide, every lens it shows, on every iPhone upright and sideways: the key stands joined to the pill and clear of the card\'s words', async () => {
  let keys = 0; const bad: string[] = [];
  for (const id of ALL_TALKS) {
    const deck = (await loadBuiltin(id))!, stops = stopsOf(deck), data = dataKeys(deck, stops);
    stops.forEach((s, i) => {
      if (s.kind !== 'slide') return;
      const cardStands = data[i]?.kind === 'ladder' && !gatedSlide(s.slide, copiedSlideOf(id, s.slide)), controls = controlNamesOf(s.slide);
      for (const lens of dockLensesAt(stops, i, cardStands)) for (const name of PHONE_NAMES) {
        const rise = keyRiseAt(stops, i, PHONES[name], cardStands);
        for (const look of ['dark', 'light'] as const) { keys++; bad.push(...keyFaults(name, lens, look, controls, rise).map((f) => `${id}#${i} ${lens} ${look} ${name}: ${f}`)); }
      }
    });
  }
  assert.ok(keys > 8000, `keys walked: ${keys}`);
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} of ${keys} keys out of place`);
});

test('a lens change on every screen: from any lens to any other the key keeps its corner on the pill, the new key fits its room, and the pill\'s glass reaches exactly its new edge (Mohammad, 2 Dec, an iPhone: "Pressure drop mmHg" ran over Back after a lens change)', () => {
  const bad: string[] = [];
  for (const name of NAMES) {
    const vp = ALL_SCREENS[name], pill = pillBox(vp), room = keyWidthLimit(vp);
    for (const look of ['dark', 'light'] as const) for (const from of KEY_LENSES) for (const to of KEY_LENSES) {
      const a = keyModel(from, look)!, b = keyModel(to, look)!;
      const da = dockKey({ vp, size: keySizeOf(a, vp, true) }), db = dockKey({ vp, size: keySizeOf(b, vp, true) });
      const tag = `${name} ${from}>${to}`;
      // (the corner is the pill's, whichever key stood before: the old and the new are drawn from the same point)
      if (keyTransform(da.box) !== keyTransform(db.box)) bad.push(`${tag}: the corner moves with the key's size`);
      const sideways = isSideways(vp.w, vp.h), want = sideways ? [pill.x1, pill.y0] : [pill.x0, pill.y1];
      if (Math.abs(db.box.x1 - want[0]!) > 0.01 || Math.abs(db.box.y1 - want[1]!) > 0.01) bad.push(`${tag}: the corner is not the pill's`);
      const sz = keySizeOf(b, vp, true);
      if (room != null && sz.w > room + 0.5) bad.push(`${tag}: ${sz.w} px in a room of ${room}`);
      // (the key grows left and up from its corner, so it never reaches over the pill's buttons)
      if (!sideways && db.box.x1 > pill.x0 + 0.01) bad.push(`${tag}: over Back`);
      const reach = pillReach(vp, { w: sz.w, h: sz.h });
      if (sideways ? Math.abs(reach.t - sz.h) > 0.01 : Math.abs(reach.l - sz.w) > 0.01) bad.push(`${tag}: the glass does not reach the key's edge`);
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} faults`);
});

// The key comes, goes and changes in two steps (Mohammad, 2 Dec: "Nothing jumps or gets out of the pill"): the glass first reaches the larger of the old and the new while the old key fades out
// (the new one waits one step: --lb-key-delay), then settles on the new size as the new key fades in. The glass is eased between its sizes by the browser (any easing that never goes back),
// so this samples it under three easings at 40 frames and holds each key that can be seen inside the glass.
test('every frame of every transition (a lens change, a slide that brings or takes the key, entering and leaving): no part of a key that can be seen stands outside the pill\'s glass', () => {
  const D = GLASS_STEP_MS, eases = [(u: number) => u, (u: number) => 1 - (1 - u) ** 3, (u: number) => u ** 3];
  const bad: string[] = [];
  const zero = { l: 0, t: 0 };
  for (const name of NAMES) {
    const vp = ALL_SCREENS[name];
    assert.equal(keyVars(vp, false)['--lb-key-delay'], `${D}ms`, 'the key waits one step, as long as the glass takes');
    const reachOf = (lens: string) => { const m = keyModel(lens, 'light')!, sz = keySizeOf(m, vp, true); return pillReach(vp, sz); };
    const cases: [string, string, Reach, Reach][] = [];
    for (const a of KEY_LENSES) {
      cases.push([`enter ${a}`, '', zero, reachOf(a)], [`exit ${a}`, a, reachOf(a), zero]);
      for (const b of KEY_LENSES) if (a !== b) cases.push([`${a}>${b}`, a, reachOf(a), reachOf(b)]);
    }
    for (const [tag, , from, to] of cases) {
      const { now, later } = stageReach(from, to), end = later ?? now;
      for (const e of eases) for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * 2 * D, u1 = Math.min(1, t / D), u2 = Math.max(0, (t - D) / D);
        const g = t <= D
          ? { l: from.l + (now.l - from.l) * e(u1), t: from.t + (now.t - from.t) * e(u1) }
          : { l: now.l + (end.l - now.l) * e(u2), t: now.t + (end.t - now.t) * e(u2) };
        // (the old key can be seen until the first step ends, the new one from its start after it)
        if (t < D - 1e-9 && (from.l > g.l + 0.01 || from.t > g.t + 0.01)) bad.push(`${name} ${tag}: the old key is outside the glass at ${t} ms`);
        if (t > D + 1e-9 && (to.l > g.l + 0.01 || to.t > g.t + 0.01)) bad.push(`${name} ${tag}: the new key is outside the glass at ${t} ms`);
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} frames`);
});
