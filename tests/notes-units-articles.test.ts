// Printed-notes wording faults from the 17 Dec review of the 12 core talks (kinds E, F, L):
//   E. a number never parts from its unit at a line end in a chart's words ("SSM >55" over "kPa", Circulation p6, Carvedilol p11, Recompensation p2);
//   F. the glossary never writes "an elevated the jugular venous pressure (JVP)" and the screen's "(model)" tag never prints.
import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutParagraph } from '../src/ui/charts/path/model.ts';
import { GLOSSARY, spellText } from '../src/decks/say/glossary.ts';
import { paperWords } from '../src/ui/charts/svg.ts';
import { paperLegend } from '../src/ui/deck/notes-table.ts';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { textbookDeck } from '../src/decks/say/textbook.ts';
import { spellOut } from '../src/decks/say/glossary.ts';

test('a chart never breaks a line between a number and its unit', () => {
  const t = 'LSM ≥25, ANTICIPATE ≥75%, SSM >55 kPa, varices, collaterals or HVPG ≥10, SSM <25 kPa and a rate of 14 cm/s at 72 h';
  for (let w = 60; w <= 400; w += 7) {
    const { lines } = layoutParagraph([{ text: t, weight: 400, size: 12 }], w);
    for (const l of lines) {
      const s = l.runs.map((r) => r.text).join('');
      assert.doesNotMatch(s, /^(?:kPa|cm\/s|h|mmHg)\b/, `width ${w}: a line starts on a unit: ${s}`);
    }
  }
});

test('the glossary adds no "the" after an adjective, and keeps it after a verb or a preposition', () => {
  const sp = (x: string): string => spellText(x, new Set());
  assert.equal(sp('She has an elevated JVP.'), 'She has an elevated jugular venous pressure (JVP).');
  assert.equal(sp('The patient has a high LSM.'), 'The patient has a high liver stiffness measurement (LSM).');
  assert.equal(sp('Measure JVP at the bedside.'), 'Measure the jugular venous pressure (JVP) at the bedside.');
  assert.equal(sp('A normal HVPG is under 5 mmHg.').includes('normal the'), false);
});

test('in every talk the glossary writes no article before an article-qualified adjective and the notes print no "(model)"', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  const longs = Object.values(GLOSSARY).map((g) => g.long.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const bad = new RegExp(`\\b(?:an?|the) [a-z’'-]+ the (?:${longs})`, 'i');
  const found: string[] = [];
  assert.ok(ids.length > 30, `only ${ids.length} talks`);
  for (const id of ids) {
    const d = spellOut(textbookDeck((await loadBuiltin(id))!));
    const texts = [d.summary, ...d.objectives, ...d.slides.flatMap((s) => [s.line, s.vignette, s.caveat, s.notes, s.question, s.caseQ, ...(s.ask ?? [])]), ...d.checks.flat()].filter((x): x is string => !!x);
    for (const t of texts) { const m = bad.exec(t); if (m) found.push(`${id}: ${m[0]}`); if (/\(model\)/i.test(t)) found.push(`${id}: (model) in ${t.slice(0, 60)}`); }
  }
  assert.deepEqual(found.slice(0, 10), []);
});

test('paper words never carry the screen\'s "(model)" tag or "the model\'s own index"', () => {
  assert.equal(paperWords('HE risk (model)'), 'HE risk');
  assert.equal(paperWords('Varix wall stress (model)'), 'Varix wall stress');
  const note = paperLegend('HE risk is the model\'s own index, 0 to 1, not a probability');
  assert.equal(note, 'HE risk is an index from 0 to 1, not a probability');
  assert.doesNotMatch(note, /model/i);
});
