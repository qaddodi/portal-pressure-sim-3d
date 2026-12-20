// The test cards' readings in the printed notes, set as a textbook's laboratory tables (owner, 14 Dec 2026; src/ui/deck/notes-labs.ts). These rules hold them:
//   1. every talk's notes: each laboratory reading a slide's tiles show is a table row (or the words already print it), once, and no tile row repeats it;
//   2. a row's result is the slide's own state, written as its tile writes it; its flag is the tile's word, its reference the cut-off the tile's bar draws (SCALE and the engine's cuts);
//   3. no table says a card, a tile, the model or the simulation, and none is boxed or filled (the notes' textbook rules);
//   4. no ascitic-fluid number prints for a slide with no fluid to sample.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { labsHTML, labsCSS, LAB_KEYS, LAB_SHARES, splitNumber } from '../src/ui/deck/notes-labs.ts';
import { NOT_TEXTBOOK } from '../src/decks/say/textbook.ts';
import { NOT_PLAIN } from '../src/decks/say/plain.ts';
import { SCALE as SCALE_ANY } from '../src/ui/deck/kit/table-marks.js';
import { TILE } from '../src/ui/charts/tiles.generated.ts';
import { SAAG_PORTAL, TP_HIGH, TP_SBP } from '../src/engine/hales/portal/ascites-cuts.js';
import { marksAsText } from '../src/ui/deck/notes-arrows.ts';
import { fpsOf } from './notes-repeats.ts';
import { ensureChartsBaked } from './baked-decks.ts';
import type { Slide } from '../src/decks/schema.ts';

const SCALE = SCALE_ANY as unknown as Record<string, [number, number, number[]]>;
const slideWith = (keys: string[]): Slide => ({ tiles: { keys } } as unknown as Slide);
// (a result is three cells, its whole part, its fraction and its unit: read as the one reading "2.2 g/dL" it is)
const joined = (h: string): string => h.replace(/<\/span><\/td><td class="lr ld[^"]*"><span class="n">/g, '').replace(/<\/span><\/td><td class="lr lu"><small>/g, '</span> <small>')
  .replace(/<\/small><\/td>/g, '</small>').replace(/<\/span><\/td><td class="lr lu"><\/td>/g, '</span>');
const text = (h: string): string => marksAsText(joined(h)).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const FLUID = { asc: 5600, saag: 2.2, tp: 1.1, aalb: 0.6, salb: 2.8 };

test('every laboratory reading has a tile to read its number, name and unit from', () => {
  for (const k of LAB_KEYS) assert.ok(TILE[k], `${k} has no tile`);
});

test('the ascitic fluid\'s table: result, reference and flag are the tile\'s, the cut-offs the engine\'s', () => {
  const t = text(labsHTML(slideWith(['saag', 'tp', 'aalb', 'salb']), FLUID));
  assert.match(t, /Flag\|Ascitic fluid\|/);
  assert.match(t, new RegExp(`SAAG\\|[^|]*\\|2\\.2\\| \\|g/dL\\|≥${SAAG_PORTAL}\\|↑\\| Portal hypertension`));
  assert.match(t, new RegExp(`Ascitic fluid protein\\|[^|]*\\|1\\.1\\| \\|g/dL\\|<${TP_SBP} SBP risk ≥${TP_HIGH} high\\|↓\\| SBP risk`));
  assert.match(t, new RegExp(`Serum albumin\\|2\\.8\\| \\|g/dL\\|≥${SCALE.salb[2][0]}\\|↓\\| Low`));
  assert.match(t, /Ascitic fluid albumin\|0\.6\| \|g\/dL\|—\|/);
  assert.equal((labsHTML(slideWith(['saag', 'tp', 'aalb', 'salb']), FLUID).match(/<tbody/g) ?? []).length, 1, 'the serum albumin stands with the fluid, not again in the blood');
});

test('no fluid to sample: the tap\'s numbers are no readings', () => {
  const t = text(labsHTML(slideWith(['saag', 'tp']), { ...FLUID, asc: 0 }));
  assert.doesNotMatch(t, /2\.2/);
  assert.doesNotMatch(t, /\|1\.1\|/);
  assert.match(t, /No ascites to sample/);
});

test('the kidney and the blood have their own tables; a reading in no test card prints none', () => {
  const k = text(labsHTML(slideWith(['una', 'renin', 'rpp', 'iap', 'pv']), { una: 77, renin: 2.3, rpp: 76, iap: 13, pv: 26, asc: 100 }));
  assert.match(k, /Flag\|Kidney\|/);
  assert.match(k, /Urine sodium\|77\| \|mmol\/day\|≥75\|/);
  assert.doesNotMatch(k, /Meets target/);
  assert.match(k, /Renin\|2\.3\| \|× normal\|0\.9–1\.1\|↑\| Raised/);
  assert.match(k, /Intra-abdominal pressure\|13\| \|mmHg\|<12\|↑\| High/);
  assert.doesNotMatch(k, /Portal vein/);
  // (the hemoglobin's reference is the case's: a man's 13, H5 item 18; tests/case-sex.test.ts)
  const b = text(labsHTML(slideWith(['hb', 'plt', 'salb']), { hb: 8.7, plt: 42, salb: 2.7, asc: 0 }, new Set(), '', 'man'));
  assert.match(b, /Flag\|Blood\|/);
  assert.match(b, /Hemoglobin\|8\.7\| \|g\/dL\|≥13\|↓\| Low/);
  assert.match(b, /Platelets\|42\| \|K\/µL\|≥150\|↓\| <150/);
  assert.match(b, /Serum albumin\|2\.7/);
  assert.equal(labsHTML(slideWith(['asc', 'pv']), FLUID), '', 'no laboratory reading, no table');
  assert.equal(labsHTML(slideWith(['saag']), null), '', 'no state, no table');
});

test('a reading the words already print is not printed again', () => {
  const s = slideWith(['saag', 'tp']);
  assert.doesNotMatch(labsHTML(s, FLUID, new Set(['saag'])), /SAAG\|/);
  assert.equal(labsHTML(s, FLUID, new Set(['saag', 'tp'])), '');
  assert.equal(labsHTML(s, FLUID, new Set(), 'with a SAAG of 2.2 g/dL and total protein of 1.1 g/dL'), '');
});

test('the IAP flag reports a pressure band without diagnosing a syndrome from a single reading', () => {
  const row = (iap: number) => text(labsHTML(slideWith(['iap']), { iap }));
  assert.match(row(11.6), /pressure\|11\.6\| \|mmHg\|<12\|$/);
  assert.match(row(19.8), /pressure\|19\.8\| \|mmHg\|<12\|↑\| High/);
  assert.match(row(19.99), /pressure\|<20\| \|mmHg\|<12\|↑\| High/);
  assert.match(row(20), /pressure\|20\| \|mmHg\|<12\|↑\| Very high/);
  assert.doesNotMatch(row(25), /syndrome|hypertension/i);
});

test('the tables are ruled, never boxed or filled', () => {
  const css = labsCSS('.x');
  assert.doesNotMatch(css, /background|border-radius|box-shadow|border:/, 'rules above and below only (border-top, border-bottom, border-collapse)');
  assert.doesNotMatch(css.replace('width: 100%', ''), /\d%/, 'no other percentage');
});

test('every talk: lab readings print once, as a table, in textbook words', { timeout: 300_000 }, async () => {
  ensureChartsBaked();
  const bad: string[] = [];
  let tables = 0;
  for (const id of deckOrder()) {
    const d = await loadBuiltin(id);
    if (!d) continue;
    const html = handoutHTML(d, fpsOf(d));
    for (const m of html.matchAll(/<table class="labs"[\s\S]*?<\/table>/g)) {
      tables++;
      const t = text(m[0]);
      for (const re of [...NOT_TEXTBOOK, NOT_PLAIN]) { const hit = re.exec(t)?.[0]; if (hit) bad.push(`${id}: "${hit}" in a lab table`); }
      if (/NaN|undefined|Infinity/.test(t)) bad.push(`${id}: a table has no number: ${t.slice(0, 80)}`);
    }
    // (no tile row repeats a table row)
    for (const row of html.matchAll(/<p class="rd">[\s\S]*?<\/p>/g)) {
      for (const k of LAB_KEYS) if (TILE[k] && row[0].includes(`<span class="sl">${TILE[k].t}</span>`)) bad.push(`${id}: the readings row repeats ${k}`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(tables > 20, `the talks print ${tables} lab tables`);
});

test('every result stands on its decimal point and its unit in one column: whole part right-aligned, fraction and unit left-aligned, the same column shares in every lab table (15 Dec)', () => {
  assert.deepEqual(splitNumber('2.25'), { whole: '2', frac: '.25' });
  assert.deepEqual(splitNumber('76'), { whole: '76', frac: '' });
  assert.deepEqual(splitNumber('—'), { whole: '—', frac: '' });
  assert.deepEqual(splitNumber('−1.5'), { whole: '−1', frac: '.5' });
  const html = labsHTML(slideWith(['una', 'renin', 'hb', 'plt']), { una: 77, renin: 2.3, hb: 8.7, plt: 42, asc: 0 });
  const rows = [...html.matchAll(/<tr><th scope="row">[\s\S]*?<\/tr>/g)].map((m) => m[0]);
  assert.ok(rows.length >= 3, 'rows');
  // (each row: a whole-part cell, a fraction cell, a unit cell, in this order, so the columns line up down the table)
  for (const r of rows) assert.match(r, /<td class="lr lw[^"]*"><span class="n">[^<]*<\/span><\/td><td class="lr ld[^"]*"><span class="n">[^<]*<\/span><\/td><td class="lr lu">/, `three result cells: ${r.slice(0, 120)}`);
  assert.match(html, /<th scope="col" class="lr" colspan="3">Result<\/th>/, 'one heading over the three');
  // (the group titles span every cell)
  const cells = (r: string): number => [...r.matchAll(/<t[dh]\b([^>]*)>/g)].reduce((n, m) => n + Number(/colspan="(\d+)"/.exec(m[1]!)?.[1] ?? 1), 0);
  const head = /<thead><tr>[\s\S]*?<\/tr>/.exec(html)![0], title = /<tr class="lt">[\s\S]*?<\/tr>/.exec(html)![0];
  assert.equal(cells(title), cells(head), 'a group title spans the whole head');
  assert.equal(cells(rows[0]!), cells(head), 'a row has as many cells as the head');
  // (the column shares: the same in every table that prints the same columns, and they add up)
  for (const [k, w] of Object.entries(LAB_SHARES)) assert.equal(w.reduce((a, x) => a + x, 0), 100, `${k} shares add to 100`);
  const col = (h: string): string => /<colgroup>[\s\S]*?<\/colgroup>/.exec(h)?.[0] ?? '';
  assert.equal(col(labsHTML(slideWith(['una', 'renin']), { una: 77, renin: 2.3, asc: 0 })), col(labsHTML(slideWith(['una', 'renin']), { una: 80, renin: 4.8, asc: 0 })));
  assert.equal([...col(html).matchAll(/<col /g)].length, cells(head), 'a column for each cell of a row');
  assert.match(labsCSS('S'), /\.labs td\.ld \{[^}]*text-align: left/);
});
