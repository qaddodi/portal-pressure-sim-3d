// A change made to the same patient reads the same, wherever it is made: a slide that puts the stent in and a compare button on another slide (or another talk) that puts the same stent
// into the same patient show one state, not two that differ by a decimal (review 4 Dec W-09 follow-up: "With the stent" in tips-complete read a right atrium of 22.2 mmHg, the same patient's
// heart-stent slide in tips-candidacy 22.3, because the slide settled the stent in with no day lived and the button lived one; both now live the first day the notes describe).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { trustBaked } from '../src/ui/charts/baked/store.ts';
import { nodeEngine } from '../src/ui/charts/baked/make.ts';
import { buttonStates, deckResults } from '../src/ui/debug/export/lecture.ts';
import { ensureChartsBaked } from './baked-decks.ts';

ensureChartsBaked();

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const READ = ['ra', 'co', 'pv', 'hvpg', 'ppg', 'map'] as const;
/** The patient a change is made to: its readings, rounded as a tile prints them. */
const who = (fp: Any): string => READ.map((k) => (typeof fp?.[k] === 'number' ? fp[k].toFixed(1) : '-')).join('/');

test('the same change to the same patient reads the same on a slide and on a button, in every talk', async () => {
  const eng = nodeEngine();
  const slides = new Map<string, { at: string; fp: Any }>(), presses: { at: string; key: string; fp: Any }[] = [];
  try {
    for (const id of SOURCE_IDS) {
      const copied = await loadSource(id), deck = toDeck(copied as never);
      trustBaked(copied);
      const results = deckResults(copied);
      if (!results) continue;
      copied.slides.forEach((s: Any, i: number) => {
        if (i === 0 || !s.params || s.preset || s.action || s.sameAs || s.restoreStep != null || s.ramp || s.lapse || (s.days ?? 0) > 1) return;
        const before = results[i - 1]?.fp, fp = results[i]?.fp;
        if (before && fp) slides.set(`${who(before)}|${JSON.stringify(s.params)}`, { at: `${id}/${s.id}`, fp });
      });
      const buttons = await buttonStates(deck, copied, results, eng.sequence);
      copied.slides.forEach((s: Any, i: number) => {
        const own = results[i]?.fp;
        for (const o of s.compare ?? []) {
          if (!o.params || o.preset || o.slide || o.own || (o.days ?? 0) > 1) continue;
          const b = buttons[s.id]?.find((x) => x.label === o.label);
          if (own && b?.fp) presses.push({ at: `${id}/${s.id} "${o.label}"`, key: `${who(own)}|${JSON.stringify(o.params)}`, fp: b.fp });
        }
      });
    }
  } finally { eng.dispose(); }
  const bad: string[] = [];
  let met = 0;
  for (const p of presses) {
    const s = slides.get(p.key);
    if (!s) continue;
    met++;
    if (who(p.fp) !== who(s.fp)) bad.push(`${p.at} reads ${who(p.fp)}, ${s.at} reads ${who(s.fp)} (${READ.join('/')})`);
  }
  // (since 11 Dec 2026 no talk has a button that repeats a later slide's change: TIPS complete's heart slide, the one that did, is taught in TIPS candidacy,
  // where the stent is its own slide. The walk must still have read slides and buttons, so a broken walk cannot pass by finding nothing.)
  assert.ok(met >= 1 || (slides.size >= 1 && presses.length >= 1), `the check read ${slides.size} slide changes and ${presses.length} buttons`);
  assert.deepEqual(bad, [], 'make the change one way in both places (the same days lived), so the two read one state');
});
