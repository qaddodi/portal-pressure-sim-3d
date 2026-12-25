// Re-records the model patient's numbers a case card types (SAAG, ascitic protein, platelets, liver stiffness: tests/case-numbers.ts) from the baked state each
// slide opens on, in the deck source that holds the words. Run it after a pin move, with gen:departures (tests/review-28nov.test.ts lists any card that still differs).
// Usage: node scripts/gen-case-numbers.mjs [--check]     (--check prints what would change and exits 1 when anything would)
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: '', pathname: '/', hostname: 'localhost' }));
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { loadSource, SOURCE_IDS } = await import('../src/decks/source.ts');
const { toDeck } = await import('../src/decks/hp/deck.ts');
const { ensureChartsBaked } = await import('../tests/baked-decks.ts');
const { trustBaked } = await import('../src/ui/charts/baked/store.ts');
const { mergeStates } = await import('../src/ui/charts/baked/view.ts');
const { CASE_NUMBERS, CASE_BEFORE, typedValue } = await import('../tests/case-numbers.ts');
const { stampDerived } = await import('./pin-derived.mjs');

const check = process.argv.includes('--check');
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|json)$/.test(f)) files.push(p); } };
walk(resolve(root, 'src/decks'));
const text = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]));
const count = (hay, needle) => { let n = 0, i = -1; while ((i = hay.indexOf(needle, i + 1)) >= 0) n++; return n; };
/** The one file and the one place that holds this sentence: the typed number with as much of the words before it as makes it unique. */
const place = (field, at, len) => {
  for (let back = 0; back <= at; back += 8) {
    const needle = field.slice(Math.max(0, at - back), at + len);
    const hits = files.filter((f) => /** @type {string} */ (text.get(f)).includes(needle));
    const total = hits.reduce((n, f) => n + count(text.get(f), needle), 0);
    if (total === 1) return { file: hits[0], needle };
    if (total === 0) return null;
  }
  return null;
};
const changes = [], lost = [];
let chartsReady = false;
let matched = 0;
for (const id of SOURCE_IDS) {
  const copied = await loadSource(id);
  const deck = toDeck(copied);
  let states;
  deck.slides.forEach((s, i) => {
    const c = copied.slides[i];
    if (CASE_BEFORE.has(`${id}:${s.id}`)) return;
    for (const field of [c?.vignette, /** @type {{ text?: string } | undefined} */ (c?.case)?.text, c?.caseQ]) {
      if (typeof field !== 'string') continue;
      // (the numbers of one sentence are rewritten from its end, so the words before each are still the ones the source holds)
      const found = CASE_NUMBERS.map((n) => ({ n, m: /** @type {RegExpExecArray} */ (n.re.exec(field)) })).filter((q) => q.m).sort((p, q) => q.m.index - p.m.index);
      if (!found.length) continue;
      // Only typed values need a chart. Check all charts before reading the first value.
      if (!chartsReady) { ensureChartsBaked(); chartsReady = true; }
      if (!states) {
        if (!trustBaked(copied)) throw new Error(`${id}: no current chart for a typed case number`);
        states = mergeStates(id, undefined);
      }
      const fp = states?.[i]?.fp;
      if (!fp) throw new Error(`${id}/${s.id}: missing patient for a typed case number`);
      for (const { n, m } of found) {
        const v = fp[n.key];
        if (!Number.isFinite(v)) throw new Error(`${id}/${s.id}: missing ${n.key} for a typed case number`);
        matched++;
        const now = n.print(v);
        if (typedValue(m[1]) === typedValue(now)) continue;
        // (where the NUMBER is, not the match's end: a pattern that goes on past it, "stiffness is 5.6 kPa", had its unit written over, "5.6 5.5" in ncph; audit 10 Dec)
        const at = m.index + m[0].lastIndexOf(m[1]);
        const where = place(field, at, m[1].length);
        const what = `${id} ${i + 1} (${s.id}) ${n.what}: ${m[1]} -> ${now}`;
        if (!where) { lost.push(what); continue; }
        const t = /** @type {string} */ (text.get(where.file));
        text.set(where.file, t.replace(where.needle, where.needle.slice(0, -m[1].length) + now));
        changes.push(`${what}  (${relative(root, where.file)})`);
      }
    }
  });
}
for (const l of changes) console.log(check ? 'would change' : 'changed', l);
for (const l of lost) console.log('NOT FOUND in a deck source (change it by hand):', l);
if (!check) for (const [f, t] of text) if (t !== readFileSync(f, 'utf8')) writeFileSync(f, t);
console.log(`${SOURCE_IDS.length} decks scanned, ${matched} typed case number(s) checked, ${changes.length} ${check ? 'differ' : 're-recorded'}, ${lost.length} not found`);
// (a run that wrote everything and lost nothing says the cards hold this pin's numbers: repin's stamp, scripts/pin-derived.mjs)
if (!check && !lost.length) stampDerived('case-numbers');
process.exit((check && changes.length) || lost.length ? 1 : 0);
