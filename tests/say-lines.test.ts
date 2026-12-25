import { fact } from '../src/clinical/facts.ts';
import { DECK } from '../src/decks/hp/data/landmark-trials.ts';
// The "say this" line of every slide of every talk (owner, 29 Nov 2026: notes "perfect and beautiful" for every deck; src/decks/say).
// Each is short enough to say in one breath or two, names no reading of the case (the room reads those on the card), and is printed first in the notes and in the Presenter view.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { blocksOf, handoutHTML } from '../src/ui/deck/handout.ts';
import { viewsOf } from '../src/ui/deck/presenter-views.ts';
import { SAY, sayOf } from '../src/decks/say/index.ts';
import type { Deck } from '../src/decks/schema.ts';
import { AI_WORDS } from './helpers/deck-voice-rules.ts';

/** Every built-in talk: the core twelve (core.ts) and More talks (more.ts). */
const TALKS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const deck = async (id: string): Promise<Deck> => (await loadBuiltin(id))!;
const authored = (d: Deck) => blocksOf(d).map((b) => b.parts[0]!.id);
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
/** The human-writer list: words a person teaching fellows would not say (tests/helpers/deck-voice-rules.ts, also read over every field of every talk by tests/deck-voice.test.ts). */
const BANNED = AI_WORDS;
/** A model reading typed as a number ("the HVPG is 11.1 mmHg"): the card shows it, live. Thresholds carry a comparison (≥10 mmHg, <12 mmHg, or a fact's words
 *  "an HVPG of 12 mmHg or less") and pass. */
const TYPED = /\b(HVPG|PPG|WHVP|FHVP|MAP|gradient|ascites|varix|varices|sinusoidal flow)\b[^.;:]{0,25}?\b(?:is|was|of|at|to|reads?|now)\s+(?:about\s+)?\d+(?:\.\d+)?\s?(?:mmHg|L|mm|%)(?![\w/])(?!\s+or (?:less|more)\b)/;

test('every slide of every talk has a say line, and every line belongs to a slide', async () => {
  const missing: string[] = [], stray: string[] = [];
  for (const id of TALKS) {
    const ids = authored(await deck(id));
    for (const s of ids) if (!sayOf(id, s)) missing.push(`${id}/${s}`);
    for (const k of Object.keys(SAY[id] ?? {})) if (!ids.includes(k)) stray.push(`${id}/${k}`);
  }
  assert.deepEqual(missing, [], 'write the line in src/decks/say/core.ts (the core twelve) or more.ts');
  assert.deepEqual(stray, [], 'a line whose slide is gone or renamed');
  for (const id of Object.keys(SAY)) assert.ok((await loadBuiltin(id)) != null, `${id} is not a talk`);
});

test('a say line is short and spoken: at most 3 sentences and 45 words, no braces, no em dash, no AI words, Baveno VIII only', () => {
  const bad: string[] = [];
  for (const [d, m] of Object.entries(SAY)) for (const [s, t] of Object.entries(m)) {
    const k = `${d}/${s}`;
    if (words(t) > 45) bad.push(`${k}: ${words(t)} words`);
    if (t.split(/(?<=[.?!])\s+/).length > 3) bad.push(`${k}: over 3 sentences`);
    if (/[{}*]|—/.test(t)) bad.push(`${k}: markup or em dash`);
    if (BANNED.test(t)) bad.push(`${k}: ${t.match(BANNED)![0]}`);
    if (/Baveno VII\b/.test(t)) bad.push(`${k}: Baveno VII`);
    if (TYPED.test(t)) bad.push(`${k}: typed reading "${t.match(TYPED)![0]}"`);
    if (!/[.?!]$/.test(t)) bad.push(`${k}: no closing stop`);
  }
  assert.deepEqual(bad, []);
});

test('the say line shows in the Presenter view and not on the learner\'s page, whose key line is the card\'s own (1 Dec 2026, "NO repetitions")', async () => {
  const d = await deck('hvpg');
  const html = handoutHTML(d, []);
  const line = sayOf('hvpg', 'hvpg');
  assert.ok(html.includes('class="line-say"'));
  const esc = line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  assert.ok(!html.includes(esc), 'the speaker\'s line is not on the learner\'s page');
  const v = viewsOf(d, sayOf);
  assert.equal(v[1 + d.slides.findIndex((s) => s.id === 'hvpg')]!.say, line);
  // (a slide cut into cards carries the line on its first card only)
  for (const s of d.slides) if (/-\d+$/.test(s.id)) assert.equal(sayOf('hvpg', s.id), '');
});

test('the early TIPS trial starts its intervention window at randomization on every teaching surface (PMID 20573925)', () => {
  const trial = fact('trial.early-tips.window');
  const notes = DECK.slides.find((slide) => slide.id === 'earlytips')?.notes;
  for (const text of [trial.means, notes, sayOf(DECK.id, 'earlytips')]) {
    assert.ok(String(text).includes(trial.text + ' after randomization'), String(text));
  }
});

test('the trial summary distinguishes overall survival from transplant-free survival (PMIDs 20573925 and 27663604)', () => {
  const summary = String(DECK.slides.find((slide) => slide.id === 'forest')?.notes);
  assert.match(summary, /overall survival[^.]*86% against 61%/i);
  assert.match(summary, /transplant-free survival[^.]*93% against 52%/i);
});
