// The right atrium follows the patient, not the way the course is played (review of capture 0bc14020, clinical 1: the RA drifted to 10 to 19 mmHg in the five courses
// whose daily look ran the beat, and a TIPS seemed to lower the gradient by raising it). The root was the engine: every pause of the beat leaked blood into the veins
// (hales-engine 8608956, lvRelease; its test/beat-pause.mjs pins the blood). The rule here is general, on the baked records the page opens: no course's right atrial
// pressure climbs more than 4 mmHg above the patient it started with, or 6 in the 14 days after a TIPS (owner, 22 Dec 2026, docs/decisions.md), whatever its preset.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/ui/histories/courses.ts';
import type { Baked } from '../src/ui/histories/types.ts';
import { budgets } from './budgets.ts';

const { RA_RISE_MAX, RA_RISE_AFTER_TIPS_MAX, AFTER_TIPS_DAYS } = budgets(import.meta.url);
const played = await Promise.all(COURSES.map(async (c) => ({ c, b: (await import(`../src/ui/histories/baked/${c.id}.generated.ts`)).baked as Baked })));

test('no course drifts its right atrial pressure: at most 4 mmHg over Day 0 on every day, and 6 in the 14 days after a TIPS', () => {
  for (const { c, b } of played) {
    const ra0 = b.days[0]!.v.RA!, tips = c.steps.filter((s) => (s.set?.tips as { on?: boolean } | undefined)?.on).map((s) => s.day);
    for (const d of b.days) {
      const after = tips.find((t) => d.day >= t && d.day <= t + AFTER_TIPS_DAYS!), max = after === undefined ? RA_RISE_MAX! : RA_RISE_AFTER_TIPS_MAX!;
      assert.ok(d.v.RA! - ra0 <= max, `${c.id}: RA ${ra0} on Day 0, ${d.v.RA} on Day ${d.day}${after === undefined ? '' : `, ${d.day - after} days after its TIPS`} (at most ${max} over Day 0)`);
    }
  }
});

test('the rise a TIPS is allowed is a TIPS\'s: a course with none is held to the every-day limit on all its days, and one with a TIPS on every day outside the 14', () => {
  const withTips = played.filter(({ c }) => c.steps.some((s) => (s.set?.tips as { on?: boolean } | undefined)?.on));
  assert.ok(withTips.length >= 1 && withTips.length < played.length, 'some courses have a TIPS and some do not');
  assert.ok(RA_RISE_AFTER_TIPS_MAX! > RA_RISE_MAX! && AFTER_TIPS_DAYS! <= 14);
  for (const { c, b } of withTips) assert.ok(b.days.some((d) => d.day > Math.max(...c.steps.map((s) => s.day)) + AFTER_TIPS_DAYS!), `${c.id} runs on past the 14 days, so its return is judged`);
});

test('the courses are played one way: no course holds its daily look still (the beat and the breath run, as on the page)', () => {
  for (const c of COURSES) assert.equal('still' in c, false, `${c.id} sets still`);
});
