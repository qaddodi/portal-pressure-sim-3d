// The scope's top fades as the esophagus does (owner, 3 Dec 2026: "make it just as high as the esophagus when it fades so they appear together"): one pair of heights (organs/eso-fade.ts),
// the organ's per-vertex fade (esoAttributes) and the shaft's ramp (scope.ts topFadeU) both read it, on every way the scope runs (plain, EUS, glue, retroflexed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the shared heights are the organ art\'s own fade, and the scope reads them on every way', async () => {
  const { ESO_FADE_BASE, esoFadeAt } = await import('../src/scene/figure-frame.ts');
  const art = JSON.parse(readFileSync(new URL('../public/anatomy/organ-art.json', import.meta.url), 'utf8'));
  assert.deepEqual([...ESO_FADE_BASE], art.eso.fade);
  assert.equal(esoFadeAt(ESO_FADE_BASE[0]), 1); assert.equal(esoFadeAt(ESO_FADE_BASE[1]), 0); assert.equal(esoFadeAt(-300), 0); assert.equal(esoFadeAt(300), 1);
  assert.ok(Math.abs(esoFadeAt(0) - 0.5) < 1e-9);
  const { scopeWay, glueScopeWay, retroScopeWay, topFadeU } = await import('../src/scene/devices/probes/scope.ts');
  for (const way of [scopeWay(), glueScopeWay(), retroScopeWay()]) {
    const [a, b] = topFadeU(way);
    // the way crosses the esophagus's gone height at a and its whole height at b, a above b, both inside the way, and the way starts above the esophagus's top (the lead-in is what the fade hides)
    assert.ok(a > 0 && b > a && b < way.total);
    const yAt = (d: number) => way.at(way, d).p[1];
    assert.ok(Math.abs(yAt(a) - ESO_FADE_BASE[1]) < 1.5 && Math.abs(yAt(b) - ESO_FADE_BASE[0]) < 1.5, `${yAt(a)} ${yAt(b)}`);
    assert.ok(way.pts[0]![1] < ESO_FADE_BASE[1], 'the lead-in begins above where the esophagus is gone');
    // the shaft's share shown at any length equals the esophagus's at the same height
    for (let d = a - 20; d <= b + 20; d += 7) {
      const k = Math.min(1, Math.max(0, (d - a) / (b - a)));
      assert.ok(Math.abs(k - esoFadeAt(yAt(d))) < 0.05, `d ${d}: ${k} vs ${esoFadeAt(yAt(d))}`);
    }
  }
});

test('the frame still stops where a tenth of the esophagus is left', async () => {
  const { ESO_SEEN_Y } = await import('../src/scene/anatomy/placed-bounds.ts');
  const { y3 } = await import('../src/scene/figure-frame.ts');
  assert.ok(Math.abs(ESO_SEEN_Y - y3(-32)) < 1e-12);
});
