// A day chart's end values stand clear of the other line (capture 94f3447 item 14, Tipping 3 on the iPhone: "2.5 L" at the ascites line's end was struck through by the HVPG line; every row
// at the head
// crossed one line or the other, and the value stayed where it stood). Now a value with no clear row at its head slides along a row into the plot and its leader says whose it is (flowtime/frame.ts
// slideClear). Every day chart of every talk, at the iPhone's and the Mac's card widths: no head value is crossed by the other line (its own line may run under it only where nothing else is
// clear: the
// halo breaks it, as the first values do). Before: 15 values on 8 slides (Budd-Chiari, Carvedilol, Cause treated, Outflow, Prehepatic, Recompensation, Tipping).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allCopiedDecks } from '../src/ui/charts/baked/make.ts';
import { bakedById, trustBaked } from '../src/ui/charts/baked/store.ts';
import { flowTimeSeries, cw, type Trail } from '../src/ui/charts/flowtime/model.ts';
import { flowTimeFrame, pathHitsBox } from '../src/ui/charts/flowtime/frame.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf } from './charts-helpers.ts';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

type Any = any;
// (the chart's width on the iPhone 18 Pro Max and Pro, at the phone's one height for it, and on the Mac's column card)
const SIZES = [[396, 'phone-portrait', 144], [360, 'phone-portrait', 144], [440, 'desktop', 0]] as const;

const decks = await allCopiedDecks();
const cases: { id: string; ser: NonNullable<ReturnType<typeof flowTimeSeries>>; keys: string[] }[] = [];
for (const d of decks) {
  if (!trustBaked(d)) continue;
  const b = bakedById(d.id)!;
  (d.slides as Any[]).forEach((s, i) => {
    const t = s.tool, trail = b.states[i]?.trail as Trail | undefined;
    if (t?.kind !== 'flowtime' || t.clock !== 'days' || !trail?.length) return;
    const ser = flowTimeSeries(trail, 'days', t.lines, t.given ?? null, t.view ?? null);
    if (ser) cases.push({ id: `${d.id}/${s.id}`, ser, keys: t.lines });
  });
}

test('the talks have day charts (the walk below is not empty)', () => {
  assert.ok(cases.length >= 30, `${cases.length} day charts`);
  assert.ok(cases.some((c) => c.id === 'tipping/injury'), 'Tipping 3 is walked');
});

// (end values at the heads are the printed notes' layout since 22 Dec; on screen they stand right of the plot, tests/charts-flowtime.test.ts)
test('no day chart\'s end value is crossed by the other line, at the iPhone\'s and the Mac\'s widths', () => {
  const bad: string[] = [];
  let n = 0;
  for (const { id, ser, keys } of cases) for (const [w, dev, cap] of SIZES) {
    const c = { ...ctxOf('dark', w, dev), paper: true }, f = c.type.sm;
    const { frame } = flowTimeFrame({ ser, clock: 'days', keys, cap } as Any, ser.ax.end, c);
    const lines = frame.shapes.filter((x) => x.k === 'path').slice(0, 2).map((x) => (x as Any).pts as number[]);
    const heads = frame.shapes.filter((x): x is TextShape => x.k === 'text' && x.weight === 600 && Math.abs(x.size - 1.1 * f) < 1e-9);
    heads.forEach((t, k) => {
      n++;
      const wd = cw(t.s, t.size, true), x0 = t.anchor === 'end' ? t.x - wd : t.x;
      if (lines.some((p, j) => j !== k && pathHitsBox(p, [x0, x0 + wd, t.y - 0.85 * f, t.y + 0.25 * f], 0))) bad.push(`${id} ${w}: "${t.s}"`);
    });
  }
  console.log(`${n} end values judged; ${bad.length} crossed by the other line`);
  assert.ok(n >= 150, `${n}`);
  assert.deepEqual(bad, []);
});
