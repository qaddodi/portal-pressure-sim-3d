// The notes' typographic rules for words and numbers (src/decks/say/textbook.ts TYPOGRAPHY; 15 Dec 2026, the prose audit of every talk): one house style, said once, so a talk's own words
// never decide it. Pinned over every printed word of every built-in talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textbook, TYPOGRAPHY } from '../src/decks/say/textbook.ts';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';

test('non and re close before a lower-case word; post keeps its hyphen before a procedure', () => {
  assert.equal(textbook('non-invasive tests in non-obese patients, a non-responder'), 'noninvasive tests in nonobese patients, a nonresponder');
  assert.equal(textbook('Non-bleeding varices, postbanding ulcers, re-titrate and re-evaluate'), 'Nonbleeding varices, post-banding ulcers, retitrate and reevaluate');
  assert.equal(textbook('after post-TIPS and pre-TIPS pressure, post-paracentesis'), 'after post-TIPS and pre-TIPS pressure, post-paracentesis');
});

test('a span of percent says its unit once; a change from one value to another keeps both', () => {
  assert.equal(textbook('Blood volume rises by 30% to 50%, and stenosis in 25% to 49% of tracts.'), 'Blood volume rises by 30 to 50%, and stenosis in 25 to 49% of tracts.');
  assert.equal(textbook('weight falls from 100% to 88% and HE from 45.9% to 22.1%'), 'weight falls from 100% to 88% and HE from 45.9% to 22.1%');
});

test('a sentence that opens with a linking adverb or phrase sets it off with a comma', () => {
  const said = 'In practice the diagnosis is made on imaging. Otherwise carvedilol plus EVL goes on. However, it waits. Instead of a repeat, test.';
  assert.equal(textbook(said), 'In practice, the diagnosis is made on imaging. Otherwise, carvedilol plus EVL goes on. However, it waits. Instead of a repeat, test.');
});

test('an author is named with the accent in every citation', () => {
  assert.equal(textbook('Gines, Gastroenterology 1988; Garcia-Tsao, Hepatology; Ginès 1996'), 'Ginès, Gastroenterology 1988; García-Tsao, Hepatology; Ginès 1996');
});

test('an axis, a percent sign and a span of weeks', () => {
  assert.equal(textbook('on the x axis and the y axis'), 'on the x-axis and the y-axis');
  assert.equal(textbook('heptagons were the most common (34 %)'), 'heptagons were the most common (34%)');
  assert.equal(textbook('EVL every 2–4 weeks; Child–Pugh C 10–13'), 'EVL every 2 to 4 weeks; Child–Pugh C 10–13');
});

test('no printed word of any talk keeps a form the rules close', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  const bad: string[] = [];
  for (const id of ids) {
    const text = handoutHTML((await loadBuiltin(id))!).replace(/<[^>]+>/g, ' ');
    for (const [re, name] of [
      [/\b(?:[Nn]on|[Rr]e)-[a-z]{3}|\bpostbanding\b/i, 'an open prefix'], [/(?<!from )(?<![\d.])\d+(?:\.\d+)?% to \d+(?:\.\d+)?%/, 'a percent span with two signs'],
      [/\b[xyz] axis\b/, 'x axis'], [/\d %/, 'a spaced percent sign'], [/\bGines\b|\bGarcia-Tsao\b/, 'an author without his accent'],
      [/(?:^|[.?!] )(?:In practice|Otherwise|However|Therefore|For example|In contrast) (?=[a-z])/m, 'a linking opener without its comma'],
    ] as const) { const m = re.exec(text); if (m) bad.push(`${id}: ${name}: ${m[0]}`); }
  }
  assert.deepEqual(bad, [], 'say each once in textbook.ts TYPOGRAPHY');
  assert.ok(TYPOGRAPHY.length >= 5);
});
