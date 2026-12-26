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
import { PHONE_CELL, phoneCell, phoneIcon, keyFontPx, keyPadX, swatchGrid, unitOwnLine, keyRoom, keyWidthLimit, keyTransform, dockKey, pillReach, keySizeOf, phonePillW, pillBox, pillWidth, scaleMinW, scaleRows, tLab } from '../src/scene/labels/key-dock.ts';
import { interWidth } from '../src/scene/labels/inter-width.ts';
import { barOf, cardColumn } from '../src/ui/layout/plan.ts';
import { isSideways, layoutOf, pzh, clamp } from '../src/ui/layout/card-rules.ts';
import { ALL_SCREENS, PHONES, keyFaults, type AnyScreenName } from './key-dock-helpers.ts';
import { dockLensesAt, keyRiseAt, controlNamesOf, copiedSlideOf, keyCardStands } from '../src/scene/labels/deck-link.ts';
import { dataKeys } from '../src/ui/cards/keep.ts';
import { gatedSlide } from '../src/ui/cards/proc-gate.ts';
import { ALL_TALKS } from './core-walk.ts';
import { parseCss, stylesheets } from './css-parse.ts';

const NAMES = Object.keys(ALL_SCREENS) as AnyScreenName[];
const PHONE_NAMES = Object.keys(PHONES) as (keyof typeof PHONES)[];
const deck = readFileSync('src/ui/deck-ui.css', 'utf8');

test("the pill's width is one number: five even cells, the CSS says what key-dock.ts counts, and PresenterBar draws the pill at that width (option B, Mohammad, 3 Dec)", () => {
  // (each button's box is 44 px and reaches --tap-ox over its neighbour each side, so its slot is 44 - 2 x --tap-ox = the cell, which PresenterBar writes as --cell; the count is the cell's width too)
  for (const l of ['phone', 'phone-side']) {
    assert.match(deck, new RegExp(`\\[data-layout="${l}"\\] \\.dk-bar\\.phone \\.ib \\{ width: 44px; height: 44px;`));
    assert.match(deck, new RegExp(`\\[data-layout="${l}"\\] \\.dk-bar\\.phone \\{ --tap-ox: calc\\(\\(44px - var\\(--cell, 40px\\)\\) / 2\\); \\}`));
    assert.ok(deck.includes(`[data-layout="${l}"] .dk-bar.phone > button.pzb-n { min-width: 44px; width: 44px; margin-inline: calc(-1 * var(--tap-ox));`));
  }
  assert.equal(PHONE_CELL, 40);
  // (PresenterBar draws the pill at pillWidth, which is the dock's own pill box: the same number; five cells and the border)
  for (const n of PHONE_NAMES) { const vp = PHONES[n]; assert.ok(Math.abs(pillWidth(vp, 0) - phonePillW(vp)) < 1e-6, n); assert.equal(phonePillW(vp), 5 * phoneCell(vp) + 2, n); }
  // (the planner's own 202 stays within 1.2 px of the drawn pill on a phone that has the room; the narrower phones draw their cells in, down to 30 px at 320 pt)
  for (const n of PHONE_NAMES) { const w = phonePillW(PHONES[n]); assert.ok(w <= 202.01 && w >= 152, `${n}: ${w}`); if (phoneCell(PHONES[n]) === 40) assert.ok(Math.abs(w - 202) <= 1.2, `${n}: ${w}`); }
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
    // (the count's cell is one fifth like the others; its words, in tabular figures at the semibold weight, stand centred and may reach into the air beside the icons next to it, never over an icon:
    //  an icon centred in its cell leaves (cell - icon) / 2 of air, and 2 px of that stays clear)
    const cell = phoneCell(vp), room = cell + (cell - phoneIcon(vp)) - 4;
    assert.ok(interWidth(widest, tl, 600) <= room, `${n}: "${widest}" is ${interWidth(widest, tl, 600).toFixed(1)} px in ${room} px between its neighbours' icons`);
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
      const cardStands = keyCardStands(stops, id, data[i]) && !gatedSlide(s.slide, copiedSlideOf(id, s.slide)), controls = controlNamesOf(s.slide);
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


// Mohammad, 3 Dec 2026, his Pro Max on Sites and causes 2: the System key beside the pill "looks not good and spacing issues". Root cause: in the two-line form the swatches wrapped as
// they fell (Shunt alone on a third row) and the key took its whole room (an empty band of about 50 px before the rule), and its three lines stood 13 px over the pill into the words.
// Now the swatches stand in a grid of even columns (key-dock.ts swatchGrid), the key is as wide as what it shows, and System is two rows of two inside the pill's height.
test('every screen where the key has a room, every lens, named and not: the key is as wide as what it shows, never its whole room with an empty band; System stands inside the pill on every iPhone', () => {
  for (const n of NAMES) {
    const vp = ALL_SCREENS[n], room = keyWidthLimit(vp);
    if (room == null) continue;
    for (const lens of KEY_LENSES) for (const named of [true, false]) {
      const m = keyModel(lens, 'dark')!, size = keySizeOf(m, vp, named), g = swatchGrid(m, vp, named, room);
      // (a scale whose words stand under its bar takes the room by design, labels.css data-under)
      if (m.scale && scaleRows(m, vp, room) > 1) continue;
      const px = keyFontPx(vp, !!m.scale), head = named ? interWidth(m.name, px, 600) : 0, unit = m.unit ? interWidth(m.unit, px) : 0;
      const content: number = g ? g.w : Math.max(unitOwnLine(m, vp, named, room) ? Math.max(head, unit) : head + unit, m.scale ? scaleMinW(m, px) : 0);
      assert.ok(size.w <= room + 0.5, `${n} ${lens}: ${size.w} px in a room of ${room}`);
      if (!(m.scale && !named)) assert.ok(size.w - keyPadX(vp) - 2 <= Math.max(content, 0) + px * 4.5, `${n} ${lens} named=${named}: ${size.w} px for ${content.toFixed(0)} px of words: an empty band in the key`);
      // (a grid of more than one column is never wider than the room; one column is as wide as its widest swatch, which on a 320 pt SE is First pass's own words, wider than the room before this too)
      if (g && g.cols > 1) assert.ok(g.w <= room - keyPadX(vp) - 2, `${n} ${lens}: the swatches' grid (${g.w.toFixed(0)} px) is wider than its room`);
    }
  }
  for (const n of ['se3-375', 'mini-375', '14-390', '15-393', '16pro-402', 'plus-428', 'promax-430', '16promax-440'] as const) {
    const vp = PHONES[n], m = keyModel('system', 'dark')!, size = keySizeOf(m, vp, true), g = swatchGrid(m, vp, true, keyRoom(vp));
    assert.equal(g?.at, 'cell', `${n}: System's name is the first cell of its grid`); assert.equal(g?.rows, 2, `${n}: System stands in two rows`);
    assert.ok(size.h <= pillBox(vp).y1 - pillBox(vp).y0, `${n}: System's key (${size.h} px) stands taller than the pill`);
  }
  // (an upright iPad keeps the name over one row of swatches: two short lines, the form of the screen)
  for (const n of ['ipad-portrait', 'ipad-mini'] as const) assert.equal(swatchGrid(keyModel('system', 'dark')!, ALL_SCREENS[n], true, keyRoom(ALL_SCREENS[n]))?.at, 'top', n);
});

test('a sideways phone draws the pill where the planner and the key count it: nothing shifts it half its width (audit 25 Dec, key 101 px off)', () => {
  const rules = stylesheets().flatMap(([f, css]) => parseCss(f, css)).filter((r) => r.sel === '.deck-ui .dk-bar.pz-bar.phone');
  assert.equal(rules.flatMap((r) => r.decls).find((d) => d.prop === 'translate')?.value, 'none');
});
