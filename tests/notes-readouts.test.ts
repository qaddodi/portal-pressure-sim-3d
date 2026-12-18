// The printed notes' data readouts (notes-readouts.ts): the slide's readings as one aligned block, a number with its unit set apart, where it started beside it, each number said once.
// Held to every slide of every talk, with the numbers the build baked (tests/notes-repeats.ts fpsOf), as the page prints them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { READOUT_CSS, readoutsOf, readoutsHTML, chartText, labelsOf, LAB_READINGS, type Readout } from '../src/ui/deck/notes-readouts.ts';
import { fpsOf } from './notes-repeats.ts';
import type { Slide } from '../src/decks/schema.ts';
import type { Fp } from '../src/ui/talk/slide-states.ts';

const tiles = (keys: string[], more: Record<string, unknown> = {}): Slide => ({ id: 's', kicker: 'k', title: 't', line: '', tiles: { deck: 'd', slide: 's', keys, key: [], delta: null, ...more } }) as unknown as Slide;
const fp = (o: Record<string, number>): Fp => o as unknown as Fp;
const none = (): Fp | null => null;
const row = (rows: Readout[], k: string): Readout | undefined => rows.find((r) => r.key === k);

test('a reading is a name, a number and a unit of its own: the unit is never inside the number, a percent sits tight against it', () => {
  const rows = readoutsOf(tiles(['pv', 'pvFlow', 'shunt']), fp({ pv: 20.84, pvFlow: 1.07, shunt: 0.88 }), null, none);
  assert.deepEqual(rows.map((r) => [r.name, r.value, r.unit, r.tight]), [['Portal vein pressure', '21', 'mmHg', false], ['Portal vein flow', '1.1', 'L/min', false], ['Blood shunted', '88', '%', true]]);
  const html = readoutsHTML(rows);
  assert.match(html, /<span class="sl">Portal vein pressure<\/span> <span class="n">21<\/span><span class="nf"><\/span> <span class="u">mmHg<\/span>/, 'a station prints whole on paper (his ruling, 14 Dec)');
  assert.match(html, /<span class="n">88<\/span><span class="nf"><\/span><span class="u t">%<\/span>/);
});

test('where a reading started stands beside it ("from 9.5"), and a blood pressure says its mean', () => {
  const rows = readoutsOf(tiles(['pv', 'map', 'hr'], { delta: true }), fp({ pv: 20.8, map: 90, sbp: 129, dbp: 70, hr: 65 }), fp({ pv: 9.5, map: 85, sbp: 118, dbp: 68, hr: 65 }), none);
  assert.deepEqual(row(rows, 'pv')!.notes, ['from 10'], 'where a station started, whole too');
  assert.equal(row(rows, 'map')!.value, '129/70');
  assert.deepEqual(row(rows, 'map')!.notes, ['mean 90', 'from 85']);
  assert.deepEqual(row(rows, 'hr')!.notes, ['unchanged']);
  assert.equal(row(rows, 'hr')!.unit, 'beats/min', 'a textbook spells the rate out');
});

test('a number the page already prints is not printed again: in the slide\'s words, on its chart with the unit, or in the background', () => {
  const base = fp({ pv: 20.8, pvFlow: 1.1, ppg: 14.3 });
  // (a pressure or a gradient prints whole on paper: 21 and 14; a chart's "14.3 mmHg" is the same reading)
  const all = (printed: string, said: string[] = []) => readoutsOf(tiles(['pv', 'pvFlow', 'ppg']), base, null, none, new Set(said), printed).map((r) => r.key);
  assert.deepEqual(all(''), ['pv', 'pvFlow', 'ppg']);
  assert.deepEqual(all('', ['pv']), ['pvFlow', 'ppg'], 'a reading the line prints from its token');
  assert.deepEqual(all('Portal flow is 1.1 L/min'), ['pv', 'ppg']);
  assert.deepEqual(all('rises to 121 mmHg and 11.1 L/min'), ['pv', 'pvFlow', 'ppg'], 'a number inside another is not the same number');
  const chart = chartText('<svg><text x="1">21 mmHg</text><text x="2">0</text><text>14.3<tspan>&nbsp;mmHg</tspan></text></svg>');
  assert.deepEqual(all(chart), ['pvFlow'], 'a chart that labels the end value with its unit says it once');
});

test('a pressure the figure or a chart labels bare, and a reading it labels with its unit, is not printed again; a bare number of another unit is another reading', () => {
  const base = fp({ sin: 31.04, asc: 5600, pvFlow: 1.7 });
  const keys = (labels: string[]) => readoutsOf(tiles(['sin', 'asc', 'pvFlow']), base, null, none, new Set(), '', labels).map((r) => r.key);
  assert.deepEqual(keys([]), ['sin', 'asc', 'pvFlow']);
  assert.deepEqual(keys(['Sinusoids', '31.0']), ['asc', 'pvFlow'], 'a pressure labelled bare under a lens that names mmHg (the readout, a station, prints it whole)');
  assert.deepEqual(keys(['Sinusoids', '31']), ['sin', 'asc', 'pvFlow'], 'a bare whole number may be a step marker: never taken for the pressure');
  assert.deepEqual(keys(['Ascites', '5.6 L']), ['sin', 'pvFlow'], 'a volume labelled with its unit');
  assert.deepEqual(keys(['1.7', '5.6']), ['sin', 'asc', 'pvFlow'], 'a bare number is not a flow or a volume');
  assert.deepEqual(labelsOf('<svg><text x="1" y="2">31.0</text><text x="1" y="2">31.0</text><text x="3" y="2">Ascites <tspan>5.6&nbsp;L</tspan></text></svg>'), ['31.0', 'Ascites 5.6 L'], 'a text drawn twice for its halo is one label');
});

test('the HVPG fall of a response slide is a row of its own; the HVPG row does not say what it started from again', () => {
  const s = tiles(['hvpg', 'map'], { delta: 'a', resp: 'a' });
  const fps: Record<string, Fp> = { a: fp({ hvpg: 16.6, map: 90 }) };
  const rows = readoutsOf(s, fp({ hvpg: 14.5, map: 88, sbp: 120, dbp: 70 }), null, (id) => fps[id] ?? null);
  assert.deepEqual(rows.map((r) => r.key), ['hvpg', 'map', 'hvpgFall']);
  assert.deepEqual([row(rows, 'hvpgFall')!.name, row(rows, 'hvpgFall')!.value, row(rows, 'hvpgFall')!.unit], ['HVPG fall', '13', '%']);
  assert.deepEqual(row(rows, 'hvpgFall')!.notes, ['from 17 mmHg'], 'whole on paper, as every gradient ("Round gradients whole too", 14 Dec)');
  assert.deepEqual(row(rows, 'hvpg')!.notes, [], 'its start is said once, on the fall');
});

test('a reading the lab table prints is left to it, and a reading it does not print stays a readout', () => {
  assert.ok(LAB_READINGS.has('hb'));
  assert.equal(readoutsOf(tiles(['hb']), fp({ hb: 9.4 }), null, none).length, 0);
  assert.equal(readoutsOf(tiles(['map']), fp({ map: 82 }), null, none).length, 1);
});

test('every readout of every talk is one aligned row, named in plain words, with its number and unit apart', async () => {
  const bad: string[] = [];
  let rows = 0;
  for (const id of deckOrder()) {
    const d = (await loadBuiltin(id))!;
    const html = handoutHTML(d, fpsOf(d));
    for (const block of html.split('<section class="slide">').slice(1)) for (const p of block.matchAll(/<p class="rd[^"]*">([\s\S]*?)<\/p>/g)) for (const st of p[1]!.split('<span class="st">').slice(1)) {
      rows++;
      const n = (re: RegExp): number => (st.match(re) ?? []).length;
      if (n(/<span class="sl">/g) !== 1 || n(/class="(?:n|said)"/g) !== 1 || n(/class="nf"/g) !== 1 || n(/<span class="u[ "]/g) !== 1 || n(/<span class="rule">/g) !== 1) bad.push(`${id}: ${st.slice(0, 120)}`);
      const text = st.replace(/<[^>]+>/g, ' ');
      if (/\bmodel\b|simulat/i.test(text)) bad.push(`${id}: names the model: ${text.trim()}`);
      if (/\d(mmHg|kPa|L\/min|g\/dL|cm\/s|mm|cm)\b/.test(st.replace(/<[^>]+>/g, ''))) bad.push(`${id}: a unit run into its number: ${text.trim()}`);
    }
  }
  // (a floor that says the walk found the readouts: a reading the slide before printed with the same number is left out, notes-end.ts freshReadout, so 235 print, not 250)
  assert.ok(rows > 200, `${rows} readouts printed across the talks`);
  assert.deepEqual(bad, []);
});

test('a slide that does nothing after the one that changed state counts from the block start, and a hold-to-strain slide prints no readout (Albumin 12, Day 6)', () => {
  const start = fp({ pv: 42, hvpg: 18 }), changed = fp({ pv: 25, hvpg: 12 });
  const at = (id: string): Fp | null => (id === 'prev' ? changed : null);
  const rows = readoutsOf(tiles(['pv'], { delta: 'prev' }), changed, start, at);
  assert.deepEqual(row(rows, 'pv')!.notes, ['from 42'], 'not "unchanged" two lines under a fall');
  assert.deepEqual(readoutsOf({ ...tiles(['pv']), controls: { strain: true } } as unknown as Slide, changed, start, at), []);
  const rule = { ...tiles(['pv']), tool: { kind: 'criteria' } } as unknown as Slide;
  assert.deepEqual(readoutsOf(rule, changed, start, at), [], 'a rule card on another state than the slide before prints no patient (Stiffness 15)');
  assert.ok(readoutsOf(rule, changed, changed, at).length > 0, 'a rule card that continues the patient keeps its readings');
});

test('a block that opens a new case prints no "from": a readout counts from this patient\'s own earlier state, never another patient\'s (ruling A7, same-gradient p4 "56% from 97%")', async () => {
  const was = fp({ pv: 9.5, ppg: 4.1, hvpg: 3, pvFlow: 1.1, liver: 0.97, shunt: 0.02 }), now = fp({ pv: 21, ppg: 15, hvpg: 14, pvFlow: 0.8, liver: 0.56, shunt: 0.4 });
  const changes = (rows: Readout[]) => rows.flatMap((r) => r.notes.filter((n) => !/^mean /.test(n)));
  assert.ok(changes(readoutsOf(tiles(['pv', 'liver'], { delta: 'ref' }), now, null, () => was)).length > 0, 'the same patient later: its change is said');
  assert.deepEqual(changes(readoutsOf(tiles(['pv', 'liver'], { delta: 'ref' }), now, null, () => was, new Set(), '', [], true)), [], 'a block opening a new case');
  const bad: string[] = [];
  for (const id of deckOrder()) {
    const d = (await loadBuiltin(id))!;
    for (const s of d.slides) if (s.vignette && s.tiles) for (const n of changes(readoutsOf(s, now, was, () => was))) bad.push(`${id}/${s.id}: ${n}`);
  }
  assert.deepEqual(bad, []);
});

test('a readout grid beside a plate\'s floats is as wide as its columns need (min-content), so it never takes the 0 mm left beside a full-width figure and prints its words past the sheet\'s edge', async () => {
  assert.match(READOUT_CSS, /\.full\.paged \.screen \.rd \{[^}]*min-width: min-content; display: grid;/);
});

test('a number is cut at its decimal point into a whole cell and a fraction cell, five cells a row, so every block\'s points stand in one place (15 Dec)', () => {
  const rows = readoutsOf(tiles(['pv', 'pvFlow', 'shunt']), fp({ pv: 20.84, pvFlow: 1.07, shunt: 0.88 }), null, none);
  const html = readoutsHTML(rows);
  assert.match(html, /<span class="n">1<\/span><span class="nf">\.1<\/span> <span class="u">L\/min<\/span>/, 'the point leads the fraction');
  assert.match(html, /<span class="n">21<\/span><span class="nf"><\/span>/, 'a whole number has an empty fraction cell, so its row keeps the grid');
  // (every block has the same five columns, each with a least width that holds the longest value, unit and note, so the points, units and notes of every block stand in one place;
  // a block with no note keeps its empty note cell, or its numbers would stand 27 mm further right than a block with one)
  assert.match(READOUT_CSS, /grid-template-columns: 1fr var\(--rd-w\) var\(--rd-f\) var\(--rd-u\) var\(--rd-n\)/);
  assert.match(READOUT_CSS, /--rd-n: minmax\(min\(27mm, 30%\), auto\)/);
  assert.doesNotMatch(READOUT_CSS, /\.rd\.noted \{/, 'no second grid for a block with notes');
  assert.match(READOUT_CSS, /\.rd \.nf \{ text-align: left; \}/);
  assert.equal((html.match(/class="was"/g) ?? []).length, rows.length, 'a note cell on every row, empty where there is none');
});
