#!/usr/bin/env node
// Duplicate blocks (review 3 Dec, CH-10): the same code twice, byte for byte, drifts. The cavernoma's geometry and the bleed's pool were each copied into two files (both read, or one never read),
// and a fix to one never reached the other. This finds every run of WINDOW or more code lines (comments, blank lines and lines of bare punctuation left out, whitespace trimmed) that appears in
// two places under src/ (the vendored engine left out), and counts per file how many of its lines sit in such a run. tests/dup-blocks-baseline.json holds those counts on 3 Dec (frozen:
// scripts/frozen.mjs, only down), so a file may not gain a copied block and a new file starts with none: import the one copy instead. The lint runs it; `--update` lowers the baseline.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const WINDOW = 12;
export const BASELINE = 'tests/dup-blocks-baseline.json';
const CODE = /\.(ts|tsx|js|mjs|jsx)$/;

/** The lines that count: [{ text, line }] with comments, blanks and bare punctuation dropped. */
export function codeLines(text) {
  const out = [];
  let inBlock = false;
  text.split('\n').forEach((raw, i) => {
    let l = raw.trim();
    if (inBlock) { const e = l.indexOf('*/'); if (e < 0) return; l = l.slice(e + 2).trim(); inBlock = false; }
    if (l.startsWith('/*')) { const e = l.indexOf('*/', 2); if (e < 0) { inBlock = true; return; } l = l.slice(e + 2).trim(); }
    if (!l || l.startsWith('//') || l.startsWith('*') || /^[\s{}()[\];,.:]*$/.test(l)) return;
    out.push({ text: l, line: i + 1 });
  });
  return out;
}

/** files: [{ path, text }]. Returns { counts: { path: duplicated lines }, pairs: [{ a, b, lines }] } (pairs name where each file's copies are, for the message). */
export function dupBlocks(files, window = WINDOW) {
  const seen = new Map();   // window hash -> [{ path, at }]
  const lines = new Map();
  for (const { path, text } of files) {
    const cl = codeLines(text);
    lines.set(path, cl);
    for (let i = 0; i + window <= cl.length; i++) {
      const key = cl.slice(i, i + window).map((x) => x.text).join('\n');
      let list = seen.get(key);
      if (!list) seen.set(key, (list = []));
      list.push({ path, at: i });
    }
  }
  const marked = new Map(), pairs = new Map();
  for (const list of seen.values()) {
    if (list.length < 2) continue;
    for (const { path, at } of list) {
      let m = marked.get(path);
      if (!m) marked.set(path, (m = new Set()));
      for (let k = at; k < at + window; k++) m.add(k);
    }
    for (const x of list) for (const y of list) if (x.path < y.path || (x.path === y.path && x.at < y.at)) { const k = `${x.path}\u0000${y.path}`; pairs.set(k, (pairs.get(k) ?? 0) + 1); }
  }
  const counts = {};
  for (const [p, m] of [...marked].sort(([a], [b]) => (a < b ? -1 : 1))) counts[p] = m.size;
  return { counts, pairs: [...pairs].map(([k, n]) => { const [a, b] = k.split('\u0000'); return { a, b, windows: n }; }) };
}

/** Over: files with more duplicated lines than their baseline (0 when unlisted). Under: fewer (a prompt to lower). */
export function judgeDup(counts, base) {
  const over = [], under = [];
  for (const [p, n] of Object.entries(counts)) { const a = base[p] ?? 0; if (n > a) over.push({ path: p, count: n, allowed: a }); }
  for (const [p, a] of Object.entries(base)) { if (p.startsWith('_')) continue; const n = counts[p] ?? 0; if (n < a) under.push({ path: p, count: n, allowed: a }); }
  return { over, under };
}

export function srcFiles(root) {
  const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) return p === 'src/engine' ? [] : walk(p);
    return CODE.test(e.name) && !e.name.endsWith('.d.ts') ? [p] : [];
  });
  return walk('src').map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') }));
}

/** The lint's check: problems (strings) and the under list. */
export function checkDup(root) {
  const { counts, pairs } = dupBlocks(srcFiles(root));
  const path = join(root, BASELINE);
  if (!existsSync(path)) return { problems: [`${BASELINE} is missing: run node scripts/dup-blocks.mjs --update once to write it`], under: [], counts };
  const base = JSON.parse(readFileSync(path, 'utf8'));
  const { over, under } = judgeDup(counts, base);
  const problems = over.map((o) => {
    const twin = pairs.filter((x) => x.a === o.path || x.b === o.path).sort((x, y) => y.windows - x.windows)[0];
    const other = twin ? (twin.a === o.path ? twin.b : twin.a) : '?';
    return `dup-blocks: ${o.path} has ${o.count} line(s) in blocks of ${WINDOW}+ code lines that also appear elsewhere (most with ${other}), baseline ${o.allowed} (${BASELINE}, frozen): import the one copy instead of copying it`;
  });
  return { problems, under, counts };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const { problems, under, counts } = checkDup(root);
  if (process.argv.includes('--update')) {
    const path = join(root, BASELINE);
    const base = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
    const next = { _note: 'Lines per file inside a block of 12+ code lines that also appears elsewhere under src/ (scripts/dup-blocks.mjs). Frozen: only down.' };
    for (const [p, n] of Object.entries(counts)) { const v = base ? Math.min(n, base[p] ?? 0) : n; if (v > 0) next[p] = v; }
    writeFileSync(path, `${JSON.stringify(next, null, 1)}\n`);
    console.log(`dup-blocks: ${Object.keys(next).length - 1} file(s), ${Object.values(next).filter((x) => typeof x === 'number').reduce((a, b) => a + b, 0)} duplicated lines written to ${BASELINE}`);
  } else {
    for (const p of problems) console.error(p);
    if (under.length) console.log(`dup-blocks: down in ${under.length} file(s): run node scripts/dup-blocks.mjs --update`);
    process.exit(problems.length ? 1 : 0);
  }
}
