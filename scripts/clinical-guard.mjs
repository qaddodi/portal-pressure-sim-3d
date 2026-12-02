// The clinical facts table's two ratchets (review 2 Dec 2026, roadmap #13): a clinical number is typed ONCE, in src/clinical/facts.ts, and read everywhere else.
//   1. TYPED FORMS. Each fact carries `guard` patterns: the words around its number that make it THIS fact ("<90 mmHg", "fall of ≥10%"). Any file under src/ (the engine's pinned copy, the
//      generated files and the table itself excepted) may hold at most the count tests/clinical-typed-allow.json gives it, which is 0 for a file that is not listed. A migrated surface is at 0.
//   2. EVERY OTHER CLINICAL QUANTITY. On the surfaces that carry clinical words (the talks, the say lines, the histories, About, the handout), a quantity with a clinical unit that is not a
//      reading's brace ({hvpg}) and not a fact token ({fact:key}) is counted per file against tests/clinical-numbers-allow.json. A file may not gain one; a new file may have none. A new
//      clinical number therefore goes into the table first and is read from it, or the test fails and says where.
// Both lists only go down: `node scripts/clinical-guard.mjs --update` writes today's counts when they are lower, and refuses to write a higher one. Comments are not counted.
//   node scripts/clinical-guard.mjs            prints what is over its allowance (exit 1) and what is under (it should be lowered)
//   node scripts/clinical-guard.mjs --update   lowers the allowances
//   node scripts/clinical-guard.mjs --register adds the typed forms of facts new to the table (their starting debt); nothing already allowed may grow
//   node scripts/clinical-guard.mjs --rebuild  writes both files from scratch (the first run only; a total that grows is refused)
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
export const TYPED_ALLOW = join(ROOT, 'tests', 'clinical-typed-allow.json');
export const NUMBERS_ALLOW = join(ROOT, 'tests', 'clinical-numbers-allow.json');

/** Where the app's clinical words live: the number ratchet counts these files only. */
export const WORD_SURFACES = ['src/decks/', 'src/ui/histories/courses.ts', 'src/ui/shell/about.copied.ts', 'src/ui/deck/handout.ts'];
/** Files that are not words or not ours to edit: the engine's pinned copy, generated and baked files, the table itself. */
const SKIP = (rel) => rel.startsWith('src/engine/hales/') || rel.startsWith('src/clinical/') || /\.(generated|baked)\.|\/baked\//.test(rel) || /\.(png|jpg|svg|woff2?|bin|glb|json)$/.test(rel);

const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

export const QUANTITY = new RegExp(
  '(?<![\\w.,])[<>≥≤]?\\d+(?:[.,]\\d+)?(?:\\s?(?:to|–|-)\\s?\\d+(?:[.,]\\d+)?)?\\s?'
  + '(?:mmHg|kPa|mcg|µg|mg(?:/(?:dL|kg|d|day))?|g/(?:dL|kg|L|day)|g|hours?|days?|weeks?|months?|years?|mL|L|cm/s|%|IU|units?)(?![\\w/])', 'gu');
/** A reading's brace ({hvpg}, {hvpg@d365}, {hvpg:0}) and a fact token say no number of their own. */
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
  const files = srcFiles(root).map((f) => [f, strip(readFileSync(join(root, f), 'utf8'))]);
  for (const [key, fact] of Object.entries(facts)) {
    const res = fact.guard.map((g) => new RegExp(g, 'gu'));
    for (const [f, text] of files) {
      let n = 0;
      for (const re of res) n += (text.match(re) ?? []).length;
      if (n) (out[key] ??= {})[f] = n;
    }
  }
  return out;
}

/** { file: count } of clinical quantities typed on the word surfaces (reading braces and fact tokens removed first). */
export function countNumbers(root = ROOT) {
  const out = {};
  for (const f of srcFiles(root).filter((r) => WORD_SURFACES.some((s) => r === s || (s.endsWith('/') && r.startsWith(s))))) {
    const text = strip(readFileSync(join(root, f), 'utf8')).replace(READING_OR_FACT, '');
    const n = (text.match(QUANTITY) ?? []).length;
    if (n) out[f] = n;
  }
  return out;
}

const readJson = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {});
export const typedAllow = () => readJson(TYPED_ALLOW);
export const numbersAllow = () => readJson(NUMBERS_ALLOW);

/** What is over (a failure) and under (to lower) its allowance. Each row is a string naming the key, the file and the two counts. */
export function compare(counts, allow, label) {
  const over = [], under = [];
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
  const typed = countTyped(FACTS), nums = countNumbers();
  const register = process.argv.includes('--register'), rebuild = process.argv.includes('--rebuild'), update = process.argv.includes('--update');
  if (rebuild || update || register) {
    for (const [file, counts, allow] of [[TYPED_ALLOW, typed, typedAllow()], [NUMBERS_ALLOW, nums, numbersAllow()]]) {
      // --register accepts the typed forms of a fact that is NEW to the allowance file (a fact just added to the table, whose old typed forms are the debt it starts with); a fact already in it never grows
      const over = compare(counts, allow, '').over.filter((l) => !(register && file === TYPED_ALLOW && !Object.hasOwn(allow, l.trim().split(' | ')[0])));
      if (update && !rebuild && over.length) { console.error('refusing to raise an allowance:', over.join('; ')); process.exit(1); }
      if (rebuild && Object.keys(allow).length && total(counts) > total(allow)) { console.error('refusing to rebuild to a larger total'); process.exit(1); }
      writeFileSync(file, JSON.stringify(sorted(counts), null, 1) + '\n');
      console.log(`wrote ${relative(ROOT, file)}: ${total(counts)}`);
    }
  } else {
    const a = compare(typed, typedAllow(), 'typed'), b = compare(nums, numbersAllow(), 'numbers');
    for (const l of [...a.over, ...b.over]) console.log('OVER  ' + l);
    for (const l of [...a.under, ...b.under]) console.log('under ' + l);
    console.log(`typed forms outside the table: ${total(typed)}; clinical quantities on word surfaces: ${total(nums)}`);
    process.exit(a.over.length + b.over.length ? 1 : 0);
  }
}
