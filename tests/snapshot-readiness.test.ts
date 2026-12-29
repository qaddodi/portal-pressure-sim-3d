// Data that has not come blocks a capture; motion alone does not (src/debug/snapshot/readiness.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocksCapture, pendingWord, gradientReads } from '../src/debug/snapshot/readiness.ts';

test('decorative motion is drawn as it stands', () => {
  for (const w of ['moving: endo-scope', 'moving: chart:trial, card-rail', 'opacity is running on div.dk-card', 'a live strip is still filling', '']) assert.equal(blocksCapture(w), false, w);
});

test('a patient or a number that has not come blocks it, the 12 Dec TIPS candidacy slide among them', () => {
  for (const w of [
    "the figure has not reached the slide's state yet (its labels would print the slide before's patient)", 'the model is morphing', 'no card is up yet', 'the camera is moving',
    'a reading on a card is still "…" (its number has not arrived)', 'fonts are loading', 'a card is leaving', 'the Doppler is acquiring',
    'moving: endo-scope; the model is morphing',
  ]) assert.equal(blocksCapture(w), true, w);
});

test('a card that says it is working its numbers out is not a finished slide', () => {
  assert.equal(pendingWord('[data] Working this out for the patient on screen · HVPG'), 'Working this out for the patient on screen');
  assert.equal(pendingWord('[data] HVPG 14 mmHg'), '');
});

test('the pending words are the charts\' own wait words', async () => {
  const { WAIT_WORDS } = await import('../src/ui/charts/fit.ts');
  const { PENDING_WORDS } = await import('../src/debug/snapshot/readiness.ts');
  assert.ok(PENDING_WORDS.includes(WAIT_WORDS));
});

// (12 Dec, his run of c4ccb2f5: HVPG 11 was taken with the words at 11.2, 12.2 and 13.1 and the ladder at 3.2, 15.0 and 15.7)
import { inconsistentReads } from '../src/debug/snapshot/readiness.ts';
test('a slide whose words and ladder print different gradients is named', () => {
  const cards = '[teach] PRESINUSOIDAL What does the EUS-PPG span that the HVPG misses? The HVPG is 11.2 mmHg. The EUS-⁠PPG starts in the portal vein, and reads 12.2 mmHg, close to the PPG of 13.1 mmHg. | [ladder] PRE INTRA POST HVPG HVPG 3.2 3.2 EUS-PPG EUS-PPG 15.0 15.0 PPG PPG 15.7 15.7 Pressure from gut to heart: HVPG 3.2, EUS-PPG 15.0, PPG 15.7.';
  const bad = inconsistentReads(cards);
  assert.equal(bad.length, 3);
  assert.match(bad.join(' '), /HVPG is 11\.2 on the teach but 3\.2 on the ladder/);
});
test('one patient, or a threshold, or a comparison, is left alone', () => {
  assert.deepEqual(inconsistentReads('[teach] The HVPG is 3.2 mmHg, EUS-PPG reads 15.0, PPG of 15.7. | [ladder] HVPG 3.2 EUS-PPG 15.0 PPG 15.7'), []);
  assert.deepEqual(inconsistentReads('[teach] An HVPG of 10 mmHg is the cut. | [ladder] HVPG 3.2'), []);
  assert.deepEqual(inconsistentReads('[teach] HVPG 3.2 before, HVPG 11.2 after | [ladder] HVPG 3.2'), []);
});

test('a short phone reads the talk\'s baked states: the extra table cut takes the result of the part before it', async () => {
  const { decodeBakedStates } = await import('../src/decks/hp/baked-states.ts');
  const { encodeResults } = await import('../src/ui/charts/baked/store.ts');
  const { chainOf } = await import('../src/decks/hp/numbers.ts');
  const slide = (id: string) => ({ id, kicker: id, title: id, preset: 'healthy' }) as never;
  const base = [slide('a'), slide('summary')], phone = [slide('a'), slide('summary'), slide('summary-2')];
  const res = base.map((_, i) => ({ fp: { hvpg: i }, snap: { i } }) as never);
  const baked = encodeResults(chainOf(base), res);
  // (the deck at the cuts the build baked, kept beside the screen's when the talk loads: decks/overlay.ts cutFor)
  const { setBakedCut } = await import('../src/decks/hp/copied-of.ts');
  setBakedCut({ id: 'albumin', slides: base } as never);
  const out = decodeBakedStates({ id: 'albumin', slides: phone } as never, baked);
  assert.equal(out?.length, 3);
  assert.deepEqual(out?.[2], out?.[1]);
  assert.equal(decodeBakedStates({ id: 'sites', slides: phone } as never, baked), null, 'a talk whose baked cut is not known is not guessed at');
});

// (12 Dec, next-bleed 10: "the HVPG, and ten months later it is back at 7.3 mm" was read as an HVPG of 7.3 beside the ladder's 13.5; kPa and percent words the same)
test('a decimal in another unit is not a reading of a gradient', () => {
  const line = 'EVL shrinks the varix from 5.5 mm to 3.1 mm without lowering the HVPG, and ten months later it is back at 7.3 mm. Carvedilol moves him left, to 13.0 mmHg.';
  assert.deepEqual(inconsistentReads(`[teach] ${line} | [ladder] HVPG 13.5 mmHg`), []);
  assert.deepEqual(inconsistentReads('[teach] With the IVC web, LSM is 22.6 kPa and the HVPG 1.0 mmHg. | [ladder] HVPG 1.0'), []);
  assert.deepEqual(inconsistentReads('[teach] Spleen stiffness is 55.5 kPa with the HVPG normal, 2.0 mmHg. | [ladder] HVPG 2.0'), []);
  // (and a real disagreement in mmHg is still named)
  assert.equal(inconsistentReads('[teach] The HVPG is 7.3 mmHg. | [ladder] HVPG 13.5').length, 1);
});

// (12 Dec, his 70e26d70 run, circuit 8: "falls from a PPG of 17.5 without a stent to a PSG of 7.6", the 17.5 read at the slide before's state, beside the ladder's 7.6)
test('a reading taken from another slide\'s state is the comparison, not the slide\'s patient', () => {
  const cards = '[teach] A covered stent in parallel: the gradient falls from a PPG of 17.5 mmHg without a stent to a portosystemic gradient (PSG) of 7.6 mmHg. | [ladder] HVPG 7.2 PPG 7.6';
  assert.equal(inconsistentReads(cards).length, 1, 'without the other slide\'s values it is still named');
  assert.deepEqual(inconsistentReads(cards, { PPG: [17.5] }), []);
  // (and the slide's own value that disagrees is still caught beside one from elsewhere)
  assert.equal(inconsistentReads('[teach] from a PPG of 17.5 to a PPG of 9.0 | [ladder] PPG 7.6', { PPG: [17.5] }).length, 1);
});

// (12 Dec, his reviewer: PVT 4 "an HVPG of 3 mmHg" over a patient at 2.0; PVT 6 "At 3 months" under "six months": the question beat and the answer beat are one patient)
import { questionDisagrees } from '../src/debug/snapshot/readiness.ts';
test('a question card that names another gradient or another time than its slide is named', () => {
  assert.equal(questionDisagrees('Varices, splenomegaly and an HVPG of 3 mmHg. What does the HVPG tell you?', { hvpg: 2 }, 'What does the HVPG say?').length, 1);
  assert.equal(questionDisagrees('Varices, splenomegaly and a normal HVPG. What does the HVPG tell you?', { hvpg: 2 }, 'What does the HVPG say?').length, 0);
  assert.equal(questionDisagrees('At 3 months the vein is recanalized. Can it stop?', null, 'Can she stop at six months?').length, 1);
  assert.equal(questionDisagrees('At 6 months the vein is recanalized. Can it stop?', null, 'Can she stop at six months?').length, 0);
  assert.equal(questionDisagrees('The HVPG is 3 mmHg. Does that exclude it?', { hvpg: 3.2 }, 'x').length, 0, 'a whole number within a half');
});

// (12 Dec, his reviewer's fd652199: Recompensation 8 "the drug has held his HVPG under 10" over a state of 9.0 was read as an HVPG of 10: a bound is not a reading)
test('a bound in a question is met by the slide\'s state, not read as a measurement', () => {
  const q = 'He is recompensating on carvedilol, and the drug has held his HVPG under 10. May it be stopped on that reading?';
  assert.deepEqual(questionDisagrees(q, { hvpg: 9 }, 'x'), []);
  assert.equal(questionDisagrees(q, { hvpg: 11.4 }, 'x').length, 1, 'a state above the bound is still named');
  assert.deepEqual(questionDisagrees('An HVPG of at least 10 mmHg is CSPH. Is it?', { hvpg: 12.1 }, 'x'), []);
  assert.deepEqual(questionDisagrees('With an HVPG < 12 and a PPG above 5, is it safe?', { hvpg: 9, ppg: 7 }, 'x'), []);
  assert.equal(questionDisagrees('With an HVPG below 5, is it safe?', { hvpg: 9 }, 'x').length, 1);
  assert.deepEqual(questionDisagrees('Why can LSM rule CSPH in or out, yet not track an HVPG over 12?', { hvpg: 6.1 }, 'x'), [], 'what a measure can track is said of any patient (Stiffness 3, 13 Dec audit)');
});
test('a bound on a card is not a reading either', () => {
  assert.deepEqual(inconsistentReads('[teach] Carvedilol has held the HVPG under 9.5 mmHg. | [ladder] HVPG 9.1'), []);
  assert.equal(inconsistentReads('[teach] The HVPG is 7.3 mmHg. | [ladder] HVPG 9.1').length, 1);
});

import { flowTimeLabel } from '../src/ui/charts/flowtime/frame.ts';
test('a chart\'s reader label says where its series began and ended: the slide\'s state is the end (Choose the treatment 5.2, 13 Dec)', () => {
  const ser = { pv: [11.2, 10.9], flow: [0.9, 1.2], ax: { from: 0, end: 180 } } as never;
  const label = flowTimeLabel(ser, ['ppg', 'pvFlow'], 'days');
  assert.match(label, /ppg 11\.2 mmHg to 10\.9 mmHg/);
  assert.deepEqual(inconsistentReads(`[teach] Portal flow now 1.2 L/min, PPG 10.9 mmHg. | [ladder] ${label}`), []);
  // (a words card that really prints another gradient than the chart ends at is still named)
  assert.equal(inconsistentReads(`[teach] PPG 8.4 mmHg. | [ladder] ${label}`).length, 1);
});

test('a gradient\'s number is the one its own name stands before, never the next gradient\'s (13 Dec review: 13.5 against 13.2)', () => {
  // the Carvedilol same-patient slide holds an HVPG of 13.2 and an EUS-PPG of 13.5: a card that names one, then the other, says each once
  const ladder = '[ladder] HVPG CSPH 5 10 EUS-PPG 13.5 mmHg';
  assert.deepEqual([...gradientReads(ladder).get('EUS-PPG')?.get('ladder') ?? []], [13.5]);
  assert.equal(gradientReads(ladder).get('HVPG'), undefined, 'the EUS-PPG\'s 13.5 is not read as an HVPG');
  assert.deepEqual(inconsistentReads(`[teach] The HVPG is 13.2 mmHg | ${ladder}`), []);
  // a name with its own number is still read, whichever gradient comes before it
  assert.deepEqual([...gradientReads('[ladder] EUS-PPG 13.5 mmHg HVPG 13.2 mmHg').get('HVPG')?.get('ladder') ?? []], [13.2]);
});

test('a line that names the HVPG before the portal pressure is read as the HVPG (a title ending in HVPG once borrowed the pressure after it)', () => {
  const title = 'Breathing moves the portal pressure, not the HVPG', tile = '[ladder] HVPG 10.8 mmHg', away = { HVPG: [11.1] };
  assert.deepEqual(inconsistentReads(`[teach] ${title} The HVPG barely moves from 11.1 mmHg, and the mean portal pressure stays at 19.3 mmHg. | ${tile}`, away), []);
});

test('a study average and the portal pressure beside an HVPG label are not this patient’s HVPG (MASLD 6 and Two lesions 4 printed with no figure, 29 Dec)', () => {
  assert.deepEqual(inconsistentReads('[teach] Model limit: This HVPG is below the trial patients’ mean of 14.7 mmHg. | [ladder] HVPG 11.1 mmHg'), []);
  const axis = '8.0 HVPG, mmHg Portal pressure and hvpg over 90 days: portal pressure 25.7 mmHg to 37.1 mmHg, hvpg 8.1 mmHg to 8.0 mmHg';
  assert.deepEqual(inconsistentReads(`[teach] The HVPG stays at 8.0 mmHg. | [ladder] ${axis}`), []);
  assert.equal(inconsistentReads('[teach] The HVPG is 12.0 mmHg. | [ladder] HVPG 8.0 mmHg').length, 1);
});
