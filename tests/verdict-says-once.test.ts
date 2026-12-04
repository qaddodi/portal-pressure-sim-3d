// A card's verdict adds the case's answer once; it never says again the sentence the words card just said (Mohammad, 4 Dec 2026: "no redundant headers and wasted space", "ALL CARDS
// get this"; bug hunt W5: six pairs, e.g. Budd-Chiari ladder, Tipping injury and CSPH cards, TIPS candidacy and TIPS complete "pre", Choose treatment a1). Every slide of every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_TALKS } from './core-walk.ts';
import { loadSource } from '../src/decks/source.ts';

const words = (x: string) => new Set(x.toLowerCase().replace(/\{[^}]*\}|\*\*/g, ' ').split(/[^a-z0-9–-]+/).filter((w) => w.length > 2));
/** the share of a sentence's words that the other text already has */
const covered = (a: string, b: string) => { const A = words(a), B = words(b); return A.size ? [...A].filter((w) => B.has(w)).length / A.size : 0; };

test('no verdict sentence repeats the slide\'s line (three quarters of its words or more)', async () => {
  const bad: string[] = [];
  for (const id of ALL_TALKS) for (const s of (await loadSource(id)).slides as unknown as { id: string; line?: string; tool?: { verdict?: string } }[]) {
    const v = s.tool?.verdict, line = s.line;
    if (typeof v !== 'string' || typeof line !== 'string') continue;
    for (const sentence of v.split(/(?<=[.!?])\s+/)) if (words(sentence).size >= 4 && covered(sentence, line) >= 0.75) bad.push(`${id}/${s.id}: "${sentence}"`);
  }
  assert.deepEqual(bad, []);
});
