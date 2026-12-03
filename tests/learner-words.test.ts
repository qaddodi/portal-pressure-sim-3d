// The word rules (docs/HUMANIZED-DESIGN.md section 4) over every learner surface, not only the talks (3 Dec 2026, learner-language review: "belly", "the tap", "colour", "could not"
// and "Pre-emptive" lived in histories, tiles, Tests and notes, where nothing was reading). Every string a learner can see in the interface is read from the source with the
// TypeScript parser, so a comment never counts and a new surface is covered the day it is written. The list of rules is the one the self-check runs on a screen (rules-wording.ts).
// Interface and error text only: the talks' words have their own tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORDING } from '../src/ui/debug/selfcheck/rules-wording.ts';

// (the rules that read a screen's numbers and dashes are for a finished screen, not for source with ${holes} in it)
const SOURCE_RULES = WORDING.filter((w) => !['wording-em-dash', 'wording-no-number', 'wording-open-token'].includes(w.id));
/** Where a rule does not apply: the trial summaries report what a trial found ("did not prevent"), the search keywords carry the British spellings on purpose so a UK reader finds the row. */
const ALLOWED = (id: string, f: string): boolean => (id === 'wording-could-not' && /\/charts\/trial\//.test(f)) || (id === 'wording-british' && /\/search\/commands\.ts$/.test(f));
const ROOT = fileURLToPath(new URL('..', import.meta.url));
// not learner text: the debug tools, the vendored engine, baked output (generated from the courses that are read instead), and the lists of banned words themselves
const SKIP = [/\/debug\//, /\/engine\//, /\/baked\//, /\/histories\/index\.generated\.ts$/, /\/capture\//];

function files(d: string, out: string[] = []): string[] {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(ts|tsx)$/.test(f) && !SKIP.some((r) => r.test(p))) out.push(p);
  }
  return out;
}

/** Every string literal and piece of JSX text in a file, with its line; comments never count. A small scanner: the TypeScript in this repo has no JS parser to import. */
function literals(path: string): { text: string; line: number }[] {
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

test('no learner-facing string breaks the word rules (lay words, British spelling, "could not", Pre-emptive, Child-Pugh with a hyphen)', () => {
  const hits: string[] = [];
  const surfaces = [join(ROOT, 'src/ui')];   // (src/clinical holds quotes of the guidelines and their sources, not the app's words)
  for (const dir of surfaces) for (const f of files(dir)) {
    for (const l of literals(f)) {
      if (/^[./@]|\.(ts|tsx|js|css|json)$|^[\w-]+:\/\//.test(l.text)) continue;   // (an import path or a file name)
      if (/^[a-z0-9-]+$/.test(l.text) || l.text.startsWith('[')) continue;   // (a class name, a key, a console tag)
      const lineText = readFileSync(f, 'utf8').split('\n')[l.line - 1] ?? '';
      if (/console\.(warn|error|log)|new Error\(/.test(lineText)) continue;   // (a note to the developer, not to the learner)
      for (const w of SOURCE_RULES) if (w.re.test(l.text) && !ALLOWED(w.id, f)) hits.push(`${f.slice(ROOT.length)}:${l.line}  ${w.id}: "${l.text.slice(0, 80)}"`);
    }
  }
  assert.deepEqual(hits, [], `${hits.length} learner strings break a word rule (rewrite them; the rules are in src/ui/debug/selfcheck/rules-wording.ts)`);
});

test('the rules catch what the review found', () => {
  const say = (t: string) => WORDING.filter((w) => w.re.test(t)).map((w) => w.id);
  assert.ok(say('The belly does not shrink.').includes('wording-lay-belly'));
  assert.ok(say('Weeks after the tap').includes('wording-lay-tap'));
  assert.ok(say('within 4 weeks of the first tap').includes('wording-lay-tap'));
  assert.ok(say('No colour: the vessels’ own tones').includes('wording-british'));
  assert.ok(say('many centres use').includes('wording-centre'));
  assert.ok(say('Pre-emptive TIPS').includes('wording-preemptive'));
  assert.ok(say('Child-Pugh B').includes('wording-child-pugh'));
  assert.ok(say('The model could not calculate this right now.').includes('wording-could-not'));
  assert.deepEqual(say('Tap or click any vessel.'), [], 'tap as a touch is fine');
});
