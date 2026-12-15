// A question that reads its patient from the model gives an answer that must stay true of the model (owner, 15 Dec 2026, on the card "Make the 4 mismatched case
// numbers read the model and rewrite their answers?": "Read the model, rewrite answers"). The numbers print from the model ({hvpg@target}); the verdict is words,
// so a retune that moved the patient across a rule would leave a wrong answer under right numbers. Each row is a question, the readings it names and the verdict its answer gives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ensureChartsBaked } from './baked-decks.ts';
import { bakedById } from '../src/ui/charts/baked/store.ts';
import { copiedDecks } from './helpers-deck-chain.ts';
import { factValue } from '../src/clinical/facts.ts';

ensureChartsBaked();
const decks = await copiedDecks();
const at = (deck: string, k: string, slide: string): number => {
  const i = decks.find((d) => d.id === deck)!.slides.findIndex((s) => s.id === slide);
  return Number(bakedById(deck)?.states[i]?.fp[k]);
};
const fall = (a: number, b: number): number => (100 * (a - b)) / a;

const VERDICTS: { q: string; holds: () => boolean }[] = [
  // "Yes. The HVPG falls by more than 10%, so it meets the response rule ... though it is still >12 mmHg."
  { q: 'treatment/relation ask: propranolol is a response, the HVPG still over 12', holds: () => fall(at('treatment', 'hvpg', 'target'), at('treatment', 'hvpg', 'prop')) >= 10 && at('treatment', 'hvpg', 'prop') > 12 },
  // "Not yet regression: a confirmed fall of ≥30% may mean ... and his fall is smaller."
  { q: 'masld/regress ask and check 3: the LSM fall is short of the regression fall', holds: () => fall(at('masld', 'lsm', 'start'), at('masld', 'lsm', 'regress')) < Number(factValue('lsmfall.ge-30-pct')) },
  // "his LSM has fallen ... and his platelets have risen"
  { q: 'cause-treated check 4: two years after cure the LSM has fallen and the platelets risen', holds: () => at('cause-treated', 'lsm', 'year2') < at('cause-treated', 'lsm', 'before') && at('cause-treated', 'plt', 'year2') > at('cause-treated', 'plt', 'before') },
  // "It rises with the right atrium, and the WHVP follows ... the HVPG, a difference, does not show the congestion."
  { q: 'two-lesions check 2: the FHVP and WHVP rise with the right atrium and the HVPG does not', holds: () => at('two-lesions', 'ra', 'both') > at('two-lesions', 'ra', 'varices')
    && at('two-lesions', 'fhvp', 'both') > at('two-lesions', 'fhvp', 'varices') && at('two-lesions', 'whvp', 'both') > at('two-lesions', 'whvp', 'varices')
    && Math.abs(at('two-lesions', 'hvpg', 'both') - at('two-lesions', 'hvpg', 'varices')) < 1 },
];

test('every answer given about a modelled patient is still true of the model', () => {
  assert.deepEqual(VERDICTS.filter((v) => !v.holds()).map((v) => v.q), [], 'the model moved these patients across their answer: rewrite the answer (an owner ruling) or retune the case');
});
