// The model patients (the Histories tab): each course is played on the real engine, so what is checked here is what the page opens. Two kinds of check: the files that ship are exactly what the courses
// play (change a course or re-sync the engine without running scripts/gen-histories.mjs and this fails), and each history is medicine a US physician would recognise under Baveno VIII, in its order.
import { BLEED } from '../src/clinical/source.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COURSES, storyOf } from '../src/ui/histories/courses.ts';
import { memoAsync } from './disk-memo.ts';
import { patientRuns } from '../scripts/repin-patients.mjs';
import { playCourse, metaOf } from '../src/ui/histories/play.ts';
import { render } from '../src/ui/histories/render.ts';
import { CLOT_LYSIS } from '../src/engine/hales/portal/engine.js';
import { stateOf, stateLine, lengthWords } from '../src/ui/histories/state-words.ts';
import type { Baked, EntryOut } from '../src/ui/histories/types.ts';

// (the courses are played on the engine once for every run of the same engine and code: tests/disk-memo.ts keys it on every file play.ts imports; the test below that plays one again live proves the two agree)
// (cold, the twelve courses are 4 minutes on one core, so they are played at once on up to four, as scripts/gen-histories.mjs plays them)
const GEN = new URL('../scripts/gen-histories.mjs', import.meta.url).href;
const baked = await memoAsync<Baked[]>('histories-played', ['src/ui/histories/play.ts'], () => patientRuns(GEN, 'playHistory', COURSES.map((_, i) => i), 'History'));
const played = COURSES.map((c, i) => ({ c, b: baked[i]!, meta: metaOf(c, baked[i]!) }));
const by = (id: string) => played.find((p) => p.c.id === id)!.b;
const find = (b: Baked, f: (e: EntryOut) => boolean) => b.entries.find(f);
const at = (b: Baked, day: number) => b.days.filter((d) => d.day === day).pop()!.v;

test('the files that ship are what the courses play on the engine pinned here', () => {
  const files = render(played);
  for (const [name, text] of Object.entries(files)) assert.equal(readFileSync(`src/ui/histories/${name}`, 'utf8'), text, `${name} is out of date: run node scripts/gen-histories.mjs`);
});

test('a course is played the same each time (the model, the events and the days are deterministic)', () => {
  // (the first bleed: 7 s a play where the refractory ascites course is 50)
  const again = playCourse(COURSES.find((c) => c.id === 'hist-bleed')!);
  assert.deepEqual(again, by('hist-bleed'));
});

test('every history is a record the chart and History can use: ordered, with the start first and the settings on every change', () => {
  for (const { c, b } of played) {
    assert.equal(b.entries[0]!.kind, 'start', c.id);
    assert.equal(b.entries[0]!.day, 0);
    const abs = b.entries.map((e) => e.day * 86400 + e.t);
    assert.deepEqual(abs, [...abs].sort((x, y) => x - y), `${c.id}: entries in the order they happened`);
    for (const e of b.entries) if (e.kind === 'change' || e.kind === 'start') assert.ok(e.params || e.action, `${c.id}: ${e.label} carries the settings after it (the medicine bars read them)`);
    const d = b.days.map((x) => x.day);
    assert.deepEqual(d, [...d].sort((x, y) => x - y), `${c.id}: days run forward`);
    assert.equal(d[d.length - 1], c.days, `${c.id}: the record ends on the last day`);
    assert.equal(b.snap.day, c.days);
    for (const k of ['hvpg', 'asc', 'shunt', 'ppg', 'CONF']) assert.ok(Number.isFinite(at(b, c.days)[k]), `${c.id}: ${k} is on the last day`);
    // a line of the course's own steps is there for each step that names a day
    for (const s of c.steps) if (s.id) assert.ok(b.entries.some((e) => e.step === s.id), `${c.id}: step ${s.id} made an entry`);
  }
});

test('Cirrhosis, first bleed: carvedilol first, a bleed on it, a vasoactive drug and a band the same day, a TIPS within 72 hours (pre-emptive), PPG under 12 after', () => {
  const b = by('hist-bleed');
  const carv = find(b, (e) => e.step === 'carvedilol')!, bleed = find(b, (e) => e.evId === 'VARIX_RUPTURE')!, band = find(b, (e) => e.step === 'band')!, vaso = find(b, (e) => e.step === 'vasoactive')!, tips = find(b, (e) => e.step === 'tips')!;
  assert.ok(carv.day < bleed.day, 'the beta-blocker comes before the bleed');
  assert.equal(bleed.sev, 'critical');
  assert.equal(band.day, bleed.day, 'banded at the first endoscopy, the same day');
  assert.equal(vaso.day, bleed.day);
  assert.ok(tips.day - bleed.day <= 3 && tips.day >= bleed.day, 'pre-emptive: within 72 hours');
  assert.deepEqual(tips.keys, ['tips']);
  assert.equal((tips.params as { drugs: Record<string, boolean> }).drugs[BLEED.vasoactive.drug], false, 'the vasoactive drug is over (2 to 5 days)');
  assert.ok(find(b, (e) => e.evId === 'BLEED_STOPPED' && e.day === bleed.day), 'the model says the bleeding was controlled');
  assert.ok(b.now.tipsMm === 8 && b.now.ppg < 12 && b.now.ppg > 0, `PPG ${b.now.ppg} after the TIPS (Baveno VIII: under 12)`);
  assert.ok(at(b, bleed.day - 1).ppg > 12, 'the gradient was over 12 before it');
});

test('Refractory ascites: diuretics from the start, three large taps with albumin, then a TIPS; the fluid is back before each tap and the gradient is under 12 after the TIPS', () => {
  const b = by('hist-ascites');
  assert.equal((b.entries[0]!.params as { diuretics: boolean }).diuretics, true, 'on diuretics from the first day');
  const taps = b.entries.filter((e) => e.action && /^Paracentesis/.test(e.label));
  assert.equal(taps.length, 3);
  for (const t of taps) assert.match(t.label, /\+ albumin$/, 'a large tap is given with albumin');
  const tips = find(b, (e) => e.step === 'tips')!;
  assert.ok(taps.every((t) => t.day < tips.day), 'the TIPS is after the taps: refractory, not first line');
  for (const t of taps) assert.ok(at(b, t.day - 1).asc > 2, 'there is fluid to take (over 2 L) before each tap');
  assert.ok(b.now.ppg < 12 && b.now.tipsMm === 8);
  // concession: ascites-refill-sodium (Mohammad's card, 6 Dec 2026 03:06 UTC, "Keep tonight's concessions"; engine validation/concessions.json): since the plateau fix the
  // refill after a tap is Starling-set, about 150 to 200 mL/day, so 2.2 L is back by the TIPS. Back to > 2.5 when a refractory patient's refill is sodium-limited.
  assert.ok(at(b, tips.day - 1).asc > 2.0, 'the fluid had come back by the time of the TIPS');
});

test('Acute portal vein thrombosis: anticoagulation at once, and the clot partly clears under it', () => {
  const b = by('hist-pvt');
  const a = find(b, (e) => e.step === 'anticoag')!;
  assert.ok(a.day <= 2, 'at once');
  assert.deepEqual(a.keys, ['anticoag']);
  // (Anticoagulation clears only the clot still fresh, since hales-engine 7433c24 (#28, CLOT_LYSIS): started at once, a total portal clot keeps about the lumen Plessier 2010's
  // early-treated cohort reached (38 % recanalized), less what organized in the days before the start. Read from the engine's own figures, not typed: 0.64 here, started on Day 1.)
  const left = 1 - CLOT_LYSIS.share * Math.exp(-a.day / CLOT_LYSIS.organizeDays);
  assert.ok(b.now.clot! > 0 && b.now.clot! < 1, `the clot is partly cleared (${b.now.clot})`);
  assert.ok(Math.abs(b.now.clot! - left) < 0.01, `as an early start clears it: ${b.now.clot} left, ${left.toFixed(3)} by the engine's rule`);
  assert.ok(b.now.meds.includes('Anticoagulation'));
  assert.ok(at(b, b.snap.day).ppg < at(b, 1).ppg / 2, 'the gradient came down with it');
  assert.ok(!b.entries.some((e) => e.params && (e.params as { tips: { on: boolean } }).tips.on), 'no TIPS: it is not first line');
});

test('Budd-Chiari: anticoagulation, then an angioplasty of a hepatic vein; the ascites falls from massive to a small residual and no TIPS was needed', () => {
  const b = by('hist-bcs');
  const a = find(b, (e) => e.step === 'anticoag')!, p = find(b, (e) => e.step === 'angioplasty')!;
  assert.ok(a.day < p.day, 'anticoagulation first');
  assert.equal(p.label, 'Angioplasty, right hepatic vein');
  // (4 L, not 4.5, since the kidney threshold moved (engine PR 145, 25 Dec 2026): 4.49 L before the angioplasty, 4.9 before; still a large, tense belly)
  assert.ok(at(b, p.day - 1).asc > 4, `massive ascites before (${at(b, p.day - 1).asc} L)`);
  // (medical therapy first (Baveno VIII), and it has not cleared the fluid: the angioplasty is what does, not the anticoagulation's lysis on the way to it)
  assert.ok(at(b, p.day - 1).asc > 0.9 * at(b, a.day).asc, `the fluid has not given way on medical therapy (${at(b, a.day).asc} L, then ${at(b, p.day - 1).asc} L)`);
  assert.ok(b.now.ascitesL < 1, `a residual under a litre after (${b.now.ascitesL}): the model clears the fluid over weeks, not at once`);
  assert.ok(b.now.ascitesL < at(b, p.day - 1).asc / 5, 'a fifth or less of what it was');
  assert.equal(b.now.tipsMm, null);
});

test('TIPS that has narrowed: the TIPS first brings the gradient under 12; months later the stent narrows and it is back over 12 with the fluid, and Doppler picks it up', () => {
  const b = by('hist-tips-narrowed');
  const tips = find(b, (e) => e.step === 'tips')!, dop = find(b, (e) => e.step === 'doppler')!;
  assert.ok(at(b, tips.day + 8).ppg < 12, 'it worked at first');
  assert.ok(b.now.ppg >= 12, `the gradient is high again (${b.now.ppg})`);
  // (over 1.5 L: moderate ascites, back as the stent narrows; Mohammad's OK, 26 Nov 2026, at about 1.7 L once the beat's leak no longer refilled it)
  // concession: tips-narrowed-refill (Mohammad's card, 6 Dec 2026 03:06 UTC): the same slow refill brings back about 1.4 L; back to > 1.5 with ascites-refill-sodium.
  assert.ok(b.now.ascitesL > 1.3, `and the fluid is back (${b.now.ascitesL} L)`);
  assert.ok(dop.day > tips.day + 60 && dop.day < b.snap.day);
  assert.equal(dop.kind, 'event');
  assert.equal((b.snap.params as { stenosis: { TIPS: number } }).stenosis.TIPS > 0.3, true, 'the stent really is narrowed in the model');
  assert.ok(!b.entries.some((e) => e.kind === 'change' && /narrowed/.test(e.label)), 'the disease moving is not a line of History');
});

test('what shows on screen names no guideline but Baveno VIII (the others are for the speaker notes)', () => {
  const words = [...COURSES.flatMap((c) => [c.name, c.where, c.path, storyOf(c), ...c.steps.flatMap((s) => [s.label ?? '', s.detail ?? '', s.note?.title ?? '', s.note?.detail ?? ''])]), ...played.flatMap((p) => p.b.entries.map((e) => `${e.label} ${e.detail ?? ''}`))].join('\n');
  assert.doesNotMatch(words, /AASLD|EASL|Baveno VII\b(?! ?I)|Baveno 7|ESGE|\bAGA\b/);
  for (const c of COURSES) assert.doesNotMatch(storyOf(c), /\{|NaN|undefined/, `${c.id}: every day in the story is filled in`);
});

test('the row says where the patient is today, in the model\'s numbers', () => {
  for (const { c, b, meta } of played) {
    assert.deepEqual(meta.state, stateOf(b.now, c.state));
    assert.ok(stateLine(meta.state).length <= 48, `${c.id}: one line on a phone (${stateLine(meta.state)})`);
  }
  // (a stent is in: the gradient is the PSG against its target of 12, F-17)
  assert.equal(stateLine(stateOf(by('hist-tips-narrowed').now, ['tips', 'ppg'])), `TIPS 8 mm, PSG ${by('hist-tips-narrowed').now.ppg.toFixed(1)} · high`);
  assert.equal(stateOf({ ...by('hist-bleed').now, tipsMm: null, ppg: 11.99 }, ['ppg'])[0]!.tone, undefined, 'under the red line it is not coloured');
  assert.equal(stateOf({ ...by('hist-bleed').now, tipsMm: 8, ppg: 11.9 }, ['ppg'])[0]!.tone, undefined, 'a stent gradient under its target of 12 is not coloured');
  assert.equal(lengthWords(120), '4 months in');
  assert.equal(lengthWords(30), '4 weeks in');
});

test('the little course: one portal vein pressure in about three days, and the steps in the course\'s words', () => {
  for (const { meta } of played) {
    assert.ok(meta.pv.length >= 20 && meta.pv.length <= 60);
    assert.ok(meta.marks.length >= 1 && meta.marks.every((m) => m.word && m.day >= 0 && m.day <= meta.days));
    assert.ok(Math.max(...meta.pv) <= meta.max);
  }
  assert.deepEqual(played[0]!.meta.marks.map((m) => m.word), ['Carvedilol', 'Scope', 'Bled', 'Banded', 'TIPS']);
});

// ---- the seven added on 24 Nov: each is held to the medicine it tells ----
const every = (b: Baked, f: (v: Record<string, number>, day: number) => boolean) => b.days.every((d) => f(d.v, d.day));
const pr = (e: EntryOut) => e.params as { drugs: Record<string, boolean>; tips: { on: boolean }; occluded: Record<string, boolean>; gestation: number; cirrhosis: number; diuretics: boolean };
const bandDays = (b: Baked) => b.entries.filter((e) => e.action && /^Band/.test(e.label)).map((e) => e.day);
const gaps = (d: number[]) => d.slice(1).map((x, i) => x - d[i]!);

test('Bleed, TIPS in 24 hours: a vasoactive drug and a band the same day, a pre-emptive TIPS within 72 hours (Child-Pugh B, active bleeding), no beta-blocker, PPG under 12 after', () => {
  const b = by('hist-bleed-tips');
  const bleed = find(b, (e) => e.evId === 'VARIX_RUPTURE')!, vaso = find(b, (e) => e.step === 'vasoactive')!, band = find(b, (e) => e.step === 'band')!, tips = find(b, (e) => e.step === 'tips')!, conf = find(b, (e) => e.step === 'confusion')!;
  assert.equal(bleed.sev, 'critical');
  assert.equal(vaso.day, bleed.day);
  assert.equal(band.day, bleed.day);
  assert.ok(tips.day - bleed.day <= 1, 'within 24 hours');
  assert.ok(at(b, bleed.day - 1).ppg > 12, 'over 12 before');
  assert.ok(b.now.tipsMm === 8 && b.now.ppg < 12, `PPG ${b.now.ppg} after the TIPS`);
  assert.equal(pr(tips).drugs[BLEED.vasoactive.drug], false, 'the vasoactive drug is over in 2 to 5 days');
  assert.equal(pr(tips).drugs.carvedilol, false);
  assert.ok(conf.day > tips.day, 'the confusion comes after the TIPS');
  assert.ok(b.now.ascitesL < at(b, bleed.day - 1).asc, 'the fluid went down after the TIPS');
});

test('Hepatitis C cured: carvedilol first, a direct-acting antiviral for 12 weeks, SVR12 12 weeks later; the gradient falls but is still 10 or more, so carvedilol goes on', () => {
  const b = by('hist-hcv');
  const carv = find(b, (e) => e.step === 'carvedilol')!, daa = find(b, (e) => e.step === 'daa')!, svr = find(b, (e) => e.step === 'svr')!;
  assert.ok(carv.day < daa.day);
  assert.equal(svr.day - daa.day, 24 * 7, '12 weeks of treatment and 12 weeks more: SVR12');
  assert.equal(Math.round(b.now.hvpg) >= 10, true, `CSPH persists (HVPG ${b.now.hvpg})`);
  assert.ok(b.now.hvpg < at(b, carv.day - 1).hvpg - 1.5, 'lower than before the cure and the drug');
  assert.ok(b.now.meds.includes('Carvedilol'));
  assert.ok((b.snap.params as { cirrhosis: number }).cirrhosis < 0.7, 'the fibrosis regressed in the model');
  assert.ok(every(b, (v) => v.asc < 0.5), 'compensated throughout: no ascites');
});

test('Alcohol, abstinent: the cause removed, the fluid goes, diuretics stop only after it, and recompensation is called more than six months on (Baveno VIII 7.4d)', () => {
  const b = by('hist-alcohol');
  const ab = find(b, (e) => e.step === 'abstain')!, off = find(b, (e) => e.step === 'diurOff')!, rc = find(b, (e) => e.step === 'recomp')!;
  assert.ok(ab.day <= 1);
  assert.ok(at(b, 0).asc > 0.5, 'decompensated: there was ascites');
  assert.ok(at(b, off.day - 1).asc < 0.1, 'the diuretics stop only when the fluid is gone');
  assert.ok(rc.day - off.day > 182, 'recompensation: more than 6 consecutive months off diuretics, with the cause removed (Baveno VIII 7.4d; Baveno VII asked for 12)');
  assert.ok(every(b, (v, d) => d < off.day || v.asc < 0.5), 'the fluid does not come back off diuretics');
  assert.ok(b.now.ascitesL < 0.1 && b.now.hvpg < at(b, 0).hvpg - 5);
  assert.ok((b.snap.params as { albumin: number }).albumin >= 3.5, 'the albumin is back to normal');
  assert.equal(pr(find(b, (e) => e.step === 'diurOff')!).diuretics, false);
  assert.equal(b.now.tipsMm, null);
});

test('PSVD: the HVPG is normal (under 5) on every day and the PPG is not; a bleed, a band and a vasoactive drug that day, a beta-blocker after, banding every 2 to 4 weeks', () => {
  const b = by('hist-psvd');
  assert.ok(every(b, (v) => v.hvpg < 5), 'normal HVPG throughout');
  // (over 10, the level of clinically significant portal hypertension: on carvedilol, whose blood-pressure effect was retuned on 28 Nov, C8, the PSVD patient's PPG falls to about 11)
  assert.ok(every(b, (v, d) => d < 25 || v.ppg > 10), 'the portal vein gradient stays high (but for the days on the vasoactive drug)');
  const bleed = find(b, (e) => e.evId === 'VARIX_RUPTURE')!, vaso = find(b, (e) => e.step === 'vasoactive')!, carv = find(b, (e) => e.step === 'carvedilol')!;
  assert.equal(vaso.day, bleed.day);
  assert.ok(carv.day - vaso.day >= 2 && carv.day - vaso.day <= 5, 'the vasoactive drug runs 2 to 5 days');
  const g = gaps(bandDays(b));
  assert.ok(bandDays(b).length >= 3 && g.every((x) => x >= BLEED.evl.minWeeks * 7 && x <= BLEED.evl.maxWeeks * 7), `bands ${BLEED.evl.interval} (${g})`);
  assert.equal(b.now.tipsMm, null);
});

test('BRTO: a gastric varix bleeds, the shunt is closed within days, the esophageal varices that follow are treated with carvedilol and bands every 2 to 4 weeks', () => {
  const b = by('hist-brto');
  const bleed = find(b, (e) => e.evId === 'VARIX_RUPTURE')!, brto = find(b, (e) => e.step === 'brto')!, carv = find(b, (e) => e.step === 'carvedilol')!;
  assert.equal(bleed.label, 'Gastric varix ruptured');
  assert.ok(brto.day - bleed.day <= 7);
  assert.equal(pr(brto).occluded.C5, true, 'the gastrorenal shunt is occluded');
  assert.ok(find(b, (e) => e.kind === 'event' && /esophageal varices/i.test(e.label) && e.day > brto.day), 'the model raises the esophageal varices after it');
  // (The route through the varix and its shunt closed (glue on the varix, then the BRTO) raises the portal pressure over the day before the bleed. In the model the glue
  // already shuts the varix's only inflow (C2), so the gastrorenal shunt carries nothing by the BRTO and the rise comes with the glue; until engine 6abeae3 the BRTO's day
  // seemed to raise it, but that was octreotide stopping, whose effect now fades within days (6 Dec 2026). PPG 18.2 the day before the bleed, 19.7 five days after the BRTO.)
  assert.ok(at(b, brto.day + 5).ppg > at(b, bleed.day - 1).ppg + 1, 'the portal pressure rises once the varix and its shunt are closed');
  assert.ok(carv.day > brto.day);
  const g = gaps(bandDays(b));
  assert.ok(bandDays(b).every((d) => d > brto.day) && g.every((x) => x >= BLEED.evl.minWeeks * 7 && x <= BLEED.evl.maxWeeks * 7), `bands ${BLEED.evl.interval}, after the BRTO (${g})`);
});

// (primary prophylaxis is a beta-blocker or band ligation, not both: owner, 1 Dec 2026, Pregnancy slide 5; her CSPH calls for the beta-blocker, so the course has no bands)
test('Pregnancy: propranolol in the second trimester (14 to 27 weeks) and no bands, delivery at term, and the varices were bigger in the pregnancy than before it', () => {
  const b = by('hist-pregnancy'), c = COURSES.find((x) => x.id === 'hist-pregnancy')!, r = c.ramps![0]!;
  const wk = (d: number) => r.a + (r.b - r.a) * (d - r.from) / (r.to - r.from);
  const prop = find(b, (e) => e.step === 'prop')!, del = find(b, (e) => e.step === 'delivery')!;
  assert.ok(wk(prop.day) >= 14 && wk(prop.day) < 28, 'second trimester');
  assert.ok(!c.steps.some((s) => (s as { act?: string }).act === 'band'), 'a beta-blocker or bands, not both');
  assert.equal(pr(prop).drugs.propranolol, true);
  assert.equal(pr(prop).drugs.carvedilol, false, 'propranolol is the usual choice');
  assert.equal(wk(del.day), 38, 'delivered at term');
  assert.equal((b.snap.params as { gestation: number }).gestation, 0);
  assert.ok(at(b, prop.day - 1).var > at(b, 0).var, 'the varices grew with the pregnancy');
  assert.ok(at(b, del.day + 5).var < at(b, del.day - 1).var, 'and shrank after the delivery');
});

test('Cardiac cirrhosis: the HVPG is normal throughout, the wedged and free pressures are high, diuretics, then the heart treated and the congestion and the fluid fall', () => {
  const b = by('hist-cardiac');
  const hf = find(b, (e) => e.step === 'hf')!;
  assert.ok(every(b, (v) => v.hvpg < 5), 'HVPG stays normal');
  assert.ok(at(b, 0).whvp > 18, 'the wedged pressure is high with the right atrium');
  assert.ok(b.now.ascitesL < at(b, 0).asc / 2, 'the fluid is less than half of what it was');
  assert.ok(at(b, hf.day + 100).whvp < at(b, hf.day - 1).whvp - 2, 'congestion falls after the repair');
  assert.equal((b.snap.params as { tr: number }).tr < 0.5, true);
  assert.equal(b.now.tipsMm, null, 'a TIPS is never the answer to a failing heart');
});
