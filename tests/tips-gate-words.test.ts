// Mohammad, 14 Dec (H5 item 24, "Rebuild from the model"): the TIPS Doppler stenosis question typed "60 cm/s proximally, 240 cm/s mid stent and 65 cm/s distally"
// and answered "mid stent", while the slide's own patient is a distal stenosis whose model reads about 64, 64 and 272 cm/s at the three gates.
// Root cause: the words typed velocities the model never made, so nothing tied them to the slide. Now the question reads the jet with {tipsVel} and the rest
// of the stent with the <90 cm/s fact. The rule pinned here, for every slide of every talk: words that put "{tipsVel} at" a stent site name the site where
// the model's jet is (the highest of the three gates), and words that call the other two sites "<90 cm/s" are true of the model's gates there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copiedDecks, resultsOf } from './helpers-deck-chain.ts';

const SITE = { 'the portal end': 0, 'mid stent': 1, 'the hepatic vein end': 2 } as const;
const AT = /\{tipsVel\} at (the portal end|mid stent|the hepatic vein end)/g;
const SLOW = /(?:\{fact:stent\.lt-90-cms\}|<90 cm\/s) (proximally and mid stent|proximally and distally|mid stent and distally)/g;
const SLOW_GATES: Record<string, number[]> = { 'proximally and mid stent': [0, 1], 'proximally and distally': [0, 2], 'mid stent and distally': [1, 2] };

const wordsOf = (s: Record<string, unknown>): string[] =>
  ['line', 'notes', 'ask'].flatMap((f) => (Array.isArray(s[f]) ? (s[f] as unknown[]) : [s[f]])).filter((v): v is string => typeof v === 'string');

test('words that place the TIPS jet or call stent sites slow agree with the model\'s three gates', async () => {
  let seen = 0;
  for (const d of await copiedDecks()) {
    const hits = d.slides.map((s) => wordsOf(s as never).some((w) => (AT.lastIndex = 0, SLOW.lastIndex = 0, AT.test(w) || SLOW.test(w))));
    const last = hits.lastIndexOf(true);
    if (last < 0) continue;
    // the engine runs only up to the last slide that places the jet: the whole tips-doppler deck is 15 s, this is a third of it
    const res = await resultsOf(d, last);
    d.slides.slice(0, last + 1).forEach((s, i) => {
      const fp = res[i]?.fp ?? {};
      const g = [fp.tipsG0, fp.tipsG1, fp.tipsG2].map(Number);
      for (const w of wordsOf(s as never)) {
        for (const m of w.matchAll(AT)) {
          seen++;
          const at = SITE[m[1] as keyof typeof SITE];
          assert.equal(g.indexOf(Math.max(...g)), at, `${d.id}/${s.id}: the words put the jet at ${m[1]}, the model's gates read ${g.map(Math.round).join(', ')} cm/s`);
        }
        for (const m of w.matchAll(SLOW)) {
          seen++;
          for (const k of SLOW_GATES[m[1]!]!) assert.ok(g[k]! < 90, `${d.id}/${s.id}: the words call gate ${k} <90 cm/s, the model reads ${Math.round(g[k]!)}`);
        }
      }
    });
  }
  assert.ok(seen >= 2, `not vacuous: ${seen} placements found`);
});

test('the TIPS Doppler stenosis question reads the model, not typed velocities', async () => {
  const d = (await copiedDecks()).find((x) => x.id === 'tips-doppler')!;
  const s = d.slides.find((x) => x.id === 'narrow')! as unknown as { ask: string[] };
  // the deck loads with each {fact:...} already written out, so the <90 cm/s cut-off is the one velocity the words may show
  assert.doesNotMatch(s.ask.join(' ').replace('<90 cm/s', ''), /\d+ cm\/s/, 'no velocity typed in the question or its answer');
  assert.match(s.ask[0]!, /\{tipsVel\} at the hepatic vein end/);
  assert.match(s.ask[1]!, /hepatic vein end/);
});
