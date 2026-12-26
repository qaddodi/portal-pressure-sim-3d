// The clinical facts table (src/clinical/facts.ts; docs/clinical-facts.md): every dose, duration, threshold and definition is typed once, with its source, and read everywhere else.
// What this holds, in the order a change would break it:
//   1. the table is well formed (a key, a printed text, a one-sentence meaning, a source, a check that says how far the source has been read, and typed forms to refuse);
//   2. a number the engine also holds (the CSPH line, the stiffness cut-offs) is the engine's own, so the words and the model cannot disagree;
//   3. a {fact:key} token names a key, every key is read somewhere, and no talk, say line or About page reaches a reader with a token left in it;
//   4. no fact's typed form appears outside the table beyond the counts in tests/clinical-typed-allow.json (it only goes down), and every other clinical quantity typed on a surface that
//      carries clinical words (the talks, say lines, histories, About, handout: a trial result, a case value, a model output) is listed in tests/clinical-figures-inventory.json, which is pinned:
//      adding, removing or changing one fails until the list is rewritten on purpose (scripts/clinical-guard.mjs says where each one is);
//   5. a reviewer's sign-off (src/clinical/signoff.json) is keyed to the fact it read: it names a key that exists and the number and source as they were when read, so a changed number or source shows as unreviewed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { FACTS, FACT_KEYS, fact, factKeyOf, factPill, factText, factValue, isFactKey } from '../src/clinical/facts.ts';
import { expandFactText, expandFactsIn } from '../src/clinical/expand.ts';
import { AG_LOADERS } from '../src/decks/ag/raw.ts';
import { HP_LOADERS } from '../src/decks/hp/raw.ts';
import { RW_LOADERS } from '../src/decks/rw/kit/index.ts';
import { NW_LOADERS } from '../src/decks/nw/raw.ts';
import { SAY } from '../src/decks/say/index.ts';
import { ABOUT, PRIVACY } from '../src/ui/shell/about.ts';
import { factFields } from '../scripts/fact-fields.mjs';
import { signoffHash, checkOf, CHECKS, STATUSES, compare, compareInventory, countTyped, inventory, pinnedInventory, srcFiles, typedAllow } from '../scripts/clinical-guard.mjs';
import { HVPG_CUTS } from '../src/engine/hales/portal/pressure-cuts.js';
import { LSM_CUTS } from '../src/engine/hales/portal/lsm-cuts.js';
import { SSM_CUTS } from '../src/engine/hales/portal/ssm-cuts.js';

const root = new URL('..', import.meta.url);

test('the table is well formed: every fact has a key, its text, its meaning, a source and an honest check', () => {
  assert.ok(FACT_KEYS.length >= 10, 'the table is not empty');
  for (const key of FACT_KEYS) {
    const f = fact(key);
    assert.ok(/^[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(key), `${key}: keys are lower-case words joined by dots`);
    assert.ok(f.text.trim() === f.text && f.text.length > 0, `${key}: a printed text`);
    assert.ok(/^[A-Z].*\.$/.test(f.means), `${key}: the meaning is one plain sentence`);
    assert.ok(f.source.doc && f.source.ref, `${key}: a source document and the statement in it`);
    assert.ok(f.source.quote === null || f.source.quote.length > 8, `${key}: a quote is the source's own words or null until copied`);
    assert.ok(new Set(CHECKS).has(checkOf(key)), `${key}: check`);
    if (checkOf(key) === 'conflict') assert.ok(f.note && f.note.length > 20, `${key}: a check of "conflict" says why in a note`);
    if (f.guardedBy) { assert.equal(f.guard.length, 0, `${key}: a fact held by ${f.guardedBy} has no guard of its own`); assert.ok(existsSync(new URL(f.guardedBy, root)), `${key}: ${f.guardedBy} exists`); }
    else assert.ok(f.guard.length > 0, `${key}: the typed forms the guard refuses`);
    for (const g of f.guard) assert.doesNotThrow(() => new RegExp(g, 'gu'), `${key}: guard ${g} is a regular expression`);
    const nums = typeof f.value === 'number' ? [f.value] : [...f.value];
    // (a renamed engine export would print "≥undefined mmHg", and that text carries its value too)
    assert.ok(nums.every(Number.isFinite) && !/undefined|NaN/.test(`${f.text} ${f.means}`), `${key}: a number that is not there: "${f.text}"`);
    for (const n of nums) assert.ok(f.text.replace(/,/g, '').includes(String(n)), `${key}: the printed text "${f.text}" carries its value ${n}`);
  }
});

// One key per meaning (owner's review 13 Dec 2026, recs 4.2): two keys that print the same text from the same source are one fact typed twice, and the second is a trap. Five keys named
// "every 6 months" printed "6 months", so a sentence that read the wrong one said "stop his visits 6 months". The word that makes a duration read ("every", "within", "at least",
// "up to", "in") is part of the fact, so a sentence can never lose it.
test('no two facts print the same text from the same source: one key per meaning', () => {
  const seen = new Map<string, string>(), twins: string[] = [];
  for (const key of FACT_KEYS) {
    const f = fact(key), id = `${f.text} | ${f.source.doc} | ${f.source.ref}`;
    const first = seen.get(id);
    if (first) twins.push(`${first} and ${key} both print "${f.text}" from ${f.source.doc} ${f.source.ref}`);
    else seen.set(id, key);
  }
  assert.deepEqual(twins, [], 'merge these into one key (src/clinical/figures.ts) and point every {fact:key} at it');
});

test('a duration fact carries its own "every", "within", "at least", "up to" or "in": the sentence around it never supplies the word', () => {
  const WORDS: Record<string, string> = { every: 'every', within: 'within', atleast: 'at least', upto: 'up to', in: 'in' };
  const wrong: string[] = [];
  for (const key of FACT_KEYS) {
    const lead = key.split('.')[1]?.split('-')[0] ?? '';
    const word = WORDS[lead];
    if (word && !fact(key).text.startsWith(`${word} `)) wrong.push(`${key} prints "${fact(key).text}", not "${word} ..."`);
  }
  assert.deepEqual(wrong, [], 'a key named every-/within-/atleast-/upto-/in- prints that word as part of its text');
});

// The two sentences the review found broken, and the whole class: after the facts are filled in, no talk, say line or About page says a duration's word twice ("every every 6 months")
// or lets a duration fact stand in a sentence that reads no verb or preposition before it, which the old bare "6 months" did ("stop his visits 6 months").
test('every sentence reads: no doubled "every", "within", "at least", "up to" or "in" around a duration, and the two broken questions say their interval', async () => {
  const strings: string[] = [];
  const collect = (v: unknown): void => {
    if (typeof v === 'string') strings.push(v);
    else if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === 'object') Object.values(v).forEach(collect);
  };
  for (const load of Object.values({ ...AG_LOADERS, ...HP_LOADERS, ...RW_LOADERS, ...NW_LOADERS })) collect(await load());
  collect(SAY);
  const doubled = strings.filter((s) => /\b(every|within|at least|up to|in) \1\b/i.test(s));
  assert.deepEqual(doubled, [], 'a sentence types the word a duration fact already carries');
  const all = strings.join('\n');
  assert.ok(all.includes('can stop his visits every 6 months and his HCC surveillance imaging'), 'recompensation: the visits question names its interval');
  assert.ok(all.includes('can recanalize the portal vein within 6 months'), 'prehepatic: the recanalization line names its window');
});

test('a fact the engine also holds is the engine\'s own number', () => {
  assert.equal(factValue('csph.hvpg'), HVPG_CUTS.red);
  assert.equal(factValue('lsm.rulein'), LSM_CUTS.ruleIn);
  assert.equal(factValue('ssm.rulein'), SSM_CUTS.ruleIn);
  assert.equal(factValue('ssm.spare'), SSM_CUTS.spareScope);
});

test('{fact:key} prints the table\'s text, as words or as the outlined cut-off, and an unknown key is an error', () => {
  assert.equal(expandFactText('HVPG {fact:csph.hvpg} is CSPH'), `HVPG ${factText('csph.hvpg')} is CSPH`);
  assert.equal(expandFactText('is {fact:csph.hvpg|pill}.'), `is ${factPill('csph.hvpg')}.`);
  assert.equal(expandFactText('no token'), 'no token');
  assert.throws(() => expandFactText('{fact:not.a.key}'), /not in the clinical facts table/);
  // (the walk copies what it changes and shares the rest)
  const keep = { a: ['x'], b: { c: 1 } };
  const out = expandFactsIn({ ...keep, d: '{fact:csph.hvpg}' });
  assert.equal(out.d, factText('csph.hvpg'));
  assert.equal(out.a, keep.a);
  assert.equal(out.b, keep.b);
});

const walk = (v: unknown, at: string, out: string[]): void => {
  if (typeof v === 'string') { if (/\{fact:/.test(v)) out.push(at); return; }
  if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`, out);
};

test('no token reaches a reader: every talk module, every say line and both About pages come out with their facts filled in', async () => {
  const left: string[] = [];
  for (const [id, load] of Object.entries({ ...AG_LOADERS, ...HP_LOADERS, ...RW_LOADERS })) walk(await load(), id, left);
  walk(SAY, 'say', left); walk(ABOUT, 'about', left); walk(PRIVACY, 'privacy', left);
  assert.deepEqual(left, [], 'a data file holds a {fact:key} and does not wrap its export in expandFactsIn (src/clinical/expand.ts)');
});

test('every {fact:key} in the source names a key, and every key is read somewhere', () => {
  const used = new Set<string>(), bad: string[] = [];
  for (const f of [...srcFiles(), 'src/clinical/model-limits.ts']) {   // (the limit lines are words a reader sees)
    const text = readFileSync(new URL(f, root), 'utf8');
    for (const m of text.matchAll(/\{fact:([\w.-]+)(?:\|pill)?\}/g)) { used.add(factKeyOf(m[1]!)); if (!isFactKey(m[1]!)) bad.push(`${f}: ${m[1]}`); }
    for (const m of text.matchAll(/\bfact(?:Text|Value|Pill)?\(\s*'([\w.-]+)'/g)) { used.add(factKeyOf(m[1]!)); if (!isFactKey(m[1]!)) bad.push(`${f}: ${m[1]}`); }
  }
  assert.deepEqual(bad, [], 'these tokens name no fact');
  assert.deepEqual(FACT_KEYS.filter((k) => !used.has(k) && !FACTS[k].guardedBy), [], 'these facts are read nowhere: a fact in the table is a fact some words print (delete it or use it)');
});

test('no fact is typed anywhere but the table beyond what is already counted (the counts only go down)', () => {
  const { over, under } = compare(countTyped(FACTS), typedAllow(), 'typed');
  assert.deepEqual(over, [], 'a clinical number is typed outside src/clinical/facts.ts: write {fact:key} (or factText(\'key\') in code) instead; if the number is new, add it to the table first, with its source');
  assert.deepEqual(under, [], 'fewer typed forms than the allowance: lower it with node scripts/clinical-guard.mjs --update');
});

test('every clinical quantity typed on a word surface is in the pinned inventory, and nothing in it has moved (a rule is a fact; the rest is pinned)', () => {
  const { added, removed } = compareInventory(inventory(), pinnedInventory());
  assert.deepEqual(added, [], 'a quantity was typed in the words: if it is a dose, a duration, a threshold or a definition, put it in the table with its source and read it with {fact:key}; if it is a trial result, a case value or a model output, run node scripts/clinical-guard.mjs --inventory and review the diff');
  assert.deepEqual(removed, [], 'a pinned quantity is gone or changed: run node scripts/clinical-guard.mjs --inventory so the list says what the words say, and review the diff');
});

// Owner ruling (2 Dec 2026): the spleen stiffness cut-off is ">55 kPa" everywhere, as statement 1.16c reads (Baveno VIII Figs. 1 and 2 print "≥55"). The cut is read from the engine's own
// SSM_CUTS, so the model, the chart marks and the words cannot drift apart; the only sentence that may say "≥55" is one that names the figure's printing.
test('the SSM rule-in cut is ">55 kPa" in the table, the model, the chart marks and every word surface (only a sentence naming the figure may say "≥55")', async () => {
  assert.equal(factText('ssm.rulein'), '>55 kPa');
  assert.equal(factValue('ssm.rulein'), 55);
  const { ssmZone } = (await import('../src/engine/hales/portal/ssm-cuts.js')) as { ssmZone: (v: number) => string };
  assert.equal(ssmZone(55), 'gray', 'a spleen stiffness of exactly 55 is not above the cut');
  assert.equal(ssmZone(55.1), 'in');
  const bad: string[] = [];
  for (const rel of srcFiles().filter((r) => !r.startsWith('src/engine/') && /\.(ts|tsx|js)$/.test(r))) {
    const text = expandFactText(readFileSync(new URL(rel, root), 'utf8'));
    for (const m of text.matchAll(/[^.\n]*(?:≥|>=|&ge;)\s?55(?![\d%])[^.\n]*/g)) {
      if (!/kPa|SSM|spleen/i.test(m[0]) || /prints|Fig\./.test(m[0])) continue;
      bad.push(`${rel}: ${m[0].trim().slice(0, 100)}`);
    }
  }
  assert.deepEqual(bad, [], 'the spleen stiffness cut-off is written >55 kPa: read {fact:ssm.rulein}');
});

test('a reviewer\'s sign-off names a fact that exists and the fact as it was when read; a changed fact is listed as unreviewed', (t) => {
  type Record1 = { name: string; date: string; hash: string; status?: string; source?: string; quote?: string };
  const signoff = JSON.parse(readFileSync(new URL('src/clinical/signoff.json', root), 'utf8')) as Record<string, Record1>;
  const hash = (key: string) => signoffHash(fact(key as never));
  const stale: string[] = [], unknown: string[] = [];
  for (const [key, s] of Object.entries(signoff)) {
    if (!isFactKey(key)) { unknown.push(key); continue; }
    assert.ok(s.name && /^\d{4}-\d{2}-\d{2}$/.test(s.date), `${key}: a reviewer's name and the date read (YYYY-MM-DD)`);
    if (s.hash !== hash(key)) stale.push(key);
  }
  assert.deepEqual(unknown, [], 'sign-off for a key that is not in the table');
  assert.deepEqual(stale, [], 'these facts changed after their reviewer read them: ask for the review again, then put the new hash in src/clinical/signoff.json');
  // (the worklist an outside clinician is given, by key; it is printed with the run, never a failure)
  const todo = FACT_KEYS.filter((k) => !signoff[k]);
  t.diagnostic(`clinical facts: ${FACT_KEYS.length}; signed off: ${FACT_KEYS.length - todo.length}; unreviewed: ${todo.length}`);
  // A source-check record (16 Dec 2026) carries its verdict: llm-source-check (was 'verified'), recite (right number, wrong cite), partial, mismatch, unsourced or model (the app's own number).
  const STATUS = STATUSES;
  const tally: Record<string, number> = {};
  for (const [key, s] of Object.entries(signoff)) {
    if (s.status === undefined) continue;
    assert.ok(new Set(STATUS).has(s.status), `${key}: status is one of ${STATUS.join(', ')}`);
    assert.ok(s.source && s.quote !== undefined, `${key}: a source-check record names its source and the words read`);
    tally[s.status] = (tally[s.status] ?? 0) + 1;
  }
  t.diagnostic(`source checks: ${Object.entries(tally).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  for (const k of FACT_KEYS.filter((k) => checkOf(k) === 'conflict')) t.diagnostic(`CONFLICT for the owner: ${k}: ${FACTS[k].note}`);
});

test('a fact\'s check is derived from its sign-off record and says what the reader was: an AI source check, never a person (audit F-8)', () => {
  const signoff = JSON.parse(readFileSync(new URL('src/clinical/signoff.json', root), 'utf8')) as Record<string, { name: string; status?: string; source?: string; quote?: string }>;
  assert.ok(!Object.values(signoff).some((s) => s.status === 'verified'), 'the word "verified" read as a person\'s review: the record says llm-source-check');
  for (const [key, s] of Object.entries(signoff)) {
    assert.ok(s.status && new Set(STATUSES).has(s.status), `${key}: a status the check derivation knows (${STATUSES.join(', ')})`);
    if (s.status === 'llm-source-check') assert.ok(/\b(?:Claude|Codex AI)\b/.test(s.name) && s.source && s.quote, `${key}: an AI source check names its reader, its source and the words it read`);
  }
  for (const k of FACT_KEYS) {
    assert.ok(!('check' in FACTS[k]), `${k}: a fact holds no typed check; it is read from signoff.json`);
    assert.equal(checkOf(k), signoff[k] ? checkOf(k) : 'unchecked', `${k}: no record, unchecked`);
    assert.ok(new Set(CHECKS).has(checkOf(k)), k);
  }
  assert.equal(checkOf('csph.hvpg'), 'llm-source-check');
  assert.ok(FACT_KEYS.some((k) => checkOf(k) === 'unchecked') || FACT_KEYS.every((k) => signoff[k]), 'a fact with no record is unchecked');
});

test('a reviewer\'s sign-off covers the number and its source, not the plain-words meaning (19 Dec 2026)', () => {
  const f = fact('albumin.dose-1p5-gkg');
  const h = signoffHash(f);
  assert.equal(signoffHash({ ...f, means: 'A different plain sentence about 1.5 g/kg.', note: 'a note', check: 'conflict' }), h, 'rewording the meaning keeps the review');
  assert.notEqual(signoffHash({ ...f, text: '1.6 g/kg' }), h, 'a changed text is unreviewed');
  assert.notEqual(signoffHash({ ...f, value: 2 }), h, 'a changed value is unreviewed');
  assert.notEqual(signoffHash({ ...f, source: { ...f.source, ref: 'another statement' } }), h, 'a changed source is unreviewed');
  assert.notEqual(signoffHash({ ...f, also: [{ doc: 'x', ref: 'y', quote: null }] }), h, 'an added source is unreviewed');
});

test('the built table drops what the page never reads and keeps every fact\'s text, value and unit (scripts/fact-fields.mjs)', async () => {
  const entry = fileURLToPath(new URL('src/clinical/facts.ts', root));
  const out = await build({
    configFile: false, logLevel: 'silent', plugins: [factFields()],
    build: { write: false, minify: false, lib: { entry, formats: ['es'], fileName: 'facts' } },
  });
  const [{ output }] = out as { output: { code: string }[] }[];
  const built = (await import(`data:text/javascript,${encodeURIComponent(output[0]!.code)}`)).FACTS as Record<string, Record<string, unknown>>;
  assert.deepEqual(Object.keys(built), FACT_KEYS);
  for (const k of FACT_KEYS) {
    const { text, value, unit } = FACTS[k];
    assert.deepEqual({ ...built[k] }, { text, value, unit }, k);
  }
});
