// The word rules (docs/HUMANIZED-DESIGN.md section 4) over every learner surface, not only the talks (3 Dec 2026, learner-language review: "belly", "the tap", "colour", "could not"
// and "Pre-emptive" lived in histories, tiles, Tests and notes, where nothing was reading). Every string a learner can see in the interface is read from the source with the
// TypeScript parser, so a comment never counts and a new surface is covered the day it is written. The list of rules is the one the self-check runs on a screen (rules-wording.ts).
// Interface and error text only: the talks' words have their own tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { files, literals } from './helpers/literals.ts';
import { fileURLToPath } from 'node:url';
import { WORDING } from '../src/ui/debug/selfcheck/rules-wording.ts';

// (the rules that read a screen's numbers and dashes are for a finished screen, not for source with ${holes} in it)
const SOURCE_RULES = WORDING.filter((w) => !['wording-em-dash', 'wording-no-number', 'wording-open-token'].includes(w.id));
/** Where a rule does not apply: the trial summaries report what a trial found ("did not prevent"), the search keywords carry the British spellings on purpose so a UK reader finds the row. */
const ALLOWED = (id: string, f: string): boolean => (id === 'wording-could-not' && /\/charts\/trial\//.test(f)) || (id === 'wording-british' && /\/search\/commands\.ts$/.test(f))
  // (ideas.ts is what a trainee may type, matched and never shown)
  || (id.startsWith('wording-lay-') && /\/search\/ideas\.ts$/.test(f));
/** A literal's text with its `${...}` holes (an identifier such as `colour` is code) and its `/* ... *\/` comments taken out. */
const wordsOf = (t: string): string => {
  let out = '', depth = 0;
  for (let i = 0; i < t.length; i++) {
    if (depth === 0 && t[i] === '$' && t[i + 1] === '{') { depth = 1; i++; continue; }
    if (depth > 0) { if (t[i] === '{') depth++; else if (t[i] === '}') depth--; if (depth === 0) out += ' '; continue; }
    out += t[i];
  }
  return out.replace(/\/\*[\s\S]*?\*\//g, ' ');
};
const ROOT = fileURLToPath(new URL('..', import.meta.url));

test('no learner-facing string breaks the word rules (lay words, British spelling, "could not", Pre-emptive, Child-Pugh with a hyphen)', () => {
  const hits: string[] = [];
  const surfaces = [join(ROOT, 'src/ui')];   // (src/clinical holds quotes of the guidelines and their sources, not the app's words)
  for (const dir of surfaces) for (const f of files(dir)) {
    for (const l of literals(f)) {
      if (/^[./@]|\.(ts|tsx|js|css|json)$|^[\w-]+:\/\//.test(l.text)) continue;   // (an import path or a file name)
      if (/^[a-z0-9-]+$/.test(l.text) || l.text.startsWith('[')) continue;   // (a class name, a key, a console tag)
      const lineText = readFileSync(f, 'utf8').split('\n')[l.line - 1] ?? '';
      if (/console\.(warn|error|log)|new Error\(/.test(lineText)) continue;   // (a note to the developer, not to the learner)
      const said = wordsOf(l.text);   // (what a learner reads: the holes of a template and the comments of a style sheet in it are code, not words)
      for (const w of SOURCE_RULES) if (w.re.test(said) && !ALLOWED(w.id, f)) hits.push(`${f.slice(ROOT.length)}:${l.line}  ${w.id}: "${l.text.slice(0, 80)}"`);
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
  assert.ok(say('red wale signs on the varix').includes('wording-red-wale'));
  assert.deepEqual(say('Tap or click any vessel.'), [], 'tap as a touch is fine');
});

test('the scan reads a learner\'s words, not a template\'s code', () => {
  assert.equal(wordsOf('vessels colored by ${COLOUR[lens] ?? k.name}: ${list(a.map((s) => s.colour))}').replace(/\s+/g, ' '), 'vessels colored by : ');
  assert.equal(wordsOf('a { color: red; /* a colour comment */ } b').replace(/\s+/g, ' '), 'a { color: red; } b');
});
