// Every string a learner can see in the interface source, found without a parser (the TypeScript in this repo has no JS parser to import): shared by the word-rule and one-name tests.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// not learner text: the debug tools, the vendored engine, baked output (generated from the courses that are read instead), and capture tooling
export const SKIP = [/\/debug\//, /\/engine\//, /\/baked\//, /\/histories\/index\.generated\.ts$/, /\/capture\//];

export function files(d: string, out: string[] = []): string[] {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(ts|tsx)$/.test(f) && !SKIP.some((r) => r.test(p))) out.push(p);
  }
  return out;
}

/** Every string literal and piece of JSX text in a file, with its line; comments never count. A small scanner: the TypeScript in this repo has no JS parser to import. */
export function literals(path: string): { text: string; line: number }[] {
  const src = readFileSync(path, 'utf8'), out: { text: string; line: number }[] = [];
  let i = 0, line = 1, code = '';
  const n = src.length;
  while (i < n) {
    const c = src[i]!, d = src[i + 1];
    if (c === '\n') { line++; code += c; i++; }
    else if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; }
    else if (c === '/' && d === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') { line++; code += '\n'; } i++; } i += 2; }
    else if (c === '"' || c === "'" || c === '`') {
      const start = line; let t = ''; i++;
      while (i < n && src[i] !== c) {
        if (src[i] === '\\') { t += src[i + 1] === 'n' ? ' ' : src[i + 1]; i += 2; continue; }
        if (c !== '`' && src[i] === '\n') break;   // (an apostrophe in a regex or a stray quote: give up on this one)
        if (src[i] === '\n') line++;
        t += src[i]; i++;
      }
      i++; out.push({ text: t, line: start }); code += '""';
    } else { code += c; i++; }
  }
  if (path.endsWith('x')) for (const m of code.matchAll(/>([^<>{}=;]*[A-Za-z][^<>{}=;]*)</g)) {
    out.push({ text: m[1]!.trim(), line: code.slice(0, m.index).split('\n').length });
  }
  return out;
}

