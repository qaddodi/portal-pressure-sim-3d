// The question beat and the answer beat are one patient (12 Dec, his reviewer's PVT 4 and PVT 6): a slide's question card may not name a gradient or a time that the slide's own state and title
// contradict. The capture's check (src/debug/snapshot/readiness.ts) compares what one frame prints; this compares the two beats of every slide, from the authored words and the recorded states.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { ALL_TALKS } from './core-walk.ts';

const fx = (f: string) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8')).decks as Record<string, { id: string; fp?: Record<string, number | null> }[]>;
const recorded = { ...fx('decks-hp-numbers.json'), ...fx('decks-hp-numbers-3d.json') };
const GRADIENT = /(?<![\w-])(EUS-PPG|HVPG|PPG)[^.?!|]{0,60}?\s(\d+(?:\.\d)?)(?!\d)(?!\s*(?:mm(?!Hg)|cm|kPa|%|mL|L\b|mg|g\/dL|\/min|days?\b|months?|years?|weeks?|hours?|s\b))/g;
const NUMBER: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const times = (t: string): string[] => [...t.matchAll(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[ -](day|week|month|year)s?\b/gi)]
  .map((m) => `${NUMBER[m[1]!.toLowerCase()] ?? m[1]} ${m[2]!.toLowerCase()}`);

test('a slide\'s question names the gradients its own state has, and the time its title and words name', async () => {
  let questions = 0;
  for (const id of ALL_TALKS) {
    const deck = await loadBuiltin(id);
    assert.ok(deck, id);
    (deck!.slides as unknown as Record<string, unknown>[]).forEach((s, i) => {
      const q = (s.question ?? s.caseQ) as string | undefined;
      if (typeof q !== 'string') return;
      questions++;
      // (a time: "At 3 months" over a slide that says six months is two patients)
      const qt = times(q), at = times(`${String(s.title)} ${String(s.line ?? '')}`);
      if (qt.length && at.length) assert.ok(qt.some((x) => at.includes(x)), `${id}/${String(s.id)}: the question says ${qt.join(', ')}, the slide says ${at.join(', ')}`);
      // (a gradient: the number a question prints is the slide's own, to the figure it is printed with)
      const fp = recorded[id]?.[i]?.fp;
      if (!fp) return;
      for (const m of q.matchAll(GRADIENT)) {
        const own: number | null | undefined = m[1] === 'HVPG' ? fp.hvpg : m[1] === 'PPG' ? fp.ppg : fp.eus;
        const v = Number(m[2]);
        if (typeof own === 'number') assert.ok(Math.abs(own - v) <= (m[2]!.includes('.') ? 0.15 : 0.5), `${id}/${String(s.id)}: the question says ${m[1]} ${v}, the slide's own state is ${own}`);
      }
    });
  }
  assert.ok(questions > 30, `${questions} questions read`);
});
