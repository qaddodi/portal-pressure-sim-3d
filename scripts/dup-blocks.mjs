#!/usr/bin/env node
// Duplicate blocks (review 3 Dec, CH-10): the same code twice, byte for byte, drifts. The cavernoma's geometry and the bleed's pool were each copied into two files (both read, or one never read),
// and a fix to one never reached the other. This finds every run of WINDOW or more code lines (comments, blank lines and lines of bare punctuation left out, whitespace trimmed) that appears in
// two places under src/ (the vendored engine left out), and counts per file how many of its lines sit in such a run. A file may not have more of them than it had at the fork point with the integration
// branch (13 Dec 2026: no baseline file, scripts/fork-counts.mjs), and a new file starts with none: import the one copy instead. The lint runs it; the old tree is only read when a changed file has a copy now.
import { readFileSync, readdirSync } from 'node:fs';
import { forkTree } from './fork-counts.mjs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const WINDOW = 12;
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

/** Over: files with more duplicated lines than `base` (their count at the fork point; 0 when unlisted). Under: fewer. */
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

/** The lint's check, against the fork point: problems (strings). `fk` is forkContext() from scripts/fork-counts.mjs. Only changed files with a copy now are judged; the old tree is read only then. */
export function checkDup(root, fk) {
  if (!fk.changed) return { problems: [], counts: {} };
  const { counts, pairs } = dupBlocks(srcFiles(root));
  const mine = Object.keys(counts).filter((p) => fk.changed.has(p));
  if (!mine.length) return { problems: [], counts };
  const old = dupBlocks(forkTree(fk, 'src', (p) => CODE.test(p) && !p.endsWith('.d.ts') && !p.startsWith('src/engine/'))).counts;
  const then = Object.fromEntries(mine.map((p) => [p, old[fk.changed.get(p) ?? ''] ?? 0]));
  const { over } = judgeDup(Object.fromEntries(mine.map((p) => [p, counts[p]])), then);
  const problems = over.map((o) => {
    const twin = pairs.filter((x) => x.a === o.path || x.b === o.path).sort((x, y) => y.windows - x.windows)[0];
    const other = twin ? (twin.a === o.path ? twin.b : twin.a) : '?';
    return `dup-blocks: ${o.path} has ${o.count} line(s) in blocks of ${WINDOW}+ code lines that also appear elsewhere (most with ${other}), ${o.allowed} at the fork point: import the one copy instead of copying it`;
  });
  return { problems, counts };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const { forkContext } = await import('./fork-counts.mjs');
  const fk = forkContext(root, ['src']);
  if (!fk.changed) { console.log(fk.problem ?? 'PPS_SKIP_GIT=1: nothing to compare with'); process.exit(fk.problem ? 1 : 0); }
  const { problems } = checkDup(root, fk);
  for (const p of problems) console.error(p);
  process.exit(problems.length ? 1 : 0);
}
