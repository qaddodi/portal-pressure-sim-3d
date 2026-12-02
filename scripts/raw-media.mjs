// The ratchet on raw screen-size media queries (W2, UI production audit, 2 Dec): "what screen is this" is answered once, by `data-layout` on the root (src/ui/layout/layout-class.ts), so a stylesheet
// asks `:where(:root[data-layout="phone"])`, never an `@media` on the width, the height or the orientation, and a script asks layoutNow(), never `matchMedia('(max-width: ...)')`.
// A raw query is allowed only where it is a fit of one part to its own room (a column that needs 380 px, a pointer that is fine) and not a name for a kind of screen; every such query is counted per file
// in tests/raw-media-baseline.json, which is frozen (scripts/frozen.mjs): a count may go down, never up, and a file not in it may have none.
//   node scripts/raw-media.mjs            print the counts and what is over the baseline
//   node scripts/raw-media.mjs --update   write the counts (only ever lower: the frozen check refuses a rise)
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

/** A media feature that names the screen's size or turn. (pointer, hover, colour scheme, motion and print are not size.) */
const SIZE = /\b(?:min-|max-)?(?:width|height|device-width|device-height|aspect-ratio)\b|\borientation\b/i;

const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

/** Every raw size query in a stylesheet: the prelude of each `@media` that names a width, a height, an aspect ratio or an orientation. */
export function cssRawQueries(css) {
  const out = [];
  for (const m of stripComments(css).matchAll(/@media\b([^{;]*)\{/g)) if (SIZE.test(m[1])) out.push(m[1].trim().replace(/\s+/g, ' '));
  return out;
}
/** Every raw size query a script passes to matchMedia. */
export function tsRawQueries(ts) {
  const out = [];
  for (const m of ts.matchAll(/matchMedia\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) if (SIZE.test(m[2])) out.push(m[2].trim());
  return out;
}

const SKIP_DIRS = new Set(['engine', 'node_modules', 'debug']);
function walk(dir, files = []) {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (d.isDirectory()) { if (!SKIP_DIRS.has(d.name)) walk(join(dir, d.name), files); }
    else if (/\.(css|ts|tsx)$/.test(d.name) && !d.name.endsWith('.d.ts')) files.push(join(dir, d.name));
  }
  return files;
}

/** { 'src/ui/styles/app-07-floating.css': 28, ... }: files with at least one raw size query under src (the engine and the debug tools left out). */
export function rawMediaCounts(root = process.cwd()) {
  const counts = {};
  for (const f of walk(join(root, 'src')).sort()) {
    const text = readFileSync(f, 'utf8');
    const n = (f.endsWith('.css') ? cssRawQueries(text) : tsRawQueries(text)).length;
    if (n) counts[relative(root, f).split('\\').join('/')] = n;
  }
  return counts;
}

export const BASELINE = 'tests/raw-media-baseline.json';

/** The files over the baseline (a rise, or a file with raw queries that the baseline does not list). */
export function overBaseline(counts, baseline) {
  const out = [];
  for (const [f, n] of Object.entries(counts)) {
    const was = baseline[f] ?? 0;
    if (n > was) out.push(`${f}: ${n} raw size queries, the baseline allows ${was}`);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const counts = rawMediaCounts();
  if (process.argv.includes('--update')) {
    const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(BASELINE, `${JSON.stringify({ _note: 'Raw width, height and orientation media queries per file (scripts/raw-media.mjs). Frozen: only goes down. Ask data-layout instead (src/ui/layout/layout-class.ts).', ...sorted }, null, 1)}\n`);
    console.log(`wrote ${BASELINE}: ${Object.values(counts).reduce((a, b) => a + b, 0)} queries in ${Object.keys(counts).length} files`);
  } else {
    const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
    const bad = overBaseline(counts, baseline);
    console.log(`${Object.values(counts).reduce((a, b) => a + b, 0)} raw size queries in ${Object.keys(counts).length} files`);
    for (const b of bad) console.log(`  ${b}`);
    if (bad.length) process.exit(1);
  }
}
