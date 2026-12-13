// The ratchet on raw screen-size media queries (W2, UI production audit, 2 Dec): "what screen is this" is answered once, by `data-layout` on the root (src/ui/layout/layout-class.ts), so a stylesheet
// asks `:where(:root[data-layout="phone"])`, never an `@media` on the width, the height or the orientation, and a script asks layoutNow(), never `matchMedia('(max-width: ...)')`.
// A raw query is allowed only where it is a fit of one part to its own room (a column that needs 380 px, a pointer that is fine) and not a name for a kind of screen; every such query is counted per file
// 13 Dec 2026: no baseline file. The lint holds each file to the count it had at the fork point with the integration branch (scripts/fork-counts.mjs, scripts/text-ratchets.mjs); a new file may have none.
//   node scripts/raw-media.mjs            print the counts
import { readFileSync, readdirSync } from 'node:fs';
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

if (import.meta.url === `file://${process.argv[1]}`) {
  const counts = rawMediaCounts();
  console.log(`${Object.values(counts).reduce((a, b) => a + b, 0)} raw size queries in ${Object.keys(counts).length} files`);
  for (const [f, n] of Object.entries(counts)) console.log(`  ${n}  ${f}`);
}
