// Capture review 94f3447 S5 (his pick, 4 Dec 2026: Albumin 4 on the iPhone, "give the chart its room"): the phone's one chart height (144 px) left a five-tick axis 18 px
// between ticks and a six-tick one 15, so "0.3 L" touched the curve. The root: the height did not know how many ticks it had to hold. Now a phone's height is never under what
// its axis needs (flowtime/model.ts tickRoom, TICK_PITCH_MIN), for every chart of every talk, at the iPhone's card widths (the card's room still wins).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allCopiedDecks } from '../src/ui/charts/baked/make.ts';
import { bakedById, trustBaked } from '../src/ui/charts/baked/store.ts';
import { flowTimeSeries, flowGeo, flowTimeFit, TICK_PITCH_MIN, type Trail } from '../src/ui/charts/flowtime/model.ts';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const decks = await allCopiedDecks();
const cases: { id: string; clock: 'meal' | 'days'; keys: string[]; ser: NonNullable<ReturnType<typeof flowTimeSeries>> }[] = [];
for (const d of decks) {
  if (!trustBaked(d)) continue;
  const b = bakedById(d.id)!;
  (d.slides as Any[]).forEach((s, i) => {
    const t = s.tool, trail = b.states[i]?.trail as Trail | undefined;
    if (t?.kind !== 'flowtime' || !trail?.length) return;
    const clock = t.clock ?? 'meal', ser = flowTimeSeries(trail, clock, t.lines, t.given ?? null, t.view ?? null);
    if (ser) cases.push({ id: `${d.id}/${s.id}`, clock, keys: t.lines, ser });
  });
}

test('the talks have flow-time charts, among them Albumin 4', () => {
  assert.ok(cases.length >= 40, `${cases.length} charts`);
  assert.ok(cases.some((c) => c.id === 'albumin/long'));
});

test('on a phone no flow-time chart\'s ticks stand closer than TICK_PITCH_MIN px, in any talk, at the iPhone widths', () => {
  const bad: string[] = [];
  for (const w of [360, 396, 430]) for (const f of [12, 13]) for (const c of cases) {
    const ticks = c.ser.pScale.ticks.length, h = flowTimeFit(w, f, c.keys, 0, 0, 144, ticks), G = flowGeo(c.ser, c.clock, c.keys, 0, w, h, f);
    const pitch = (G.PB[1] - G.PB[0]) / Math.max(1, ticks - 1);
    if (ticks > 1 && pitch < TICK_PITCH_MIN - 0.5) bad.push(`${c.id} ${w}/${f}: ${pitch.toFixed(1)} px`);
  }
  assert.deepEqual(bad, []);
});

test('a phone chart with few ticks keeps the phone\'s 144 px (nothing grows that did not need to), and the card\'s room still wins', () => {
  const keys = ['hvpg', 'asc'];
  assert.equal(flowTimeFit(396, 12, keys, 0, 0, 144, 3), flowTimeFit(396, 12, keys, 0, 0, 144, 0));
  assert.ok(flowTimeFit(396, 12, keys, 0, 0, 144, 6) > 144, 'six ticks take more than 144');
  assert.ok(flowTimeFit(396, 12, keys, 0, 160, 144, 6) <= 160 + 1e-9, 'the card\'s room caps it');
});
