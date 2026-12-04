// The PPG is red from 10 mmHg on its own number (Mohammad, 4 Dec 2026, on the NCPH talk's slide 10, PPG 15.7 drawn amber beside an HVPG of 3.4: "We talked about this. PPG should
// be red here cuz it's high"). Before that the PPG turned red only beside an HVPG in CSPH (his pick 1, 3 Dec 8:44 PM, c3e12c52), which missed every presinusoidal patient whose
// HVPG reads low. One source: the engine's PPG_CUTS (red: 10). This walks every recorded slide state of every talk and holds every surface that rates a PPG to it: the chart's
// brackets (PPG and EUS-PPG) and pills, the menu's chips and dots, the tiles and their scale bars, the tables; the bracket is drawn red in every look at phone, iPad and Mac widths.
// The 12 mmHg stays the post-TIPS target only (Q11): beside a stent the gradient is the PSG, on its own target (tests/psg-one-rating.test.ts). Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hpNumbers, withDepartures } from './engine-departures.ts';
import { PPG_CUTS, PPG_WORDS, ppgSev, hvpgSev } from '../src/engine/hales/portal/pressure-cuts.js';
import { tenth } from '../src/engine/hales/core/gap.js';
import { spanRate, pillReadings, profileOf, spansOf, goalOf, planProfile, type Fp as PFp } from '../src/ui/charts/profile/model.ts';
import { profileFrameAtRest, profileLooks } from '../src/ui/charts/profile/frame.ts';
import { chipsOf } from '../src/ui/menu/umenu-logic.ts';
import { ratingTok } from '../src/ui/charts/menu/menu-pure.generated.js';
import { RATE, SCALE, rateShown } from '../src/ui/deck/from2d/table-marks.js';
import { TILES } from '../src/ui/tests/copied/dock-tiles.copied.js';
import { ctxOf, eachLook } from './charts-helpers.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

type Fp = Record<string, number | null | undefined>;
const stented = (fp: Fp) => fp.stentFlow != null || fp.tipsFlow != null || fp.dipsFlow != null;

/** Every recorded slide state with a PPG and no stent, by deck. */
function states(): { at: string; fp: Fp }[] {
  const out: { at: string; fp: Fp }[] = [];
  const scan = (deck: string, rows: unknown) => {
    for (const r of Array.isArray(rows) ? rows as { id: string; fp?: Fp }[] : []) {
      if (r?.fp && typeof r.fp.ppg === 'number' && Number.isFinite(r.fp.ppg) && !stented(r.fp)) out.push({ at: `${deck}/${r.id}`, fp: r.fp });
    }
  };
  for (const [deck, rows] of Object.entries(hpNumbers())) scan(deck, rows);
  for (const [deck, rows] of Object.entries(withDepartures<unknown>('deck-numbers-ag.json', 'deck-numbers-ag-3d.json'))) scan(deck, rows);
  // (the rw talks record one state per slide, in order, with no id)
  for (const [deck, rows] of Object.entries(withDepartures<unknown>('rw-numbers.json', 'rw-numbers-3d.json'))) {
    scan(deck, Array.isArray(rows) ? (rows as Fp[]).map((fp, i) => ({ id: String(i + 1), fp })) : []);
  }
  return out;
}

test('the one line: the engine rates a PPG red from 10 as it prints, and names the band by its numbers', () => {
  assert.equal(PPG_CUTS.red, 10);
  assert.equal(ppgSev(9.94), 'caution');
  assert.equal(ppgSev(9.96), 'danger');
  assert.equal(ppgSev(15.7), 'danger');
  assert.deepEqual(PPG_WORDS.danger[0], '10 or more');
  assert.doesNotMatch(PPG_WORDS.danger[1], /12/, 'never the post-TIPS target (Q11)');
});

test('NCPH slide 10 (HVPG 3.4, EUS-PPG 15.0, PPG 15.7): both portal gradients red, the HVPG not', () => {
  assert.equal(spanRate('ppg', 'PPG', 15.7, 3.4), 'hi');
  assert.equal(spanRate('eus', 'EUS-PPG', 15.0, 3.4), 'hi');
  assert.equal(spanRate('hvpg', 'HVPG', 3.4, 3.4), 'ok');
});

test('every recorded slide state of every talk: every surface rates its PPG red from 10, and red beside an HVPG in CSPH where the chart pairs them', () => {
  const all = states();
  assert.ok(all.length > 150, `${all.length} states`);
  const dock = TILES.find((t: { id: string }) => t.id === 'ppg')!;
  let red = 0;
  const bad: string[] = [];
  for (const { at, fp } of all) {
    const ppg = fp.ppg as number, own = tenth(ppg) >= PPG_CUTS.red;
    const hvCsph = typeof fp.hvpg === 'number' && fp.hvBlocked !== 1 && hvpgSev(fp.hvpg) === 'danger';
    if (own) red++;
    const want = own ? 'hi' : null;
    // the tiles, their scale bars, the tables and the menu's dots: the PPG's own number
    if (own && dock.st(ppg) !== 'danger') bad.push(`${at}: tile ${dock.st(ppg)}`);
    const table = (RATE.ppg as (v: number) => string[])(ppg)[0];
    if (own && table !== 'hi') bad.push(`${at}: table ${table}`);
    if (own && rateShown('ppg', fp)[0] !== 'hi') bad.push(`${at}: shown ${rateShown('ppg', fp)[0]}`);
    if (own && ratingTok(ppg) !== 'danger') bad.push(`${at}: menu dot ${ratingTok(ppg)}`);
    // the chart's bracket and pill and the menu's chip: red on the PPG's own number, or beside an HVPG in CSPH (c3e12c52)
    const pairWant = own || hvCsph ? 'hi' : want;
    const pill = pillReadings(fp as PFp).find((q) => q.k === 'ppg');
    if (pairWant && pill && pill.rate !== pairWant) bad.push(`${at}: pill ${pill.rate}`);
    if (!own && !hvCsph && pill?.rate === 'hi') bad.push(`${at}: pill red under 10 with no CSPH beside it`);
    const chip = chipsOf({ hvpg: fp.hvpg ?? NaN, pv: fp.pv ?? NaN, pvFlow: fp.pvFlow ?? 0, fp } as never, fp.hvBlocked === 1).find((c) => c.word === 'PPG ');
    if (pairWant && chip && !/\bhigh\b/.test(chip.cls)) bad.push(`${at}: chip ${chip.cls}`);
    if (typeof fp.eus === 'number' && Number.isFinite(fp.eus) && tenth(fp.eus) >= 10 && spanRate('eus', 'EUS-PPG', fp.eus) !== 'hi') bad.push(`${at}: EUS-PPG ${fp.eus}`);
  }
  assert.deepEqual(bad, []);
  assert.ok(red > 10, `${red} states read a PPG of 10 or more`);
});

test('the tiles\' scale bars carry the red line too, so the bar and the word agree', () => {
  assert.deepEqual(SCALE.ppg[2], [PPG_CUTS.amber, PPG_CUTS.red]);
  assert.deepEqual(TILES.find((t: { id: string }) => t.id === 'ppg')!.ticks, [PPG_CUTS.amber, PPG_CUTS.red]);
});

test('the chart draws the PPG and EUS-PPG brackets red in every look, at phone, iPad and Mac widths', () => {
  const fp = { int: 23, pv: 21, cv: 6, whvp: 9, fhvp: 5.6, ivc: 5.3, ra: 4, at: { P: new Array(80).fill(8) }, hvpg: 3.4, eus: 15.0, ppg: 15.7 } as unknown as PFp;
  const p = profileOf(fp)!;
  assert.ok(p, 'a profile');
  const spans = spansOf(['hvpg', 'eus', 'ppg']);
  const sizes: [number, 'phone-portrait' | 'tablet-portrait' | 'desktop'][] = [[370, 'phone-portrait'], [408, 'phone-portrait'], [700, 'tablet-portrait'], [900, 'desktop']];
  eachLook((look) => {
    for (const [w, device] of sizes) {
      const c = ctxOf(look, w, device), lk = profileLooks(c, 13);
      const hi = lk('prof.br.text', { rate: 'hi' }).fill!.join(), mid = lk('prof.br.text', { rate: 'mid' }).fill!.join();
      const plan = planProfile(w, 0, 13, goalOf(p, null, null), null, null, spans);
      const texts = profileFrameAtRest(plan, c).shapes.filter((s) => s.k === 'text') as TextShape[];
      for (const v of ['15.7', '15.0']) {
        const t = texts.find((s) => s.s.startsWith(v));
        assert.ok(t, `${look} ${w}: bracket ${v}`);
        assert.equal(t!.color.join(), hi, `${look} ${w}: ${v} red`);
        assert.notEqual(t!.color.join(), mid);
      }
    }
  });
});
