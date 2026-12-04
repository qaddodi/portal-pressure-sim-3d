// Mohammad's pick, 4 Dec 2026 (capture 94f3447, Gastric varices 4): during an active bleed the HVPG reads "CSPH", never "CSPH · bleed risk". One word rule (trace-shared.ts hvpgWordOf),
// read by the Chart's header and every slide's beat card (heroOf, beatHero), so every place that names the HVPG's band follows it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hvpgWordOf, BLEED_BAND } from '../src/ui/charts/trace-shared.ts';
import { heroOf } from '../src/ui/bigtime/hero.ts';
import { beatHero } from '../src/ui/tests/slide/beat-hero.ts';

test('an HVPG at the bleed line says "bleed risk" only while the patient is not bleeding', () => {
  assert.equal(hvpgWordOf(13.2), BLEED_BAND);
  assert.ok(!/bleed/i.test(hvpgWordOf(13.2, true)), hvpgWordOf(13.2, true));
  assert.equal(hvpgWordOf(13.2, true), hvpgWordOf(11));
  assert.equal(heroOf(13.2, null, null, null, null, true).word, hvpgWordOf(11));
  assert.equal(beatHero(13.2, null, null, null, true).hero.word, hvpgWordOf(11));
  assert.equal(beatHero(13.2, null, null, null, false).hero.word, BLEED_BAND);
});
