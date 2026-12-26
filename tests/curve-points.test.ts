// A number the words read off the slide's own chart is the chart's (number audit, 15 Dec 2026). The allow-lists of typed numbers (tests/notes-live-numbers.test.ts,
// tests/words-read-model.test.ts) let a 'curve' number stay typed because no token reads a point off a line, and nothing then held it to the line: the Doppler talk said the
// velocity falls under 15 cm/s "only at an HVPG of about 15.5 mmHg" over a chart that crosses at 19, and the gastric-varices talk said the esophageal varix "runs to 8.5 mm"
// over a line that ends at 9.3. Each 'curve' entry says in tests/curve-points.json how it is read off the baked curve, and this test works it out from the chart the slide draws,
// so an engine retune that moves the line fails here until the words move with it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ensureChartsBaked } from './baked-decks.ts';
import { bakedById } from '../src/ui/charts/baked/store.ts';
import { copiedDecks } from './helpers-deck-chain.ts';

ensureChartsBaked();

type Spec = { kind: 'end' | 'at' | 'cross' | 'flat' | 'flat-x' | 'floor' | 'mark'; series?: string; y?: number; x?: number | string; upto?: number; near?: number; about?: boolean; why?: string };
const read = (f: string): Record<string, unknown> => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const points = read('./curve-points.json') as Record<string, Spec | string>;
const curveEntries = [read('./notes-numbers-allowed.json'), read('./words-numbers-allowed.json')].flatMap((m) => Object.entries(m).filter(([, w]) => w === 'curve').map(([e]) => e));
const decks = await copiedDecks();

/** The slide's chart as drawn: its x values and each series by its own name (a line's reading, a dashed line's label). */
function chartOf(deck: string, slide: string): { xs: number[]; series: Map<string, number[]> } | null {
  const b = bakedById(deck);
  if (!b) return null;
  for (const [k, v] of Object.entries(b.curves)) {
    const [id, spec] = JSON.parse(k) as [string, { lines: string[]; against?: { label: string; of?: string } | { label: string; of?: string }[] }];
    if (id !== `${deck}/${slide}`) continue;
    const s = (v as { s: { xs: number[]; ys: number[][] } }).s;
    const names = [...spec.lines, ...([] as { label: string }[]).concat(spec.against ?? []).map((a) => a.label)];
    return { xs: s.xs, series: new Map(s.ys.map((ys, i) => [names[i]!, ys])) };
  }
  return null;
}
/** The series at x, along the line drawn between its points. */
function at(xs: number[], ys: number[], x: number): number | null {
  for (let i = 1; i < xs.length; i++) if ((xs[i - 1]! - x) * (xs[i]! - x) <= 0) return ys[i - 1]! + ((ys[i]! - ys[i - 1]!) * (x - xs[i - 1]!)) / (xs[i]! - xs[i - 1]! || 1);
  return null;
}
/** The x where the series first crosses y. */
function cross(xs: number[], ys: number[], y: number): number | null {
  for (let i = 1; i < xs.length; i++) if ((ys[i - 1]! - y) * (ys[i]! - y) <= 0 && ys[i] !== ys[i - 1]) return xs[i - 1]! + ((xs[i]! - xs[i - 1]!) * (y - ys[i - 1]!)) / (ys[i]! - ys[i - 1]!);
  return null;
}
/** Where a line stops being flat: the last x of its unbroken run within 5% of where it starts, a start that is itself within 5% of `near`
 *  (a later point that comes back into the band is not the flat part; engine ee31496 raised the Doppler talk's velocity 0.2 cm/s and a band round the typed 26 reached 13.5). */
function flatEnd(xs: number[], ys: number[], near: number): number | null {
  const y0 = ys[0]!, out = ys.findIndex((y) => Math.abs(y - y0) > 0.05 * y0);
  return Math.abs(y0 - near) > 0.05 * near ? null : xs[(out < 0 ? xs.length : out) - 1]!;
}
/** Whether the typed number says the chart's value: rounded to the typed precision, or within 10% when the words say "about". */
function says(typed: string, value: number, about: boolean): boolean {
  const n = Number(typed), dp = typed.split('.')[1]?.length ?? 0;
  return about ? Math.abs(value - n) <= Math.max(0.1 * Math.abs(n), 0.5 * 10 ** -dp) : Math.abs(value - n) <= 0.5 * 10 ** -dp + 1e-9;
}

/** What the chart gives for one entry, or why it cannot be judged. */
export function chartValue(entry: string, spec: Spec): { value: number } | { skip: string } | { error: string } {
  if (spec.kind === 'mark') return spec.why ? { skip: spec.why } : { error: 'a mark says why it is not a point of the line' };
  const [ds] = entry.split(' | '), [deck, slide] = ds!.split('/') as [string, string];
  const c = chartOf(deck, slide);
  if (!c) return { error: 'the slide draws no baked chart' };
  const ys = c.series.get(spec.series ?? '');
  if (!ys) return { error: `the chart has no series ${spec.series} (it has ${[...c.series.keys()].join(', ')})` };
  let x = spec.x;
  if (typeof x === 'string') {
    const [k, sid] = x.split('@') as [string, string];
    const d = decks.find((q) => q.id === deck)!, i = d.slides.findIndex((s) => s.id === sid);
    x = (bakedById(deck)?.states[i]?.fp[k] ?? NaN) as number;
  }
  const v = spec.kind === 'end' ? ys.at(-1)! : spec.kind === 'floor' ? Math.min(...ys) : spec.kind === 'at' ? at(c.xs, ys, x as number)
    : spec.kind === 'cross' ? cross(c.xs, ys, spec.y!) : spec.kind === 'flat' ? (ys.filter((_, i) => c.xs[i]! <= spec.upto!).reduce((a, b) => a + b, 0) / ys.filter((_, i) => c.xs[i]! <= spec.upto!).length)
      : spec.kind === 'flat-x' ? flatEnd(c.xs, ys, spec.near!) : null;
  return v == null || !Number.isFinite(v) ? { error: `the chart never gives a value for ${spec.kind}` } : { value: v };
}

test('every number read off a chart says how it is read, and says what the chart draws', () => {
  const bad: string[] = [];
  let judged = 0;
  for (const e of curveEntries) {
    const spec = points[e];
    if (!spec || typeof spec === 'string') { bad.push(`${e}: not in tests/curve-points.json (say how it is read off the chart)`); continue; }
    const r = chartValue(e, spec);
    if ('error' in r) { bad.push(`${e}: ${r.error}`); continue; }
    if ('skip' in r) continue;
    judged++;
    const typed = e.split(' | ').at(-1)!.split(' ')[0]!.replace(/^[^\d−-]+/, '');
    if (!says(typed, r.value, !!spec.about)) bad.push(`${e}: the chart gives ${r.value.toFixed(2)} (${spec.kind}${spec.about ? ', about' : ''})`);
  }
  assert.ok(judged > 4, `${judged} numbers held to their chart`);
  assert.deepEqual(bad, [], 'a number the words read off the chart is not the chart\'s: write the chart\'s number (or move the entry off "curve" with its reason)');
  assert.deepEqual(Object.keys(points).filter((k) => !k.startsWith('_') && !curveEntries.includes(k)), [], 'these entries are no longer a curve number: take them off tests/curve-points.json');
});

test('the reading rules work out a crossing, a point and an end', () => {
  assert.equal(cross([0, 10], [20, 10], 15), 5);
  assert.equal(at([0, 10], [0, 10], 2.5), 2.5);
  assert.equal(flatEnd([4, 10, 11, 13.5, 15], [26.4, 26.4, 24.5, 24.7, 22], 26), 10, 'a bump back into the band is not the flat part');
  assert.ok(says('15.5', 15.52, false) && !says('15.5', 19.1, true) && says('20', 21.2, true) && !says('8.5', 9.29, false));
});

// A change the words give in percent, or a model value a note types for the patient it describes, is read from the baked chart or the baked state (22 Dec 2026: the bleed talk's
// "14% ... 6%" read 15% and 4% off its own chart, and the lymph note's "3.6" read 3.7 on its patient).
test('a typed percent change or note value is what the baked chart or state gives', () => {
  const slideOf = (deck: string, id: string) => decks.find((d) => d.id === deck)!.slides.find((s) => s.id === id) as unknown as { line: string; notes: string };
  const bleed = chartOf('variceal-bleed', 'relation')!;
  const pct = (name: string, from: number, to: number): number => Math.round((100 * (bleed.series.get(name)![to]! - bleed.series.get(name)![from]!)) / bleed.series.get(name)![from]!);
  // (the ring is the fourth point, the patient before the bleed; the last point is three units more)
  assert.match(slideOf('variceal-bleed', 'relation').line, new RegExp(`raise the portal pressure ${pct('pv', 3, 6)}% but the blood pressure only ${pct('map', 3, 6)}%`), 'the bleed talk says what three units do on its own chart');
  // (the Two inflows note: the chart's last point, with the buffer and with it switched off, and the fall from 100 each makes)
  const clot = chartOf('two-inflows', 'relation')!, end = (n: string): number => clot.series.get(n)!.at(-1)!;
  const note = slideOf('two-inflows', 'relation').notes, [wi, wo] = [Math.round(end('liver')), Math.round(end('No buffer'))];
  assert.ok(note.includes(`leaves this patient ${wo}% of normal liver flow instead of ${wi}%: a fall of ${100 - wo} points instead of ${100 - wi}`), 'the Two inflows note gives the chart\'s two ends');
  const lymph = (bakedById('ascites')!.states[decks.find((d) => d.id === 'ascites')!.slides.findIndex((s) => s.id === 'ladder')]!.fp as { hepLymph: number }).hepLymph;
  assert.ok(slideOf('ascites', 'where-sin').notes.includes(`decompensated cirrhotic liver about ${lymph.toFixed(1)};`), `the lymph note gives the decompensated liver's ${lymph.toFixed(2)} mL/min`);
});
