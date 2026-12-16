// The card and the line said over it agree (owner, 16 Dec 2026, review CONT-01 and CONT-02). The say lines (src/decks/say) are written apart from the cards, so a card could say the
// arterial pressure "changes little" while the speaker said it "falls", or name the gradient beside a stent the PSG while the speaker said the PPG. The judging is in
// tests/helpers/card-say-agree.ts; it reads every slide of every talk, so a new talk or slide is covered the day it is written.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { SAY, sayOf } from '../src/decks/say/index.ts';
import { cardStrings, directionClashes, directions, gradientNameClash } from './helpers/card-say-agree.ts';

test('no say line names the gradient beside a stent differently from its card, or gives a reading the opposite direction', async () => {
  const hits: string[] = [];
  let read = 0;
  for (const { id } of UI.decks) {
    const d = (await loadBuiltin(id))!;
    for (const s of d.slides) {
      const say = SAY[id]?.[s.id];
      if (!say) continue;
      read++;
      const card = cardStrings(s).join('\n');
      const name = gradientNameClash(card, say);
      if (name) hits.push(`${id}/${s.id}: ${name}: "${say.slice(0, 110)}"`);
      for (const c of directionClashes(card, say)) hits.push(`${id}/${s.id}: ${c}: "${say.slice(0, 110)}"`);
    }
  }
  assert.ok(read > 450, `${read} slides with a say line read`);
  assert.deepEqual(hits, []);
});

test('the gradient name rule fails the sentences that taught it and passes the right ones', () => {
  const card = 'After a TIPS, the gradient read is the PSG: portal vein minus IVC';
  assert.ok(gradientNameClash(card, 'After a TIPS the gradient is the PPG, portal vein minus IVC, read through the stent.'));
  assert.ok(gradientNameClash('Without the stent the PPG is {ppg}.', 'After the stent the PSG falls.'));
  assert.equal(gradientNameClash(card, 'After a TIPS the gradient is the PSG, portal vein minus IVC, read through the stent.'), '');
  assert.equal(gradientNameClash('The PPG of {ppg@parallel} without a stent falls to a PSG of {ppg}.', 'The gradient falls from the PPG to the PSG.'), '');
  assert.equal(gradientNameClash('From {ppg}, the drugs lower the PPG a little.', 'The drugs lower the PPG a little.'), '');
});

test('the direction rule fails the sentences that taught it and passes the matching ones', () => {
  const rises = 'As the HVPG rises, the cardiac output rises and the arterial pressure changes little.';
  assert.deepEqual([...(directions(rises).get('arterial pressure') ?? [])], ['flat']);
  assert.ok(directionClashes(rises, 'Along the line cardiac output rises and the arterial pressure falls.').length);
  assert.ok(directionClashes('The FHVP follows, and the HVPG stays at {hvpg}.', 'The right atrial pressure raises the free and wedged pressures, and the HVPG falls further.').length);
  assert.deepEqual(directionClashes(rises, 'The cardiac output rises and the arterial pressure changes little.'), []);
  assert.deepEqual(directionClashes('The PPG rises sharply, then falls partway.', 'The PPG rises, and the HVPG falls.'), []);
});

// (The contradictions the rules above cannot read, because the card and the line differ in a phrase and not in a direction word. One entry each: the line must carry what the card says and not the old sentence.)
const PINNED: ReadonlyArray<{ talk: string; slide: string; says: RegExp; notSays: RegExp; why: string }> = [
  { talk: 'treatment', slide: 'schisto', says: /slightly more than propranolol/, notSays: /no better than propranolol/, why: 'the card says carvedilol takes the pressure a little lower than propranolol' },
  { talk: 'pregnancy', slide: 'before', says: /starts propranolol/, notSays: /would start now|we hold it/, why: 'the card says she begins propranolol at this visit' },
  { talk: 'ten-years', slide: 'path-ladder-end', says: /began at the first/, notSays: /^He ends/, why: 'the first card says where he began; the line covers both cards' },
  { talk: 'budd-chiari', slide: 'shunt', says: /For him/, notSays: /another patient/, why: 'the card goes on with the same patient' },
  { talk: 'hyperdynamic', slide: 'summary', says: /lower blood pressure/, notSays: /low blood pressure/, why: 'the model\'s MAP falls only about 7 mmHg from health, the relation slide says it changes little' },
  { talk: 'ascites', slide: 'saag', says: /supports portal hypertension/, notSays: /means portal hypertension/, why: 'the card says a SAAG of 1.1 or more supports portal hypertension' },
];
test('the card/say contradictions found in the 16 Dec review stay fixed', () => {
  for (const p of PINNED) {
    const say = sayOf(p.talk, p.slide);
    assert.match(say, p.says, `${p.talk}/${p.slide}: ${p.why}`);
    assert.doesNotMatch(say, p.notSays, `${p.talk}/${p.slide}: ${p.why}`);
  }
});

// (Two slides of one talk say the arterial pressure in two ways when one says "falls" and the other "changes little" about the same model reading, 16 Dec 2026: the relation curve's MAP
//  dips about 5 mmHg and comes back, and the circulation summary compares health with decompensated cirrhosis, 91.4 to 84.5 mmHg: both are "a little", and so are both slides' lines.)
test('the hyperdynamic relation and summary slides both call the arterial pressure change small', async () => {
  const d = (await loadBuiltin('hyperdynamic'))!;
  const line = (id: string): string => String((d.slides.find((x) => x.id === id) as { line?: string }).line);
  assert.match(line('relation'), /arterial pressure changes little/);
  assert.match(line('summary'), /arterial pressure falls only a little/);
});
