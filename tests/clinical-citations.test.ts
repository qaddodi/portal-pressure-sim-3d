// The clinical facts table cites what the source says (external review of 3 Dec 2026, 01-clinical H2, C1 to C31; 11-code-health CH-07; owner rulings Q11 and Q12).
//   1. A Baveno ref names statements ("5.31", "1.16b", "RA5.10", "Fig. 3", "Table S1"), never a stray number scraped from a talk ("0.62", "16.5") and never a numbered table:
//      Baveno VIII has no Table 1 to 3 (its text cites only Supplementary Table S1), so "Baveno VIII Table 3" names nothing.
//   2. A fact's meaning and its guard carry the fact's own value, so a number held by the engine (the CSPH line, the stiffness cut-offs) cannot be typed a second time and drift (CH-07).
//   3. A renamed key (RENAMED in facts.ts) lives only while some talk still reads it.
//   4. The NSBB response is two rules (owner, 11 Dec 2026, replacing Q12): {fact:nsbb.response} before a bleed, {fact:nsbb.response.after-bleed} after one, each built from its halves.
//   5. The words that cite what the source does not say only go down, talk by talk, to zero (the talks are owned by their deck threads; CEILING below is lowered as they land).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FACTS, FACT_KEYS, RENAMED, factText, isFactKey, type Fact } from '../src/clinical/facts.ts';
import { srcFiles } from '../scripts/clinical-guard.mjs';
import { budgetTable } from './budgets.ts';

const root = new URL('..', import.meta.url);
const BAVENO = /^Baveno (?:VI|VII|VIII)$/;
// a statement of a Baveno report: panel 1 to 9, statement 1 to 99, an optional letter; a research-agenda item; a figure; a supplementary table
const STATEMENT = /^(?:[1-9]\.[1-9]\d?[a-z]?|RA[1-9]\.[1-9]\d?|Fig\. [1-9]|Table S[1-9])$/;
const sources = (f: Fact) => [f.source, ...(f.also ?? [])];

test('a Baveno ref names statements, never a stray number from a talk and never a numbered table', () => {
  const bad: string[] = [];
  for (const k of FACT_KEYS) for (const src of sources(FACTS[k])) {
    if (/\bTable [0-9]/.test(src.ref)) bad.push(`${k}: "${src.ref}" names a numbered table`);
    if (!BAVENO.test(src.doc)) continue;
    // the statements are the ref's numbers: "as the talks cite it: 5.31, 5.33" or "1.16b" or "the HVPG response (…)" (words only)
    const nums = src.ref.replace(/^as the talks cite it: /, '').match(/\b(?:RA)?\d+(?:\.\d+)?[a-z]?\b|Fig\. \d+|Table S\d+/g) ?? [];
    for (const n of nums) if (!STATEMENT.test(n)) bad.push(`${k}: ${src.doc} "${n}" is not a statement number`);
    // (a number scraped from the talk is the fact's own value, not a statement: "6.25" for a 6.25 mg dose, UI review W-25)
    const own = (typeof FACTS[k].value === 'number' ? [FACTS[k].value] : [...FACTS[k].value]).map(String);
    for (const n of nums) if (own.includes(n)) bad.push(`${k}: ${src.doc} "${n}" is the fact's own value, not a statement`);
  }
  assert.deepEqual(bad, []);
});

test('a fact\'s meaning and its guard carry its own value, so a number is never typed twice (CH-07)', () => {
  const bad: string[] = [];
  const has = (text: string, n: number) => new RegExp(`(?<![\\d.])${String(n).replace('.', '\\.')}(?![\\d])`).test(text.replace(/(\d),(?=\d{3}\b)/g, '$1'));
  for (const k of FACT_KEYS) {
    const f = FACTS[k];
    const vals = typeof f.value === 'number' ? [f.value] : [...f.value];
    for (const v of vals) {
      if (!has(f.means, v)) bad.push(`${k}: the meaning does not say ${v}`);
      // a guard's own source text, with its regex escapes read as the characters they match
      for (const g of f.guard) if (!has(g.replace(/\\(.)/g, '$1'), v) && !has(g.replace(/\\(.)/g, '$1'), v / 1000)) bad.push(`${k}: guard ${g} does not carry ${v}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('a renamed key names a fact in the table, is not itself a fact, and lives only while a talk still reads it', () => {
  const read = new Set<string>();
  for (const f of srcFiles()) {
    const text = readFileSync(new URL(f, root), 'utf8');
    for (const m of text.matchAll(/\{fact:([\w.-]+)(?:\|pill)?\}|\bfact(?:Text|Value|Pill)?\(\s*'([\w.-]+)'/g)) read.add((m[1] ?? m[2])!);
  }
  for (const [old, now] of Object.entries(RENAMED)) {
    assert.ok(isFactKey(now) && Object.hasOwn(FACTS, now), `${old} -> ${now}: the new key is a fact`);
    assert.ok(!Object.hasOwn(FACTS, old), `${old}: a renamed key is not a fact of its own`);
    assert.ok(read.has(old), `${old}: nothing reads the old key any more; delete it from RENAMED in src/clinical/facts.ts`);
  }
});

test('the NSBB response is two rules (owner, 11 Dec 2026): 10% or 12 mmHg before a bleed (Baveno VI, kept by Baveno VIII), 20% or 12 mmHg after one (Feu 1995)', () => {
  assert.equal(factText('nsbb.response'), 'a fall of 10% or more or an HVPG of 12 mmHg or less');
  assert.equal(factText('nsbb.response.after-bleed'), 'a fall of 20% or more or an HVPG of 12 mmHg or less');
  assert.equal(factText('nsbb.response.primary'), '≥10%');
  assert.equal(factText('nsbb.response.secondary'), '≥20%');
  assert.equal(factText('nsbb.response.hvpg'), '≤12 mmHg');
  assert.equal(FACTS['nsbb.response'].source.doc, 'Baveno VI');
  assert.match(FACTS['nsbb.response'].source.quote ?? '', /in the setting of primary prophylaxis/);
  assert.equal(FACTS['nsbb.response.after-bleed'].source.doc, 'Feu 1995');
  assert.match(FACTS['nsbb.response.after-bleed'].source.ref, /PMID 7564785/);
  // the 12 mmHg line is the post-TIPS target only (owner ruling Q11)
  assert.equal(factText('psg.target'), '<12 mmHg');
  assert.equal(FACTS['psg.target'].source.doc, 'Baveno VII');
});

// The words that cite something the source does not say. Each count is today's, across src/ (the engine's pinned copy and the trial tables, which quote a paper's own
// Table 3, are left out); a count may fall, never rise. Lower it here when a talk lands its fix; at zero, the pattern stays at zero.
const CEILING: { id: string; what: string; re: RegExp }[] = [
  { id: 'table-3', what: '"Table 3" (Baveno VIII has no numbered tables: cite the statement that says it, 01-clinical table B)', re: /\bTable 3\b/g },
  { id: 'post-cure-lsm-12', what: 'the post-cure LSM <12 kPa rule (Baveno VII 3.7; Baveno VIII 7.19 is LSM <10, or <15 with SSM <25)', re: /\{fact:lsm\.lt-12-kpa\}|LSM <12 kPa/g },
  { id: 'erythromycin-minutes-typed', what: 'erythromycin minutes typed, not {fact:erythromycin.before-endoscopy} (Baveno VIII 5.20: 30 to 90)', re: /30 to (?:90|120) minutes before (?:the )?endoscopy/g },
  { id: 'trial-age-typed', what: 'the trials\' age typed, not {fact:tips.preemptive.trial-age}', re: /(?:enrolled patients|aged?) (?:<|under )75\b/g },
  { id: 'stiffness-rule-after-cure', what: 'the 7.19 stiffness rule applied after cure in a patient who never decompensated (owner ruling W-16, 4 Dec)', re: /rules CSPH out after cure|by Baveno VIII 7\.19|The same 7\.19 cut-offs rule CSPH out after cure/g },
  { id: '4-13-strong-recommendation', what: '"4.13 is a strong recommendation" (4.13 reads "should be considered")', re: /4\.13 is a strong recommendation/g },
  { id: 'ppg-12-bleeding-cutoff', what: 'a PPG of 12 mmHg as a bleeding cut-off, as a token or as an outlined pill (Q11: it is the post-TIPS target only; UI review W-17)', re: /\{fact:ppg\.ge-12-mmhg\}|\{(?:>=|≥)12 mmHg\}/g },
  {
    id: 'response-20-pct-secondary',
    what: 'a 20% response typed by an old key (since 11 Dec the after-bleed rule is {fact:nsbb.response.after-bleed}, its fall {fact:nsbb.response.secondary})',
    re: /\{fact:(?:fall\.ormore-20-pct|fall\.under-20-pct|share\.ge-20-pct|hvpgfall\.ge-10-pct)\}/g 
  },
];

test('the words that cite what the source does not say only go down', (t) => {
  const files = srcFiles().filter((r) => !r.startsWith('src/engine/') && !r.startsWith('src/clinical/') && !r.endsWith('trials.generated.ts') && /\.(ts|tsx|js|json)$/.test(r))
    .map((r) => [r, readFileSync(new URL(r, root), 'utf8')] as const);
  const over: string[] = [];
  const MAX = budgetTable(import.meta.url, 'CEILING');
  for (const { id, what, re } of CEILING) {
    const max = MAX[id]!;
    const at = files.flatMap(([r, text]) => [...text.matchAll(re)].map(() => r));
    if (at.length > max) over.push(`${what}: ${at.length} > ${max} (${[...new Set(at)].join(', ')})`);
    if (at.length) t.diagnostic(`left to fix: ${what}: ${at.length} in ${[...new Set(at)].join(', ')}`);
    else if (max > 0) t.diagnostic(`fixed everywhere, lower its ceiling to 0: ${what}`);
  }
  assert.deepEqual(over, []);
});

// The owner's rulings of 4 Dec on the UI review's cards, in the words of every slide that teaches them (the path charts too, which srcFiles leaves out).
test('owner rulings W-16 and W-26: no stiffness rule after cure in a never-decompensated patient; the 10 Dec ruling: a preemptive TIPS asks for age <75 (Baveno VIII Fig. 3 footnote)', async () => {
  const { CAUSE_TREATED: ct } = await import('../src/decks/ag/cause-treated.ts');
  const { TIPS_CANDIDACY: tc } = await import('../src/decks/rw/kit/tips-candidacy.ts');
  const words = (d: { slides: unknown[]; checks?: unknown }) => JSON.stringify([d.slides, d.checks]);
  const cause = words(ct as never);
  assert.ok(!/7\.19\)?[^"]{0,40}rules? CSPH out|that rules CSPH out after cure/.test(cause), 'cause-treated: 7.19 is not applied to the cured man');
  assert.match(cause, /no non-invasive rule after cure/);
  const cand = tc as unknown as { slides: { id: string; line?: string; question?: string }[] };
  const preAge = cand.slides.find((s) => s.id === 'pre-age')!;
  assert.match(preAge.line!, /for now she has carvedilol and banding/);
  assert.ok(!/she\b/i.test(cand.slides.find((s) => s.id === 'rescue')!.question!), 'the rescue patient is not the 79-year-old');
  for (const f of ['src/ui/charts/path/algos/bleed.generated.js', 'src/ui/charts/path/algos/gastric.generated.js', 'src/ui/charts/path/path-data.generated.js']) {
    const src = readFileSync(new URL(f, root), 'utf8');
    assert.ok(/\b[Aa]ged? <75/.test(src) && !/no age limit|at any age/.test(src), `${f}: a TIPS asks for age <75`);
  }
});

test('covered TIPS comparisons name the indication and distinguish spontaneous overt HE from repeat paracentesis', async () => {
  const { TIPS_COMPLETE } = await import('../src/decks/rw/kit/tips-complete.ts');
  const { TIPS_CANDIDACY } = await import('../src/decks/rw/kit/tips-candidacy.ts');
  const { ENCEPHALOPATHY } = await import('../src/decks/ag/encephalopathy.ts');
  const diameter = String(TIPS_COMPLETE.slides.find((s) => s.id === 'diameter')?.notes);
  const bleeding = String(ENCEPHALOPATHY.slides.find((s) => s.id === 'tips')?.notes);
  const ascites = String(TIPS_CANDIDACY.slides.find((s) => s.id === 'price')?.notes);
  for (const text of [diameter, bleeding]) {
    const claim = text.split('.').find((sentence) => sentence.includes('variceal rebleeding') && sentence.includes('less spontaneous overt'));
    assert.match(claim ?? '', /8 mm[^.]*10 mm[^.]*similar rebleeding/);
    assert.match(text, /PMID 28506905/);
  }
  for (const text of [diameter, ascites]) {
    assert.match(text, /refractory ascites[^.]*repeat paracentesis/);
    assert.match(text, /PMID (20537753|28121521)/);
  }
  for (const deck of [TIPS_COMPLETE, TIPS_CANDIDACY, ENCEPHALOPATHY]) {
    assert.doesNotMatch(JSON.stringify(deck), /without losing control of the ascites|smaller stent also lowers the risk/i);
  }
});

test('the hemoglobin refill interval is only a model illustration, never a waiting period for endoscopy', async () => {
  const { VARICEAL_BLEED } = await import('../src/decks/rw/kit/variceal-bleed.ts');
  const { BLEED_72H } = await import('../src/decks/nw/bleed-72h.ts');
  const time = factText('interval.range-24-to-72-hours');
  const notes = String(VARICEAL_BLEED.slides.find((s) => s.id === 'minutes')?.notes);
  assert.ok(notes.includes('model illustrates hemodilution over ' + time));
  assert.ok(!JSON.stringify(BLEED_72H).includes(time));
});

test('the acute and chronic PVT cases define cavernous transformation by collateral vessels around the thrombosed vein', async () => {
  const { DECK } = await import('../src/decks/hp/data/prehepatic.ts');
  const acute = String(DECK.slides.find((s) => s.id === 'anticoag')?.notes);
  const chronic = String(DECK.slides.find((s) => s.id === 'cavernoma')?.line);
  assert.match(acute, /Cavernous transformation means [^.]*venous channels[^.]*around the thrombosed portal vein/);
  assert.match(chronic, /cavernoma[^.]*collaterals[^.]*around the occluded vein/);
  assert.match(acute, /untreated simulation[^.]*within 6 months/);
});

test('About explains the wall stress condition for spontaneous rupture even with a low HVPG', async () => {
  const { ABOUT } = await import('../src/ui/shell/about.ts');
  const page = JSON.stringify(ABOUT.body);
  assert.match(page, /spontaneous bleeding enabled[^.]*rupture[^.]*wall stress[^.]*tear point[^.]*HVPG <12 mmHg/);
  assert.doesNotMatch(page, /no variceal rupture at an HVPG/);
});

test('the smaller tap discussion distinguishes the high-risk groups from the trial population', async () => {
  const { ASCITES } = await import('../src/decks/ag/ascites.ts');
  const notes = String(ASCITES.slides.find((s) => s.id === 'lvp')?.notes);
  const discussion = notes.split(factText('volume.lt-5-l'))[1] ?? '';
  assert.match(discussion, /weak recommendation to consider albumin[^.]*ACLF[^.]*or a high risk of acute kidney injury after paracentesis .*?PMID 33067334/);
  assert.match(discussion, /randomized trial in patients with ACLF[^.]*circulatory dysfunction \(PMID 31849085\)/);
  assert.doesNotMatch(discussion, /albumin is optional/);
});

test('the TIPS ascites slide distinguishes the simulated change from clinical need for repeat taps', async () => {
  const { TIPS_CANDIDACY } = await import('../src/decks/rw/kit/tips-candidacy.ts');
  const notes = String(TIPS_CANDIDACY.slides.find((s) => s.id === 'price')?.notes);
  assert.match(notes, /simulation[^.]*ascites decreases[^.]*without disappearing/);
  assert.match(notes, /refractory ascites[^.]*still need paracentesis months later[^.]*PMID 32039356/);
  assert.doesNotMatch(notes, /80%|4(?: to |–)6 months|fluid stops forming/);
});

test('the change-from-healthy chart teaches an approximation in its equations, labels and narration', async () => {
  const { DECK } = await import('../src/decks/hp/data/hyperdynamic.ts');
  const { SAY } = await import('../src/decks/say/index.ts');
  for (const id of ['rest', 'resist']) {
    const slide = DECK.slides.find((s) => s.id === id)!;
    assert.match(slide.eq?.[0] ?? '', /<mo>≈<\/mo>/);
    assert.match(slide.eq?.[1] ?? '', /approximately/);
    assert.match(String(slide.notes), /right atrial pressure/);
    assert.doesNotMatch(String(slide.notes), /SVR = MAP ÷ CO|≥65 mmHg/);
  }
  assert.match(SAY.hyperdynamic!.rest!, /pressure drop.*right atrium/);
  assert.match(SAY.hyperdynamic!.resist!, /cannot exclude heart failure/);
});

test('the meal examples distinguish healthy portal flow from the smaller response possible in cirrhosis', async () => {
  const { CIRCUIT } = await import('../src/decks/ag/circuit.ts');
  const { DOPPLER } = await import('../src/decks/ag/doppler.ts');
  const { SAY } = await import('../src/decks/say/index.ts');
  for (const deck of [CIRCUIT, DOPPLER]) {
    const meal = deck.slides.find((s) => s.id === 'meal')!;
    assert.match(String(meal.notes), /cirrhosis[^.]*PMID 8939220/);
    assert.doesNotMatch([meal.line, meal.notes, SAY[deck.id]!.meal].join(' '), /40(?:%? to |–)80%/);
  }
  assert.match(SAY.doppler!.meal!, /fasting.*mask slow flow/);
});

test('the MASLD case keeps the beta-blocker citation separate from HCC surveillance and avoids a universal weight-loss target', async () => {
  const { TEN_YEARS } = await import('../src/decks/rw/kit/ten-years.ts');
  const { OVERLAY } = await import('../src/decks/overlay.ts');
  const first = TEN_YEARS.slides.find((s) => s.id === 'd0')!;
  assert.doesNotMatch(String(first.notes), /weight.loss target|7 to 10%/);
  assert.match(String(first.notes), /surveillance interval[^.]*PMID 37199193/);
  const commit = OVERLAY['ten-years/d0']!.interact!.commit;
  assert.ok(commit.kind === 'choose');
  const why = commit.options.find((option) => option.right)!.why;
  assert.match(why, /carvedilol[^.]*Baveno VIII 3\.16\)\./);
  assert.ok(why.includes('ultrasound and AFP ' + factText('surveillance.every-6-months')));
  assert.doesNotMatch(why, /ultrasound[^.]*Baveno/);
});
