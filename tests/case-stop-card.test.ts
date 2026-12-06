// Mohammad, 4 Dec 2026 (Mac, "Cirrhosis, first bleed", stop 1 of 9: "playing the case cards SUCK"): Continue read "e to Day 19 · Clinically significant portal hyperten", cut at both ends.
// Root cause: the Mac's card (and an upright iPad's sheet) put the next stop's whole title on the one primary, which is one line (surface/button.css nowrap) and centred, so a long title
// ran out of both sides of a 400 px card. Only the phone's words were held to its button, by a letter count.
// Then his pick 1 of the redesign mocks (4 Dec, /mnt/project-files/mocks/2026-12-04-case-cards/, docs/approved/case-stop-card.md): the full card names the next stop in full over a
// Continue that says only Continue, the kicker leaves the stop's count to the bar, the first stop does not repeat the case's name, and the readings are ruled rows with their Baveno word.
// The rules held here, over every stop of every case, on every card and every screen the case is played on:
//   1. every Continue's words, set in Inter 600 at the screen's --t-body (charts/measure.ts, the app's own advance widths), fit the button's room inside its card: never cut or scrolled;
//   2. the full card's Continue says "Continue" and the next stop is named in full over it; the kicker never says the stop's count; no stop's title is the case's name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HISTORIES, LOAD } from '../src/ui/histories/index.generated.ts';
import { entriesOf } from '../src/ui/histories/entries.ts';
import { Timeline, type TimelineHost, type Snap } from '../src/ui/timeline/model.ts';
import { viewOf } from '../src/ui/timeline/story-view.ts';
import { stopsOf } from '../src/ui/case/stops.ts';
import { CONTINUE, START_TITLE, continueWords, goRoomAt, goWidth, kickerWords, nextStopWords, rowRate, stopTitle, chapterAt, type GoCard } from '../src/ui/case/words.ts';

const host = (): TimelineHost => ({
  snapshot: async () => ({ t: 0, day: 0, params: {} }), restore: (_s: Snap) => undefined,
  frame: () => null, params: () => ({}), advance: () => undefined, scenarioLabel: () => '', labelsOf: () => new Map(), say: () => undefined, announce: () => undefined,
  now: () => 0, later: () => 0, cancel: () => undefined,
});
async function stopsOfCase(id: string) {
  const b = await LOAD[id]!(), meta = HISTORIES.find((h) => h.id === id)!;
  const tl = new Timeline(host());
  tl.adopt(entriesOf(b, meta.name), b.snap.params);
  const v = viewOf({ tl, days: b.days, future: [], hidden: null, labelsOf: () => new Map(), chapters: meta.chapters ?? null });
  const stops = stopsOf(v.chapters, tl.entries(), meta.play?.stops ?? [], meta.play?.ramps);
  return Object.assign(stops, { chapters: v.chapters, name: meta.name });
}

const none = { left: 0, right: 0 };
/** Each screen the case is played on and the card Continue stands in there (CaseUi.tsx: an iPhone's sheet, an upright iPad's sheet, the card at the left elsewhere, folded while a Tests card is open). */
const SCREENS: { name: string; card: GoCard; vp: { w: number; h: number; safe: { left: number; right: number } } }[] = [
  { name: 'Mac 1280', card: 'card', vp: { w: 1280, h: 800, safe: none } },
  { name: 'Mac 1280 folded', card: 'fold', vp: { w: 1280, h: 800, safe: none } },
  { name: 'Mac 1512', card: 'card', vp: { w: 1512, h: 982, safe: none } },
  { name: 'iPad sideways', card: 'card', vp: { w: 1180, h: 820, safe: none } },
  { name: 'iPad upright', card: 'pad', vp: { w: 820, h: 1180, safe: none } },
  { name: 'iPad mini upright', card: 'pad', vp: { w: 744, h: 1133, safe: none } },
  { name: 'iPhone 18 Pro', card: 'phone', vp: { w: 402, h: 874, safe: none } },
  { name: 'iPhone 18 Pro Max', card: 'phone', vp: { w: 440, h: 956, safe: none } },
  { name: 'iPhone 18 Pro sideways', card: 'card', vp: { w: 874, h: 402, safe: { left: 62, right: 62 } } },
];

test('Continue fits its one line on every stop of every case, on every card and screen: the full card says Continue, the folded card the day', async () => {
  let n = 0;
  for (const h of HISTORIES) {
    const stops = await stopsOfCase(h.id);
    for (let at = 0; at < stops.length - 1; at++) {
      for (const sc of SCREENS) {
        const room = goRoomAt(sc.card, sc.vp);
        const w = sc.card === 'fold' ? continueWords(stops, at, true, room)! : CONTINUE;
        if (sc.card === 'fold') assert.ok(w.startsWith('Continue to Day '), `${h.id} stop ${at + 1} ${sc.name}: "${w}"`);
        assert.ok(goWidth(w, room.px) <= room.w, `${h.id} stop ${at + 1} on ${sc.name}: "${w}" is ${Math.round(goWidth(w, room.px))} px in a ${Math.round(room.w)} px button`);
        n++;
      }
    }
  }
  assert.ok(n > 100, `checked ${n}`);
});

test('every stop: the next stop is named in full, the kicker leaves the count to the bar, and no title repeats the case\'s name', async () => {
  for (const h of HISTORIES) {
    const stops = await stopsOfCase(h.id);
    stops.forEach((s, at) => {
      const next = nextStopWords(stops, at), k = kickerWords(stops, at, chapterAt(stops.chapters, s.day));
      if (at < stops.length - 1) assert.ok(next && next.includes(stops[at + 1]!.type === 'today' ? 'today' : stops[at + 1]!.title), `${h.id} stop ${at + 1}: "${next}"`);
      else assert.equal(next, null, 'the last stop names no next');
      assert.ok(!/\bStop \d/.test(k), `${h.id} stop ${at + 1}: kicker "${k}"`);
      assert.notEqual(stopTitle(s), h.name, `${h.id} stop ${at + 1} repeats the case name`);
    });
    assert.equal(stopTitle(stops[0]!), stops[0]!.type === 'start' ? START_TITLE : stops[0]!.title);
  }
});

test('the screenshot\'s case: stop 1 names CSPH in full; the HVPG and the PSG beside a stent carry Baveno VIII\'s words, other readings none', async () => {
  const stops = await stopsOfCase('hist-bleed');
  // (the day is the model's crossing, pinned in tests/case-stops.test.ts; Day 18 since engine 6abeae3): read here from the stop, the words are this test's
  assert.equal(stops[1]!.title, 'Clinically significant portal hypertension');
  assert.equal(nextStopWords(stops, 0), `Day ${stops[1]!.day} · Clinically significant portal hypertension`);
  assert.equal(kickerWords(stops, 0, chapterAt(stops.chapters, 0)), 'Day 0 · Before treatment');
  assert.deepEqual(rowRate({ k: 'hvpg', name: 'HVPG', b: 6.4 }), { word: 'Mild portal hypertension', sev: 'caution' });
  assert.deepEqual(rowRate({ k: 'hvpg', name: 'HVPG', b: 10.2 }), { word: 'Clinically significant portal hypertension (CSPH)', sev: 'danger' });
  assert.deepEqual(rowRate({ k: 'ppg', name: 'PSG', b: 11 }), { word: 'At the post-TIPS target (under 12 mmHg)', sev: 'ok' });
  assert.equal(rowRate({ k: 'ppg', name: 'PPG', b: 8.4 }), null);
  assert.equal(rowRate({ k: 'shunt', name: 'Shunt', b: 79 }), null);
});
