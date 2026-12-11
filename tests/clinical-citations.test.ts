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
  const { CAUSE_TREATED: ct } = await import('../src/decks/ag/cause-treated.copied.ts');
  const { TIPS_CANDIDACY: tc } = await import('../src/decks/rw/copied/tips-candidacy.ts');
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
