// The talks ask like an attending (owner, 7 Dec 2026: "Which lever does carvedilol pull?" "doesn't make any sense and it's so much AI"). The phrasings in tests/helpers/deck-voice-rules.ts (lever, pull, "what moved?", "what does it
// trade / give up / cost?", "the wrong first move", the human-writer word list) are read over every string of every talk: card words, questions, answers, quick checks, summaries, speaker notes, and the say line of every
// slide. Citations and ids are left out (they quote their sources). The rule is general: a new talk, slide or question is covered the day it is written.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { SAY } from '../src/decks/say/index.ts';
import { VOICE } from './helpers/deck-voice-rules.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { files, literals } from './helpers/literals.ts';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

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
    'voice-makes-possible': 'An HVPG ≥10 mmHg is CSPH; the decompensation it makes possible includes variceal bleeding and encephalopathy.',
    'voice-as-well-as': 'The decompensation includes variceal bleeding and encephalopathy as well as ascites.',
    'voice-that-of': 'The resistance on this plane is that of the whole portal circuit.',
    'voice-written-connective': 'Hence endoscopy 6 to 12 months after eradication.',
    'voice-hedge-stack': 'Rifaximin may potentially help before an elective TIPS.',
    'voice-officialese': 'Besides the HVPG, CSPH is shown by a liver stiffness ≥25 kPa.',
    'voice-figure-of-speech': 'With albumin the urine sodium is higher and renin is lower, a smaller answer.',
    'voice-lay': 'The belly refills at the same pace with or without albumin.',
    'voice-us-spelling': 'The human sections came from one centre, and heptagons were the commonest shape.',
  };
  const plain = ['From there a patient can decompensate with ascites, variceal bleeding or encephalopathy.', 'Resistance here means the whole portal circuit.',
    'So repeat endoscopy 6 to 12 months after eradication.', 'Intrahepatic resistance exceeds that of the collaterals.', 'Always record the right atrial pressure as well.',
    'The ascites reaccumulates at the same rate with or without albumin.', 'How does carvedilol lower portal pressure?', 'What is the trade-off of every portosystemic shunt?', 'What does the liver lose when a TIPS clears ascites?',
    'Which treatment lowers the gradient the most, and what is its downside?', 'Why is a TIPS not the right first treatment?', 'What raised the HVPG?',
    'One dose of Haemophilus influenzae type b vaccine is given.'];
  assert.deepEqual(VOICE.map((r) => r.id).sort(), Object.keys(bad).sort(), 'every rule has a sentence that fails it');
  for (const r of VOICE) assert.ok(r.re.test(bad[r.id]!), `${r.id} flags its own example`);
  for (const t of plain) for (const r of VOICE) assert.ok(!r.re.test(t), `${r.id} passes "${t}"`);
});

// (15 Dec 2026: the sentence the owner quoted stood in the PRINTED notes, whose words pass through the textbook, plain and prose tables of src/decks/say after the talk wrote them. The
//  tables' own words are learner-facing too, so the page a learner prints is read with the same rules as the talk that fed it.)
test('the printed notes of every talk pass the voice rules, after the textbook, plain and prose tables have reworded them', async () => {
  const printed = (html: string): string => html.replace(/^[\s\S]*<body>/, '').replace(/<div class="bar"[\s\S]*?<\/div>/, '')
    .replace(/<\/(?:p|li|h1|h2|h3|td|th|figcaption|div)>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
  const hits: string[] = [];
  let read = 0;
  for (const { id } of UI.decks) {
    const d = (await loadBuiltin(id))!;
    for (const line of printed(handoutHTML(d)).split('\n')) for (const sen of line.split(/(?<=[.?!])\s+/)) {
      const t = sen.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      read++;
      for (const r of VOICE) if (r.re.test(t)) hits.push(`${id} ${r.id}: "${t.slice(0, 140)}"`);
    }
  }
  assert.ok(read > 8000, `${read} printed sentences read`);
  assert.deepEqual(hits, []);
});

// (Labels, tooltips, captions and help: every string the interface can show, read from the source with the TypeScript parser as tests/learner-words.test.ts reads them. The question
//  rules (lever, pull, cost) are about what a talk asks, so only the rules about how a sentence is built are read here.)
test('no label, tooltip, caption or help line in the interface is built from the stilted constructions', () => {
  const ROOT = fileURLToPath(new URL('..', import.meta.url));
  const BUILT = VOICE.filter((r) => ['voice-ai-words', 'voice-makes-possible', 'voice-as-well-as', 'voice-that-of', 'voice-written-connective', 'voice-hedge-stack', 'voice-officialese',
    'voice-figure-of-speech'].includes(r.id));
  const hits: string[] = [];
  let read = 0;
  for (const f of files(join(ROOT, 'src/ui'))) for (const l of literals(f)) {
    if (/^[./@]|\.(ts|tsx|js|css|json)$|^[\w-]+:\/\//.test(l.text) || /^[a-z0-9-]+$/.test(l.text) || l.text.startsWith('[') || !/\s/.test(l.text) || /^\([a-z-]+: [\w -]+\)$/.test(l.text)) continue;   // (a path, a class, a key, a media query)
    read++;
    for (const r of BUILT) if (r.re.test(l.text)) hits.push(`${f.slice(ROOT.length)}:${l.line} ${r.id}: "${l.text.slice(0, 110)}"`);
  }
  assert.ok(read > 3000, `${read} interface strings read`);
  assert.deepEqual(hits, []);
});
