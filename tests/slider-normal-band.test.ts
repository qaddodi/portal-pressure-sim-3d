// A slider that sets the body shows its normal range (owner's pick 5, UI critique 5 Dec 2026: "Yes, band, no fill"). One table, the Advanced controls' `normal`, read by every
// slider that sets that model setting (Settings > Advanced, a slide's What if, the organ and vessel cards) through controls/normal-band.ts; a setting with no normal draws no band.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalOf, bandStyle, OWN_NORMAL } from '../src/ui/controls/normal-band.ts';
import { ADV_CONTROLS, type AdvSlider } from '../src/ui/settings/advanced.generated.ts';

test('every Advanced slider with a normal range gives it through normalOf, by its setting\'s path; one with none gives null', () => {
  for (const c of Object.values(ADV_CONTROLS)) {
    if (c.type !== 'slider') continue;
    const s = c as AdvSlider;
    assert.deepEqual(normalOf(s.path.join('.')), s.normal ?? null, s.id);
  }
  assert.deepEqual(normalOf('splanchnicTone'), [0.85, 1.15]);
  assert.equal(normalOf('cirrhosis'), null);
  assert.equal(normalOf(null), null);
});

test('a setting outside the Advanced controls gives the owner\'s own normal: Contractility 0.85 to 1.15, around its normal of 1', () => {
  assert.deepEqual(normalOf('contractility'), [0.85, 1.15]);
  for (const [k, n] of Object.entries(OWN_NORMAL)) {
    assert.ok(n[0] < n[1], k);
    assert.ok(!Object.values(ADV_CONTROLS).some((c) => c.type === 'slider' && (c as AdvSlider).path.join('.') === k), `${k} is in the Advanced table: keep one source`);
  }
});

test('the band sits on the thumb\'s own scale, clipped to the track; none when the range misses the track or there is no range', () => {
  const b = bandStyle(0.4, 2.5, [0.85, 1.15])!;
  assert.equal(b.left, `calc(var(--tw) / 2 + (100% - var(--tw)) * ${(0.85 - 0.4) / 2.1})`);
  assert.equal(b.width, `calc((100% - var(--tw)) * ${(1.15 - 0.85) / 2.1})`);
  // a What if whose track starts inside the range draws from the track's start
  assert.equal(bandStyle(1, 2, [0.85, 1.15])!.left, 'calc(var(--tw) / 2 + (100% - var(--tw)) * 0)');
  assert.equal(bandStyle(2, 3, [0.85, 1.15]), null);
  assert.equal(bandStyle(0, 1, null), null);
  assert.equal(bandStyle(1, 1, [0, 2]), null);
});
