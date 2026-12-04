// The lens key on a slide stands beside the slide pill, joined to it as one island, on every screen (Mohammad, 2 Dec 2026, option B of the lens key study;
// docs/approved/lens-key.md). One of the four core checks of the nightly record ("nothing sits outside its card").
// Root cause this replaces: a ladder of nine outcomes (the card's foot, beside the pill, above the card over the figure, over the pill) that let the key shed its unit
// and its name to fit, so the key moved and changed shape from slide to slide and screen to screen. Pinned here over every talk, every beat, every lens a slide can
// show (its own and its buttons'), every screen and both looks: the key is joined to its pill, whole on the screen, never over the pill, the credit row, the card's
// edge or the card's words, and it never gives up a word (its height grows on a phone instead, and the card keeps room for it before it shows: keyRise).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { dockLensesAt, keyRiseAt, controlNamesOf, copiedSlideOf, keyCardStands } from '../src/scene/labels/deck-link.ts';
import { keyModel, KEY_LENSES, keyNameShown } from '../src/scene/labels/key.ts';
import { keyFormOf, keyLines, keyRoom, keySizeOf, scaleMinW, keyFontPx, keyPadX, scaleRows } from '../src/scene/labels/key-dock.ts';
import { dataKeys } from '../src/ui/cards/keep.ts';
import { gatedSlide } from '../src/ui/cards/proc-gate.ts';
import { SCREENS, keyFaults, type ScreenName } from './key-dock-helpers.ts';
import { ALL_TALKS } from './core-walk.ts';

const NAMES = Object.keys(SCREENS) as ScreenName[];

test('every lens on every screen, named or not: its key stands joined to the pill, whole, clear of the pill, the credit row and the card', () => {
  const bad: string[] = [];
  for (const name of NAMES) for (const look of ['dark', 'light'] as const) for (const lens of KEY_LENSES) {
    const m = keyModel(lens, look)!;
    for (const controls of [[], [m.name.toLowerCase()]]) bad.push(...keyFaults(name, lens, look, controls).map((f) => `${name} ${look} ${lens}${controls.length ? ' (unnamed)' : ''}: ${f}`));
  }
  assert.deepEqual(bad, []);
});

test("the key's form is the screen's, never what fits: one line on a wide screen, two short lines beside a phone's or an upright iPad's pill and on a sideways phone's", () => {
  assert.equal(keyFormOf(SCREENS.mac), 'line'); assert.equal(keyFormOf(SCREENS['mac-small']), 'line'); assert.equal(keyFormOf(SCREENS['ipad-landscape']), 'line');
  for (const n of ['iphone-se', 'iphone-15', 'iphone-max', 'ipad-mini', 'ipad-portrait', 'iphone-landscape'] as const) assert.equal(keyFormOf(SCREENS[n]), 'stack', n);
});

test("on a phone a row wider than the pill's row wraps and the key grows taller: no word is given up, the scale's words always fit", () => {
  for (const name of NAMES) {
    const vp = SCREENS[name], room = keyRoom(vp);
    if (room == null) continue;
    for (const lens of KEY_LENSES) {
      const m = keyModel(lens, 'light')!, size = keySizeOf(m, vp, true);
      assert.ok(size.w <= room + 0.5, `${name} ${lens}: ${size.w} px in a room of ${room}`);
      // (the bar shortens to 2 em, never less; the words beside it never wrap)
      if (m.scale && scaleRows(m, vp, room) === 1) assert.ok(scaleMinW(m, keyFontPx(vp, true)) <= room - keyPadX(vp) - 2, `${name} ${lens}: the scale's words do not fit`);
      assert.ok(keyLines(m, vp, true, room) <= 4, `${name} ${lens}: ${keyLines(m, vp, true, room)} lines`);
    }
  }
  // (a 393 px phone: Velocity stands in two lines beside the pill, every word kept: the pill's cells draw in to 36 px there, Mohammad 3 Dec: the key stays beside the pill, icons and spacing smaller to fit)
  assert.equal(keyLines(keyModel('velocity', 'dark')!, SCREENS['iphone-15'], true, keyRoom(SCREENS['iphone-15'])!), 2);
});

test('every talk, every beat, every lens a slide can show (its own and its buttons\'), every screen, both looks: the key stands joined to the pill and clear of the words', async () => {
  let keys = 0; const bad: string[] = [];
  for (const id of ALL_TALKS) {
    const deck = (await loadBuiltin(id))!, stops = stopsOf(deck), data = dataKeys(deck, stops);
    stops.forEach((s, i) => {
      if (s.kind !== 'slide') return;
      const cardStands = keyCardStands(stops, id, data[i]) && !gatedSlide(s.slide, copiedSlideOf(id, s.slide)), controls = controlNamesOf(s.slide);
      for (const lens of dockLensesAt(stops, i, cardStands)) for (const name of NAMES) {
        const rise = keyRiseAt(stops, i, SCREENS[name], cardStands);
        for (const look of ['dark', 'light'] as const) {
          keys++;
          bad.push(...keyFaults(name, lens, look, controls, rise).map((f) => `${id}#${i} (${s.slide.id}) ${lens} ${look} ${name}: ${f}`));
        }
      }
    });
  }
  assert.ok(keys > 8000, `keys walked: ${keys}`);
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} of ${keys} keys out of place`);
});

test('the key leaves its name to a button that carries it, and keeps its unit', () => {
  const m = keyModel('pressure', 'dark')!;
  assert.equal(keyNameShown(m.name, ['pressure']), false);
  assert.equal(m.unit, 'mmHg');
});
