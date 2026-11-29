// The speaker notes stay true to their slides (owner, 29 Nov 2026: "the notes... seem super old. Is there a way to make them perfect every time?"). The printed page is written live
// from the talk (src/ui/deck/handout.ts), so only the hand-written note can drift from its slide. These rules catch the ways it drifted, on every slide of every talk:
//   1. a note never says the same sentence twice (a patch that added a sentence beside the old one left both: ascites "balance");
//   2. a note never types a reading of the case the slide shows ("in this case the HVPG is about 12 mmHg" while the slide said 11.1): the case's own readings are braces, read from the
//      model at print time ({hvpg}, {hvpg@both}); a typed number there is a threshold, a trial's result or a curve's point, listed below with its reason;
//   3. two slides the author wrote never carry the same note (a slide cut into cards shares its one note, and prints it once: tests/notes-print.test.ts).
// The typed quantities in general are held by tests/notes-live-numbers.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { blocksOf } from '../src/ui/deck/handout.ts';
import type { Deck } from '../src/decks/schema.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));
const sentences = (t: string) => t.split(/(?<=[.?!])\s+(?=[A-Z(])/).map((x) => x.trim());

/** A reading named, then what it is in this case, typed: "his HVPG is 13.3 mmHg", "the HVPG is about 12 mmHg". */
const READING = String.raw`\b(HVPG|PPG|EUS-PPG|portal (?:vein )?pressure|ascites|varix|varices|sinusoidal pressure|WHVP|FHVP|MAP|gradient)\b`;
const CASE_READING = new RegExp(`${READING}[^.;:{}]{0,30}?\\b(?:is|was|of|at|to|reads?|now)\\s+(?:about |now |only |still )?([−-]?\\d+(?:\\.\\d+)?)\\s?(mmHg|L|mm)(?![\\w/])`, 'g');
const ABOUT_CASE = /\b(in this case|this patient|here|his|her|the model's|in the model|now)\b/i;
/** Typed on purpose, with the reason. */
const TYPED_OK: Record<string, string> = {
  'carvedilol/mapbleed | MAP of 65 mmHg': 'guideline: Baveno VIII 4.6 threshold',
  'stiffness/fibrosis | HVPG up to about 12 mmHg': 'literature: where LSM stops tracking the HVPG',
  'gastric-varices/relation | varix falls to about 2.4 mm': 'curve: the chart\'s own BRTO line, the same at every HVPG',
};

test('no note says the same sentence twice', async () => {
  const bad: string[] = [];
  for (const d of await all()) for (const s of d.slides) {
    const ss = sentences(s.notes ?? '').filter((x) => x.length > 25);
    const twice = ss.filter((x, i) => ss.indexOf(x) !== i);
    if (twice.length) bad.push(`${d.id}/${s.id}: ${twice[0]!.slice(0, 80)}`);
  }
  assert.deepEqual(bad, []);
});

test('a note never types a reading of the case on screen: it reads it from the model in braces', async () => {
  const bad: string[] = [], used = new Set<string>();
  for (const d of await all()) for (const s of d.slides) for (const sen of (s.notes ?? '').split(/(?<=[.?!;])\s+/)) {
    if (!ABOUT_CASE.test(sen)) continue;
    for (const m of sen.matchAll(CASE_READING)) {
      const k = `${d.id}/${s.id.replace(/-\d+$/, '')} | ${m[0]}`;
      if (TYPED_OK[k]) { used.add(k); continue; }
      bad.push(`${k} :: ${sen.slice(0, 120)}`);
    }
  }
  assert.deepEqual(bad, [], 'write the reading as a brace ({hvpg}, {asc@tense}) so the note prints the slide\'s own number');
  assert.deepEqual(Object.keys(TYPED_OK).filter((k) => !used.has(k)), [], 'an entry whose words are gone leaves the list');
});

test('two slides the author wrote never carry the same note', async () => {
  const bad: string[] = [];
  for (const d of await all()) {
    const seen = new Map<string, string>();
    for (const b of blocksOf(d)) {
      const n = b.parts[0]!.notes?.trim();
      if (!n) continue;
      if (seen.has(n)) bad.push(`${d.id}/${b.parts[0]!.id} repeats ${d.id}/${seen.get(n)}`);
      else seen.set(n, b.parts[0]!.id);
    }
  }
  assert.deepEqual(bad, []);
});
