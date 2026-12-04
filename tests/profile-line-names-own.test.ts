// A line's name on the gut-to-heart chart stands on its own line (capture 94f3447 item 13, Carvedilol 13 on the Mac: "Before TIPS" stood at the foot of the plot, under the slide's own line where the
// before line had joined it, while the dotted before-TIPS line ran across the top; the iPhone had it right). The cause: a place just over a line put the word's descender within the pad of
// that very line, so
// every place over a line was refused and the name fell to the crowded fallback (profile/layout.generated.js placeLineNames, all three passes take their places from `bases`). The same walk found
// names that stood clear but nearer the other line where two lines run close (Prehepatic 6 "Before", Ten years "Year 8"): every pass now first takes only places plainly its own line's (`mine`).
// Every profile slide of every talk that draws the healthy or an earlier line, at the iPhone's and the Mac's chart widths and heights: each name stands at least MARGIN px nearer its own drawn
// line than any other, over or under the stretch of it the word spans (21 before, 0 after).
// (Where two lines run together over the word, it names both: a tie is its own line.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allCopiedDecks } from '../src/ui/charts/baked/make.ts';
import { bakedById, bakedHealthy, trustBaked } from '../src/ui/charts/baked/store.ts';
import { profileInputs, beforeOf } from '../src/ui/charts/profile/data.ts';
import { planProfile, spansFor, yOf, type Prof } from '../src/ui/charts/profile/model.ts';
import { curveRuns } from '../src/ui/charts/profile/layout.generated.js';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
// (the chart's width and height as the cards give it: the iPhone's stacked card at its own height, the Mac's column card at the heights its room leaves)
/** How much nearer its own line a name stands than any other (px), unless the two run together over it. */
const MARGIN = 4;
const SIZES = [[398, 0, 13], [362, 0, 12], [428, 230, 13], [428, 250, 14], [428, 270, 15]] as const;

const decks = await allCopiedDecks();
const cases: { id: string; inp: NonNullable<ReturnType<typeof profileInputs>>; spans: ReturnType<typeof spansFor>; name: string }[] = [];
for (const d of decks) {
  if (!trustBaked(d)) continue;
  const b = bakedById(d.id)!, slides = d.slides as Any[];
  const fpOf = (id: string) => b.states[slides.findIndex((s) => s.id === id)]?.fp ?? null;
  slides.forEach((s, i) => {
    const t = s.tool;
    if (t?.kind !== 'profile' || !b.states[i]) return;
    const fp = b.states[i]!.fp as Any, before = beforeOf(t.from, { slides, index: i, fp, fpOf: fpOf as Any });
    const inp = profileInputs(fp, bakedHealthy() as Any, before as Any);
    if (!inp || (!inp.hl && !inp.bf)) return;
    cases.push({ id: `${d.id}/${s.id}`, inp, spans: spansFor(t.spans, fp, s.cath === 'blocked'), name: typeof t.fromLabel === 'string' ? t.fromLabel : 'Before' });
  });
}

/** The line as drawn (its monotone curve, layout.generated.js curveRuns), the nearest of it to the word's box over the word's span: 0 when the line runs through the box. */
function gapTo(p: Prof, G: Any, top: number, x0: number, x1: number, y0: number, y1: number): number {
  const run = curveRuns([p.v.map((v, i) => [G.x(i), yOf(G, top, v)])])[0] as [number, number][];
  let best = Infinity;
  for (const [x, y] of run) if (x >= x0 && x <= x1) best = Math.min(best, y >= y0 && y <= y1 ? 0 : Math.min(Math.abs(y - y0), Math.abs(y - y1)));
  return best;
}

test('the talks have profile charts that name a healthy or an earlier line (the walk below is not empty)', () => {
  assert.ok(cases.length >= 20, `${cases.length} profile slides`);
  assert.ok(cases.some((c) => c.id === 'carvedilol/tips'), 'Carvedilol 13 is walked');
});

test('every line name on a profile chart stands nearer its own line than any other, at the iPhone\'s and the Mac\'s sizes', () => {
  const bad: string[] = [];
  let n = 0;
  for (const { id, inp, spans, name } of cases) for (const [w, h, f] of SIZES) {
    const p = planProfile(w, h, f, inp.goal, inp.hl, inp.bf, spans, name), cap = 0.72 * f;
    for (const nm of p.names) {
      n++;
      const own = nm.c === 'hl' ? inp.hl! : inp.bf!, others = [inp.goal as Prof, ...(nm.c === 'hl' ? (inp.bf ? [inp.bf] : []) : (inp.hl ? [inp.hl] : []))];
      const x0 = nm.x - nm.w / 2, x1 = nm.x + nm.w / 2, y0 = nm.y - cap, y1 = nm.y + 0.2 * f;
      const g = gapTo(own, p.G, inp.goal.top, x0, x1, y0, y1), o = Math.min(...others.map((q) => gapTo(q, p.G, inp.goal.top, x0, x1, y0, y1)));
      if (Math.abs(g - o) > 0.25 && g + MARGIN > o) bad.push(`${id} ${w}x${h}: "${nm.t}" ${g.toFixed(1)} px from its line, ${o.toFixed(1)} px from another`);
    }
  }
  console.log(`${n} line names judged; ${bad.length} nearer another line`);
  assert.deepEqual(bad, []);
});
