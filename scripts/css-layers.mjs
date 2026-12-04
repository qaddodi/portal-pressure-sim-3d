// The cascade's layers (W3, UI production audit, 2 Dec 2026). Which rule wins is decided by its layer, never by load order, specificity or `!important`:
// `@layer tokens, base, shell, components, humanized, numbers, reduce, a11y;` is named once, on the first line of src/ui/styles/tokens.css, and every stylesheet puts ALL its rules in one of them,
// as its first and last line. This file is what tests/css-layers.test.ts reads with:
//   sheetLayout(css)      where a sheet's rules sit: the layers it names, and any rule outside them
//   importantCounts()     `!important` declarations per stylesheet (the ratchet: tests/important-baseline.json, frozen, only down)
//   node scripts/css-layers.mjs [--update]    print the `!important` counts (--update writes the baseline: it may only go down, scripts/frozen.mjs refuses a rise)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export const LAYERS = ['tokens', 'base', 'shell', 'components', 'humanized', 'numbers', 'reduce', 'a11y'];
export const BASELINE = 'tests/important-baseline.json';

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const SKIP = new Set(['engine', 'node_modules']);

/** Every stylesheet under src (the engine's left out), as [path under src, text], sorted. */
export function stylesheets(root = process.cwd()) {
  const out = [];
  const go = (dir) => {
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (d.isDirectory()) { if (!SKIP.has(d.name)) go(join(dir, d.name)); }
      else if (d.name.endsWith('.css')) out.push([relative(join(root, 'src'), join(dir, d.name)).split('\\').join('/'), readFileSync(join(dir, d.name), 'utf8')]);
    }
  };
  go(join(root, 'src'));
  return out.sort((a, b) => a[0].localeCompare(b[0]));
}

/** The blocks at the top level of a sheet: [{ prelude, body }] and the statements (`@import …;`, `@layer a, b;`) in order. Comments are blanked first. */
export function topLevel(css) {
  const s = strip(css), blocks = [], statements = [];
  let i = 0;
  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i])) i++;
    if (i >= s.length) break;
    let j = i, depth = 0;
    while (j < s.length && !(depth === 0 && (s[j] === '{' || s[j] === ';'))) { if (s[j] === '(' || s[j] === '[') depth++; else if (s[j] === ')' || s[j] === ']') depth--; j++; }
    if (j >= s.length) break;
    if (s[j] === ';') { statements.push(s.slice(i, j).trim()); i = j + 1; continue; }
    let k = j + 1, d = 1;
    while (k < s.length && d > 0) { if (s[k] === '{') d++; else if (s[k] === '}') d--; k++; }
    blocks.push({ prelude: s.slice(i, j).trim(), body: s.slice(j + 1, k - 1) });
    i = k;
  }
  return { blocks, statements };
}

/** { layers: names of the `@layer x { … }` blocks, outside: preludes of every top-level block that is not one, statements } for one sheet. */
export function sheetLayout(css) {
  const { blocks, statements } = topLevel(css);
  const layers = [], outside = [];
  for (const b of blocks) { const m = /^@layer\s+([\w-]+)$/.exec(b.prelude); if (m) layers.push(m[1]); else outside.push(b.prelude.slice(0, 80)); }
  return { layers, outside, statements };
}

/** `!important` declarations in a sheet (comments left out). */
export const importantIn = (css) => (strip(css).match(/!\s*important/g) ?? []).length;

/** { 'src/ui/humanized.css': 0, … }: files with at least one `!important` declaration. */
export function importantCounts(root = process.cwd()) {
  const counts = {};
  for (const [f, css] of stylesheets(root)) { const n = importantIn(css); if (n) counts[`src/${f}`] = n; }
  return counts;
}
/** The files over the baseline. */
export function overBaseline(counts, baseline) {
  return Object.entries(counts).filter(([f, n]) => n > (baseline[f] ?? 0)).map(([f, n]) => `${f}: ${n} !important, the baseline allows ${baseline[f] ?? 0}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const c = importantCounts();
  if (process.argv.includes('--update')) {
    writeFileSync(BASELINE, `${JSON.stringify({ _note: '`!important` declarations per stylesheet (scripts/css-layers.mjs). Frozen: only goes down. A layer decides which rule wins (styles/tokens.css), not `!important`.', ...c }, null, 1)}\n`);
    console.log(`wrote ${BASELINE}`);
  }
  console.log(`${Object.values(c).reduce((a, b) => a + b, 0)} !important in ${Object.keys(c).length} files`);
  for (const [f, n] of Object.entries(c)) console.log(`  ${n}  ${f}`);
}
