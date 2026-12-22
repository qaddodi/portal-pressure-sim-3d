// A day chart's end values stand clear of the other line (capture 94f3447 item 14, Tipping 3: "2.5 L" was struck through by the HVPG line). On paper a value with no clear row at its head
// slides into the plot under a leader (flowtime/frame.ts slideClear); on screen the readings stand right of the lines (flowtime/ends.ts). Every day chart of every talk.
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

// (end values at the heads are the printed notes' layout since 22 Dec, judged at the column card's width: the notes never print at a phone's)
test('no day chart\'s end value is crossed by the other line on paper', () => {
  const bad: string[] = [];
  let n = 0;
  for (const { id, ser, keys } of cases) {
    const c = { ...ctxOf('dark', 440, 'desktop'), paper: true }, f = c.type.sm;
    const { frame } = flowTimeFrame({ ser, clock: 'days', keys, cap: 0 } as Any, ser.ax.end, c);
    const lines = frame.shapes.filter((x) => x.k === 'path').slice(0, 2).map((x) => (x as Any).pts as number[]);
    const heads = frame.shapes.filter((x): x is TextShape => x.k === 'text' && x.weight === 600 && Math.abs(x.size - 1.1 * f) < 1e-9);
    heads.forEach((t, k) => {
      n++;
      const wd = cw(t.s, t.size, true), x0 = t.anchor === 'end' ? t.x - wd : t.x;
      if (lines.some((p, j) => j !== k && pathHitsBox(p, [x0, x0 + wd, t.y - 0.85 * f, t.y + 0.25 * f], 0))) bad.push(`${id}: "${t.s}"`);
    });
  }
  assert.ok(n >= 50, `${n}`);
  assert.deepEqual(bad, []);
});

// On screen (docs/decisions.md, 22 Dec 2026) the two readings and their names stand right of the plot, where no line runs.
test('every day chart\'s end readings stand right of the lines, inside the frame and clear of each other, at the iPhone\'s and the Mac\'s widths', () => {
  const bad: string[] = [];
  for (const { id, ser, keys } of cases) for (const [w, dev, cap] of SIZES) {
    const c = ctxOf('dark', w, dev), { frame, G } = flowTimeFrame({ ser, clock: 'days', keys, cap } as Any, ser.ax.end, c);
    const ends = frame.shapes.filter((x): x is TextShape => x.k === 'text' && x.anchor === 'start' && Math.abs(x.x - (G.R + 8)) < 1e-9);
    const rows = ends.map((t) => [t.y - 0.72 * t.size, t.y] as const).sort((a, b) => a[0] - b[0]);
    const inside = ends.every((t) => t.x + cw(t.s, t.size, true) <= w + 0.5 && t.y - 0.78 * t.size >= -0.5 && t.y <= frame.h + 0.5);
    const apart = rows.every(([a], i) => !i || a >= rows[i - 1]![1] - 0.5);
    const lineEnd = Math.max(...frame.shapes.filter((x) => x.k === 'path').flatMap((x) => (x as Any).pts.filter((_: number, i: number) => i % 2 === 0) as number[]));
    if (ends.length < 4 || !inside || !apart || lineEnd > G.R + 0.5) bad.push(`${id} ${w}: ${ends.map((t) => t.s).join(' | ')} (${ends.length}, inside ${inside}, apart ${apart})`);
  }
  assert.deepEqual(bad, []);
});
