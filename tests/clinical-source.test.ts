// The clinical source (src/clinical/source.ts) is the one place a clinical constant is said, with the statement it comes from. A talk's words are plain text (read aloud, and data), so
// this test is what keeps every deck, history, chart, About line and tutorial page equal to it. Two owner rulings of 2 Dec 2026 are pinned here as general rules, over every file that
// carries words, not over the lines found that day (review findings F-14 and F-15; root causes R2 and R3: "no single source for clinical facts", "clinical wording guarded by tests without sources").
//   F-14  the pre-emptive TIPS HVPG criterion is "≥20 mmHg" (Baveno VIII 5.31), never ">20" or "more than 20"; the comparison is made in one function, ptipsByHvpg.
//   F-16  a history that calls its ascites REFRACTORY climbs the diuretic ladder to the maximum before its first tap, and the fluid is back within 4 weeks of each tap (the ascites talk's definition).
//   F-15  octreotide is the vasoactive drug the histories give (terlipressin named once, as the alternative outside the US); the antibiotic's duration and the banding interval are the talks' and the
//         histories' one value.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { expandFactText } from '../src/clinical/expand.ts';

// (a file's words are read with the facts table filled in, as a talk prints them: the source holds {fact:key} where a clinical number is)
const readWords = (p: string): string => expandFactText(readFileSync(p, 'utf8'));
import { join } from 'node:path';
import { PTIPS_HVPG } from '../src/engine/hales/portal/pressure-cuts.js';
import { ascitesGrade } from '../src/engine/hales/portal/metrics.js';
import { PTIPS, BLEED, ANTIBIOTIC_LINE, DIURETICS, DIURETICS_PANE, diureticRung, ptipsByHvpg } from '../src/clinical/source.ts';
import { COURSES } from '../src/ui/histories/courses.ts';
import { LOAD } from '../src/ui/histories/index.generated.ts';
import type { Baked } from '../src/ui/histories/types.ts';

/** Every file that carries words a learner reads or hears: the talks, the say lines, the app's own screens, the baked histories, the tutorial. */
function wordFiles(): { path: string; text: string }[] {
  const out: { path: string; text: string }[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); } else if (/\.(ts|tsx|js|json)$/.test(e.name)) out.push({ path: p, text: readWords(p) });
    }
  };
  for (const d of ['src/decks', 'src/ui', 'tutorial']) walk(d);
  return out.filter((f) => !f.path.startsWith('src/engine'));
}
const FILES = wordFiles();
const lines = (re: RegExp) => FILES.flatMap((f) => f.text.split('\n').flatMap((l, i) => [...l.matchAll(re)].map((m) => ({ at: `${f.path}:${i + 1}`, m, line: l }))));

test('F-14: the pre-emptive TIPS criterion is the engine\'s 20 and is met AT 20 (Baveno VIII 5.31 "HVPG ≥20 mmHg at the time of AVB")', () => {
  assert.equal(PTIPS.hvpg, 20);
  assert.equal(PTIPS.hvpg, PTIPS_HVPG, 'the number is the engine\'s, not a second copy');
  assert.equal(PTIPS.sign, '≥');
  assert.equal(PTIPS.cut, '≥20 mmHg');
  assert.equal(PTIPS.phrase, 'an HVPG ≥20 mmHg');
  assert.equal(PTIPS.spoken, 'an HVPG of 20 mmHg or more');
  // (the source's own record: the statement, the quoted words and what was read, so a wording is never a bare assertion)
  assert.equal(PTIPS.source.guideline, 'Baveno VIII');
  assert.equal(PTIPS.source.statement, '5.31');
  assert.ok(PTIPS.source.full.includes(PTIPS.source.wording) && PTIPS.source.wording === 'HVPG ≥20 mmHg at the time of AVB');
  assert.match(PTIPS.source.citation, /10\.1016\/j\.jhep\.2026\.07\.030/);
  assert.match(PTIPS.source.checked, /pre-proof/);
  assert.equal(ptipsByHvpg(19.9), false);
  assert.equal(ptipsByHvpg(20), true, 'an HVPG of exactly 20 meets it');
  assert.equal(ptipsByHvpg(20.1), true);
  // (a reading counts as its tile prints it: 19.96 prints 20.0)
  assert.equal(ptipsByHvpg(19.96), true);
  assert.equal(ptipsByHvpg(19.94), false);
});

test('F-14: no deck, chart, screen, history or tutorial page writes the criterion as ">20" or "more than 20"; the engine\'s comparison is only ever made by ptipsByHvpg', () => {
  // (a portal PRESSURE above 20 in the right-heart-failure patient is a different statement, not the HVPG criterion)
  const OK_LINE = /portal pressure is >20 mmHg/;
  const bad = [
    ...lines(/(?<![\w≥])>\s?20 mmHg/g).filter((x) => !OK_LINE.test(x.line)),
    ...lines(/HVPG[^."\n]{0,25}?(?:more than|above|over|greater than)\s?20 mmHg/g),
  ].map((x) => `${x.at}: ${x.m[0]}`);
  assert.deepEqual(bad, []);
  // (nothing compares an HVPG with the engine's constant on its own: that is how ">" crept in)
  assert.deepEqual(lines(/[<>]=?\s*PTIPS_HVPG|PTIPS_HVPG\s*[<>]/g).map((x) => x.at), []);
});

test('F-14: the criterion is said in the source\'s words where the talks state it (a cut-off cell, a phrase), at least in the places that carried it', () => {
  const cuts = lines(/"cut": "([^"]*20 mmHg)"/g);
  // (two since 286eba807, 11 Dec: the third table's cell reads the fact table with {fact:tips.preemptive.hvpg}, so it is not typed text)
  assert.ok(cuts.length >= 2, `${cuts.length} criteria tables carry the HVPG cut-off`);
  for (const c of cuts) assert.equal(c.m[1], PTIPS.cut, c.at);
  const said = lines(/an HVPG (?:≥20 mmHg|of 20 mmHg or more)/g);
  assert.ok(said.length >= 8, `${said.length} sentences say the criterion in the source's words`);
  for (const s of said) assert.ok(s.m[0] === PTIPS.phrase || s.m[0] === PTIPS.spoken, s.at);
});

test('F-15: every history that has a bleed gives octreotide (the engine\'s id), its dose, and terlipressin only as the named alternative outside the US', () => {
  const steps = COURSES.flatMap((c) => c.steps.filter((s) => s.id === 'vasoactive').map((s) => ({ c, s })));
  assert.ok(steps.length >= 4, 'four bleeding histories');
  for (const { c, s } of steps) {
    const drugs = (s.set as { drugs: Record<string, boolean> }).drugs;
    assert.deepEqual(Object.keys(drugs), [BLEED.vasoactive.drug], `${c.id}: the step starts the source's drug`);
    assert.equal(drugs[BLEED.vasoactive.drug], true);
    assert.equal(s.label, BLEED.vasoactive.label);
    assert.ok(s.detail!.includes(BLEED.vasoactive.dose), `${c.id}: the dose is the source's`);
    assert.ok(s.detail!.includes(BLEED.vasoactive.alternativeNote), `${c.id}: terlipressin is named as the non-US alternative`);
    assert.ok(!/terlipressin/i.test(s.detail!.replace(BLEED.vasoactive.alternativeNote, '')), `${c.id}: terlipressin only inside that note`);
  }
  // (and no course turns terlipressin on, at a step of any kind)
  for (const c of COURSES) for (const s of c.steps) assert.ok(!(s.set as { drugs?: Record<string, boolean> } | undefined)?.drugs?.terlipressin, `${c.id} ${s.id}`);
  // (the talks lead with the same drug: the bleed talk's own dose is the source's)
  const talk = readWords('src/decks/rw/copied/variceal-bleed.ts');
  assert.ok(talk.includes('a 50 µg IV bolus, then 25 to 50 µg/h'));
});

test('F-15: one antibiotic duration. The histories and every talk, note and chart that gives the days of antibiotic prophylaxis give the source\'s', () => {
  assert.match(ANTIBIOTIC_LINE, new RegExp(`${BLEED.antibiotic.drug}, ${BLEED.antibiotic.dose}, for ${BLEED.antibiotic.duration}\\.$`));
  // (a trial card gives the arms a trial used, 7 days of ceftriaxone against norfloxacin among them: a trial's design is the trial's, not the app's regimen)
  const given = lines(/(?:ceftriaxone|antibiotic)[^.\n"]{0,140}?(?:up to|for) (\d+) days/gi).filter((x) => !x.at.startsWith('src/ui/charts/trial/trials.generated.ts'));
  assert.ok(given.length >= 4, `${given.length} places give the days of antibiotics`);
  for (const g of given) assert.equal(Number(g.m[1]), BLEED.antibiotic.maxDays, `${g.at}: ${g.m[0]}`);
});

test('F-15: one banding interval. Histories, talks and the flowchart say "every 2 to 4 weeks" (Baveno VIII Fig. 3; owner, 11 Dec), and a history\'s gaps between bands sit inside it', () => {
  const every = lines(/(?:every|spaced) (\d)(?: to |–|-)(\d) weeks/g);
  assert.ok(every.length >= 8, `${every.length} places give the banding interval`);
  for (const e of every) assert.deepEqual([Number(e.m[1]), Number(e.m[2])], [BLEED.evl.minWeeks, BLEED.evl.maxWeeks], `${e.at}: ${e.m[0]}`);
  // (the PSVD course states the interval; the BRTO course says "a month on", which is inside it)
  const band2 = COURSES.find((c) => c.id === 'hist-psvd')!.steps.find((s) => s.id === 'band2')!;
  assert.ok(band2.detail!.includes(BLEED.evl.interval));
});

test('F-16: the diuretic ladder is the talk\'s (100:40 mg, doubled to 400 and 160) and the Ascites pane names the range, not one starting dose', () => {
  assert.deepEqual(DIURETICS.ladder.map((r) => [r.spironolactone, r.furosemide]), [[100, 40], [200, 80], [400, 160]]);
  assert.ok(DIURETICS.ladder.every((r) => r.spironolactone / r.furosemide === 2.5), 'the 100:40 ratio holds on every rung');
  assert.equal(DIURETICS.refractoryWeeks, 4);
  assert.match(diureticRung(2), /spironolactone 400 mg \+ furosemide 160 mg/);
  assert.match(DIURETICS_PANE.sub, /100–400 mg.*40–160 mg/);
  const talk = readWords('src/decks/ag/ascites.copied.ts');
  assert.ok(talk.includes('both are increased in a 100:40 ratio to 400 and 160 mg/day'), 'the ascites talk says the same ladder');
  assert.ok(talk.includes('recurs within 4 weeks of LVP despite maximum diuretic doses'), 'and the same definition of refractory');
  const pane = readWords('src/ui/tests/abdomen/model.ts');
  assert.ok(!/furosemide 40 mg'/.test(pane), 'the pane no longer states the starting dose as the dose');
});

test('F-16: any history that says "refractory" has climbed to the maximum dose before its first tap, and the fluid is back within 4 weeks of every tap, on the model\'s own record', async () => {
  const refractory = COURSES.filter((c) => /refractory/i.test([c.name, c.story, ...c.steps.map((s) => `${s.label ?? ''} ${s.detail ?? ''}`)].join(' ')));
  assert.ok(refractory.length >= 1, 'the Refractory ascites history is still there');
  const max = diureticRung(DIURETICS.ladder.length - 1);
  for (const c of refractory) {
    const taps = c.steps.filter((s) => s.act === 'paracentesis');
    assert.ok(taps.length >= 1, `${c.id}: a refractory history taps`);
    const top = c.steps.find((s) => s.note && s.note.detail.toLowerCase().includes(max));
    assert.ok(top, `${c.id}: a step says the maximum dose (${max})`);
    assert.ok(top!.day < taps[0]!.day, `${c.id}: the maximum dose is reached before the first tap`);
    const rungs = DIURETICS.ladder.map((_, i) => c.steps.find((s) => s.note?.detail.toLowerCase().includes(diureticRung(i))));
    assert.ok(rungs.every(Boolean) && rungs.every((r, i) => i === 0 || r!.day > rungs[i - 1]!.day), `${c.id}: every rung of the ladder is climbed in order`);
    // (the model's belly, as the chart draws it: within 4 weeks of a tap, and before anything else is done to it (a TIPS), the fluid recurs as the definition says, Grade 2 or 3 again,
    // and at least the grade it had before the tap, on the engine's own grading (metrics.js ascitesGrade, the Ascites card's word). Not a share of the litres before the tap: since
    // engine 6abeae3 the belly refills more slowly (4.1 L before, 3.0 L four weeks after), and the definition is the grade that recurs, not the volume that returns)
    const b: Baked = await LOAD[c.id]!();
    const asc = (d: number) => b.days.filter((x) => x.day <= d).pop()!.v.asc as number;
    const grade = (litres: number) => ascitesGrade(litres * 1000).grade;
    const nextDo = (day: number) => Math.min(...c.steps.filter((s) => s.day > day && (s.set || s.act)).map((s) => s.day), Infinity);
    for (const t of taps) {
      const before = asc(t.day - 1), until = Math.min(t.day + DIURETICS.refractoryWeeks * 7, nextDo(t.day) - 1);
      const back = Math.max(...Array.from({ length: until - t.day }, (_, i) => asc(t.day + 1 + i)));
      const w = `${c.id}: Day ${t.day}, ${before} L (Grade ${grade(before)}) before the tap and at most ${back} L (Grade ${grade(back)}) after, to Day ${until}`;
      assert.ok(before > 1 && asc(t.day) < 0.5 * before, `${w}: a large-volume tap`);
      assert.ok(grade(back) >= Math.max(2, grade(before)), `${w}: the fluid recurs, Grade 2 or 3, within ${DIURETICS.refractoryWeeks} weeks`);
    }
  }
});
