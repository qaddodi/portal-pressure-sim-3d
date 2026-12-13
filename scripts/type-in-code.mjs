// The type guard for what stylesheets cannot see (4 Dec UI review, T-04): weights written in code (an inline font string '700 12px …', a style object's fontWeight, a chart
// look's `font: [700, em(1)]` array, a CSS block written in a string) and font sizes given in em in a stylesheet (a size off the role ladder that the px count misses).
// The ladder is docs/approved/type.md: weights 400, 500 and 600; the step numeral alone keeps 700. Counted per file; the lint holds each file to the count it had at the fork point
// (13 Dec 2026: scripts/text-ratchets.mjs, no stored counts). The vendored engine and the dev-only debug and perf pages are not judged.
//   node scripts/type-in-code.mjs          lists every hit
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const OK = new Set(['400', '500', '600']);
export const JUDGED = (f) => f.startsWith('src/') && !f.startsWith('src/engine/') && !/\/(debug|perf)\//.test(f) && !f.endsWith('.d.ts');
const blank = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));

/** Every off-ladder weight a code file writes: [{ line, kind, value }]. */
export function codeWeights(text) {
  const out = [];
  blank(text).split('\n').forEach((raw, i) => {
    if (/^\s*\/\//.test(raw)) return;
    const l = raw.replace(/(^|[^:'"`\\])\/\/.*$/, '$1');
    const put = (kind, v) => { if (!OK.has(v)) out.push({ line: i + 1, kind, value: v }); };
    for (const m of l.matchAll(/['"`](?:(?:italic|normal)\s+)?([1-9]00)\s+(?:[\d.]+(?:px|em|rem)|\$\{)/g)) put('font string', m[1]);
    for (const m of l.matchAll(/\bfontWeight:\s*['"]?([1-9]00|bold)\b/g)) put('fontWeight', m[1]);
    for (const m of l.matchAll(/\bfont:\s*\[\s*([1-9]00)\b/g)) put('font array', m[1]);
    for (const m of l.matchAll(/\bfont-weight:\s*([1-9]00|bold)\b/g)) put('font-weight in code', m[1]);
  });
  return out;
}

/** Every font size a stylesheet gives in em: [{ line, value }]. */
export function emSizes(text) {
  const out = [];
  blank(text).split('\n').forEach((l, i) => {
    for (const m of l.matchAll(/(?<![\w-])font-size:\s*([\d.]+em)\b/g)) out.push({ line: i + 1, value: m[1] });
    for (const m of l.matchAll(/(?<![\w-])font:\s*([^;{}]*)/g)) { const s = m[1].match(/(?:^|\s)([\d.]+em)(?:\/|\s)/); if (s) out.push({ line: i + 1, value: s[1] }); }
  });
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const read = (f) => readFileSync(f, 'utf8');
  for (const f of files.filter(JUDGED)) {
    if (/\.(tsx?|m?js)$/.test(f)) for (const h of codeWeights(read(f))) console.log(`${f}:${h.line} ${h.kind} ${h.value}`);
    else if (f.endsWith('.css')) for (const h of emSizes(read(f))) console.log(`${f}:${h.line} em size ${h.value}`);
  }
}
