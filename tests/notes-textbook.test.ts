// The printed Lecture notes read as a medical textbook (owner, 14 Dec 2026: "Need to review the content so it doesn't refer to a 'card' or something weird like that or a tile or
// whatever. The notes need to read like a medical textbook"). The talks keep their own words on the slides and in the Presenter view; the notes print the textbook wording of
// src/decks/say/textbook.ts. These rules hold it:
//   1. no printed word of any built-in talk names the app's things, the talk, its slides or the room (NOT_TEXTBOOK), the cover and the foot included;
//   2. every pair of TEXTBOOK still matches words a talk has (a talk reworded leaves its pair behind: remove it), and changes them;
//   3. the slides keep their words: only the notes take the textbook wording;
//   4. a script of your own, whose words no pair covers, prints no "Tap X:", no "drag", no "the room" and no "the X talk";
//   5. the notes state the medicine and never the machine behind the figures (owner, 14 Dec 2026: "Don't mention the model in the notes"): no printed word of any talk says model,
//      simulation or modeled, the cover and the foot included; the guidelines' validated risk models (ANTICIPATE) are the one model the notes name (src/decks/say/plain.ts).
//   6. no printed sentence is a speaker's cue ("Walk the subtraction aloud", "Ask why…", "for the speaker only"), a slide's answer whose question stayed behind ("Yes, within 1 week…" opening
//      a section), or a screen's waiting state ("Waiting for the portal vein."): the cue is dropped or said as the sentence a textbook prints (src/decks/say/prose.ts);
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { userDeck } from '../src/ui/deck/user-deck.ts';
import { TEXTBOOK, NOT_TEXTBOOK, textbook, textbookDeck, textbookReport } from '../src/decks/say/textbook.ts';
import { PLAIN, NOT_PLAIN, PLAIN_KEEP } from '../src/decks/say/plain.ts';
import { PROSE, withPrintLimits, readingName } from '../src/decks/say/prose.ts';
import { limitLine, LIMIT_PRINT } from '../src/clinical/model-limits.ts';
import { factText } from '../src/clinical/facts.ts';

const FACT_FIGURES = ['csph.trials.hvpg', 'csph.trials.hvpg-placebo'] as const;
import type { Deck } from '../src/decks/schema.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));

/** The words a page prints, as a reader sees them: the notes' body without the screen-only bar, its tags and its entities. */
const printed = (html: string): string => html.replace(/^[\s\S]*<body>/, '').replace(/<div class="bar"[\s\S]*?<\/div>/, '')
  .replace(/<\/(?:p|li|h1|h2)>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');

/** Every word a talk writes that the notes can print. */
const wordsOf = (d: Deck): string[] => [d.title, d.summary, ...d.objectives, ...d.checks.flat(), ...(d.sections ?? []).map(([n]) => n), ...d.slides.flatMap((s) => [
  s.kicker, s.title, s.line, s.caveat, s.notes, s.vignette, s.question, s.caseQ, s.interact?.prompt, ...(s.ask ?? []),
])].filter((t): t is string => !!t);

test('no printed word of any talk names a card, a tile, a button, the talk, its slides or the room', async () => {
  const bad: string[] = [];
  for (const d of await all()) {
    for (const line of printed(handoutHTML(d)).split('\n')) {
      for (const sen of line.split(/(?<=[.?!])\s+/)) {
        const t = sen.replace(/\s+/g, ' ').trim();
        const hit = NOT_TEXTBOOK.map((re) => re.exec(t)?.[0]).find(Boolean);
        if (hit) bad.push(`${d.id}: "${hit}" in ${t.slice(0, 140)}`);
      }
    }
  }
  assert.deepEqual(bad, [], 'give the sentence its textbook wording in src/decks/say/textbook.ts (TEXTBOOK), keeping every fact, number and citation');
});

test('every textbook pair still matches words a talk has, and changes them', async () => {
  const words = (await all()).flatMap(wordsOf);
  const stale = TEXTBOOK.filter(([from]) => !words.some((w) => w.includes(from))).map(([from]) => from.slice(0, 100));
  assert.deepEqual(stale, [], 'a talk was reworded: remove its pair');
  assert.deepEqual(TEXTBOOK.filter(([from, to]) => from === to).map(([f]) => f), []);
  assert.equal(new Set(TEXTBOOK.map(([f]) => f)).size, TEXTBOOK.length, 'each pair once');
  // (PLAIN's pairs read the words after TEXTBOOK's and after the PLAIN pairs before them, in order)
  let now = words.map((w) => TEXTBOOK.reduce((t, [from, to]) => t.split(from).join(to), w));
  const plainStale: string[] = [];
  for (const [from, to] of PLAIN) {
    const hits = (t: string): boolean => (typeof from === 'string' ? t.includes(from) : new RegExp(from.source).test(t));
    if (!now.some(hits)) plainStale.push(String(from).slice(0, 100));
    now = now.map((t) => (typeof from === 'string' ? t.split(from).join(to) : t.replace(from, to)));
  }
  assert.deepEqual(plainStale, [], 'a talk was reworded: remove its plain pair');
  assert.equal(new Set(PLAIN.map(([f]) => String(f))).size, PLAIN.length, 'each plain pair once');
  // (PROSE's pairs read the words after PLAIN's, in order: prose.ts)
  now = now.map((t) => withPrintLimits(t));
  const proseStale: string[] = [];
  for (const [from, to] of PROSE) {
    const hits = (t: string): boolean => (typeof from === 'string' ? t.includes(from) : new RegExp(from.source).test(t));
    if (!now.some(hits)) proseStale.push(String(from).slice(0, 100));
    now = now.map((t) => (typeof from === 'string' ? t.split(from).join(to) : t.replace(from, to)));
  }
  assert.deepEqual(proseStale, [], 'a talk was reworded: remove its prose pair');
  assert.equal(new Set(PROSE.map(([f]) => String(f))).size, PROSE.length, 'each prose pair once');
});

test('no printed word of any talk names the model or the simulation: the notes state the medicine', async () => {
  const bad: string[] = [];
  for (const d of await all()) {
    for (const line of printed(handoutHTML(d)).split('\n')) {
      for (const sen of line.split(/(?<=[.?!])\s+/)) {
        const t = sen.replace(/\s+/g, ' ').trim();
        const hit = NOT_PLAIN.exec(t.replace(PLAIN_KEEP, ''))?.[0];
        if (hit) bad.push(`${d.id}: "${hit}" in ${t.slice(0, 160)}`);
      }
    }
  }
  assert.deepEqual(bad, [], 'say the medicine as fact, or leave out a sentence that only says what the simulation leaves out (src/decks/say/plain.ts)');
  assert.equal(textbook('In the model a meal causes splanchnic arteriolar vasodilation.'), 'A meal causes splanchnic arteriolar vasodilation.');
  assert.equal(textbook('The model has no ammonia or brain. Lactulose prevents recurrence.'), 'Lactulose prevents recurrence.');
});

/** A sentence only a speaker or a live screen would say: a cue to say, ask or walk through something, the speaker or presenter named, "if asked", a waiting state. */
const CUE = [
  /^(?:Walk|Ask|Invite|Point) (?:the|why|what|how|when|whether|them|once|out|through)\b/,
  /\baloud\b/i, /\b(?:the |for the )(?:presenter|speaker)\b/i, /\bif (?:asked|they ask|someone asks)\b/i, /\bWaiting for the\b/,
];

test('no printed sentence is a speaker\'s cue, a screen\'s waiting state or an answer whose question stayed on the slide', async () => {
  const bad: string[] = [];
  for (const d of await all()) {
    for (const line of printed(handoutHTML(d)).split('\n')) {
      for (const sen of line.split(/(?<=[.?!])\s+/)) {
        const t = sen.replace(/\s+/g, ' ').trim(), hit = CUE.map((re) => re.exec(t)?.[0]).find(Boolean);
        if (hit) bad.push(`${d.id}: "${hit}" in ${t.slice(0, 140)}`);
      }
    }
    // (a slide's own line opens a section: it never starts as the answer to a question the notes do not print, unless the slide asks that question in the notes' words)
    const tb = textbookDeck(d);
    for (const s of tb.slides) if (s.line && /^(?:Yes|No)\b[,.]/.test(s.line) && !s.question && !s.caseQ && !s.vignette) bad.push(`${d.id}/${s.id}: the line opens as an answer: ${s.line.slice(0, 100)}`);
  }
  assert.deepEqual(bad, [], 'say it as the sentence a textbook prints, or drop the cue, with a pair in src/decks/say/prose.ts');
});

test('the slides keep their own words: only the notes take the textbook wording', async () => {
  const d = (await loadBuiltin('circulation'))!;
  const before = JSON.stringify(d), tb = textbookDeck(d);
  assert.equal(JSON.stringify(d), before, 'the talk is not changed in place');
  const wall = d.slides.find((s) => s.id === 'wall')!;
  assert.match(wall.notes ?? '', /the card's 100 nm/, 'the Presenter view keeps the speaker\'s words');
  assert.match(textbook(wall.notes ?? ''), /; 100 nm is a round figure within that range/, 'the wording tables still read the talk');
  assert.match(tb.slides.find((s) => s.id === 'wall')!.notes ?? '', /100 nm is a round figure within that range/, 'and the notes print it');
  assert.doesNotMatch(printed(handoutHTML(d)), /the card's 100 nm/);
});

test('a script of your own prints as a textbook too: no "Tap X:", no dragging, no room, no talk', () => {
  assert.equal(textbook('Tap Pressure drop: the sinusoids light up. The HVPG is 14 mmHg.'), 'The sinusoids light up. The HVPG is 14 mmHg.');
  assert.equal(textbook('Drag the slider to watch it. Ask the room what they expect. Varices form.'), 'Varices form.');
  assert.equal(textbook('Collaterals follow (the “Collaterals and varices” talk).'), 'Collaterals follow (“Collaterals and varices”).');
  assert.equal(textbook('Haemophilus influenzae is one cause. Haemodynamic changes follow.'), 'Haemophilus influenzae is one cause. Hemodynamic changes follow.');
  // (a sentence with a number is never dropped whole: it is a fact, and waits for its own wording)
  assert.equal(textbook('Drag it to 12 mmHg.'), 'Drag it to 12 mmHg.');
  // (a sentence that names the Next key is the speaker's, as the notes always left it out)
  assert.equal(textbook('Press Next to step through it: the puncture.'), '');
  const mine = userDeck({ id: 'm1', title: 'Mine', summary: 's', steps: [
    { title: 'One', preset: 'healthy', notes: 'Tap Pressure drop: the sinusoids carry the drop. Drag the slider and watch. The “Ascites” talk shows the rest.' },
    { title: 'Two', preset: 'healthy', notes: 'Wait for the room to choose. Portal flow rises after a meal.' },
  ] } as never);
  const page = printed(handoutHTML(mine));
  for (const re of NOT_TEXTBOOK) assert.doesNotMatch(page, re);
  assert.match(page, /The sinusoids carry the drop\./);
  assert.match(page, /“Ascites” shows the rest\./);
  assert.match(page, /Portal flow rises after a meal\./);
});

test('the notes keep every "Model limit" caption whole, in its standalone print wording, and no reading is named for the machine', () => {
  // (editorial review, 15 Dec 2026: the print pass had dropped the four qualifications; owner: "Print-only wording")
  assert.equal(textbook(`The TIPS opens the shunt. ${limitLine('tips-ascites')}`), `The TIPS opens the shunt. ${LIMIT_PRINT['tips-ascites']}`);
  for (const id of Object.keys(LIMIT_PRINT) as (keyof typeof LIMIT_PRINT)[]) {
    assert.equal(textbook(limitLine(id)), LIMIT_PRINT[id], id);
    // (the two trials' mean HVPG are facts read from the table, and a trial is named with its year: his card of 25 Dec 2026)
    const typed = FACT_FIGURES.reduce((t, k) => t.split(factText(k)).join(''), LIMIT_PRINT[id]).replace(/\b[A-Z][a-z]+ (?:19|20)\d\d\b/g, '');
    assert.doesNotMatch(typed, /\d|\bmodel|simulat/i, `${id}: no number, and no word of the machine`);
  }
  assert.equal(withPrintLimits('No limit here.'), 'No limit here.');
  assert.equal(readingName('HE risk (model)'), 'HE risk index');
  assert.equal(readingName('Ascites'), 'Ascites');
});

test('a script of your own keeps its clinical sentences and loses no app word silently (review 19 Dec, J-4)', () => {
  const same: [string, string][] = [
    ['Next, start carvedilol 6.25 mg once a day.', 'Next, start carvedilol 6.25 mg once a day.'],
    ['Next we look at the ascites.', 'Next we look at the ascites.'],
    ['Tap Pressure drop: most of the drop is across the sinusoids.', 'Most of the drop is across the sinusoids.'],
    ['Press Next to step through it: the puncture.', ''],
    ['On this slide the HVPG is 14 mmHg.', 'here the HVPG is 14 mmHg.'],
    ['The card shows a portal flow of 1.2 L/min.', 'the figure shows a portal flow of 1.2 L/min.'],
    ['This slide shows the collateral route.', 'the figure shows the collateral route.'],
    ['See the slide for the grades.', 'see the figure for the grades.'],
    ['In this talk we use the Child–Pugh score.', 'here we use the Child–Pugh score.'],
    ['The wedge pressure is on screen as 18 mmHg.', 'The wedge pressure is in the figure as 18 mmHg.'],
    ['Drag it to 12 mmHg.', 'Drag it to 12 mmHg.'],
    ['Wait for the room to answer. Varices form.', 'Varices form.'],
  ];
  const bad: string[] = [];
  for (const [from, to] of same) { const got = textbook(from).replace(/^(\p{Ll})/u, (c) => c); if (got !== to) bad.push(`${JSON.stringify(from)} -> ${JSON.stringify(got)}, wanted ${JSON.stringify(to)}`); }
  assert.deepEqual(bad, []);
  // (what is dropped or still wearing an app word is told, never silent: a preview can show it)
  const r = textbookReport('Tap Next to go on. Click the toggle for 3 minutes. The slider moves the pressure. Portal flow rises after a meal.');
  assert.deepEqual(r.dropped, ['Tap Next to go on.']);
  assert.ok(r.leftover.some((x) => /slider/.test(x)), 'a sentence that still names the app is listed');
  assert.equal(textbookReport('Portal flow rises after a meal.').leftover.length, 0);
});
