// The printed tables and readings tell one story (art-direction review of the printed notes, 14 Dec 2026, section F). The rules pinned here hold over every talk:
//   F4. one MAP: the words, the summary table and the vitals monitor write the mean of a blood pressure with one function (charts/mean.ts), so "118/68 (85)" is never "(84)" on the monitor;
//   F1. a summary table's marks obey its own key: an arrow only where the cell moved 10% or more of its baseline, in every column, and the key says what it marks;
//   F2/F3. the key explains every symbol the table prints and only those: a ○ is explained where a cell is a ○, never where none is, and the shunt clause never says "TIPS";
//   F5. a laboratory table flags only an abnormal result, and prints no column that no row fills.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { meanOf } from '../src/ui/charts/mean.ts';
import { printed, vitalCells, metricsOfFp, vitalsFrame, vitalsLabel } from '../src/ui/charts/vitals/model.ts';
import { valueText } from '../src/ui/text/tokens.ts';
import { bpText, tableModel, UNCHANGED_UNDER, STEADY, circleKey, AFTER_SHUNT_LEGEND, printedFp } from '../src/ui/talk/table-model.ts';
import { pendingRows } from '../src/ui/talk/table-rows.ts';
import { atShown, fpv, STEP_REL } from '../src/ui/deck/from2d/table-marks.js';
import { labsHTML } from '../src/ui/deck/notes-labs.ts';
import { marksAsText } from '../src/ui/deck/notes-arrows.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import type { Slide } from '../src/decks/schema.ts';
import { fpsOf } from './notes-repeats.ts';
import { ensureChartsBaked } from './baked-decks.ts';

ensureChartsBaked();

const bracket = (t: string): string | null => /\((\d+)\)/.exec(t)?.[1] ?? null;
const ids = await deckOrder();
const decks = (await Promise.all(ids.map((id) => loadBuiltin(id)))).filter((d): d is NonNullable<typeof d> => !!d);

// ---- F4: one MAP -------------------------------------------------------------------------------------------------------------------------------------------------------------------------

test('F4. the mean of a blood pressure is one function: the model\'s own MAP is used only where the systolic and diastolic are not known', () => {
  assert.equal(meanOf(118, 68, 84), 85, '118/68: the bedside sum (68 + 50/3) is 84.7, whatever mean the model had');
  assert.equal(meanOf(165, 98, 121), 120, 'Albumin 7: 98 + 67/3 = 120.3, not the model\'s 121');
  assert.equal(meanOf(117.4, 68.6, 80), meanOf(117, 69, 99), 'worked from the two numbers as printed (whole), never the unrounded ones');
  assert.equal(meanOf(NaN, NaN, 83.6), 84, 'no pressures: the model\'s MAP, rounded');
  assert.equal(meanOf(undefined, 70, 83.6), 84);
});

test('F4. on every slide with a blood pressure, the monitor\'s bracket, the words\' bracket and the table\'s bracket are the same number', () => {
  let seen = 0;
  for (const d of decks) {
    fpsOf(d).forEach((fp, n) => {
      const f = fp as Record<string, number>;
      if (![f.sbp, f.dbp, f.map].every((v) => Number.isFinite(v))) return;
      const where = `${d.id} slide ${n + 1} (${Math.round(f.sbp!)}/${Math.round(f.dbp!)}, model MAP ${f.map!.toFixed(1)})`;
      const words = bracket(valueText('map', fp, false, 'paper'));
      const table = bracket(bpText(f.sbp, f.dbp, f.map!));
      const cell = vitalCells(metricsOfFp(f), ['map'], new Map() as never, false, 0)[0]!;
      const mon = bracket(printed(cell).mean);
      assert.ok(words, `${where}: the words print a mean`);
      assert.equal(mon, words, `${where}: the monitor reads (${mon}), the words (${words})`);
      assert.equal(table, words, `${where}: the table reads (${table}), the words (${words})`);
      assert.match(vitalsLabel([cell]), new RegExp(`\\(${words}\\)`), `${where}: a screen reader hears the same mean`);
      seen++;
    });
  }
  assert.ok(seen >= 100, `${seen} slides with a blood pressure`);
});

test('F4. the drawn monitor prints that bracket too (the frame, not only the words behind it)', () => {
  const pal = paletteOf('light' as never);
  const cell = vitalCells(metricsOfFp({ map: 84, sbp: 118, dbp: 68, hr: 80, co: 6, ra: 4, hb: 12, hbTo: 12 }), ['hr', 'map'], new Map() as never, false, 0);
  const f = vitalsFrame({ ids: ['hr', 'map'], cells: cell, strip: null }, 360, pal);
  const texts = f.shapes.filter((s): s is TextShape => s.k === 'text').map((s) => s.s);
  assert.ok(texts.includes('118/68') && texts.includes('(85)'), `the monitor draws 118/68 (85): ${texts.join(' | ')}`);
  assert.ok(!texts.includes('(84)'));
});

// ---- F1, F2, F3: the table's key --------------------------------------------------------------------------------------------------------------------------------------------------------

const tables = decks.flatMap((d) => d.slides.filter((s: Slide) => s.table?.of?.length).map((s: Slide) => ({ d, s, name: `${d.id}/${s.id}` })));

/** The row a row's arrows are read against, as the model finds it. */
const baseOf = (rows: ReturnType<typeof pendingRows>, n: number) => {
  const vs = rows[n]!.spec.vs;
  return vs ? rows.find((x) => x.spec.key === vs || (x.spec.id && x.spec.id === vs)) ?? null : rows[0]!;
};

test('F1. in every table of every talk an arrow marks a change of 10% or more of its baseline, in every column (no mark contradicts the key)', () => {
  assert.equal(UNCHANGED_UNDER, 0.1);
  let arrows = 0;
  for (const { d, s, name } of tables) {
    const rows = pendingRows(d, s), m = tableModel(s.table!, rows);
    if (!m.rel) continue;
    m.rows.forEach((r, n) => {
      if (r.ref) return;
      const base = baseOf(rows, n);
      r.cells.forEach((c) => {
        if (c.kind !== 'dir' || !rows[n]!.f || !base?.f) return;
        const a = atShown(c.k, fpv(c.k, printedFp(c.k, rows[n]!.f!))), b = atShown(c.k, fpv(c.k, printedFp(c.k, base.f)));
        if (a == null || b == null) return;
        const big = Math.abs(a - b) >= UNCHANGED_UNDER * Math.max(Math.abs(b), 1e-6);
        if (c.arrow === 0) {
          // (the dash is the key's "under 10%, or too small to read": a move of 10% or more is level only under the column's own step)
          const x = fpv(c.k, printedFp(c.k, rows[n]!.f!)), y = fpv(c.k, printedFp(c.k, base.f));
          assert.ok(!big || Math.abs(x - y) < ((STEP_REL as Record<string, number>)[c.k] ?? 1), `${name} "${r.title}" ${c.k}: ${b} to ${a} is 10% or more and past its step, yet level`);
          return;
        }
        arrows++;
        assert.ok(big, `${name} "${r.title}" ${c.k}: ${b} to ${a} wears an arrow under a key that calls under 10% unchanged`);
      });
    });
  }
  assert.ok(arrows > 100, `${arrows} arrows checked`);
});

test('F1. a table that compares rows says what its level dash means in the same words, whatever its columns, and never calls a column "a pressure"', () => {
  let dashes = 0;
  for (const { d, s, name } of tables) {
    const m = tableModel(s.table!, pendingRows(d, s));
    if (!m.rel || !/• unchanged/.test(m.legend)) continue;
    dashes++;
    assert.ok(m.legend.includes(`• unchanged`) && m.legend.includes(STEADY), `${name}: the dash is explained as ${STEADY.trim()}: ${m.legend}`);
    assert.doesNotMatch(m.legend, /a pressure within|liver flow within/, `${name}: the key words every column alike`);
  }
  assert.ok(dashes > 10, `${dashes} tables with a level dash`);
});

test('F1. a blood pressure or a heart rate that moves under 10% is level, over it keeps its arrow', async () => {
  const { dirAgainst } = await import('../src/ui/talk/table-model.ts');
  assert.equal(dirAgainst('map', { map: 88, sbp: 124, dbp: 70 }, { map: 90, sbp: 117, dbp: 76 }), 0, 'carvedilol 11: 124/70 (88) against 117/76 (90) is under 10%');
  assert.equal(dirAgainst('hr', { hr: 99 }, { hr: 105 }), 0, 'bleed 72 h: 105 to 99 is 6%');
  assert.equal(dirAgainst('hr', { hr: 74 }, { hr: 60 }), 1, '14 per minute is 23%: an arrow');
  assert.equal(dirAgainst('pv', { pv: 20 }, { pv: 19 }), 0, 'a portal pressure 1 mmHg off 19 is level');
});

test('F2. a ○ is explained exactly where the table prints one, and means what the key says (one clause for each meaning, both when a table has both)', () => {
  let withCircle = 0, both = 0;
  for (const { d, s, name } of tables) {
    const m = tableModel(s.table!, pendingRows(d, s));
    const blanks = m.rows.flatMap((r) => r.cells.filter((c) => c.kind === 'blank'));
    const keyHasCircle = m.legend.includes('○');
    assert.equal(keyHasCircle, blanks.length > 0, `${name}: the key lists ○ ${keyHasCircle ? 'but no cell is one' : 'missing, though a cell is one'}: ${m.legend}`);
    if (!blanks.length) continue;
    withCircle++;
    const shunt = blanks.some((c) => /after a TIPS/.test(c.sr)), plain = blanks.some((c) => !/after a TIPS/.test(c.sr));
    if (plain) assert.match(m.legend, /○ not measurable/, `${name}: ○ for a reading not measurable is said`);
    if (shunt) assert.match(m.legend, /HVPG with a shunt in|HVPG not read with a shunt in/, `${name}: ○ for the HVPG beside a shunt is said`);
    if (shunt && plain) both++;
    assert.doesNotMatch(m.legend, /after a TIPS/, `${name}: the key says "a shunt" (any shunt hides the HVPG), never "a TIPS" over a table that may have none`);
  }
  assert.ok(withCircle >= 3, `${withCircle} tables print a ○`);
  assert.equal(circleKey(false, false), '', 'no ○ cell, no clause');
  assert.equal(circleKey(true, false), '○ not measurable');
  assert.equal(circleKey(false, true), `○ ${AFTER_SHUNT_LEGEND}`);
  assert.match(circleKey(true, true), /^○ not measurable, or the HVPG with a shunt in/, 'both meanings, one symbol, one clause that says both');
  void both;
});

test('F2. the printed table\'s key and its cells agree: every ○ it prints is in the key, every key symbol is printed', async () => {
  const { summaryTableHTML, marksAsText } = await import('../src/ui/deck/notes-table.ts');
  let printedTables = 0;
  for (const d of decks) {
    const fps = fpsOf(d);
    const at = (id: string) => fps[d.slides.findIndex((x) => x.id === id)] ?? null;
    const s = d.slides.find((x) => x.table?.of?.length);
    if (!s) continue;
    const html = marksAsText(summaryTableHTML(d, [s], at, 1));
    if (!html) continue;
    printedTables++;
    const cap = (/<span class="fk-name">([\s\S]*?)<\/span>/.exec(html)?.[1] ?? '').replace(/<[^>]+>/g, '');
    const body = html.replace(/<p class="pic-cap">[\s\S]*$/, '');
    const cells = [...body.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, '').trim());
    assert.equal(cap.includes('○'), cells.some((c) => c === '○'), `${d.id}: key ${cap.includes('○') ? 'lists' : 'omits'} ○, table ${cells.some((c) => c === '○') ? 'prints' : 'does not print'} one`);
    for (const sym of ['↑↑', '↓↓'] as const) assert.equal(cap.includes(sym), cells.some((c) => c.includes(sym)), `${d.id}: ${sym} in the key only where the table prints it`);
    assert.equal(/• (unchanged|within normal)/.test(cap), cells.some((c) => c === '•'), `${d.id}: • in the key only where the table prints it`);
  }
  assert.ok(printedTables >= 10, `${printedTables} printed tables checked`);
});

// ---- F5: the laboratory table ------------------------------------------------------------------------------------------------------------------------------------------------------------

const slideWith = (keys: string[]): Slide => ({ tiles: { keys } } as unknown as Slide);
// (a result is three cells, whole part, fraction and unit: read as the one reading it is)
const flat = (h: string): string => marksAsText(h).replace(/<\/span><\/td><td class="lr ld[^"]*"><span class="n">/g, '').replace(/<\/span><\/td><td class="lr lu"><small>/g, '</span> <small>')
  .replace(/<\/small><\/td>/g, '</small>').replace(/<\/span><\/td><td class="lr lu"><\/td>/g, '</span>').replace(/<br>/g, ' ').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

test('F5. an in-range result carries no flag word: an encephalopathy index of 0.00 is not "Low" in a lab table', () => {
  const t = flat(labsHTML(slideWith(['he', 'hb']), { he: 0, hb: 8.7 }, new Set(), '', 'woman'));
  assert.doesNotMatch(t, /Encephalopathy risk index\|0\.00[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*Low/, 'the in-range index prints no "Low"');
  assert.match(t, /Hemoglobin\|8\.7\| \|g\/dL\|≥12\|↓\| Low/, 'an abnormal result keeps its arrow and word');
  assert.match(t, /Encephalopathy risk index\|[^|]*\|[^|]*0\.00/, 'the index is still printed');
  const normal = labsHTML(slideWith(['hb', 'salb']), { hb: 13.5, salb: 4, asc: 0 }, new Set(), '', 'man');
  assert.doesNotMatch(normal, /Normal|Low|<th scope="col">Flag/, 'nothing flagged: no flag words and no Flag column');
});

test('F5. a column no row fills is not printed: no empty Reference or Flag column, and the group titles span what is there', () => {
  const plain = labsHTML(slideWith(['aalb']), { aalb: 0.6, asc: 5000 });
  assert.doesNotMatch(plain, /Reference|Flag/, 'one reading with no reference and no flag prints neither column');
  // (Test, then the result's three cells: a title spans four)
  assert.match(plain, /colspan="4"/);
  const full = labsHTML(slideWith(['saag', 'tp', 'aalb', 'salb']), { asc: 5600, saag: 2.2, tp: 1.1, aalb: 0.6, salb: 2.8 });
  assert.match(full, /Reference/);
  assert.match(full, /Flag/);
  assert.match(full, /colspan="6"/);
  // the SAAG's interpretation is kept where it is the finding (the tile says "Not portal"), the way a lab prints an interpreted result
  const low = flat(labsHTML(slideWith(['saag']), { asc: 3000, saag: 0.8 }));
  assert.match(low, /Not portal hypertension/);
});

// ---- F3: a row's sub-line never repeats the row's name -------------------------------------------------------------------------------------------------------------------------

test('F3. no row of any table repeats its own name in the line under it', async () => {
  const { noteBesideTitle } = await import('../src/ui/talk/table-model.ts');
  assert.equal(noteBesideTitle('Preemptive TIPS: controlled bleed, Child–Pugh C 12', 'Controlled bleed, Child–Pugh C 12'), 'Preemptive TIPS');
  assert.equal(noteBesideTitle('Highest: large varices', 'Large varices'), 'Highest');
  assert.equal(noteBesideTitle('Large varices', 'Large varices'), '', 'a note that is only the name is nothing');
  assert.equal(noteBesideTitle('Two weeks on', 'Controlled bleed'), 'Two weeks on', 'a note that does not say the name is left alone');
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  let notes = 0;
  for (const { d, s, name } of tables) {
    for (const r of tableModel(s.table!, pendingRows(d, s)).rows) for (const n of r.notes.filter(Boolean)) {
      notes++;
      assert.ok(!norm(n).includes(norm(r.title)), `${name} "${r.title}": the line under it says "${n}"`);
    }
  }
  assert.ok(notes > 5, `${notes} notes checked`);
});

// ---- the owner's pick, 14 Dec: plain ink for BP and HR ------------------------------------------------------------------------------------------------------------------------------

test('a blood pressure or heart rate that moves is an arrow in plain ink, never green "better" or red "worse", in every table (owner, 14 Dec: "Plain ink for BP and HR")', async () => {
  const { effOf, neutralChange } = await import('../src/ui/deck/from2d/table-marks.js');
  for (const k of ['map', 'sbp', 'hr']) {
    assert.equal(neutralChange(k), true, `${k} is neutral`);
    for (const d of [-2, -1, 1, 2]) assert.equal(effOf(k, d), null, `${k} ${d}: no good or bad colour`);
  }
  assert.equal(effOf('hvpg', -1), 'good', 'a gradient that falls is still better');
  assert.equal(effOf('liver', 1), 'good', 'liver flow that rises is still better');
  let seen = 0;
  for (const { d, s, name } of tables) {
    const m = tableModel(s.table!, pendingRows(d, s));
    if (!m.rel) continue;
    m.rows.forEach((r) => r.cells.forEach((c) => {
      if (c.kind !== 'dir' || !['map', 'sbp', 'hr'].includes(c.k) || c.arrow === 0) return;
      seen++;
      assert.equal(c.eff, null, `${name} "${r.title}" ${c.k}: an arrow for a pressure or rate moving wears no colour`);
      assert.equal(c.rate, null, `${name} "${r.title}" ${c.k}: and no rating tone`);
    }));
    if (m.cols.some((c) => ['map', 'hr'].includes(c.k)) && m.rows.some((r) => r.cells.some((c) => ['map', 'hr'].includes(c.k) && c.kind === 'dir' && c.arrow !== 0))) {
      assert.match(m.legend, /plain ink neither better nor worse/, `${name}: the key names the plain ink`);
    }
  }
  assert.ok(seen > 5, `${seen} BP or HR arrows checked`);
});

// ---- every mark follows from the cell's own change against the key's rule (design lead, 15 Dec: Treatment 1 octreotide, Circuit 1 meal rows) ---------------------------------------------

test('a blood pressure mark is judged on the mean the reader is shown (the bedside sum of the printed pressures), not the model\'s own MAP behind it', async () => {
  const { dirAgainst } = await import('../src/ui/talk/table-model.ts');
  const ref = { map: 84.4, sbp: 118, dbp: 68 }, cell = { map: 76.6, sbp: 104, dbp: 62 };
  assert.equal(printedFp('map', ref).map, 85, '118/68 prints (85)');
  assert.equal(printedFp('map', cell).map, 76, '104/62 prints (76)');
  assert.equal(dirAgainst('map', cell, ref), -1, '85 to 76 is a fall of 10.6% as printed, though the model\'s 84.4 to 76.6 is 9%');
  assert.equal(printedFp('hvpg', { hvpg: 14.5, sbp: 100, dbp: 60 }).hvpg, 14.5, 'only the blood pressure is read through its printed pressures');
  assert.equal(printedFp('map', { map: 80 }).map, 80, 'no systolic and diastolic: the model\'s own');
});

test('every mark of every compared table is the one the key\'s rule gives the numbers the table prints, against the row it names; a colour is the column\'s, never a row\'s own', async () => {
  const { effOf, STEP_REL, ASC_G2 } = await import('../src/ui/deck/from2d/table-marks.js') as unknown as {
    effOf: (k: string, d: number) => 'good' | 'bad' | null; STEP_REL: Record<string, number>; ASC_G2: number };
  const calm: string[] = [];
  let checked = 0;
  for (const { d, s, name } of tables) {
    const rows = pendingRows(d, s), m = tableModel(s.table!, rows);
    if (!m.rel) continue;
    m.rows.forEach((r, n) => {
      if (r.ref) return;
      const base = baseOf(rows, n);
      r.cells.forEach((c) => {
        if (c.kind !== 'dir' || !rows[n]!.f || !base?.f || c.k === 'asc') return;
        // (independent of the code under test: the printed numbers, the key's 10%, the column's own step, the double arrow from 40%)
        const a = atShown(c.k, fpv(c.k, printedFp(c.k, rows[n]!.f!))), b = atShown(c.k, fpv(c.k, printedFp(c.k, base.f)));
        if (a == null || b == null) return;
        const dd = a - b, rel = Math.abs(dd) / Math.max(Math.abs(b), 1e-6);
        // (the 10% and the 40% on the numbers as printed; the column's step, a resolution, on the real change)
        const x = fpv(c.k, printedFp(c.k, rows[n]!.f!)), y = fpv(c.k, printedFp(c.k, base.f));
        const want = rel < UNCHANGED_UNDER || Math.abs(x - y) < (STEP_REL[c.k] ?? 1) ? 0 : (dd > 0 ? 1 : -1) * (rel >= 0.4 ? 2 : 1);
        assert.equal(c.arrow, want, `${name} "${r.title}" ${c.k}: ${b} to ${a} (${(rel * 100).toFixed(1)}%) should read ${want}, reads ${c.arrow}`);
        checked++;
        const row = r.key, spec = rows[n]!.spec, isCalm = (s.table!.calm ?? []).includes(c.k) || (spec.calm ?? []).includes(c.k);
        if (isCalm) { calm.push(`${name}/${row} ${c.k}`); assert.equal(c.eff, null, `${name} "${r.title}" ${c.k}: a calm cell wears no colour`); }
        else assert.equal(c.eff, effOf(c.k, c.arrow), `${name} "${r.title}" ${c.k}: the colour is the column's (${c.arrow})`);
      });
    });
  }
  assert.ok(checked > 400, `${checked} marks recomputed`);
  // (a deck's own "calm" is an author's ruling that a change in that cell is no better or worse, and the key names plain ink for it; each is listed so a new one is a decision)
  assert.deepEqual(calm, [
    'hyperdynamic/summary/r1 co', 'hyperdynamic/summary/r2 co', 'hyperdynamic/summary/full co', 'hyperdynamic/summary/loss co', 'hyperdynamic/summary/over co', 'circuit/summary/meal ppg',
    'circuit/summary/both ppg', 'two-lesions/summary/clot pv', 'two-lesions/summary/clot hvpg', 'two-lesions/summary/clot ppg', 'two-lesions/summary/clot ra',
    'two-lesions/summary/unclot pv', 'two-lesions/summary/unclot hvpg', 'two-lesions/summary/unclot ppg', 'two-lesions/summary/unclot ra',
    'two-lesions/summary/together pv', 'two-lesions/summary/together hvpg', 'two-lesions/summary/together ppg', 'two-lesions/summary/together ra',
  ], 'the cells an author has set to plain ink: the hyperdynamic cardiac output, both meal rows\' PPG rise, and the whole two-lesions table, which compares lesions, not treatments');
});

// ---- review of 15 Dec, T1 to T3 -------------------------------------------------------------------------------------------------------------------------------------------------------

test('T2. a change is a mark only if it is past the column\'s step as it really is: a right atrium of 4.3 to 5.5 prints 4 and 6 but moved 1.2 mmHg, under the 2 a catheter reads', async () => {
  const { dirAgainst } = await import('../src/ui/talk/table-model.ts');
  assert.equal(dirAgainst('ra', { ra: 5.51 }, { ra: 4.35 }), 0, 'two-lesions "Cirrhosis and clot": level, not ↑↑');
  assert.equal(dirAgainst('ra', { ra: 8.3 }, { ra: 6 }), 1, 'a real 2.3 mmHg, a third of 6, is still a mark');
  assert.equal(dirAgainst('ra', { ra: 18.2 }, { ra: 4.35 }), 2, 'and a large one keeps its double arrow');
});

test('T2. colour says better or worse for the patient, never up or down: a table that compares lesions, not treatments, and the two meal rows, carry arrows in plain ink', () => {
  const colours = (deck: string) => tables.filter((t) => t.d.id === deck).flatMap((t) => tableModel(t.s.table!, pendingRows(t.d, t.s)).rows.flatMap((r) => r.cells.filter((c) => c.kind === 'dir' && c.arrow !== 0 && (c.eff || c.rate))
    .map((c) => `${r.title} ${c.k}`)));
  assert.deepEqual(colours('two-lesions'), [], 'two lesions: no cell is green or red (a falling PPG in heart failure is not better)');
  const meal = tables.find((t) => t.d.id === 'circuit')!;
  const m = tableModel(meal.s.table!, pendingRows(meal.d, meal.s));
  for (const title of ['Healthy, after a meal', 'Cirrhosis, after a meal']) {
    const c = m.rows.find((r) => r.title === title)!.cells.find((x) => x.k === 'ppg')!;
    assert.ok(c.kind === 'dir' && c.arrow !== 0 && c.eff === null, `${title}: the PPG rise is an arrow in plain ink`);
  }
});

test('T3. in a table where a row carries a site head, every row carries one (a preset row had none: Lobule 11 "Schistosomiasis")', () => {
  const bad: string[] = [];
  for (const { d, s, name } of tables) {
    const m = tableModel(s.table!, pendingRows(d, s));
    const heads = m.rows.map((r) => r.head);
    if (heads.some(Boolean)) m.rows.forEach((r, n) => { if (!heads[n]) bad.push(`${name} "${r.title}"`); });
  }
  assert.deepEqual(bad, []);
});

test('T3. a row\'s name and the lines under it never end on a word alone', async () => {
  const { noOrphan } = await import('../src/ui/deck/notes-table.ts');
  assert.equal(noOrphan('No added resistance: congestion of zone 3'), 'No added resistance: congestion of zone\u00a03');
  assert.equal(noOrphan('Healthy'), 'Healthy');
  const { summaryTableHTML } = await import('../src/ui/deck/notes-table.ts');
  const d = decks.find((x) => x.id === 'lobule')!, fps = fpsOf(d);
  const html = summaryTableHTML(d, [d.slides.find((x) => x.table?.of?.length)!], (id) => fps[d.slides.findIndex((x) => x.id === id)] ?? null, 1);
  assert.match(html, /zone\u00a03/, 'the lobule table prints "zone 3" together');
});

// ---- TIPS complete: the stents' PSG is told apart by its number (owner's default, 15 Dec) ---------------------------------------------------------------------------------------------

test('TIPS complete prints the PSG number in the 8, 10 and 12 mm rows so the rows can be told apart; every other cell of every table stays arrows only', async () => {
  const { summaryTableHTML } = await import('../src/ui/deck/notes-table.ts');
  const d = decks.find((x) => x.id === 'tips-complete')!, fps = fpsOf(d);
  const s = d.slides.find((x) => x.table?.of?.length)!;
  const html = summaryTableHTML(d, [s], (id) => fps[d.slides.findIndex((x) => x.id === id)] ?? null, 1);
  assert.deepEqual(s.table!.numbers, ['ppg']);
  const rows = [...(html.split('<tbody>')[1] ?? '').matchAll(/<tr( class="ref")?><th[^>]*>([\s\S]*?)<\/th>([\s\S]*?)<\/tr>/g)].filter((m) => !m[1]);
  assert.equal(rows.length, 3, 'the three stent rows');
  const cellsOf = (tr: string) => [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]!);
  const ppg = rows.map((r) => cellsOf(r[3]!)[0]!);
  const nums = ppg.map((c) => /<span class="n">([\d.]+)<\/span> <span class="ta">/.exec(c)?.[1]);
  assert.ok(nums.every(Boolean), `the PSG cell is the number, then the arrow: ${ppg.join(' | ')}`);
  assert.equal(new Set(nums).size >= 2, true, `the numbers tell the 8 mm and the 12 mm stents apart: ${nums.join(', ')}`);
  for (const r of rows) for (const c of cellsOf(r[3]!).slice(1)) assert.doesNotMatch(c.replace(/<span class="ls">[^<]*<\/span>/, '').replace(/<svg[\s\S]*?<\/svg>/g, ''), /\d/, `the other columns stay arrows only: ${c}`);
  // (only a deck that names a column prints numbers: every other table's patient cells carry none, and a named column is one the table has)
  for (const { s: t, name } of tables) for (const k of t.table!.numbers ?? []) assert.ok((t.table!.cols ?? []).includes(k), `${name}: numbers names a column the table has (${k})`);
  assert.deepEqual(tables.filter((t) => t.s.table!.numbers).map((t) => t.name), ['tips-complete/summary'], 'one table asks for numbers');
});

test('the encephalopathy index is no blood test: it prints under its own title, with no reference and no flag', () => {
  const slide = { tiles: { keys: ['he', 'hb'] } } as unknown as Slide;
  const html = labsHTML(slide, { he: 0.8, hb: 8.7 }, new Set(), '', 'woman');
  const block = (id: string): string => new RegExp(`<tbody data-labs="${id}">([\\s\\S]*?)</tbody>`).exec(html)?.[1] ?? '';
  assert.match(block('blood'), /Hemoglobin/);
  assert.doesNotMatch(block('blood'), /Encephalopathy/, 'not among the blood tests');
  assert.match(block('risk'), /Encephalopathy risk index/);
  assert.doesNotMatch(block('risk'), /High|Raised|↑|&lt;|&gt;/, 'a score has no flag and no reference range');
  const alone = labsHTML({ tiles: { keys: ['he'] } } as unknown as Slide, { he: 0.8 }, new Set(), '', 'woman');
  assert.doesNotMatch(alone, /Laboratory results/, 'the caption of a table of the index alone says what it is');
  assert.match(alone, /Encephalopathy risk index of the patient shown/);
});

