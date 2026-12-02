// Capture 2a54261a (25 Nov 2026, iPhone): Variceal bleed 11 said "the blood pressure falls to 99/65 (76) mmHg" over a beat monitor with the heart rate alone.
// The rule, for every talk: a beat monitor (tool trace/beats) whose slide's words give the blood pressure ({map} or "blood pressure") prints it beside the heart rate (tool.bp), so the words and the instrument show one set of numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AG_LOADERS } from '../src/decks/ag/raw.ts';
import { HP_LOADERS } from '../src/decks/hp/raw.ts';
import { RW_LOADERS } from '../src/decks/rw/copied/index.ts';

// (read as the modules export them, with their facts filled in, not as source text: a deck's file may wrap its data, src/clinical/expand.ts)
type Deck = { id: string; slides: { id: string; line?: string; tool?: { kind?: string; range?: string; bp?: boolean } }[] };
const decks = (await Promise.all(Object.values({ ...AG_LOADERS, ...HP_LOADERS, ...RW_LOADERS }).map((load) => load()))) as unknown as Deck[];

test('a beat monitor whose words give the blood pressure shows it', () => {
  let seen = 0;
  for (const d of decks) for (const s of d.slides) {
    if (s.tool?.kind !== 'trace' || s.tool.range !== 'beats') continue;
    if (!/\{map\}|blood pressure/i.test(s.line ?? '')) continue;
    seen++;
    assert.equal(s.tool.bp, true, `${d.id} / ${s.id}: the words give the blood pressure, the monitor does not print it`);
  }
  assert.ok(seen >= 6, `the rule reached ${seen} slides`);
});
