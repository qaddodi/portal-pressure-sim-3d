// One answer to "how wide is this card" (Fable card review 2, rec 42, 1 Dec 2026): a slide card's type, its variables and its scope are the screen's. (A widget card held to 440 px, the other
// half of this rule, went with the widget cards, 2 Dec: no card is held narrower than its slide's now.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { typeFor, checkTypeScale } from '../src/ui/layout/device.ts';
import { slideCardW, slideVars } from '../src/ui/layout/slide-scale.ts';
import { scopeFit, scopeSide, SCOPE_CARD_PAD, SCOPE_WORD_W, SCOPE_WORD_GAP } from '../src/ui/layout/card-size.ts';

// twelve screens: Macs from 1280 to a 2560 monitor, iPad both ways, phones upright and on their side
const SCREENS = [[1280, 800], [1440, 900], [1512, 982], [1728, 1117], [1920, 1080], [2560, 1440], [1366, 1024], [1180, 820], [820, 1180], [430, 932], [390, 844], [844, 390]] as const;
const WORDS = 2 * (SCOPE_WORD_W + SCOPE_WORD_GAP);

test('a slide card\'s type holds the floors and its scope is the screen\'s', () => {
  for (const [w, h] of SCREENS) {
    assert.deepEqual(checkTypeScale(w, h, typeFor(w, h)), [], `${w}x${h} type`);
    assert.equal(slideVars(w, h)['--fs-body' as never], `${typeFor(w, h).body}px`, `${w}x${h} vars`);
    const sw = slideCardW({ w, h }), f = scopeFit(w, h);
    assert.equal(f.side, Math.min(scopeSide(w, h), f.beside ? Infinity : sw - 2 * SCOPE_CARD_PAD), `${w}x${h} disc`);
    assert.equal(f.beside, sw - 2 * SCOPE_CARD_PAD - scopeSide(w, h) >= WORDS, `${w}x${h} beside`);
  }
});
