// A comment says why in two lines; a file may not gain comment lines past the second of a run (text ratchet `comment-lines`, docs/decisions.md 17 Dec).
// Old excess stands until someone shortens it; adding to a long comment, or a new long one, fails.
export const COMMENT_MAX = 2;
import { readFileSync } from 'node:fs';
const HELD = new Set(JSON.parse(readFileSync(new URL('../tests/held-files.json', import.meta.url), 'utf8')).files);

// Judged: our own code under src/, tests/ and scripts/ (not the vendored engine, copied or generated files, or type stubs).
export const commentJudged = (p) => /\.(ts|tsx|js|mjs|jsx|css)$/.test(p) && !p.endsWith('.d.ts') && /^(src|tests|scripts)\//.test(p)
  && !p.startsWith('src/engine/') && !/\.generated\./.test(p) && !HELD.has(p);

// Lengths of every run of consecutive full-line comments (`//` lines and block comments that start a line). Pure, so tests/lint-rules.test.ts pins it.
export function commentRuns(text) {
  const runs = [];
  let run = 0, inBlock = false;
  const end = () => { if (run) runs.push(run); run = 0; };
  for (const raw of String(text).split('\n')) {
    const l = raw.trim();
    if (inBlock) { run++; if (l.includes('*/')) inBlock = false; continue; }
    if (l.startsWith('//')) { run++; continue; }
    if (l.startsWith('/*')) {
      const close = l.indexOf('*/', 2);
      if (close < 0) { run++; inBlock = true; continue; }
      if (l.slice(close + 2).trim() === '') { run++; continue; }      // (a block comment followed by code is a code line)
    }
    end();
  }
  end();
  return runs;
}

/** How many comment lines of the file are past the second of their run. */
export const commentExcess = (text) => commentRuns(text).reduce((n, r) => n + Math.max(0, r - COMMENT_MAX), 0);
