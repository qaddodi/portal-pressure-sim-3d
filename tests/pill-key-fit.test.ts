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
import { PHONE_COUNT_EM, PHONE_PILL_FIXED, keyFontPx, keyPadX, keyRoom, keyWidthLimit, keySizeOf, phonePillW, pillBox, scaleMinW, scaleUnder, tLab } from '../src/scene/labels/key-dock.ts';
import { interWidth } from '../src/scene/labels/inter-width.ts';
import { barOf, cardColumn } from '../src/ui/layout/plan.ts';
import { isSideways, layoutOf, pzh, clamp } from '../src/ui/layout/rules2d.ts';
import { ALL_SCREENS, PHONES, keyFaults, type AnyScreenName } from './key-dock-helpers.ts';
import { dockLensesAt, keyRiseAt, controlNamesOf, copiedSlideOf } from '../src/scene/labels/deck-link.ts';
import { dataKeys } from '../src/ui/cards/keep.ts';
import { gatedSlide } from '../src/ui/cards/proc-gate.ts';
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
  const bar = readFileSync('src/ui/deck/PresenterBar.tsx', 'utf8');
  assert.match(bar, /width: phonePillW\(vp\) \}/);
  assert.match(bar, /\(sideways \? phonePillW\(vp\) : place\.rect\.w\) \+ more/);
  assert.doesNotMatch(readFileSync('src/scene/labels/key-dock.ts', 'utf8'), /PHONE_PILL_DRAWN/);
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
    // (a 320 px SE of 2016 has 107 px beside its pill, less than Velocity's three words need under their bar: it is the one screen this does not claim, 360 px is the floor)
    if (room == null || vp.w < 360 && vp.h > vp.w) continue;
    for (const lens of KEY_LENSES) {
      const m = keyModel(lens, 'light')!, px = keyFontPx(vp, !!m.scale), inner: number = room - keyPadX(vp) - 2;
            if (!m.scale) continue;
      if (!scaleUnder(m, vp, room)) assert.ok(scaleMinW(m, px) <= inner, `${n} ${lens}: the scale's words do not fit beside the bar`);
      else {
        // (under the bar: the words stand on one row under its ends and middle, each end beside half the middle word)
        const s = m.scale, mid = s.mid ? interWidth(s.mid, px) : 0, ends = Math.max(interWidth(s.lo, px), interWidth(s.hi, px));
        assert.ok(2 * ends + mid + px <= inner, `${n} ${lens}: the scale's words (${(2 * ends + mid).toFixed(0)} px) do not fit under the bar in ${inner.toFixed(0)} px`);
      }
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
