// His rulings (14 Dec 2026): "Whole numbers for stations", then "Round gradients whole too". In the printed notes every pressure and every gradient (PV, sinusoids, WHVP, FHVP, IVC, RA,
// HVPG, PPG, PSG, EUS-PPG, across a stent, blood pressures) prints whole: in the words, the key lines, the readouts, the labs and the tables. One rule (tokens.ts paperWholeKey), pinned here
// across every talk with a stand-in patient whose every pressure carries a tenth no talk types. The figures' own labels are the figures' (figures/svg.ts) and are left out here.
// A number a talk types itself (a published trial's "from 16.7 to 19.2 mmHg", a question's "from 18 to 17.5 mmHg") is a quote, not a reading: it prints as typed
// (his pick, 14 Dec, "Keep typed numbers as published"), so a decimal beside mmHg is allowed only where the talk's own text types that very number.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { learnerSlide } from '../src/decks/say/learner.ts';
import { loadBuiltin, builtinDecks, lazyDecks } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { summaryTableHTML } from '../src/ui/deck/notes-table.ts';
import { valueText, plainText, paperWholeKey, hasTenthsPair } from '../src/ui/text/tokens.ts';
import { LIMIT_PRINT } from '../src/clinical/model-limits.ts';

const fp = { pv: 23.73, sin: 21.83, whvp: 19.63, fhvp: 8.87, ivc: 6.67, ra: 7.93, hvpg: 10.76, ppg: 17.06, eus: 14.38, tipsDp: 6.42, iap: 9.37, asc: 2, saag: 1.5, tp: 1.2 };

/** The words a sheet prints, its pictures left out (a figure's own labels are figures/svg.ts's). */
const words = (html: string): string => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;| | /g, ' ');

test('every reading in mmHg is whole on paper, a gradient as a station; the app keeps its decimals', () => {
  for (const k of ['pv', 'sin', 'whvp', 'fhvp', 'ivc', 'ra', 'hvpg', 'ppg', 'eus', 'tipsDp']) assert.ok(paperWholeKey(k), k);
  for (const k of ['saag', 'asc', 'pvFlow', 'spleen']) assert.ok(!paperWholeKey(k), `${k} is no pressure`);
  assert.equal(valueText('hvpg', fp, false, 'paper'), '11 mmHg');
  assert.equal(valueText('ppg', fp, false, 'paper'), '17 mmHg');
  assert.equal(valueText('hvpg', fp, false, 'prose'), '10.8 mmHg', 'the app is unchanged');
  assert.equal(plainText('an HVPG of {hvpg}', fp, () => null, 'paper'), 'an HVPG of 11 mmHg');
});

test('no talk\'s printed notes print a pressure or a gradient with a decimal: words, keys, readouts, labs and tables', async () => {
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  const bad: string[] = [];
  let readings = 0, cells = 0;
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const fps = d.slides.map(() => fp);
    // (the CSPH limit note quotes two published trial means from the facts table: typed, not readings)
    const text = words(handoutHTML(d, fps)), typed = JSON.stringify([d, d.slides.map((x) => learnerSlide(id, x)), LIMIT_PRINT['csph-milder']]);
    // (the wedged and the sinusoidal pressure a slide's line sets side by side keep a tenth each, 18 Dec: tokens.ts TENTHS_PAIR)
    const pair = d.slides.some((x) => hasTenthsPair(x.line ?? ''));
    readings += [...text.matchAll(/\d\s*mmHg/g)].length;
    const at = (i: number, n: number): string => text.slice(Math.max(0, i - 50), i + n).replace(/\s+/g, ' ');
    // (a decimal beside mmHg, never a resistance's "mmHg per L/min"), unless the talk types that number itself
    const ownNumber = (n: string): boolean => new RegExp(`(?<![\\d.])${n.replace('.', '\\.')}(?![\\d])`).test(typed);
    for (const m of text.matchAll(/(?<![\d.])(\d+\.\d+)\s*mmHg(?!\s*per)/g)) if (!ownNumber(m[1]!) && !(pair && [fp.whvp, fp.sin].some((v) => v.toFixed(1) === m[1]))) bad.push(`${id}: …${at(m.index, m[0].length)}`);
    // (and a stand-in pressure to a tenth anywhere, with its unit or bare: a readout's change, a lab line), unless the talk types that number too
    for (const [k, v] of Object.entries(fp)) {
      const n = v.toFixed(1), m = new RegExp(`(?<![\\d.])${n.replace('.', '\\.')}(?![\\d])`).exec(text);
      if (m && paperWholeKey(k) && !ownNumber(n) && !(pair && (k === 'whvp' || k === 'sin'))) bad.push(`${id}: ${k} ${n} as …${at(m.index, 4)}`);
    }
    // (a table prints its units under the heads, its numbers bare: the reference row's pressure cells are read by their column)
    const s = d.slides.find((x) => x.table?.of.length);
    const table = s ? summaryTableHTML(d, [s], () => fp, 1, () => fp) : '';
    const heads = [...(/<thead>[\s\S]*?<\/tr>/.exec(table)?.[0] ?? '').matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((m) => m[1]!).slice(1);
    const units = [...(/<tr class="tu">[\s\S]*?<\/tr>/.exec(table)?.[0] ?? '').matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((m) => m[1]!).slice(1);
    const ref = /<tr class="ref">([\s\S]*?)<\/tr>/.exec(table)?.[1] ?? '';
    for (const [i, c] of [...ref.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, '')).entries()) {
      if (units[i] === 'mmHg') cells++;
      if (units[i] === 'mmHg' && /\d\.\d/.test(c)) bad.push(`${id}: table ${heads[i]} ${c}`);
    }
  }
  assert.ok(readings > 600, `${readings} readings in mmHg read`);
  assert.ok(cells > 75, `${cells} reference cells in mmHg read`);
  assert.deepEqual(bad, []);
});

// (design lead, 14 Dec: the portal vein read 9 on one figure and 10 on the next: 9.46 rounds to 9 once, but to 9.5 and then 10 when the tenth the card prints is rounded again)
test('a pressure is rounded once, from the model\'s own number: 9.46 is 9 in the words, the readouts and the tables', async () => {
  const { readoutsOf } = await import('../src/ui/deck/notes-readouts.ts');
  const one = { pv: 9.46, ppg: 4.46, hvpg: 3.46, whvp: 8.46, fhvp: 5, ivc: 5, ra: 3.46, asc: 0, saag: 0, tp: 0 };
  assert.equal(valueText('pv', one, false, 'paper'), '9 mmHg');
  const s = { id: 's', kicker: 'k', title: 't', line: '', tiles: { deck: 'd', slide: 's', keys: ['pv', 'ppg'], key: [], delta: 'a' } } as never;
  const rows = readoutsOf(s, { ...one, pv: 20.2 } as never, null, () => one as never);
  assert.deepEqual(rows.map((r) => [r.key, r.value, r.notes.join()]), [['pv', '20', 'from 9'], ['ppg', '4', 'unchanged']]);
  const d = (await loadBuiltin('sites'))!;
  const t = d.slides.find((x) => x.table?.of.length)!;
  const ref = /<tr class="ref">([\s\S]*?)<\/tr>/.exec(summaryTableHTML(d, [t], () => one, 1, () => one))?.[1] ?? '';
  const nums = [...ref.matchAll(/<span class="n">([^<]*)<\/span>/g)].map((m) => m[1]);
  assert.ok(nums.includes('9') && !nums.includes('10'), `the reference row's portal vein is 9: ${nums.join(' ')}`);
});
