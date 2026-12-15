// Words read the model (owner's ruling H1, 14 Dec 2026, on the card "Should typed case numbers always read from the model?": "Words read the model").
// A slide stands on a modelled patient, so a number its words give for that patient is the model's and is written with the reading's token ({plt}, {lsm}, {hvpg@first}):
// the case card, the line, the case question, a question for the room and its answer, a compare button's words, a guideline's side. Typed by hand, the words and the figure
// disagreed: platelets 138K in a case over a table that read 134, LSM 30 kPa in a question beside a monitor at 22.6, platelets 99K in an answer to a slide that read 97K.
// The notes are held to the same rule by tests/notes-live-numbers.test.ts.
// A typed quantity that names a model reading and is not a threshold is a failure unless tests/words-numbers-allowed.json lists it with why it is not this slide's patient:
//   other     a patient of the question's own ("A patient has varices and an HVPG of 3 mmHg"), not the one the slide models
//   asked     the question's own number, the one its answer turns on (left typed until the owner rules on the case)
//   guideline a rule's number;  trial  a trial's result;  curve  a point read off the slide's own chart;  title  a slide title (titles print no readings)
//   start     the patient before the slide's time-lapse starts, a state no token reads yet (the token reads a slide's settled end)
//   setting   what the slide does to the patient, not a reading of him ("a 6 L paracentesis")
// A 'title' or a 'start' number is this patient's: it must print the model's own reading, as tests/printed-case-numbers.test.ts holds it (a title prints no braces).
// The list only shrinks: an entry whose number is gone from the words must leave it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { copiedDecks } from './helpers-deck-chain.ts';
import { typedReadings } from './helpers-typed-quantity.ts';
import { TILE } from '../src/ui/charts/tiles.generated.ts';

const WHY = ['other', 'asked', 'guideline', 'trial', 'curve', 'title', 'start', 'setting'] as const;
const allowed: Record<string, string> = JSON.parse(readFileSync(new URL('./words-numbers-allowed.json', import.meta.url), 'utf8'));
/** The fields of a slide that are not words a reader sees, or are judged elsewhere (the notes). */
const NOT_WORDS = new Set(['id', 'notes', 'kicker', 'preset', 'params', 'action', 'ramp', 'cam', 'mark', 'callout', 'scales', 'procedure', 'tiles', 'key', 'frame', 'terms', 'labels',
  'reads', 'organNames', 'eq', 'lapse', 'tool', 'data', 'site', 'also', 'view', 'lens', 'cath', 'glow', 'delta', 'sameAs', 'presetDays', 'days', 'relax', 'hvpgRule', 'visual', 'scores', 'split']);

/** Every word field of a slide, by its path ("vignette", "ask[1]", "compare[0].line"). */
function words(o: unknown, path: string, out: [string, string][]): void {
  if (typeof o === 'string') { out.push([path, o]); return; }
  if (Array.isArray(o)) { o.forEach((x, i) => words(x, `${path}[${i}]`, out)); return; }
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (path || !NOT_WORDS.has(k)) words(v, path ? `${path}.${k}` : k, out);
}

const decks = await copiedDecks();

test('a number the words give for the slide\'s patient is the model\'s token, not typed', () => {
  const found = new Set<string>();
  for (const d of decks) {
    // (a talk with no patient anywhere models no case: every talk has one today, so this is a guard for a talk of words alone)
    if (!d.slides.some((s) => s.preset)) continue;
    for (const s of d.slides) {
      const out: [string, string][] = [];
      words(s, '', out);
      for (const [path, text] of out) for (const q of typedReadings(text)) if (TILE[q.key]) found.add(`${d.id}/${s.id} | ${path} | ${q.typed}`);
    }
    // (the talk's own closing questions, its summary and its aims print too: carvedilol's check typed the first visit's "LSM 12 kPa, platelets 160K" beside a case that read 12.4 and 155K, and
    // "the HVPG, measured off carvedilol, is 8 mmHg" where the model read 7; a check reads the slide it asks about with {lsm@first}: design lead, 15 Dec, NUMBERS)
    const deckWords: [string, string][] = [];
    d.checks.forEach((c, j) => c.forEach((t, k) => deckWords.push([`checks[${j}][${k}]`, t])));
    if (d.summary) deckWords.push(['summary', d.summary]);
    (d.objectives ?? []).forEach((t, j) => deckWords.push([`objectives[${j}]`, t]));
    for (const [path, text] of deckWords) for (const q of typedReadings(text)) if (TILE[q.key]) found.add(`${d.id}/talk | ${path} | ${q.typed}`);
  }
  const typed = [...found];
  assert.deepEqual(typed.filter((e) => !(e in allowed)), [],
    'these words type a number the model gives for the slide\'s patient: write its token ({plt}, {lsm}, {hvpg@slide-id}); list it in tests/words-numbers-allowed.json only if it is not this patient\'s, with why');
  assert.deepEqual(Object.keys(allowed).filter((e) => !found.has(e)), [], 'these entries are gone from the words: take them off tests/words-numbers-allowed.json (the list only shrinks)');
  assert.deepEqual(Object.entries(allowed).filter(([, why]) => !(WHY as readonly string[]).includes(why)).map(([e]) => e), [], `every entry says why: ${WHY.join(', ')}`);
});

test('the rule sees a typed case number and passes a threshold or a token', () => {
  assert.deepEqual(typedReadings('Her platelets are 138K, and her LSM is 15 kPa.').map((q) => `${q.key} ${q.typed}`), ['plt 138K', 'lsm 15 kPa']);
  assert.deepEqual(typedReadings('Platelets are {plt} and the LSM {lsm}.'), []);
  assert.deepEqual(typedReadings('An LSM ≥25 kPa rules CSPH in; an HVPG under 10 mmHg, or of 1 to 5 mmHg, does not.'), []);
  assert.deepEqual(typedReadings('LSM is 30 kPa and the HVPG 1 mmHg.').map((q) => q.key), ['lsm', 'hvpg']);
  assert.deepEqual(typedReadings('a platelet count of 138,000/µL').map((q) => q.key), ['plt']);
});
