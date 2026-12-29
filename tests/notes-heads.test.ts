// The printed notes' heads as one rule (headings audit, 15 Dec 2026: "fix every title, subtitle and heading in the notes, at the root, for every talk"). A head is any of HEADS (notes-type.ts):
// a title, a kicker, a label, the section line over a later question, a question's line, a key line. Two rules over the page's own CSS, so no talk and no new kind of head can leave them:
//   1. every kind of head is balanced and never hyphenated, from the one list HEADS (the review's questions and section lines once stood outside a list of three and left a last line of one word
//      on 216 questions and 462 section lines);
//   (the second rule, a floor under the review's squeeze, follows in its own commit)
//      a question at 8.6 pt, under micro and small).
// The real pages are judged in a browser by the proof's rule 13 (scripts/notes-proof/checks.ts headFaults; tests/notes-checks.test.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEADS, LEAD, TYPE } from '../src/ui/deck/notes-type.ts';

const rulesOf = async (): Promise<{ sel: string; body: string }[]> => {
  const { CSS } = await import('../src/ui/deck/handout.ts');
  return [...CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.replace(/\s+/g, ' ').trim(), body: m[2]!.replace(/\s+/g, ' ').trim() }));
};
const pagedHeads = (r: { sel: string }): boolean => r.sel.startsWith('.full.paged') && /(^|[^\w-])(\.q|\.from|\.kick|\.lbl|h2)(?![\w-])/.test(r.sel);

test('every kind of head is balanced and never hyphenated, from the one list of heads', async () => {
  const rules = await rulesOf();
  const kinds = HEADS.split(',').map((k) => k.trim());
  assert.ok(kinds.length >= 10, 'HEADS names every kind of head');
  const balanced = rules.filter((r) => /text-wrap: balance/.test(r.body) && /hyphens: manual/.test(r.body)).map((r) => r.sel).join(' | ');
  for (const k of kinds) assert.ok(balanced.includes(k) || balanced.includes(`:is(${HEADS}`), `${k} is balanced and never hyphenated`);
  assert.ok(balanced.includes(HEADS), 'the list is HEADS itself, so a kind added to it is balanced too');
  // (the key line is the one head set as the standfirst is, never hyphenated, every line full, the last the short one: balancing pulled it in from the right, owner, 15 Dec, notes-sizes.test.ts)
  assert.ok(rules.some((r) => r.sel.includes(':is(.line-say, .line-say p)') && /text-wrap: wrap/.test(r.body) && /hyphens: manual/.test(r.body)), 'the key line is never hyphenated and fills its lines');
});


test('a section line over a later question is set at the scale\'s smallest step, micro, and the review title at one size', async () => {
  const rules = await rulesOf();
  const body = rules.filter((r) => r.sel === '.full.paged .later .from').map((r) => r.body).join(' ');
  assert.ok(body.includes(`font-size: ${TYPE.micro}`), 'a section line is micro (6.4 pt), never under it');
  // (the proof's rule 13 holds every kind of head to its floor on real pages: tests/notes-checks.test.ts)
  const h2 = rules.filter((r) => r.sel === '.full.paged .check h2').map((r) => r.body).join(' ');
  assert.ok(!/var\(--e\)/.test(h2), 'a title never follows a scale');
});

test('a block at the head of a column loses its rule with its space, and words after a contents list stand off it (Sites page 2, 29 Dec)', async () => {
  const { CSS } = await import('../src/ui/deck/handout.ts');
  assert.match(CSS, /\.col > :is\(\.rail, \.aims, \.ask\):first-child,[^{}]*\{ border-top: 0; \}/);
  assert.match(CSS, /\.col > \.rail \+ \.slide\.cont \{ margin-top: 4mm; \}/);
});
