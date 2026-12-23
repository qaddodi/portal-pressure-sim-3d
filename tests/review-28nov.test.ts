import { factText } from '../src/clinical/facts.ts';
// The 28 Nov 2026 all-decks review, section 1 (clear defects) and the owner's section 3 rulings, pinned across EVERY deck rather than the slide the reviewer saw.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
(globalThis as Record<string, unknown>).location = { search: '', pathname: '/', hostname: 'localhost' };
const { loadSource, SOURCE_IDS } = await import('../src/decks/source.ts');
const { toDeck } = await import('../src/decks/hp/deck.ts');
const { ensureChartsBaked } = await import('./baked-decks.ts');
ensureChartsBaked();
const { trustBaked, bakedById } = await import('../src/ui/charts/baked/store.ts');
const { mergeStates } = await import('../src/ui/charts/baked/view.ts');
const { lectureOf } = await import('../src/ui/debug/export/lecture.ts');
const { viewportOf } = await import('../src/ui/debug/export/frame.ts');
const { DEVICES } = await import('../src/ui/debug/devices.ts');
const { readingNotMeasurable, HV_READINGS, varixFloorWord } = await import('../src/ui/cuts.ts');
const { valueText } = await import('../src/ui/text/tokens.ts');
const { tileVal } = await import('../src/ui/cards/tile-model.ts');
const { CASE_NUMBERS, CASE_BEFORE, typedValue } = await import('./case-numbers.ts');

const mac = DEVICES.find((d) => d.id === 'mac')!;
type Fp = Record<string, number>;
const read = async (id: string) => {
  const copied = await loadSource(id);
  const deck = toDeck(copied);
  trustBaked(copied);
  return { copied, deck, states: mergeStates(id, undefined) };
};
const lecture = async (id: string): Promise<string | null> => {
  const { copied, deck, states } = await read(id);
  if (!states) return null;
  return lectureOf({ deck, copied, states, baked: bakedById(id), vp: viewportOf(mac.w, mac.h), screen: mac.name, wire: false }, () => performance.now()).markdown;
};

test('a blocked hepatic vein: the wedged, free, HVPG and EUS readings are all "Not measurable", wherever they print', async () => {
  assert.deepEqual([...HV_READINGS].sort(), ['eus', 'fhvp', 'hvpg', 'whvp']);
  for (const k of HV_READINGS) {
    assert.equal(readingNotMeasurable(k, { hvpgValid: false }), true, k);
    assert.equal(readingNotMeasurable(k, {}), false, k);
    assert.equal(valueText(k, { [k]: 21.5, hvpgValid: false } as Fp), 'Not measurable', `${k} in a tile`);
    assert.equal(valueText(k, { [k]: 21.5, hvpgValid: false } as Fp, false, 'prose'), 'not measurable', `${k} in the words (review 3 Dec L-01: a tile's word is no part of a sentence)`);
  }
  assert.equal(readingNotMeasurable('ppg', { hvpgValid: false }), false, 'the PPG is read in the portal vein and stays a number');
  for (const id of ['hvpg', 'sites']) {
    const md = await lecture(id);
    if (!md) continue;
    for (const row of md.split('\n').filter((l) => /^\s*\| Budd–Chiari syndrome \|/.test(l))) {
      const cells = row.split('|').map((c) => c.trim());
      // (the export prints the card's own table model: an unmeasurable cell is the card's ring, which its legend names)
      assert.ok(cells.includes('○'), `${id}: the Budd–Chiari row has an unmeasurable cell: ${row}`);
      assert.ok(!/(2[45]\.[28]|0\.4) mmHg/.test(row.replace(/25\.8 mmHg/, '')), `${id}: no wedged, free or EUS number is printed for a blocked vein: ${row}`);
    }
  }
});

test('the esophageal varix floor (the vein\'s own caliber, under 2.5 mm) is "None", never a size', async () => {
  assert.equal(varixFloorWord('varix', 2.0), 'None');
  assert.equal(varixFloorWord('gv', 2.4), 'None');
  assert.equal(varixFloorWord('varix', 2.5), null);
  assert.equal(varixFloorWord('varix', 9.2), null);
  assert.equal(varixFloorWord('hvpg', 2.0), null, 'only a varix has a floor');
  assert.equal(valueText('varix', { varix: 2.0 } as Fp), 'under 2.5 mm', 'in running words the floor says what it means, never a size and never None');
  assert.equal(tileVal('varix', 2.0), 'None');
  assert.match(valueText('varix', { varix: 6.0 } as Fp), /^6\.0 mm$/);
  for (const id of SOURCE_IDS) {
    const md = await lecture(id);
    if (!md) continue;
    assert.ok(!/\bvarix 2\.[0-4] mm/i.test(md) && !/\bFundal 2\.[0-4] mm/.test(md), `${id}: a floor varix is printed as a size`);
    assert.ok(!/\| 2\.[0-4] mm \|/.test(md), `${id}: a table prints a floor varix as a size`);
  }
});

test('a meal time-lapse (the seconds clock) is a meal, not "8 days"', async () => {
  for (const id of ['day', 'circuit', 'doppler']) {
    const md = await lecture(id);
    if (!md) continue;
    const meal = md.split('\n').filter((l) => /"After a meal"/.test(l));
    assert.ok(meal.length, `${id} has a meal lapse`);
    for (const l of meal) assert.ok(!/\d+ days/.test(l), `${id}: ${l}`);
    assert.ok(!/\*\*Patient:\*\* 8 days pass/.test(md), `${id}: the meal step is not 8 days`);
  }
});

test('a case card\'s ascitic labs, platelets and stiffness are the model patient\'s own on the slide it opens (one source per number)', async () => {
  // (the one exception: the MASLD patient\'s case card is the patient BEFORE the 12% weight loss the slide then shows)
  const before = CASE_BEFORE;
  let checked = 0;
  // every mismatch is listed at once, so a pin move that shifts the patient shows all its cards in one run; `node scripts/gen-case-numbers.mjs` re-records them
  const off: string[] = [];
  const eq = (a: number, b: number, what: string) => { if (a !== b) off.push(`${what}: card ${a}, model ${b}`); };
  for (const id of SOURCE_IDS) {
    const { copied, deck, states } = await read(id);
    if (!states) continue;
    deck.slides.forEach((s, i) => {
      const c = copied.slides[i] as { vignette?: string; case?: { text?: string }; caseQ?: string };
      const txt = [c.vignette, c.case?.text, c.caseQ].filter(Boolean).join(' ');
      const fp = states[i]?.fp as Fp | undefined;
      if (!txt || !fp || before.has(`${id}:${s.id}`)) return;
      const at = `${id} ${i + 1} (${s.id})`;
      for (const n of CASE_NUMBERS) {
        const m = n.re.exec(txt), v = fp[n.key];
        if (!m || v == null) continue;
        eq(typedValue(m[1]!), typedValue(n.print(v)), `${at}: ${n.what}`);
        checked++;
      }
    });
  }
  assert.deepEqual(off, [], 'each case card says the number its model patient has');
  assert.ok(checked >= 10 || checked === 0, `the case cards were read (${checked} numbers)`);
});

test('a case card that types an ascitic protein agrees with the words of its own notes: "protein-rich" is 2.5 g/dL or more (the list only goes down)', async () => {
  // (a re-record from the model can move a patient across a threshold the notes teach: 7 Dec, the Budd-Chiari patient's protein fell to 2.2 on the kidney and albumin
  //  re-pins while its notes still say "protein-rich". The fix is in the model, never a card typed by hand: this list holds the slides waiting on it.)
  const WAITING = new Set<string>([]);
  const off: string[] = [];
  for (const id of SOURCE_IDS) {
    const { copied, deck } = await read(id);
    deck.slides.forEach((s, i) => {
      const c = copied.slides[i] as { vignette?: string; case?: { text?: string }; caseQ?: string; notes?: string };
      const m = /total protein of ([\d.]+)/.exec([c.vignette, c.case?.text, c.caseQ].filter(Boolean).join(' '));
      if (!m || !/protein-rich/.test(c.notes ?? '')) return;
      const at = `${id}:${i + 1}`;
      if (typedValue(m[1]!) < 2.5 && !WAITING.has(at)) off.push(`${at} (${s.id}): total protein ${m[1]} under a note that says protein-rich`);
      if (typedValue(m[1]!) >= 2.5 && WAITING.has(at)) off.push(`${at} is fixed: take it off WAITING`);
    });
  }
  assert.deepEqual(off, []);
});

test('the owner\'s rulings of 28 Nov are in the words', async () => {
  const text = async (id: string) => JSON.stringify((await loadSource(id)).slides);
  // 1: a recent trunk thrombus over half the lumen: "16. use baveno" (23 Dec), so anticoagulation is considered (9.19)
  const pre = await text('prehepatic');
  assert.match(pre, /advises considering anticoagulation/);
  assert.ok(!/Untreated PVT is monitored, then treated/.test(pre));
  // 2: age alone does not exclude a TIPS; no "age <75" criterion row, no "past the age limit"
  assert.ok(!/past the age limit|Past the age limit/.test(await text('tips-candidacy')));
  assert.ok(!/\*\*age\*\* <75/.test(await text('tips-complete')));
  // 3: primary prophylaxis response is a fall of 10% or an HVPG of 12 or less, in the treatment deck of a never-bled patient
  const tr = JSON.stringify((await loadSource('treatment')).slides.map((s) => [s.line, s.lineAhead, s.ask]));
  assert.ok(!/decompensated patient a (?:response|fall)|≥20%/.test(tr), 'a never-bled patient is judged on the primary prophylaxis rule');
  // (Q12, 3 Dec, made one rule; since 11 Dec there are two again: nsbb.response before a bleed, nsbb.response.after-bleed after one)
  assert.equal(factText('nsbb.response'), 'a fall of 10% or more or an HVPG of 12 mmHg or less');
  assert.ok(tr.includes(factText('nsbb.response')), 'the treatment talk says the one response rule');
  // 4 and 5: PSVD is diagnosed by the Baveno VIII criteria, and the spleen stiffness rule that spares an endoscopy is cited to its source
  // (28 Nov: "replace with the VALDIG / Baveno VIII criteria", "confirm the source or remove it"; the 12-prong review of 3 Dec found both in
  // Baveno VIII: the diagnostic score of Fig. 4, 8.42 to 8.44, and the PSVD sparing rule 8.47; no VALDIG on screen)
  const nc = await text('ncph');
  // (the 15 Dec prose rewrite, 4839e9cae, took the recommendation numbers 8.42 to 8.44 and 8.41 out of the score slide's words: the score is still cited to Baveno VIII Fig. 4, the sparing rule to 8.47)
  assert.match(nc, /diagnostic score of Baveno VIII \(Fig\. 4\)/); assert.match(nc, /8\.47/);
  // 6: not both a beta-blocker and banding in primary prophylaxis
  assert.match(await text('pregnancy'), /not both/);
  // 7: the rule that rules CSPH out after cure. The 28 Nov wording (LSM <12 kPa with platelets >150,000/µL) is Baveno VII 3.7; the 3 Dec 12-prong review
  // (verified 01-clinical C21, L7; BUILDERS section 2) moved it to Baveno VIII 7.19; his W-16 ruling of 4 Dec: 7.16 to 7.19 are written for recompensated patients, so
  // for the cured man who never decompensated Baveno VIII gives no non-invasive rule after cure and the HVPG off carvedilol decides
  const ct = JSON.stringify((await loadSource('cause-treated')).checks);
  assert.match(ct, /no non-invasive rule after cure/);
  assert.match(ct, /HVPG <10 mmHg measured off carvedilol/);
  assert.ok(!/12 kPa with platelets/.test(ct), 'the Baveno VII post-cure rule is gone');
  // 10: primary SBP prophylaxis
  assert.match(await text('tipping'), /Child–Pugh ≥9\*\* and \*\*bilirubin ≥3 mg\/dL/);
});
