// Compare and Why?: the table's rows and change column, the pin's state, the waterfall's rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diffRows, describe, ROWS, GROUPS } from '../src/ui/compare/model.ts';
import { compareRows } from '../src/ui/tests/kit/idle-keys.js';
import { useCompare, type Pin } from '../src/ui/compare/store.ts';
import { liveBalance } from '../src/ui/compare/balance-hold.ts';
import { patientStarted } from '../src/engine/store.ts';
import { waterfall, shortLabel, type Explanation } from '../src/ui/why/model.ts';

const M = (o: Record<string, number> = {}) => ({ hvpg: 11.6, pv: 17.7, ppg: 13.5, pvFlow: 1.16, liverPerfPct: 70, shuntFraction: 0.1, varix: { ratioMean: 0.5 }, ascites: { ratePerDay: 1200 }, ra: 3.7, map: 85, co: 5, ...o });

test('the Compare table has its rows in four groups', () => {
  assert.equal(ROWS.length, 11);
  assert.equal(GROUPS.reduce((n, g) => n + g[1], 0), ROWS.length);
  assert.deepEqual(GROUPS.map((g) => g[0]), ['Pressure', 'Flow', 'Consequences', 'Systemic']);
});

test('the change column: same, up and down, with a true minus and its marks', () => {
  const rows = diffRows(M(), M({ hvpg: 8.1, pv: 17.7, co: 5.4 }), false);
  const by = (l: string) => rows.find((r) => r.label === l)!;
  assert.deepEqual([by('HVPG').a, by('HVPG').b, by('HVPG').text, by('HVPG').tri, by('HVPG').cls], ['11.6', '8.1', '−3.5', '▼', 'd down']);
  assert.deepEqual([by('Portal pressure').text, by('Portal pressure').tri, by('Portal pressure').cls], ['—', '', 'd same']);
  assert.deepEqual([by('Cardiac output').text, by('Cardiac output').tri, by('Cardiac output').cls], ['+0.4', '▲', 'd up']);
  assert.equal(by('Varix wall stress (model)').a, '50');
  assert.equal(by('Ascites formation').a, '1,200');   // (a daily volume takes its thousands comma)
});

test('describe: the first four labels, then how many more', () => {
  assert.equal(describe([]), 'No changes from the scenario');
  assert.equal(describe(['A', 'B']), 'A · B');
  assert.equal(describe(['A', 'B', 'C', 'D', 'E', 'F']), 'A · B · C · D · +2 more');
});

test('pinning sets Now, choosing a view needs a pin, stopping clears both', () => {
  const s = useCompare.getState();
  s.setView('A'); assert.equal(useCompare.getState().view, 'B', 'no pin, no view');
  const pin = { P: [1], metrics: {}, params: {}, frame: {}, label: 'csph', when: 'Day 3', changes: [] } as unknown as Pin;
  s.pin(pin); s.setView('D');
  assert.equal(useCompare.getState().view, 'D');
  s.pin(pin); assert.equal(useCompare.getState().view, 'B', 'a new pin starts on Now');
  s.stop(); assert.equal(useCompare.getState().snap, null); assert.equal(useCompare.getState().view, 'B');
});

test('Why?: bars are scaled to the largest, tiny ones are dropped, the rest is an interaction row so the bars sum to the change', () => {
  const r: Explanation = { label: 'HVPG', sentence: 's', unit: 'mmHg', digits: 1, total: 10, contributions: [{ label: 'Cirrhosis 85%', delta: 8 }, { label: 'TIPS 8 mm', delta: -2 }, { label: 'Tiny', delta: 0.01 }] };
  const rows = waterfall(r);
  assert.deepEqual(rows.map((x) => x.short), ['Cirrhosis', 'TIPS 8 mm'.replace(/\s[\d.]+\smm$/, ''), 'Interaction and other']);
  assert.equal(rows[0]!.value, '+8.0'); assert.equal(rows[1]!.value, '−2.0'); assert.equal(rows[2]!.kind, 'other'); assert.equal(rows[2]!.value, '+4.0');
  assert.equal(rows[0]!.kind, 'up'); assert.equal(rows[1]!.kind, 'down');
  assert.equal(rows[1]!.left, `${50 - (2 / 10) * 50}%`);
  assert.equal(shortLabel('Splanchnic tone ×0.80'), 'Splanchnic tone');
});

test('Why?: no contributions, no rows and no interaction row', () => {
  assert.deepEqual(waterfall({ label: 'x', sentence: '', unit: '', digits: 1, total: 3, contributions: [] }), []);
});

test('an HVPG the engine cannot take is "Not measurable" in either column, with no arrow and no change (11 Dec review: Healthy to Budd-Chiari printed 2.4, 0.4, down 2.0)', () => {
  const bad = M({ hvpg: 0.4 }) as Record<string, unknown>; bad.hvpgValid = false; bad.hvpgReason = 'no-accessible-hepatic-vein';
  const good = M({ hvpg: 2.4 }) as Record<string, unknown>; good.hvpgValid = true;
  const stent = M({ hvpg: 3 }) as Record<string, unknown>; stent.tips = {};
  const hv = (a: Record<string, unknown>, b: Record<string, unknown>) => diffRows(a, b, false).find((r) => r.label === 'HVPG')!;
  const cells = (r: ReturnType<typeof hv>) => [r.a, r.b, r.text, r.tri, r.cls];
  assert.deepEqual(cells(hv(good, bad)), ['2.4', 'Not measurable', '—', '', 'd same']);
  assert.deepEqual(cells(hv(bad, good)), ['Not measurable', '2.4', '—', '', 'd same']);
  assert.deepEqual(cells(hv(bad, bad)), ['Not measurable', 'Not measurable', '—', '', 'd same']);
  assert.deepEqual(cells(hv(good, stent)), ['2.4', '—', '—', '', 'd same']);   // (a stent column keeps its own dash)
  assert.deepEqual(cells(hv(stent, bad)), ['—', 'Not measurable', '—', '', 'd same']);
  // a valid pair, or one with no validity field at all (an older record), still prints its numbers and its change
  assert.deepEqual(cells(hv(good, M({ hvpg: 4.4 }))), ['2.4', '4.4', '+2.0', '▲', 'd up']);
  // the other rows are not touched by an unmeasurable HVPG
  assert.equal(diffRows(good, bad, false).find((r) => r.label === 'Portal pressure')!.text, '—');
});

test('the line under the Tests head counts no HVPG change from a pinned moment that had none: a blocked vein or a stent', () => {
  const fmt = (v: number, d: number) => v.toFixed(d);
  const line = (then: Record<string, unknown>) => compareRows(M(then as never) as never, M({ hvpg: 14 }) as never, true, true, fmt).map((r) => r.join(' '));
  assert.deepEqual(line({}), ['HVPG +2.4 mmHg', 'Liver flow 0 pts', 'Shunting 0 pts']);
  for (const then of [{ hvpgValid: false }, { stentFlow: 0.9 }]) assert.deepEqual(line(then), ['Liver flow 0 pts', 'Shunting 0 pts'], JSON.stringify(then));
});

test('every Why? bar stays on its side of the zero line and inside the plot, however the changes interact (11 Dec review)', () => {
  const pct = (s: string) => parseFloat(s);
  const check = (r: Explanation, tag: string) => {
    for (const row of waterfall(r)) {
      const left = pct(row.left), w = pct(row.width);
      assert.ok(left >= 0 && left + w <= 100 + 1e-9, `${tag}: ${row.full} runs outside the plot (${row.left}, ${row.width})`);
      if (row.value.startsWith('+')) assert.ok(left >= 50 - 1e-9, `${tag}: a raising bar starts left of zero`);
      else assert.ok(left + w <= 50 + 1e-9, `${tag}: a lowering bar crosses zero (${row.left}, ${row.width})`);
    }
  };
  const mk = (total: number, ds: number[], digits = 1): Explanation => ({ label: 'T', sentence: '', unit: 'mmHg', digits, total, contributions: ds.map((delta, i) => ({ label: String(i), delta })) });
  check(mk(1, [1, 1, 1, 1]), 'the review case');
  check(mk(-1, [-1, -1, -1, -1]), 'its mirror');
  check(mk(0.04, [5, -5, 3]), 'near-zero total, cancelling');
  check(mk(10, [8, -2, 0.01]), 'a tiny change beside a large one');
  check(mk(2, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]), 'more than eight changes');
  check(mk(-3, [0.06, -0.06, 0.2], 1), 'near the rounding floor');
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < 300; i++) check(mk(rnd() * 20, Array.from({ length: 1 + Math.floor(Math.abs(rnd()) * 11) }, () => rnd() * 15)), `random ${i}`);
  const row = waterfall(mk(1, [1, 1, 1, 1])).find((x) => x.full === 'Interaction and other')!;
  assert.equal(row.value, '−3.0');   // (the signed text still says what the rest is)
});

test('a new patient starts the Compare table\'s live ascites rate again, not from the last patient\'s average (11 Dec review)', () => {
  let now = 1_000_000;
  for (let i = 0; i < 40; i++) liveBalance(2000, (now += 500));   // (the first patient settles at 2,000 mL a day)
  assert.equal(liveBalance(2000, (now += 500)), 2000);
  assert.notEqual(liveBalance(500, (now += 500)), 500, 'the same patient: the hold smooths a sudden move');
  patientStarted();                                              // (a switch, a history, a talk\'s patient, an undone switch: ui/action/params.ts)
  assert.equal(liveBalance(500, (now += 500)), 500, 'the new patient reads its own rate at once');
  assert.equal(liveBalance(0, (now += 500)), 500);               // (and is held steady from there, as any live reading is)
});
