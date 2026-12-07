// The talks ask like an attending (owner, 7 Dec 2026: "Which lever does carvedilol pull?" "doesn't make any sense and it's so much AI"). The phrasings in tests/helpers/deck-voice-rules.ts (lever, pull, "what moved?", "what does it
// trade / give up / cost?", "the wrong first move", the human-writer word list) are read over every string of every talk: card words, questions, answers, quick checks, summaries, speaker notes, and the say line of every
// slide. Citations and ids are left out (they quote their sources). The rule is general: a new talk, slide or question is covered the day it is written.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { SAY } from '../src/decks/say/index.ts';
import { VOICE } from './helpers/deck-voice-rules.ts';

const SKIP = new Set(['cite', 'id']);

/** Every string under a value, with the path to it. */
function strings(v: unknown, where: string, out: { where: string; text: string }[] = []): { where: string; text: string }[] {
  if (typeof v === 'string') out.push({ where, text: v });
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${where}.${i}`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) strings(x, `${where}.${k}`, out);
  return out;
}

test('no question, answer, note or say line in any talk uses a figure of speech or a machine word (lever, pull, "what moved?", "what does it cost?", ...)', async () => {
  const hits: string[] = [];
  let read = 0;
  for (const { id } of UI.decks) {
    const d = (await loadBuiltin(id))!;
    for (const { where, text } of strings(d, id)) {
      read++;
      for (const r of VOICE) if (r.re.test(text)) hits.push(`${where} ${r.id}: "${text.slice(Math.max(0, text.search(r.re) - 50), text.search(r.re) + 60)}"`);
    }
  }
  for (const [deck, lines] of Object.entries(SAY)) for (const [slide, text] of Object.entries(lines)) {
    read++;
    for (const r of VOICE) if (r.re.test(text)) hits.push(`say ${deck}/${slide} ${r.id}: "${text.slice(0, 90)}"`);
  }
  assert.ok(UI.decks.length >= 30 && read > 10000, `${UI.decks.length} talks, ${read} strings read`);
  assert.deepEqual(hits, []);
});

test('each voice rule fails the sentence that taught it and passes a plain rounds question', () => {
  const bad: Record<string, string> = {
    'voice-lever': 'Which lever does carvedilol pull?',
    'voice-pull': 'Ask which lever carvedilol pulls.',
    'voice-what-moved': 'Within 2 years, portal vein velocity falls from 25 to 12 cm/s. What moved?',
    'voice-trade': 'What does every portosystemic shunt trade?',
    'voice-give-up': 'What does a TIPS give up to clear ascites?',
    'voice-cost': 'Which treatment lowers the gradient the most, and what does it cost?',
    'voice-first-move': 'Why is a TIPS the wrong first move?',
    'voice-ai-words': 'Let us delve into the seamless landscape of portal hypertension.',
  };
  const plain = ['How does carvedilol lower portal pressure?', 'What is the trade-off of every portosystemic shunt?', 'What does the liver lose when a TIPS clears ascites?',
    'Which treatment lowers the gradient the most, and what is its downside?', 'Why is a TIPS not the right first treatment?', 'What raised the HVPG?'];
  assert.deepEqual(VOICE.map((r) => r.id).sort(), Object.keys(bad).sort(), 'every rule has a sentence that fails it');
  for (const r of VOICE) assert.ok(r.re.test(bad[r.id]!), `${r.id} flags its own example`);
  for (const t of plain) for (const r of VOICE) assert.ok(!r.re.test(t), `${r.id} passes "${t}"`);
});
