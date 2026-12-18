// Captures 94f3447 (4 Dec 2026): a button that swaps the treatment kept words that name the slide's own one. Albumin 4 "No albumin" printed "On long-term albumin his serum albumin is 2.7 g/dL";
// Meso-Rex 10 "Rex" printed "a distal splenorenal shunt (DSRS) decompresses the varices, yet the PPG falls only to 7.0 mmHg". The rule, for every compare row of every talk: when the slide's own
// title or line names its own button (its label or short name), every other button that changes the model brings words of its own (or names a slide whose words it takes).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { controlsOf, type CompareOpt } from '../src/decks/controls.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';

/** Rows whose words hold for every button (checked 4 Dec 2026): a definition, a rule, or a comparison that names both. */
const TRUE_FOR_EVERY: Readonly<Record<string, string>> = {
  'endoscopy/size': 'a definition (<5 mm small, >=5 mm large) with the reading of the varix shown',
  'kidney/carv-2': 'when to reduce or stop carvedilol: a rule, no reading',
  'meso-rex/flows': 'the readings of the button shown, then a comparison of all three',
  'treatment/terli-2': 'the regimen of terlipressin in a bleed, no reading',
  'ncph/psvd-nodules-trichrome': 'names both livers and where the collagen lies in each',
  'treatment/schisto': 'carvedilol falls only as far as propranolol: true of both buttons',
  'where-resistance/doppler': 'names both cases and what each shows',
};

const names = (o: CompareOpt): string[] => [o.label, o.short].filter((x): x is string => typeof x === 'string' && x.length >= 3).map((x) => x.toLowerCase());

const JUDGED_MIN = 20;   // (35 on 16 Dec: a walk that finds fewer has lost its slides, and a walk with nothing to judge passes whatever the words say)
test('a button that swaps the treatment the slide\'s words name brings its own words', async () => {
  const bad: string[] = [];
  let judged = 0;
  for (const id of SOURCE_IDS) {
    const d = (await loadSource(id)) as unknown as { slides: CopiedSlide[] };
    for (const s of d.slides) {
      const opts = (controlsOf(s)?.compare?.opts ?? []) as CompareOpt[], own = opts.find((o) => o.own);
      if (!own || TRUE_FOR_EVERY[`${id}/${s.id}`]) continue;
      const words = `${s.title ?? ''} ${s.line ?? ''}`.toLowerCase();
      if (!names(own).some((n) => words.includes(n))) continue;
      judged++;
      for (const o of opts) {
        if (o.own || o.lens || o.gate || o.tool) continue;
        if (typeof o.line !== 'string' && typeof o.slide !== 'string') bad.push(`${id}/${s.id} "${o.label}" (the words name "${own.short ?? own.label}")`);
      }
    }
  }
  assert.ok(judged > JUDGED_MIN, `${judged} slides whose words name their own button looked at: the walk found its slides`);
  assert.deepEqual(bad, [], `buttons that keep words naming another treatment:\n${bad.join('\n')}`);
});
