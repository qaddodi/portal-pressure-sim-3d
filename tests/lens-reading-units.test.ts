// The lobule's and the sinusoid's readings under EVERY lens (2 Dec, Mohammad on the velocity lens: "Central vein 5.7 ... Hepatic lymph 720, need units on the numbers").
// Root cause: both views print the model's own pressures (mmHg) and lymph (mL/day) whatever lens colours the vessels, and left the pressures bare because "the legend says it once", which is true only
// where the lens's key names mmHg. Under velocity (cm/s) or flow (L/min) nothing said mmHg, and the bare number read as the key's unit. The rule (labels/unit-rule.ts pressureSays, lymphSays):
// a reading is bare only where the key in force names its own unit, in free play (the lens itself) and on a slide (its key), in the lobule and in the sinusoid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LENS_IDS } from '../src/scene/lenses/model.ts';
import { KEY_UNIT, keyStates, lymphSays, pressureSays, unitSays } from '../src/scene/labels/unit-rule.ts';
import { MICRO_UNIT, microLensOf } from '../src/scene/lobule/lens-reading.ts';
import { readingText, readingSig } from '../src/scene/lobule/captions.ts';
import { readings } from '../src/scene/sinusoid/captions.ts';
import { LYMPH_UNIT } from '../src/ui/charts/fluid/lymph-day.generated.js';

const M = { P1: 14.3, P2: 14.6, P3: 5.7, P4: 4.9, oxy: [0.8, 0.7, 0.55] as [number, number, number], Qs: { pre: 15, sin: 15, post: 18 }, Q0: { pre: 15, sin: 15, post: 18 }, lymph: 0.5, lyProt: 0.88 };
const LENSES: (string | null)[] = [...LENS_IDS, 'neutral', 'since', null];
const hasUnit = (t: string, u: string) => t.endsWith(` ${u}`) || t.endsWith(`~${u}`) || ((u === '% O₂' || u === '% of normal') && t.endsWith(u));

for (const presenting of [false, true]) {
  test(`${presenting ? 'on a slide' : 'in free play'}: every lens, every lobule and sinusoid reading says its unit unless the key in force already says it`, () => {
    for (const lens of LENSES) {
      const env = { presenting, key: lens, lens };
      // (each reading is of the quantity the lens names, lobule/lens-reading.ts; it says that quantity's unit unless the key in force says it: 4 Dec, M4/M5)
      const ml = microLensOf(lens), u = MICRO_UNIT[ml];
      const p = unitSays(env, u), l = lymphSays(env, LYMPH_UNIT);
      assert.equal(p, !keyStates(lens, u), `${lens}: a reading is bare only under a key that counts in ${u}`);
      assert.equal(l, true, `${lens}: no key counts in ${LYMPH_UNIT}, so lymph always says it`);
      for (const r of ['P1', 'P2', 'P3'] as const) {
        const t = readingText(r, M, false, l, p, ml, null);
        assert.equal(hasUnit(t, u), p, `${lens} lobule ${r}: "${t}"`);
        if (!p) assert.ok(keyStates(lens, u), `${lens} ${r}: bare, so the key says ${u}`);
      }
      assert.ok(hasUnit(readingText('lymph', M, false, l, p), LYMPH_UNIT), `${lens} lobule lymph`);
      const s = readings(M, 0.5, p, ml, null);
      for (const k of ['inValue', 'outValue', 'sin'] as const) assert.equal(hasUnit(s[k], u), p, `${lens} sinusoid ${k}: "${s[k]}"`);
      assert.ok(s.lymph.includes(LYMPH_UNIT) && s.lymphTall.includes(LYMPH_UNIT), `${lens} sinusoid lymph`);
    }
  });
}

test('the velocity, flow and unit-less lenses give a pressure its own mmHg (the screenshot: 5.7, 14.6, 14.3 under the velocity key beside 720 lymph)', () => {
  for (const lens of ['direction', 'origin', 'firstpass']) {
    assert.equal(pressureSays({ presenting: false, key: null, lens }), true, lens);
    assert.equal(readingText('P3', M, false, true, true), '5.7 mmHg');
  }
  assert.equal(readingText('lymph', { ...M, lymph: 0.5 }, false, true, true), `720 ${LYMPH_UNIT}`);
  // and under a key in mmHg the legend still says it once
  for (const lens of Object.keys(KEY_UNIT).filter((k) => KEY_UNIT[k] === 'mmHg')) assert.equal(pressureSays({ presenting: false, key: null, lens }), false, lens);
  assert.notEqual(readingSig(M, true, true), readingSig(M, true, false), 'the layout is solved again when a unit comes or goes with the lens');
});

test('both caption layers decide a pressure\'s unit through the one rule, never from "on a slide" alone', () => {
  for (const f of ['src/scene/lobule/LobuleCaptions.tsx', 'src/scene/sinusoid/SinusoidCaptions.tsx']) {
    const src = readFileSync(f, 'utf8');
    assert.match(src, /unitSays\(/, f);
    assert.doesNotMatch(src, /onSlide\(\) && !keyStates/, f);
  }
});
