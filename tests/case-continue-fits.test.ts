// Mohammad, 4 Dec 2026 (Mac, "Cirrhosis, first bleed", stop 1 of 9: "playing the case cards SUCK"): Continue read "e to Day 19 · Clinically significant portal hyperten", cut at both ends.
// Root cause: the Mac's card (and an upright iPad's sheet) put the next stop's whole title on the one primary, which is one line (surface/button.css nowrap) and centred, so a long title
// ran out of both sides of a 400 px card. Only the phone's words were held to its button, by a letter count.
// The rule held here, over every stop of every case, on every card and every screen the case is played on: Continue's words, set in Inter 600 at the screen's --t-body
// (charts/measure.ts, the app's own advance widths), fit the button's room inside its card. Nothing is cut or scrolled; a long title gives way to its short name, then to the day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HISTORIES, LOAD } from '../src/ui/histories/index.generated.ts';
import { entriesOf } from '../src/ui/histories/entries.ts';
import { Timeline, type TimelineHost, type Snap } from '../src/ui/timeline/model.ts';
import { viewOf } from '../src/ui/timeline/story-view.ts';
import { stopsOf } from '../src/ui/case/stops.ts';
import { continueWords, goRoomAt, goWidth, shotWords, type GoCard } from '../src/ui/case/words.ts';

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
  return stopsOf(v.chapters, tl.entries(), meta.play?.stops ?? [], meta.play?.ramps);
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

test('Continue\'s words fit its one line on every stop of every case, on every card and screen: never cut, never scrolled', async () => {
  let n = 0;
  for (const h of HISTORIES) {
    const stops = await stopsOfCase(h.id);
    for (let at = 0; at < stops.length - 1; at++) {
      for (const sc of SCREENS) {
        const room = goRoomAt(sc.card, sc.vp);
        const w = continueWords(stops, at, sc.card === 'fold' || sc.card === 'phone', room)!;
        assert.ok(w.startsWith('Continue to Day '), `${h.id} stop ${at + 1} ${sc.name}: "${w}"`);
        assert.ok(goWidth(w, room.px) <= room.w, `${h.id} stop ${at + 1} on ${sc.name}: "${w}" is ${Math.round(goWidth(w, room.px))} px in a ${Math.round(room.w)} px button`);
        n++;
      }
    }
  }
  assert.ok(n > 100, `checked ${n}`);
});

test('the screenshot\'s stop: the Mac card names the next stop by its short name where the whole title would not fit, and keeps a title that fits whole', async () => {
  const stops = await stopsOfCase('hist-bleed');
  const mac = goRoomAt('card', { w: 1280, h: 800, safe: none });
  assert.equal(continueWords(stops, 0, false, mac), 'Continue to Day 19 · CSPH');
  assert.equal(continueWords(stops, 6, false, mac), 'Continue to Day 73 · TIPS 8 mm');
});

test('the figure line never says "the figure: the whole figure"', () => {
  assert.equal(shotWords({ view: 'anatomic', cam: 'fit' }), 'The whole figure, Anatomy');
  assert.equal(shotWords({ view: 'circuit', cam: 'route' }), 'The whole figure, Circuit');
});
