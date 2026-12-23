// F-17 (review of 2 Dec 2026, owner ruling): never show an HVPG beside a TIPS. Wherever a patient has a stent in, the HVPG is hidden and the portosystemic gradient across the stent (the PSG: the
// portal vein less the IVC, the PPG's number) is shown instead, against its target, under 12 mmHg. ONE rule (engine/hv-flag.ts: stentedBy of the parameters, hvpgBesideStent of a fingerprint,
// PSG), applied by each surface; this test holds each surface to it, and a ratchet lists the surfaces that still print an HVPG without asking (every new one fails until it asks or is named).
import { held } from './held.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { stentedBy, hvpgBesideStent, PSG, psgAtTarget } from '../src/engine/hv-flag.ts';
import { NOT_SHOWN } from '../src/engine/hales/portal/pressure-cuts.js';
import { tileView } from '../src/ui/cards/tile-model.ts';
import { tileRows } from '../src/ui/tests/readouts-model.ts';
import { createShownState } from '../src/ui/tests/readouts/kit/display-state.js';
import { ReadoutsLive } from '../src/ui/tests/readouts/live.ts';
import { asPsg } from '../src/ui/why/model.ts';
import { stateOf } from '../src/ui/histories/state-words.ts';
import { HISTORIES } from '../src/ui/histories/index.generated.ts';
import { dayReadings, numbers, type StoryEntry } from '../src/ui/timeline/story.ts';
import { tipsFacts, readingsAt } from '../src/ui/bigtime/facts.ts';
import type { Fp } from '../src/decks/hp/numbers.ts';
import { hpNumbers } from './engine-departures.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { chainFor } from '../src/ui/charts/trace/data.ts';
import { patientFacts, modelLineOf } from '../src/ui/trials/trials-model.ts';
import { chipsOf } from '../src/ui/menu/umenu-logic.ts';
import { gapOf, ladderRows } from '../src/ui/cards/ladder-model.ts';
import { caption } from '../src/ui/a11y/caption.ts';
import { diffRows } from '../src/ui/compare/model.ts';
import { stripReading } from '../src/ui/timeline/strip.ts';
import { buildData, stentDayOf } from '../src/ui/bigtime/data.ts';
import { beatHero } from '../src/ui/tests/slide/beat-hero.ts';
import { valueText } from '../src/ui/text/tokens.ts';
import { hiddenOf } from '../src/ui/tests/hidden.ts';

const OPEN = { hvpg: 9.2, ppg: 9.7, pv: 12, ivc: 2.3, whvp: 10, fhvp: 0.8 } as unknown as Fp;
const STENTED = { ...OPEN, tipsFlow: 1.2, tipsDp: 0.4 } as unknown as Fp;

test('the rule: a stent is a TIPS or a DIPS in the parameters, or a stent flow in the fingerprint; the target is a gradient under 12 mmHg', () => {
  assert.equal(stentedBy({ tips: { on: true, d: 8 } }), true);
  assert.equal(stentedBy({ dips: { on: true } }), true);
  assert.equal(stentedBy({ tips: { on: false }, dips: { on: false } }), false);
  assert.equal(stentedBy(null), false);
  assert.equal(hvpgBesideStent(STENTED as never), true);
  assert.equal(hvpgBesideStent(OPEN as never), false);
  assert.equal(hvpgBesideStent({ dipsFlow: 0.9 }), true);
  assert.equal(PSG.target, 12);
  assert.equal(psgAtTarget(11.9), true);
  assert.equal(psgAtTarget(12), false, 'under 12, not 12 or more');
  assert.equal(psgAtTarget(11.96), false, 'a gradient counts as its tile prints it: 11.96 prints 12.0');
});

test('the rule is the engine\'s: every shunt into a hepatic vein or the cava hides the HVPG (a drawn liver stent, the portocaval and mesocaval shunts); the DSRS keeps it (ruling Q2 B, 3 Dec 2026)', () => {
  assert.equal(stentedBy({ customShunts: { X_PVH_RHV: 10 } }), true, 'a stent drawn from the portal vein into the right hepatic vein read "HVPG 2.4 Normal"');
  assert.equal(stentedBy({ customShunts: { X_RPV_MHV: 8 } }), true);
  assert.equal(stentedBy({ portocaval: true }), true);
  assert.equal(stentedBy({ mesocaval: true }), true);
  assert.equal(stentedBy({ dsrs: true }), false, 'the distal splenorenal shunt drains to the renal vein: its HVPG is read');
  assert.equal(stentedBy({ customShunts: { X_SV_LRV: 10 } }), false);
  assert.equal(hvpgBesideStent({ stentFlow: 1.9 }), true, 'the engine\'s stentFlow is the fingerprint\'s answer');
  assert.equal(hvpgBesideStent({ stentFlow: null }), false);
});

test('a data card (a talk slide, a stop): beside a stent the HVPG tile is a word and no number, and the PPG tile is the PSG; with no stent both are as before', () => {
  const hv = tileView('hvpg', STENTED as never), pp = tileView('ppg', STENTED as never, { tips: true });
  assert.equal(hv.text, NOT_SHOWN); assert.equal(hv.word, PSG.instead); assert.equal(hv.bar, null); assert.equal(hv.none, true);
  assert.equal(pp.name, PSG.name); assert.equal(pp.short, PSG.short); assert.notEqual(pp.text, NOT_SHOWN, 'the gradient across the stent is a number');
  const hv0 = tileView('hvpg', OPEN as never), pp0 = tileView('ppg', OPEN as never);
  assert.notEqual(hv0.text, NOT_SHOWN); assert.equal(pp0.short === PSG.short, false); assert.notEqual(pp0.name, PSG.name);
});

test('the Tests readouts: beside a stent the HVPG row has no number and says where to look; open, it has its number', () => {
  // a frame of metrics that answers every reading with 1 (the tiles want a full frame; only the HVPG row's value and word are judged)
  const m = new Proxy({ hvpg: 9.2, ppg: 9.7 } as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : 1) }) as never;
  const hvRow = (params: unknown) => tileRows(m, params).flatMap((g) => g.rows).find((r) => r.id === 'hvpg')!;
  assert.equal(hvRow({ tips: { on: true } }).value, NOT_SHOWN);
  assert.equal(hvRow({ tips: { on: true } }).word, PSG.instead);
  assert.notEqual(hvRow({ tips: { on: false } }).value, NOT_SHOWN);
});

test('the Tests readouts name and rate the gradient beside a stent as the dock does: PSG on its target, never a PPG with the word of another cut-off', () => {
  const m = new Proxy({ hvpg: 9.2, ppg: 10.6 } as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : 1) }) as never;
  const row = (params: unknown) => tileRows(m, params).flatMap((g) => g.rows).find((r) => r.id === 'ppg')!;
  const st = row({ tips: { on: true } }), open = row({ tips: { on: false } });
  assert.deepEqual([st.name, st.word, st.band], [PSG.short, PSG.ok, 'ok'], '10.6 is at target under a stent');
  assert.equal(open.name, 'PPG'); assert.equal(open.band, 'danger', 'and high without one');
  // the live rows, and back again when the stent goes
  const live = new ReadoutsLive({ shown: createShownState({ ask: () => 0, now: () => 0 } as never) as never, reduce: () => true, later: () => 0, unlater: () => {} });
  const feed = (on: boolean) => { live.feed(m, { running: false, hidden: null, then: null, params: { tips: { on } }, now: 0 }); return live.get('ppg'); };
  assert.equal(feed(true).name, PSG.short); assert.match(live.get('ppg').aria, /^Portosystemic gradient: 10\.6/); assert.equal(live.get('ppg').word, PSG.ok);
  assert.equal(feed(false).name, '', 'the tile\'s own name');
});

test('Why? names the gradient beside a stent the PSG, against its target', () => {
  const r = asPsg({ label: 'PPG (PV − IVC)', sentence: 'PPG (PV − IVC) is 3.1 mmHg.', unit: 'mmHg', digits: 1, total: 0, contributions: [], formula: 'PPG = portal vein − IVC = 8.2 − 5.1 = 3.1 mmHg  (normal ≤5)' });
  assert.doesNotMatch(r.label + r.sentence + r.formula, /PPG|normal/); assert.match(r.formula!, /post-TIPS target <12/);
});

test('History rows (the menu): with a TIPS in no HVPG is written, the PSG is, with its target; every baked history with a stent today obeys it', () => {
  const now = { day: 1, hvpg: 9.2, ppg: 9.7, pv: 12, ascitesL: 0, shunt: 0, stentCm: 8, clot: null, meds: [] };
  const words = (tipsMm: number | null, ppg = 9.7) => stateOf({ ...now, tipsMm, ppg }, ['tips', 'hvpg', 'ppg']).map((s) => s.text).join(' | ');
  assert.match(words(8), /PSG 9\.7/); assert.doesNotMatch(words(8), /HVPG|PPG/);
  assert.match(words(8, 12.4), /PSG 12\.4 · high/);
  assert.match(words(null), /HVPG 9\.2/); assert.match(words(null), /PPG 9\.7/);
  const stented = HISTORIES.filter((h) => h.state.some((s) => /^TIPS /.test(s.text)));
  assert.ok(stented.length >= 3, `${stented.length} histories end with a TIPS in`);
  for (const h of stented) assert.ok(!h.state.some((s) => /HVPG|PPG/.test(s.text)), `${h.id}: ${h.state.map((s) => s.text).join(' | ')}`);
});

test('the timeline cards: beside a stent a moment\'s readings leave out the HVPG and name the portal gradient the PSG', () => {
  const series = { ppg: { x: [0, 10], y: [18, 9] }, hvpg: { x: [0, 10], y: [17, 8] }, asc: { x: [0, 10], y: [3, 1] } } as never;
  const day = dayReadings(series, 10, true), day0 = dayReadings(series, 10, false);
  assert.deepEqual(day.rows.map((r) => r.k), ['ppg', 'asc']); assert.equal(day.rows[0]!.name, PSG.short);
  assert.ok(day0.rows.some((r) => r.k === 'hvpg') && day0.rows[0]!.name === 'PPG');
  const tips: StoryEntry = { i: 1, kind: 'change', label: 'TIPS 8 mm', day: 5, keys: ['tips'], action: false, stented: true } as StoryEntry;
  const moved = numbers(series, [tips], 5, 10, null);
  assert.ok(moved.rows.length >= 1 && moved.rows.every((r) => r.k !== 'hvpg'), 'a TIPS card does not compare an HVPG');
});

test('"What happened" (a TIPS row and the days after it): no HVPG, the PSG with its target', () => {
  const ser = { pv: { x: [0, 20], y: [20, 12] }, ivc: { x: [0, 20], y: [3, 3] }, hvpg: { x: [0, 20], y: [17, 9] } } as never;
  const rows = tipsFacts({ tips: { on: true, d: 8 } }, 5, 20, ser);
  assert.ok(!rows.some(([k, v]) => /HVPG/.test(k + v)), 'no HVPG row');
  assert.ok(rows.some(([k, v]) => k === PSG.name && /post-TIPS target <12/.test(v)));
  assert.match(readingsAt(15, ser, true), /PSG/); assert.doesNotMatch(readingsAt(15, ser, true), /HVPG|PPG/);
  assert.match(readingsAt(2, ser, false), /HVPG/);
});

// The ratchet: every file that writes "HVPG" as a label for a patient's reading must ask the stent rule (hv-flag.ts: stentedBy, hvpgBesideStent, stentedMetrics, hvpgGone, readingGone, goneKeys,
// HV_STENTED, a stent day, PSG, the profile's hasStent), or be named in EXEMPT with the reason it prints no patient's HVPG. There is no list of surfaces still to do: a new file that prints an HVPG
// without asking fails, and so does an EXEMPT file that starts asking (take it off) or stops printing an HVPG (take it off).
const EXEMPT: Record<string, string> = {
  'src/ui/tests/slide/beat-frame.ts': 'the beat-by-beat card of the HVPG talk; with a stent in, the card leaves the HVPG out and its header is the PSG (BeatCard, beat-hero.ts: the hidden set)',
  'src/ui/tests/ir/run.ts': 'the catheter run\'s own status words ("HVPG measurement"); the pane shows the PSG, not the readings (IrPane)',
  'src/ui/shell/context-menu/model.ts': 'names the HVPG test in the menu (an action, not a reading)',
  'src/ui/shell/context-menu/ContextMenu.tsx': 'opens the HVPG test (an action, not a reading)',
  'src/ui/talk/HvpgTool.tsx': 'the HVPG talk\'s catheter tool, a teaching instrument for a patient with no stent (no shipped slide with a stent carries it: the data test below)',
  'src/ui/charts/small/frame.ts': 'the all-patients chart: preset cohorts of the Varices and HVPG talks, none with a stent (the data test below)',
  'src/ui/charts/small/model.ts': 'the all-patients chart: preset cohorts, none with a stent (the data test below)',
  'src/ui/charts/trace/model.ts': 'the talk trace chart\'s names and layout; the points it draws go through trace/data.ts and frame.ts',
  'src/ui/charts/legible.ts': 'a comment about chart lettering colours',
  'src/ui/charts/profile/wedge.ts': 'the wedge-and-free specimen, a teaching figure with no patient',
  'src/ui/charts/ladder/LaddersCard.tsx': 'the Ladders card: its "HVPG" is the width-holding placeholder pill (HOLD_PILLS, "00.0"); the cells are the fixed site-and-cause cases of the Varices ladder, none with a stent (the card\'s rows come from ladder-model.ts, which asks hvpgGone)',
  'src/ui/charts/trial/TrialCard.tsx': 'a trial\'s own entry criterion (the trial\'s words, about patients before the stent)',
  'src/ui/charts/trial/frame.ts': 'a trial\'s own entry criterion (the trial\'s words, about patients before the stent)',
  'src/ui/histories/courses.ts': 'the Look closer label of a history\'s HVPG pane (a button, not a reading)',
  'src/ui/text/words-base.ts': 'the words copy (names only)',
  'src/ui/tests/kit/dock-tiles.js': 'the tile table (names the tile); the rows go through readouts-model.ts and tile-model.ts',
  'src/ui/tests/kit/idle-keys.js': 'the copy (compare line); it takes the hidden set\'s answer (CompareLine.tsx)',
  'src/ui/tests/profile/kit/anatomy.js': 'the anatomy copy (names the bracket; the profile model drops it)',
  'src/ui/tests/ir/kit/hvpg-script.js': 'the catheter script copy (the run\'s words; the IR pane shows the PSG beside a stent)',
};
const ASKS = /stentedBy|hvpgBesideStent|stentedMetrics|hvpgGone|readingGone|goneKeys|HV_STENTED|stentDay|PSG|hasStent/;
const LABEL = /HVPG \$\{|'HVPG'|"HVPG"|`HVPG|name: 'HVPG'|label: 'HVPG'/;
function files(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (!['baked', 'debug'].includes(e.name)) files(p, out); } else if (/\.(ts|tsx|js)$/.test(e.name) && !/\.generated\./.test(e.name)) out.push(p);
  }
  return out;
}
test('the ratchet: every file that labels a reading "HVPG" asks the stent rule or is exempt for a stated reason; no exempt file has since started asking', () => {
  const prints = [...files('src/ui'), ...files('src/decks')].filter((f) => !(f.includes('decks/') && held(f)) && LABEL.test(readFileSync(f, 'utf8')));
  const unaware = prints.filter((f) => !ASKS.test(readFileSync(f, 'utf8')));
  assert.deepEqual(unaware.filter((f) => !(f in EXEMPT)), [], 'a file prints an HVPG without asking whether a stent is in: ask hv-flag.ts (hvpgGone, stentedBy, hvpgBesideStent …), or name it in EXEMPT with why');
  assert.deepEqual(Object.keys(EXEMPT).filter((f) => !unaware.includes(f)), [], 'a file named in EXEMPT now asks the rule (or no longer prints an HVPG): take it off the list');
});

// ---- the second pass: every surface that holds a stent's patient answers by the same rule --------------------------------------------------------------------------------------------------
const OPENFP = { hvpg: 9.2, ppg: 9.7, whvp: 12, fhvp: 2.8, pv: 12 } as Record<string, number>;
const STENTFP = { ...OPENFP, tipsFlow: 1.1, ppg: 8.1 } as Record<string, number>;

test('the hidden set (every Tests pane reads it): a stent hides the true HVPG and says why; an open patient is as before', () => {
  const on = hiddenOf({ params: { tips: { on: true } } }), off = hiddenOf({ params: {} });
  assert.ok(on?.has('trueHVPG') && on.has('hvStented') && !on.has('hvBlocked'));
  assert.equal(off, null);
  assert.ok(hiddenOf({ params: { dips: { on: true } } })?.has('hvStented'));
});

test('Over time: the HVPG line ends the day before the first stent, the gradient across the stent is drawn after it, and the record before the stent keeps its HVPG', () => {
  const x = [0, 10, 20, 30], hv = [17, 15, 6, 5], pv = [20, 18, 9, 8];
  const calm = (k: string) => (k === 'hvpg' ? { x, mid: hv } : k === 'ppg' || k === 'pv' ? { x, mid: pv } : null);
  const entries = [{ id: 0, kind: 'start' as const, label: 'Start', day: 0, params: {} }, { id: 1, kind: 'change' as const, label: 'TIPS 8 mm', day: 20, keys: ['tips'], params: { tips: { on: true } } }];
  assert.equal(stentDayOf(entries), 20);
  const d = buildData({ calm: calm as never, entries, labelsOf: () => new Map(), hidden: hiddenOf({ params: { tips: { on: true } } }) });
  assert.equal(d.stentDay, 20);
  assert.deepEqual(d.hvpg?.x, [0, 10], 'the HVPG stops before the stent');
  const open = buildData({ calm: calm as never, entries: [entries[0]!], labelsOf: () => new Map(), hidden: null });
  assert.equal(open.stentDay, null); assert.deepEqual(open.hvpg?.x, x);
});

test('the timeline strip reads no HVPG from the stent\'s day on', () => {
  const series = { hvpg: { x: [0, 10], y: [17, 8] } };
  assert.equal(stripReading(series, 'hvpg', 5, 20), '12.5 mmHg');
  assert.equal(stripReading(series, 'hvpg', 25, 20), null);
  assert.equal(stripReading(series, 'hvpg', 25, null), '8.0 mmHg');
});

test('Compare: a column with a stent in has no HVPG (a dash, no change), the other column keeps its number', () => {
  const A = { hvpg: 12, pv: 20, ppg: 14, pvFlow: 1, liverPerfPct: 80, shuntFraction: 0, varix: {}, ascites: { ratePerDay: 0 }, ra: 3, map: 90, co: 5 } as never;
  const B = { ...(A as object), hvpg: 5, ppg: 6, tips: { flow: 1 } } as never;
  const hv = diffRows(A, B).find((r) => r.label === 'HVPG')!;
  assert.deepEqual([hv.a, hv.b, hv.text], ['12.0', '—', '—']);
  assert.notEqual(diffRows(A, A).find((r) => r.label === 'HVPG')!.a, '—');
});

test('the screen-reader caption and the beat card header: the PSG with its target, never an HVPG, beside a stent', () => {
  const f = { metrics: { pv: 14, hvpg: 8, ppg: 7.2, tips: { flow: 1 }, vitals: {} } } as never;
  const c = caption(f, { scenario: false });
  assert.match(c, /Portosystemic gradient 7\.2 mmHg \(at target, post-TIPS target <12\)/); assert.doesNotMatch(c, /HVPG/);
  assert.match(caption({ metrics: { pv: 14, hvpg: 8, ppg: 7.2, vitals: {} } } as never, { scenario: false }), /HVPG 8\.0/);
  const h = beatHero(8, 14.5, hiddenOf({ params: { tips: { on: true } } }), 9.1).hero;
  assert.deepEqual([h.k, h.num, h.word], ['PSG', '14.5', 'Above target']);
  assert.equal(beatHero(8, 14.5, null, null).hero.k, 'HVPG');
});

test('a slide\'s cards: a reading taken through the hepatic vein reads "Use the PSG" in a tile at a state with a stent (never inside a sentence), and a ladder, a plane and a menu chip leave the HVPG out', () => {
  assert.equal(valueText('hvpg', STENTFP as never), PSG.instead);
  // (inside a sentence a tile's word broke it, "The HVPG falls to Use the PSG": review 3 Dec L-01; tests/prose-tokens.test.ts holds every slide's words to it)
  assert.ok(!valueText('hvpg', STENTFP as never, false, 'prose').includes(PSG.instead));
  assert.notEqual(valueText('hvpg', OPENFP as never), PSG.instead);
  assert.equal(gapOf(STENTFP as never).hvpg, PSG.instead);
  assert.equal(ladderRows(['hvpg', 'pv'], STENTFP as never)[0]!.value, null);
  assert.ok(!chipsOf({ hvpg: 9, pv: 12, pvFlow: 1, fp: STENTFP } as never).some((c) => c.word === 'HVPG '));
  assert.ok(chipsOf({ hvpg: 9, pv: 12, pvFlow: 1, fp: STENTFP } as never).some((c) => c.word === 'PSG '));
  assert.ok(chipsOf({ hvpg: 9, pv: 12, pvFlow: 1, fp: OPENFP } as never).some((c) => c.word === 'HVPG '));
});

test('the Trials card: a patient with a stent has no HVPG fact, reads the PSG, and a trial\'s Model line never prints an HVPG beside the stent', () => {
  const f = patientFacts({ hvpg: 9, ppg: 7, varix: { present: false }, ascites: null }, { tips: { on: true } });
  assert.equal(f.hvpg, null); assert.equal(f.stented, true); assert.equal(f.ppg, 7);
  assert.equal(patientFacts({ hvpg: 9, ppg: 7 }, {}).hvpg, 9);
  const line = modelLineOf({ id: 'x', rx: { name: 'Carvedilol', patch: { drugs: { carvedilol: true } } } } as never, { facts: f, params: { tips: { on: true } }, hidden: hiddenOf({ params: { tips: { on: true } } }), result: { base: { hvpg: 9, ppg: 7, map: 90, hr: 70 }, rx: { hvpg: 7, ppg: 5, map: 90, hr: 60 } } });
  assert.ok(line.nums == null || (line.nums.lead === 'PSG ' && !/HVPG/.test(line.nums.more)), JSON.stringify(line));
});

test('the talk charts: the pressures-over-the-talk chart ends where a stent goes in (the milestones style leaves the HVPG out itself), and no shipped slide with a stent plots an HVPG on a chart that has no such rule', async () => {
  const pts = [{ n: 1, fp: OPENFP }, { n: 2, fp: OPENFP }, { n: 3, fp: STENTFP }] as never;
  const slides = [{ id: 'a' }, { id: 'b' }, { id: 'c' }] as never;
  assert.equal(chainFor(slides, [0, 1, 2], [{ fp: OPENFP }, { fp: OPENFP }, { fp: STENTFP }] as never, 2, null).length, 2);
  assert.equal(chainFor(slides, [0, 1, 2], [{ fp: OPENFP }, { fp: OPENFP }, { fp: STENTFP }] as never, 2, { style: 'milestones' }).length, 3);
  void pts;
  // every shipped slide whose state has a stent: a chart that plots a gradient for the HVPG (the plane, the flow-time and all-patients charts) names none
  const rw = JSON.parse(readFileSync(new URL('./fixtures/rw-numbers.json', import.meta.url), 'utf8')).decks as Record<string, Record<string, number>[]>, hp = hpNumbers();
  const bad: string[] = [];
  for (const deck of new Set([...Object.keys(hp), ...Object.keys(rw)])) {
    const d = await loadBuiltin(deck) as { slides?: { id?: string; tool?: { kind?: string }; visual?: string }[] } | null;
    if (!d?.slides) continue;
    const rows = hp[deck] ? hp[deck]!.map((r) => ({ id: r.id, fp: r.fp as Record<string, number> })) : (rw[deck] ?? []).map((fp, i) => ({ id: d.slides![i]?.id, fp }));
    for (const r of rows) {
      if (!hvpgBesideStent(r.fp)) continue;
      const s = d.slides.find((x) => x.id === r.id);
      if (!s) continue;
      const kind = s.tool?.kind, chart = kind === 'flowtime' || kind === 'plane' || s.visual === 'allpatients' || s.visual === 'plane';
      if (chart && /hvpg|whvp|fhvp/i.test(JSON.stringify(s.tool))) bad.push(`${deck}/${r.id}`);
    }
  }
  assert.deepEqual(bad, [], 'a slide with a stent in plots an HVPG on a chart without the stent rule');
});
