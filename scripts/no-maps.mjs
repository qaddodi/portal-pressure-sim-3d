#!/usr/bin/env node
// Source maps never reach the published site (20 Dec audit H3: 393 maps, 83 MB, the whole TypeScript source, one guessed name away). `<dir>` exits 1 on a map or a script naming one;
// `<dir> --move <to>` first moves every *.map into `to` (the build does it last, into dist-maps/).
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const TEXT = /\.(?:js|mjs|css|html)$/i;
/** A comment that points a browser at a map (a `data:` one carries the whole map inline). */
const POINTS = /(?:\/\/|\/\*)[#@]\s*sourceMappingURL=/;

/** Every file under `dir`, '/'-separated and relative to it. */
export function walk(dir) {
  const out = [];
  const go = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) go(p); else out.push(relative(dir, p).split('\\').join('/')); } };
  if (existsSync(dir)) go(dir);
  return out.sort();
}

/** What under `dir` would give a source map to a visitor: a `.map` file (or `.map.json`) and a script or style sheet that names one. */
export function findMaps(dir) {
  const bad = [];
  for (const f of walk(dir)) {
    if (/\.map(?:\.json)?$/i.test(f)) bad.push(`${f} (a map file)`);
    else if (TEXT.test(f) && POINTS.test(readFileSync(join(dir, f), 'utf8'))) bad.push(`${f} (names a source map)`);
  }
  return bad;
}

/** Moves every `*.map` under `dir` into `to`, keeping its folder; returns how many. */
export function moveMaps(dir, to) {
  let n = 0;
  for (const f of walk(dir)) {
    if (!/\.map$/i.test(f)) continue;
    const dest = join(to, f);
    mkdirSync(dirname(dest), { recursive: true });
    renameSync(join(dir, f), dest);
    n++;
  }
  return n;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), dir = args.find((a) => !a.startsWith('--') && a !== args[args.indexOf('--move') + 1]);
  const to = args.includes('--move') ? args[args.indexOf('--move') + 1] : '';
  if (!dir || !existsSync(dir)) { console.error('no-maps: give the folder to check'); process.exit(2); }
  if (to) console.log(`no-maps: moved ${moveMaps(dir, to)} source maps out of ${dir} into ${to}`);
  const bad = findMaps(dir);
  if (bad.length) { console.error(`no-maps: ${bad.length} source map(s) would be published from ${dir}:\n  ${bad.slice(0, 20).join('\n  ')}${bad.length > 20 ? `\n  ... and ${bad.length - 20} more` : ''}`); process.exit(1); }
  console.log(`no-maps: no source map under ${dir}`);
}
