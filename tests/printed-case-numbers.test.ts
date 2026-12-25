// Every case number the printed notes give is the model's reading for that slide, printed by one rounding rule (design lead's 43-talk read, 15 Dec 2026, NUMBERS; the owner's ruling H1,
// "Words read the model"). Before: a title typed "LSM 12 kPa, platelets 155K" over a case that read 12.4 kPa, a question typed 160K, a check typed "the HVPG off carvedilol is 8 mmHg" where
// the model read 7, a case typed "15 kPa and 138K" beside a figure of 15.3 and 134, an APP of 77 beside "118/68 (85)" and an IAP of 7, a blood pressure "from 84" beside a table's "(85)".
// Held here on what paper prints, with the numbers the build baked:
//   1. a number the words give for the slide's patient is the model's token, never typed: tests/words-read-model.test.ts (now with the talk's closing questions, its summary and aims, and the
//      names it missed: "portosystemic gradient", heart rate, APP, IAP); a token prints the model's reading at its slide by construction;
//   2. a title's number and a case's number from before its time-lapse (listed 'title' and 'start') are this patient's: each is the model's own reading, as paper prints it;
//   4. a remainder after a stated draw-off is the printed start less the printed draw-off (notes-remainder.ts, tokens.ts paperLeft), in every talk;
//   3. the readouts print each reading as the words print it (one rule: ui/text/tokens.ts paperNumber), and a difference the page prints beside its parts is their difference as printed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { readoutsOf } from '../src/ui/deck/notes-readouts.ts';
import { paperAbdomen, paperDayZero } from '../src/ui/deck/notes-remainder.ts';
import { plainText, valueText, paperNumber, PAPER_DIFFERENCE, TENTHS_PAIR, type Fp } from '../src/ui/text/tokens.ts';
import { chartsFile, type BakedDeck } from '../src/ui/charts/baked/store.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';
import { dayZeroFp } from '../src/decks/hp/day-zero.ts';
import { ensureChartsBaked } from './baked-decks.ts';
import { fpsOf } from './notes-repeats.ts';
import { typedReadings, READING_QUANTITY, isThreshold } from './helpers-typed-quantity.ts';
import type { Deck } from '../src/decks/schema.ts';

ensureChartsBaked();

const allowed: Record<string, string> = JSON.parse(readFileSync(new URL('./words-numbers-allowed.json', import.meta.url), 'utf8'));

/** The state each slide's time-lapse starts from, as the build baked it (decks/hp/day-zero.ts: the slide before's state, the slide's own start only where it opens a patient of its own). */
function startFpsOf(d: Deck): (Fp | null)[] {
  const copied = copiedOf(d.id);
  let baked: BakedDeck | null = null;
  try { baked = JSON.parse(readFileSync(new URL(`../public/${chartsFile(d.id)}`, import.meta.url), 'utf8')) as BakedDeck; } catch { /* not baked */ }
  const at = new Map((copied?.slides ?? []).map((s, i) => [s.id, i]));
  return d.slides.map((s) => {
    const i = at.get(s.id) ?? at.get(s.id.replace(/-\d+$/, ''));
    if (i == null || !baked) return null;
    const st = baked.states[i] as { start?: { fp?: Fp } } | undefined;
    return dayZeroFp(st?.start?.fp, baked.states[i - 1]?.fp as Fp | undefined, !!copied?.slides[i]?.preset);
  });
}

/** The number of a printed reading ("12.4 kPa" 12.4, "155K" 155, "118/68 (85) mmHg" 85, the mean): null where it prints none. */
const numberOf = (t: string): number | null => {
  const m = /\((\d+)\)/.exec(t) ?? /[−-]?\d[\d,]*(?:\.\d+)?/.exec(t);
  return m ? Number((m[1] ?? m[0]).replace(/,/g, '').replace('−', '-')) : null;
};
const same = (a: number | null, b: number | null): boolean => a != null && b != null && Math.abs(a - b) < 1e-9;

const talks: { d: Deck; fps: Fp[]; starts: (Fp | null)[] }[] = [];
for (const id of deckOrder()) {
  const d = (await loadBuiltin(id))!, fps = fpsOf(d);
  if (fps.some((f) => Object.keys(f).length)) talks.push({ d, fps, starts: startFpsOf(d) });
}

test('the baked numbers are there to judge against', () => assert.ok(talks.length >= 40, `${talks.length} talks baked`));

test('a title\'s number and a case\'s number from before its time-lapse are the model\'s own reading', () => {
  const bad: string[] = [], seen = new Set<string>();
  for (const { d, fps, starts } of talks) d.slides.forEach((s, i) => {
    for (const [path, text, f] of [['title', s.title ?? '', fps[i]], ['vignette', s.vignette ?? '', starts[i]]] as const) {
      for (const q of typedReadings(text)) {
        const k = `${d.id}/${s.id} | ${path} | ${q.typed}`, why = allowed[k];
        if (why !== 'title' && why !== 'start') continue;
        seen.add(k);
        const model = valueText(q.key, f ?? null, false, 'paper');
        if (!same(numberOf(model), numberOf(q.typed))) bad.push(`${k}: the model reads ${model}`);
      }
    }
  });
  assert.deepEqual(bad, []);
  const listed = Object.entries(allowed).filter(([, w]) => w === 'title' || w === 'start').map(([k]) => k);
  assert.deepEqual(listed.filter((k) => !seen.has(k)), [], 'every title and start entry was judged');
});

test('a readout prints each reading as the words do, and the APP as the printed MAP minus the printed IAP', () => {
  const bad: string[] = [];
  let n = 0;
  for (const { d, fps } of talks) {
    const byId = new Map(d.slides.map((s, i) => [s.id, i]));
    const fpAt = (id: string): Fp | null => { const j = byId.get(id); return j == null ? null : fps[j] ?? null; };
    d.slides.forEach((s, i) => {
      const f = fps[i];
      if (!f || !s.tiles) return;
      for (const r of readoutsOf(s, f as never, (i ? fps[i - 1] ?? null : null) as never, fpAt as never)) {
        // (the wedged and the sinusoidal pressure printed together keep a tenth each, 18 Dec: tokens.ts TENTHS_PAIR)
        const tenths = TENTHS_PAIR.includes(r.key) && TENTHS_PAIR.every((k) => s.tiles!.keys.includes(k));
        const words = valueText(r.key, f, false, 'paper', false, tenths);
        // (a blood pressure: its mean in the readout's note is the words' bracket)
        const said = r.key === 'map' ? Number(/^mean (\d+)/.exec(r.notes.join(' '))?.[1]) : numberOf(r.value);
        if (said == null || !Number.isFinite(said) || numberOf(words) == null) continue;
        n++;
        if (!same(said, numberOf(words))) bad.push(`${d.id}/${s.id}: the readout prints ${r.key} ${r.value} ${r.notes.join(' ')}, the words ${words}`);
        // (where it started, the same way: "from 84" beside a "(85)" was the model's MAP, not the bracket's)
        const from = /^from ([\d.]+)/.exec(r.notes.find((x) => x.startsWith('from ')) ?? '')?.[1];
        const ref = typeof s.tiles.delta === 'string' ? fpAt(s.tiles.delta) : null;
        if (from && ref && r.key in { map: 1, rpp: 1 } && Number(from) !== paperNumber(r.key, ref)) bad.push(`${d.id}/${s.id}: ${r.key} from ${from}, its start prints ${paperNumber(r.key, ref)}`);
      }
      for (const [k, [a, b]] of Object.entries(PAPER_DIFFERENCE)) {
        const v = paperNumber(k, f), pa = paperNumber(a, f), pb = paperNumber(b, f);
        if (v != null && pa != null && pb != null && v !== pa - pb) bad.push(`${d.id}/${s.id}: ${k} ${v} is not ${a} ${pa} minus ${b} ${pb}`);
      }
    });
  }
  assert.ok(n > 100, `${n} readouts judged`);
  assert.deepEqual(bad, []);
});

test('the rule, on a stand-in patient: the APP is the printed MAP minus the printed IAP, a blood pressure starts from its bracket', () => {
  // (Kidney 5 as baked on 15 Dec: 117.95/67.70, the model's MAP 84.45, IAP 7.40, APP 77.05)
  const f = { sbp: 117.95, dbp: 67.7, map: 84.45, iap: 7.4, rpp: 77.05 } as unknown as Fp;
  assert.equal(plainText('At a blood pressure of {map} and an IAP of {iap}, the APP is {rpp}.', f, () => null, 'paper'), 'At a blood pressure of 118/68 (85) mmHg and an IAP of 7 mmHg, the APP is 78 mmHg.');
  assert.equal(valueText('rpp', f, false, 'prose'), '77 mmHg', 'the app keeps the model\'s own APP');
  const s = { id: 's', kicker: 'k', title: 't', line: '', tiles: { deck: 'd', slide: 's', keys: ['map'], key: [], delta: 'a' } } as never;
  const now = { sbp: 94.28, dbp: 64.88, map: 74.68 } as unknown as Fp, before = { sbp: 118.02, dbp: 67.74, map: 84.5 } as unknown as Fp;
  const [r] = readoutsOf(s, now as never, null, () => before as never);
  assert.deepEqual([r!.value, r!.notes], ['94/65', ['mean 75', 'from 85']], 'the variceal bleed\'s "from 84" read the model\'s 84.5, not the "(85)" the table prints');
  assert.ok(READING_QUANTITY && isThreshold('under 12 mmHg', 6, 7));
});

test('a chart rounds a pressure once on paper, from the model\'s number: 9.46 is 9 (never the card\'s 9.5 rounded again), parts that add up to their total', async () => {
  const { paperOnce } = await import('../src/ui/text/tokens.ts');
  assert.equal(paperOnce(9.46, true, '9.5'), '9');
  assert.equal(paperOnce(9.46, false, '9.5'), '9.5', 'the card keeps its tenth');
  const { paperRow, paperChangeText } = await import('../src/ui/charts/ranked/model.ts');
  const r = paperRow({ name: 'Carvedilol', from: 16.5, to: 12.5, d: -4, pct: -24, fromRaw: 16.46, toRaw: 12.54 });
  assert.deepEqual([r.from, r.to, r.d], [16, 13, -3], 'each rounded once, the change their printed difference');
  assert.equal(paperChangeText(r), '−3 mmHg (−19%)');
  const { printedParts } = await import('../src/ui/charts/stent/model.ts');
  const out: number[] = [];
  assert.equal(printedParts([1.6, 1.6, 1.6, 0.2], out, 1), 5);
  assert.deepEqual(out, [2, 2, 1, 0], 'whole parts that add up to the whole total (the largest remainder takes the leftover)');
});

test('a remainder prints as the printed start less the printed amount taken off, in every talk (owner, 15 Dec: albumin "6.4 L, drains 6 L, leaving 0.5 L" is 0.4)', async () => {
  const { paperLeft } = await import('../src/ui/text/tokens.ts');
  const { paperRemainders, actionsOf } = await import('../src/ui/deck/notes-remainder.ts');
  // (the rule on the albumin tap: the model's 6449 mL less its own 5998 left 451, each printed alone 6.4, 6.0, 0.5)
  assert.equal(paperLeft('asc', 6449.254, 6000, 451.26), 400);
  assert.equal(paperLeft('asc', 6212.5, 5100, 1112.4), 1100, 'a remainder that already adds up is the same number');
  assert.equal(paperLeft('asc', 6449.254, 6000, 3000), null, 'a remainder far from the model\'s own is a different thing, left alone');
  assert.equal(paperLeft('asc', 5000, 6000, 0), null, 'a draw-off that is not smaller than the start');
  assert.equal(paperLeft('asc', null, 6000, 451), null);
  const bad: string[] = [];
  let n = 0;
  for (const { d, fps } of talks) {
    const copied = copiedOf(d.id), paper = paperRemainders(d, fps);
    if (!copied) continue;
    copied.slides.forEach((cs, k) => {
      const tap = actionsOf(cs).find((a) => a?.kind === 'paracentesis' && typeof a.mL === 'number');
      const at = d.slides.findIndex((s) => s.id === cs.id), before = d.slides.findIndex((s) => s.id === copied.slides[k - 1]?.id);
      if (!tap || at < 0 || before < 0) return;
      n++;
      const start = numberOf(valueText('asc', paper[before]!, false, 'paper')), left = numberOf(valueText('asc', paper[at]!, false, 'paper'));
      const gone = numberOf(valueText('asc', { asc: (tap.mL as number) }, false, 'paper'));
      // (a slide that opens its own patient, a belly that filled again after the tap: no remainder of this tap)
      if (start == null || left == null || gone == null || gone >= start) return;
      if (Math.abs(start - gone - left) > 1e-9) bad.push(`${d.id}/${cs.id}: starts at ${start} L, takes off ${gone} L, prints ${left} L left`);
    });
  }
  assert.ok(n >= 4, `${n} taps judged`);
  assert.deepEqual(bad, []);
});

test('the albumin talk prints the case\'s own serum albumin on its tap slide too (2.0 g/dL, never a typed 2.7)', () => {
  const t = talks.find((x) => x.d.id === 'albumin')!, at = (id: string) => t.d.slides.findIndex((s) => s.id === id);
  const ind = valueText('salb', t.fps[at('ind')]!, false, 'paper'), tap = valueText('salb', t.fps[at('tap')]!, false, 'paper');
  assert.equal(tap, ind);
  assert.equal(tap, '2.0 g/dL');
  assert.ok(!(copiedOf('albumin')!.slides.find((s) => s.id === 'tap')!.params as { albumin?: number } | null | undefined)?.albumin, 'the tap slide types no albumin of its own');
});

const SAYS = /\b(short of|not by|less than|reaches|meets)\b[^.]*?[≥>](\d+)%/;
test('words that say a fall is short of a threshold (or reaches it) are true of the model\'s own two readings, in every talk (owner, 15 Dec: MASLD 12.4 to 9.2 kPa is 26%, short of 30%)', () => {
  const bad: string[] = [];
  let n = 0;
  for (const { d, fps } of talks) {
    const byId = new Map(d.slides.map((s, i) => [s.id, i]));
    d.slides.forEach((s, i) => {
      const at = (a: string | undefined): Fp | null => (a ? fps[byId.get(a) ?? -1] ?? null : fps[i] ?? null);
      for (const [path, text] of [['line', s.line], ['notes', s.notes]] as const) {
        for (const sentence of (text ?? '').split(/(?<=[.?!])\s+/)) {
          const says = SAYS.exec(sentence);
          const reads = [...sentence.matchAll(/\{(\w+)(?:@([\w-]+))?\}/g)];
          if (!says || reads.length < 2 || reads[0]![1] !== reads[1]![1]) continue;
          const key = reads[0]![1]!, a = at(reads[0]![2])?.[key], b = at(reads[1]![2])?.[key];
          if (typeof a !== 'number' || typeof b !== 'number') continue;
          n++;
          const fall = ((a - b) / a) * 100, short = /short of|not by|less than/.test(says[1]!), limit = Number(says[2]);
          if (short !== fall < limit) bad.push(`${d.id}/${s.id} ${path}: says "${says[1]} ≥${limit}%", the model's ${key} falls ${fall.toFixed(1)}% (${a} to ${b})`);
        }
      }
    });
  }
  // (the two MASLD sentences left with their slides, 23 Dec: the rule stands for the next one, and still knows the sentence it was written for)
  assert.equal(SAYS.exec('The stiffness falls from {lsm@a} to {lsm}, short of the ≥30% fall.')?.[2], '30');
  assert.deepEqual(bad, [], `${n} such sentences judged`);
});

test('a gradient beside its whole stations subtracts, in every talk, in the words, the readouts, a table and a figure (owner, 15 Dec, H3: WHVP 20, FHVP 8, HVPG 13 prints FHVP 7)', async () => {
  const { PAPER_GRADIENT } = await import('../src/ui/text/tokens.ts');
  const { readingGone } = await import('../src/engine/hv-flag.ts');
  // (the case that was shown: WHVP 20.4, FHVP 7.5, HVPG 12.9 rounded alone read 20, 8 and 13)
  const shown = { whvp: 20.4, fhvp: 7.5, hvpg: 12.9, hvpgValid: true, pv: 18.6, ivc: 4.5, ppg: 14.1 } as unknown as Fp;
  assert.equal(plainText('WHVP {whvp}, FHVP {fhvp}, HVPG {hvpg}; PV {pv}, IVC {ivc}, PPG {ppg}.', shown, () => null, 'paper'),
    'WHVP 20 mmHg, FHVP 7 mmHg, HVPG 13 mmHg; PV 19 mmHg, IVC 5 mmHg, PPG 14 mmHg.', 'the gradient keeps its rounding, the low station takes the difference (the app keeps 7.5)');
  assert.equal(valueText('fhvp', shown, false, 'prose'), '7.5 mmHg');
  // (every state of every talk where the gradient is a reading)
  const bad: string[] = [];
  let n = 0, moved = 0;
  for (const { d, fps } of talks) d.slides.forEach((s, i) => {
    const f = fps[i];
    if (!f) return;
    for (const [g, [hi, lo]] of Object.entries(PAPER_GRADIENT)) {
      if (readingGone(g, f) || ![g, hi, lo].every((k) => typeof f[k] === 'number')) continue;
      n++;
      const printed = (k: string): number => numberOf(valueText(k, f, false, 'paper'))!;
      if (printed(hi) - printed(lo) !== printed(g)) bad.push(`${d.id}/${s.id}: ${hi} ${printed(hi)} less ${lo} ${printed(lo)} is not ${g} ${printed(g)}`);
      if (printed(lo) !== Math.round(f[lo] as number)) moved++;
      if (Math.abs(printed(lo) - (f[lo] as number)) >= 1.5) bad.push(`${d.id}/${s.id}: ${lo} moved by more than the last digit`);
    }
  });
  assert.ok(n > 500 && moved > 0, `${n} states judged, ${moved} moved the low station by its rounding`);
  assert.deepEqual(bad, []);
});

test('a table\'s reference row and a figure\'s names print the gradient and its stations so they subtract', async () => {
  const { summaryTableHTML } = await import('../src/ui/deck/notes-table.ts');
  const { lowStationsSubtract } = await import('../src/ui/deck/figures/svg.ts');
  const d = (await loadBuiltin('sites'))!, s = d.slides.find((x) => x.table?.of.length)!;
  const ref = { pv: 18.6, whvp: 20.4, fhvp: 7.5, ra: 3.5, ivc: 4.5, hvpg: 12.9, ppg: 14.1, asc: 0, saag: 0, tp: 0 } as unknown as Fp;
  const html = summaryTableHTML(d, [s], () => ref as never, 1, () => ref as never);
  const row = /<tr class="ref">([\s\S]*?)<\/tr>/.exec(html)?.[1] ?? '';
  const nums = [...row.matchAll(/<span class="n">(\d+)<\/span>/g)].map((m) => Number(m[1]));
  assert.deepEqual(nums.slice(0, 6), [19, 20, 7, 4, 13, 14], 'PV, WHVP, FHVP, RA, HVPG, PPG as the row prints them: 20 less 7 is 13');
  // (a figure's names: the texts are rewritten in place, halo copy and ink alike)
  const text = (t: string) => ({ k: 'text' as const, text: t, x: 0, y: 0, w: 10, font: 'normal 400 12px x', fill: '', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1 });
  const names = [[text('WHVP 20 mmHg')], [text('FHVP 8 mmHg'), text('FHVP 8 mmHg')], [text('HVPG 13 mmHg')]];
  lowStationsSubtract(names);
  assert.deepEqual(names[1]!.map((t) => t.text), ['FHVP 7 mmHg', 'FHVP 7 mmHg']);
  const apart = [[text('WHVP 20 mmHg')], [text('FHVP 8 mmHg')], [text('HVPG 15 mmHg')]];
  lowStationsSubtract(apart);
  assert.equal(apart[1]![0]!.text, 'FHVP 8 mmHg', 'three that are not within a digit of adding up are no rounding: left alone');
  const tenths = [[text('WHVP 20.4')], [text('FHVP 7.5')], [text('HVPG 12.9')]];
  lowStationsSubtract(tenths);
  assert.equal(tenths[1]![0]!.text, 'FHVP 7.5', 'the app\'s tenths are never touched');
});

test('Day 0 is the state before the treatment, in every talk: the days start from the slide before\'s state, never the instant after the slide\'s own parameters (owner, 15 Dec)', () => {
  const bad: string[] = [];
  let n = 0, moved = 0;
  for (const { d } of talks) {
    const copied = copiedOf(d.id);
    let baked: BakedDeck | null = null;
    try { baked = JSON.parse(readFileSync(new URL(`../public/${chartsFile(d.id)}`, import.meta.url), 'utf8')) as BakedDeck; } catch { /* not baked */ }
    if (!copied || !baked) continue;
    copied.slides.forEach((cs, i) => {
      const st = baked!.states[i] as { fp?: Fp; start?: { fp?: Fp } } | undefined, before = baked!.states[i - 1]?.fp as Fp | undefined;
      if (!cs.lapse || !(typeof cs.days === 'number' && cs.days > 0) || !st?.start?.fp || (i === 0 && !cs.preset)) return;
      n++;
      const day0 = dayZeroFp(st.start.fp, before, !!cs.preset);
      if (cs.preset) { if (day0 !== st.start.fp) bad.push(`${d.id}/${cs.id}: a patient of its own starts at its own start`); return; }
      if (day0 !== (before ?? null)) bad.push(`${d.id}/${cs.id}: day 0 is not the slide before's state`);
      if (day0 !== st.start.fp) moved++;
    });
  }
  assert.ok(n >= 20 && moved >= 5, `${n} time-lapses judged, ${moved} whose day 0 was the instant after the treatment`);
  assert.deepEqual(bad, []);
  // (two lesions "Unclot": the vein opened is PV 33.6 the instant after; day 0 is the 37.3 the chart starts from)
  const two = talks.find((t) => t.d.id === 'two-lesions')!, k = two.d.slides.findIndex((s) => s.id === 'unclot');
  assert.equal(numberOf(valueText('pv', two.starts[k]!, false, 'paper')), 37);
  assert.equal(numberOf(valueText('pv', two.fps[k]!, false, 'paper')), 30);
  assert.equal(dayZeroFp({ pv: 34 }, { pv: 37 }, false)!.pv, 37);
  assert.equal(dayZeroFp({ pv: 34 }, { pv: 37 }, true)!.pv, 34);
  assert.equal(dayZeroFp({ pv: 34 }, null, false)!.pv, 34, 'a first slide has no state before');
});

test('the abdomen picture says the page\'s remainder, not the model\'s ("leaving 0.4 L" beside a belly that read 0.5 L: owner, 18 Dec)', () => {
  const svg = '<svg aria-label="Abdomen, 0.5 liters of fluid, intra-abdominal pressure 6 mmHg"><text>0.5 L</text><text>0.5 L</text></svg>', other = '<svg><text>0.5 L</text></svg>';
  const drawn = new Map([['tap', [svg, other]], ['next', [svg]]]);
  const out = paperAbdomen(drawn, { slides: [{ id: 'tap' }, { id: 'next' }] }, [{ asc: 451 }, { asc: 451 }], [{ asc: 400 }, { asc: 451 }])!;
  assert.deepEqual(out.get('tap'), [svg.replaceAll('0.5', '0.4'), other], 'the belly follows the remainder, another picture is left alone');
  assert.deepEqual(out.get('next'), [svg], 'a slide whose remainder did not move keeps its picture');
});

test('a time-lapse chart\'s day-0 ascites says the remainder the page prints (Albumin Fig 4 read 0.5 L under "leaving 0.4 L": owner, 18 Dec)', async () => {
  const d = (await loadBuiltin('albumin'))!, fps = fpsOf(d), { paperRemainders } = await import('../src/ui/deck/notes-remainder.ts');
  const i = d.slides.findIndex((s) => s.id === 'long'), k = d.slides.findIndex((s) => s.id === 'tap'), chart = '<svg><text>0.5 L</text><text>0.7 L</text></svg>';
  // (the readings of 18 Dec, set here: from the 25 Dec kidney threshold the engine's own tap leaves 15 mL, which already prints the remainder's 0.0 L)
  const was = fps.map((f, j) => (j === k - 1 ? { ...f, asc: 6413.27 } : j >= k && j < i ? { ...f, asc: 413.27 } : f)), now = paperRemainders(d, was);
  assert.notEqual(was[i - 1]!.asc, now[i - 1]!.asc, 'the slide before the lapse prints a remainder of its own');
  // (the volumes of his 18 Dec page, set here: the engine's own day 0 moves with the pin, and at 439 mL it already prints the remainder's 0.4 L)
  const at = (asc: number) => fps.map((f, j) => (j === i - 1 ? { ...f, asc } : f));
  const out = paperDayZero(new Map([['long', [chart]]]), d, at(451), at(400))!;
  assert.deepEqual(out.get('long'), [chart.replaceAll('0.5', '0.4')], 'day 0 follows the remainder, the end is left alone');
  assert.deepEqual(paperDayZero(new Map([['long', [chart]]]), d, at(439), at(400))!.get('long'), [chart], 'a day 0 that already prints the remainder is left alone');
});
