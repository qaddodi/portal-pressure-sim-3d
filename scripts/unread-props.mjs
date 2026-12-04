// Custom properties a stylesheet sets that nothing reads (4 Dec UI review, E-30): a `--x:` declared in a sheet under src/ that no `var(--x` anywhere in src or index.html reads, that no
// code names as a string ('--x', 'x' or a `--x-${…}` / 'x-' + … family) and that is not one of the look table's tokens (theme-tokens.js, read by name). Dead weight that looks meaningful.
//   node scripts/unread-props.mjs    lists them
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/.*$/gm, '$1');
/** Set on purpose with no reader in the sheets, each with its reason. */
export const KEEP = {
  '--delta-low': 'the lens table\'s twin (LENS_SHARED), held equal by tests/palette-one-source.test.ts',
  '--delta-high': 'the lens table\'s twin (LENS_SHARED), held equal by tests/palette-one-source.test.ts',
  '--delta-mid': 'the lens table\'s twin (LENS_SHARED), held equal by tests/palette-one-source.test.ts',
  '--lens-neutral': 'the lens table\'s twin (LENS_SHARED), held equal by tests/palette-one-source.test.ts',
  '--blood-chevron': 'the lens table\'s twin (LENS_SHARED), held equal by tests/palette-one-source.test.ts',
  '--blood-chevron-light': 'the lens table\'s twin (LENS_SHARED), held equal by tests/palette-one-source.test.ts',
  '--blood-ink-light': 'the lens table\'s twin (LENS_SHARED), held equal by tests/palette-one-source.test.ts',
  '--blood-dye': 'the lens table\'s twin (LENS_SHARED), held equal by tests/palette-one-source.test.ts',
  '--fibroscan-reading': 'an instrument\'s declared type step (docs/approved/instruments-own-look.md; tests/fibro-trials-layout.test.ts)',
  '--fibroscan-label': 'an instrument\'s declared type step (docs/approved/instruments-own-look.md; tests/fibro-trials-layout.test.ts)',
};

/** { unread: [name], where: Map<name, files> } over the given files (texts read with `read`). */
export function unreadProps(files, read) {
  const set = new Map(); let all = '';
  for (const f of files) {
    const t = strip(read(f)); all += t + '\n';
    if (f.endsWith('.css')) for (const m of t.matchAll(/(?<![\w-])(--[a-zA-Z][\w-]*)\s*:/g)) { if (!set.has(m[1])) set.set(m[1], new Set()); set.get(m[1]).add(f); }
  }
  const reads = new Set([...all.matchAll(/(?:var|style)\(\s*(--[\w-]+)/g)].map((m) => m[1]));
  const named = new Set([...all.matchAll(/['"`](?:--)?([a-zA-Z][\w-]*)['"`]/g)].map((m) => '--' + m[1]));
  const families = [...all.matchAll(/['"`](?:var\()?--([a-zA-Z][\w-]*-)(?:\$\{|['"`]\s*\+)/g), ...all.matchAll(/['"`]([a-zA-Z][\w-]*-)(?:\$\{|['"`]\s*\+)/g)].map((m) => '--' + m[1]);
  const unread = [...set.keys()].filter((n) => !(n in KEEP) && !reads.has(n) && !named.has(n) && !families.some((p) => n.startsWith(p))).sort();
  return { unread, where: set };
}

export const codeFiles = (root = '.') => execFileSync('git', ['ls-files', 'src', 'index.html'], { cwd: root, encoding: 'utf8' }).split('\n')
  .filter((f) => f && /\.(css|tsx?|m?js|html|json)$/.test(f) && !f.startsWith('src/engine/') && !/lint-|baseline|allow/.test(f));

if (import.meta.url === `file://${process.argv[1]}`) {
  const { unread, where } = unreadProps(codeFiles(), (f) => readFileSync(f, 'utf8'));
  console.log(`${unread.length} set and never read`);
  for (const n of unread) console.log(n, [...where.get(n)].map((f) => f.split('/').pop()).join(','));
}
