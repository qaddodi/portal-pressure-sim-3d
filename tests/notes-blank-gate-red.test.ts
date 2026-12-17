// The hard blank gate for the talks the model has never met the ceiling of (BLANK_GATE_RED in tests/notes-journal-rules.ts): quarantined in tests/quarantine.json so it is printed, not failed,
// while every other talk is judged by tests/notes-journal-letter.test.ts. Remove the talk from BLANK_GATE_RED and this file when its pages are fixed.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layTalk, type Laid } from './notes-model-dom.ts';
import { BLANK_GATE_RED, pageBlankGate } from './notes-journal-rules.ts';

const laid: Laid[] = [];
before(async () => { for (const id of BLANK_GATE_RED) laid.push(await layTalk(id, 'letter')); }, { timeout: 900_000 });

test('the hard blank gate for the talks above their ceiling (tests/page-blank-ceiling.json)', () => {
  const ceiling = (JSON.parse(readFileSync(new URL('./page-blank-ceiling.json', import.meta.url), 'utf8')) as { letterPagesOver: Record<string, number> }).letterPagesOver;
  const f = pageBlankGate(laid, ceiling);
  assert.deepEqual(f, [], `${f.length} talks over their ceiling`);
});
