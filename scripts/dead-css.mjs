// The 2D app's stylesheets came over whole, and most of what the 3D figure replaced (the plate's SVG overlay classes, the old shell) is still in them. A class that a stylesheet names and that no source
// or page says outside a comment is dead: nothing can set it, so its rules can never match. This lists them (`node scripts/dead-css.mjs`), and tests/dead-css.test.ts holds the count: it may only go down.
// `icons.css` is left out (its names are built at runtime). A class counts as used when its name appears as a whole word (never inside a longer name) in the app's own code (src, index.html; comments stripped, tests and scripts do not count) (so a name built from a prefix still has to be written whole once).
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const sh = (c) => execSync(c, { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean);

/** Every class a rule of the sheets' selectors names, with the files naming it. */
export function sheetClasses() {
  const names = new Map();
  for (const f of sh("git ls-files 'src/*.css' 'src/**/*.css'")) {
    if (f.endsWith('/icons.css')) continue;
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    // selectors are what stands before a `{`, outside declaration blocks (a depth walk, so a nested @media's rules count)
    let depth = 0, buf = '';
    const take = (sel) => { if (sel.startsWith('@')) return; for (const m of sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) { if (!names.has(m[1])) names.set(m[1], new Set()); names.get(m[1]).add(f); } };
    const stack = [];
    for (const ch of css) {
      if (ch === '{') { stack.push(buf.trim().startsWith('@') ? 'at' : 'rule'); if (stack[stack.length - 1] === 'rule' && !stack.slice(0, -1).includes('rule')) take(buf); buf = ''; depth++; }
      else if (ch === '}') { stack.pop(); depth--; buf = ''; }
      else if (ch === ';' && stack[stack.length - 1] !== 'at') buf = '';
      else buf += ch;
    }
  }
  return names;
}

/** Name families the code builds at runtime (`sv-region-${key}`, `cc-${kind}`, `lb-g-${run.k}`, `lb-key-*`, `sh-crash-${layer}`): they never appear whole in a source file, so they are never called dead. */
export const BUILT_AT_RUNTIME = /^(sv-region-|sv-end-arrow-|cc-|lb-g-|lb-key-|sh-crash-)/;

/** Source text with its comments taken out (`/* */`, `//` to the line's end where it is not part of a URL, and `<!-- -->` in a page): a class named only in a comment is not used. */
export function stripComments(text, isHtml = false) {
  if (isHtml) return text.replace(/<!--[\s\S]*?-->/g, '');
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/.*$/gm, '$1');
}

/** The classes of the sheets that the app's own code (src, minus stylesheets and tests' copies) and index.html never say. Tests, scripts and comments do not count: a test that pins a selector cannot keep a rule alive that nothing sets. */
export function deadClasses() {
  const files = sh("git ls-files src index.html").filter((f) => !/\.(css|pdf|png|jpe?g|webp|woff2?|ico|glb|bin)$/.test(f) && !f.endsWith('lint-long-lines.json'));
  let text = '';
  for (const f of files) { try { text += stripComments(readFileSync(f, 'utf8'), f.endsWith('.html')) + '\n'; } catch { /* a file that is gone */ } }
  const names = sheetClasses();
  // (a whole word, never a piece of a longer name: `pz-miss` is not used because `pz-missnote` is, 4 Dec UI review E-29)
  const words = new Set(text.match(/[\w-]+/g) ?? []);
  return { total: names.size, dead: [...names.keys()].filter((n) => !BUILT_AT_RUNTIME.test(n) && !words.has(n)).sort(), where: names };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { total, dead, where } = deadClasses();
  console.log(`${dead.length} dead of ${total}`);
  if (process.argv[2] === 'list') for (const d of dead) console.log(d, [...where.get(d)].map((f) => f.split('/').pop()).join(','));
}
