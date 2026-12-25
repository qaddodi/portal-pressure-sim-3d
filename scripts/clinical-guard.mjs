// The clinical facts table's two ratchets (review 2 Dec 2026, roadmap #13): a clinical number is typed ONCE, in src/clinical/facts.ts, and read everywhere else.
//   1. TYPED FORMS. Each fact carries `guard` patterns: the words around its number that make it THIS fact ("<90 mmHg", "fall of ≥10%"). Any file under src/ (the engine's pinned copy, the
//      generated files and the table itself excepted) may hold at most the count tests/clinical-typed-allow.json gives it, which is 0 for a file that is not listed. A migrated surface is at 0.
//   2. EVERY OTHER CLINICAL QUANTITY (the inventory). On the surfaces that carry clinical words (the talks, the say lines, the histories, About, the handout), a quantity with a clinical unit that
//      is not a reading's brace ({hvpg}) and not a fact token ({fact:key}) is a trial result, a patient's own value in a case, or a model output the slide describes: not a rule, so not a fact.
//      Each is listed in tests/clinical-figures-inventory.json with the two words before it and a kind (trial, case, model, teaching), and the list is PINNED: a quantity that is added, removed
//      or changed makes tests/clinical-facts.test.ts fail until `node scripts/clinical-guard.mjs --inventory` writes the new list, so it shows in the diff for a reviewer. A new dose, threshold or
//      duration is a rule: it goes into the table first and is read from it.
// Both lists only go down: `node scripts/clinical-guard.mjs --update` writes today's counts when they are lower, and refuses to write a higher one. Comments are not counted.
//   node scripts/clinical-guard.mjs            prints what is over its allowance (exit 1) and what is under (it should be lowered)
//   node scripts/clinical-guard.mjs --update   lowers the typed-form allowances
//   node scripts/clinical-guard.mjs --inventory   writes the pinned inventory from the words as they are (a deliberate act: the diff is the review)
//   node scripts/clinical-guard.mjs --register adds the typed forms of facts new to the table (their starting debt); nothing already allowed may grow
//   node scripts/clinical-guard.mjs --rebuild  writes the typed-form allowances from scratch (a total that grows is refused)
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

// What a reviewer's sign-off covers (his ruling, 19 Dec 2026: "narrow sign-off to numbers"): the number and its source. Rewording `means`, `note`, `check` or the guard keeps the review;
// a changed text, value, unit, source or extra source makes it unreviewed again.
export const signoffHash = (f) => createHash('sha256').update(JSON.stringify({ text: f.text, value: f.value, unit: f.unit, source: f.source, also: f.also ?? null })).digest('hex').slice(0, 12);

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');

// How far each fact's source has been read, DERIVED from the sign-off record (src/clinical/signoff.json) and nothing else (audit F-8, 20 Dec 2026): no second typed state to drift from it.
// No person has reviewed a fact in this app; the highest state is an AI model's source check. `recite` (right number, wrong cite) is a partial read; `mismatch` is a conflict.
export const CHECKS = ['unchecked', 'llm-source-check', 'partial', 'unsourced', 'model', 'conflict'];
const OF_STATUS = { 'llm-source-check': 'llm-source-check', partial: 'partial', recite: 'partial', unsourced: 'unsourced', model: 'model', mismatch: 'conflict' };
export const STATUSES = Object.keys(OF_STATUS);
const SIGNOFF = join(ROOT, 'src', 'clinical', 'signoff.json');
/** A fact's check from its record: 'unchecked' when it has none, or its record names no status. */
let signoffRecords;
export const checkOf = (key) => OF_STATUS[(signoffRecords ??= JSON.parse(readFileSync(SIGNOFF, 'utf8')))[key]?.status] ?? 'unchecked';
export const TYPED_ALLOW = join(ROOT, 'tests', 'clinical-typed-allow.json');
export const INVENTORY = join(ROOT, 'tests', 'clinical-figures-inventory.json');

/** Where the app's clinical words live: the number ratchet counts these files only. */
const isWordSurface = (r) => WORD_SURFACES.some((s) => r === s || (s.endsWith('/') && r.startsWith(s)));
export const WORD_SURFACES = ['src/decks/', 'src/ui/histories/courses.ts', 'src/ui/shell/about.ts', 'src/ui/deck/handout.ts'];
/** Files that are not words or not ours to edit: the engine's pinned copy, generated and baked files, the table itself. */
const SKIP = (rel) => rel.startsWith('src/engine/hales/') || rel.startsWith('src/clinical/') || /\.(generated|baked)\.|\/baked\//.test(rel) || /\.(png|jpg|svg|woff2?|bin|glb|json)$/.test(rel);

const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

export const QUANTITY = new RegExp(
  '(?<![\\w.,])[<>≥≤]?\\d+(?:[.,]\\d+)?(?:\\s?(?:to|–|-)\\s?\\d+(?:[.,]\\d+)?)?\\s?'
  + '(?:mmHg|kPa|mcg|µg|mg(?:/(?:dL|kg|d|day))?|g/(?:dL|kg|L|day)|g|hours?|days?|weeks?|months?|years?|mL|L|cm/s|%|IU|units?)(?![\\w/])', 'gu');
/** A reading's brace ({hvpg}, {hvpg@y2-hvpg}, {hvpg:0}) and a fact token say no number of their own. */
const READING_OR_FACT = /\{(?:fact:[\w.-]+(?:\|pill)?|[a-z]\w*(?:[:@][\w-]+)?)\}/g;

function listFiles(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) listFiles(p, out);
    else if (/\.(ts|tsx|js|mjs)$/.test(n)) out.push(p);
  }
  return out;
}
export const srcFiles = (root = ROOT) => listFiles(join(root, 'src')).map((p) => relative(root, p).split('\\').join('/')).filter((r) => !SKIP(r)).sort();

/** { key: { file: count } } of the typed forms of each fact's guard patterns. */
export function countTyped(facts, root = ROOT) {
  const out = {};
  // (a patch's `from: '...'` anchor quotes the text it replaces, so it must be typed as that text reads once the talk has loaded)
  const noAnchors = (t) => t.split('\n').filter((l) => !/\bfrom: ['"`]/.test(l)).join('\n');
  const files = srcFiles(root).map((f) => [f, strip(noAnchors(readFileSync(join(root, f), 'utf8')))]);
  for (const [key, fact] of Object.entries(facts)) {
    const res = fact.guard.map((g) => new RegExp(g, 'gu'));
    for (const [f, text] of files) {
      if (fact.scope === 'words' && !isWordSurface(f)) continue;
      let n = 0;
      for (const re of res) n += (text.match(re) ?? []).length;
      if (n) (out[key] ??= {})[f] = n;
    }
  }
  return out;
}

/** The words before a quantity, to tell one from another in the same file: the two words that precede it. */
const before = (text, i) => (text.slice(Math.max(0, i - 90), i).replace(READING_OR_FACT, '…').slice(-40).match(/[\p{L}\p{N}–'’.%…-]+/gu) ?? []).slice(-2).join(' ');
/** What a quantity is, read from the sentence around it: a model output, a trial's result, a patient's own value, or plain teaching. */
const kindOf = (text, i) => {
  const near = text.slice(Math.max(0, i - 130), i + 90);
  if (/\bmodel\b|\bthe (?:tile|chart|card)\b/i.test(near)) return 'model';
  if (/\btrial\b|randomi[sz]ed|hazard ratio|odds ratio|\bagainst \d|\bversus\b|survival|\bvs\b|\barm\b/i.test(near)) return 'trial';
  if (/\b(?:his|her)\b|year-old|\bpatient\b|\bvignette\b|\bcase\b/i.test(near)) return 'case';
  return 'teaching';
};
/** { file: ["kind | two words before | quantity", ...] } of every clinical quantity typed on the word surfaces (reading braces and fact tokens removed first), in file order. */
export function inventory(root = ROOT) {
  const out = {};
  for (const f of srcFiles(root).filter((r) => WORD_SURFACES.some((s) => r === s || (s.endsWith('/') && r.startsWith(s))))) {
    const text = strip(readFileSync(join(root, f), 'utf8'));
    const list = [...text.replace(READING_OR_FACT, (m) => ' '.repeat(m.length)).matchAll(QUANTITY)].map((m) => `${kindOf(text, m.index)} | ${before(text, m.index)} | ${m[0]}`);
    if (list.length) out[f] = list;
  }
  return out;
}
const pin = (e) => e.slice(e.indexOf('|') + 2);
export const countNumbers = (root = ROOT) => Object.fromEntries(Object.entries(inventory(root)).map(([f, l]) => [f, l.length]));
/** What differs between the inventory now and the pinned one: { added, removed } as "file: entry" rows (a quantity's kind is not part of what is pinned). */
export function compareInventory(now, pinned) {
  const rows = (o) => Object.entries(o).flatMap(([f, l]) => l.map((e) => `${f}: ${pin(e)}`));
  const count = (a) => a.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());
  const a = count(rows(now)), b = count(rows(pinned));
  const diff = (x, y) => [...x].flatMap(([k, n]) => Array(Math.max(0, n - (y.get(k) ?? 0))).fill(k));
  return { added: diff(a, b), removed: diff(b, a) };
}

const readJson = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {});
export const typedAllow = () => readJson(TYPED_ALLOW);
export const pinnedInventory = () => readJson(INVENTORY).files ?? {};

/** What is over (a failure) and under (to lower) its allowance. Each row is a string naming the key, the file and the two counts. */
export function compare(counts, allow, label) {
  const over = [], under = [];
  /** @type {(o: object) => [string, number][]} */
  const flat = (o) => Object.entries(o).flatMap(([k, v]) => (typeof v === 'number' ? [[k, v]] : Object.entries(v).map(([f, n]) => [`${k} | ${f}`, n])));
  const have = new Map(flat(counts)), had = new Map(flat(allow));
  for (const [k, n] of have) if (n > (had.get(k) ?? 0)) over.push(`${label} ${k}: ${n}, allowed ${had.get(k) ?? 0}`);
  for (const [k, n] of had) if ((have.get(k) ?? 0) < n) under.push(`${label} ${k}: ${have.get(k) ?? 0}, allowed ${n} (lower it: node scripts/clinical-guard.mjs --update)`);
  return { over, under };
}

const total = (o) => Object.values(o).reduce((a, v) => a + (typeof v === 'number' ? v : Object.values(v).reduce((x, y) => x + y, 0)), 0);
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, typeof v === 'number' ? v : Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))]));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { FACTS } = await import('../src/clinical/facts.ts');
  const typed = countTyped(FACTS), inv = inventory();
  const register = process.argv.includes('--register'), rebuild = process.argv.includes('--rebuild'), update = process.argv.includes('--update'), pinNow = process.argv.includes('--inventory');
  const writeInventory = () => {
    const files = Object.fromEntries(Object.entries(inv).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(INVENTORY, JSON.stringify({ _what: 'Every clinical quantity typed on a word surface that is not a rule: a trial result, a case value, a model output. Pinned: see scripts/clinical-guard.mjs.', files }, null, 1) + '\n');
    console.log(`wrote ${relative(ROOT, INVENTORY)}: ${Object.values(files).reduce((a, l) => a + l.length, 0)}`);
  };
  if (pinNow) { const d = compareInventory(inv, pinnedInventory()); d.added.forEach((l) => console.log('+ ' + l)); d.removed.forEach((l) => console.log('- ' + l)); writeInventory(); }
  if (rebuild || update || register) {
    // --register accepts the typed forms of a fact that is NEW to the allowance file (a fact just added to the table, whose old typed forms are the debt it starts with); a fact already in it never grows
    const allow = typedAllow(), over = compare(typed, allow, '').over.filter((l) => !(register && !Object.hasOwn(allow, l.trim().split(' | ')[0])));
    if (update && !rebuild && over.length) { console.error('refusing to raise an allowance:', over.join('; ')); process.exit(1); }
    if (rebuild && Object.keys(allow).length && total(typed) > total(allow)) { console.error('refusing to rebuild to a larger total'); process.exit(1); }
    writeFileSync(TYPED_ALLOW, JSON.stringify(sorted(typed), null, 1) + '\n');
    console.log(`wrote ${relative(ROOT, TYPED_ALLOW)}: ${total(typed)}`);
  }
  if (!rebuild && !update && !register && !pinNow) {
    const a = compare(typed, typedAllow(), 'typed'), d = compareInventory(inv, pinnedInventory());
    for (const l of [...a.over, ...a.under]) console.log((a.over.includes(l) ? 'OVER  ' : 'under ') + l);
    d.added.forEach((l) => console.log('NEW quantity   ' + l));
    d.removed.forEach((l) => console.log('GONE quantity  ' + l));
    console.log(`typed forms outside the table: ${total(typed)}; quantities in the inventory: ${Object.values(inv).reduce((n, l) => n + l.length, 0)}`);
    process.exit(a.over.length + d.added.length + d.removed.length ? 1 : 0);
  }
}
