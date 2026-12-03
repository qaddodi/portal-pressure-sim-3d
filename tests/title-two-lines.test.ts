// A teaching card's title sets in at most two lines at a size no smaller than its floor, on every talk and every screen (owner, 3 Dec 2026: "titles at most 2 lines", "minimum font size").
// The card steps a title down from the size it was given (fitTitles in ui/cards/CardFrame.tsx) until it sets in two lines or reaches TITLE_FLOOR_RATIO x the body text. This test judges the same
// thing in node, from the display face's advance widths (tests/fixtures/display-widths.json) at each screen's card text width: a title that still needs three lines AT the floor is a
// title to word shorter. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { ALL_TALKS } from './core-walk.ts';
import { typeFor, FLOORS, TITLE_FLOOR_RATIO, titleFloorPx, titleStepDown, type Viewport } from '../src/ui/layout/device.ts';
import { widthOf } from '../src/ui/layout/plan.ts';
import { cardPad } from '../src/ui/layout/rules2d.ts';
import { DISPLAY_SIZE_ADJUST } from '../src/ui/type-faces.ts';

const WIDTHS = JSON.parse(readFileSync('tests/fixtures/display-widths.json', 'utf8')) as { opsz: Record<string, Record<string, number>> };
const SCREENS: [string, number, number, number, number][] = [
  ['mac', 1440, 900, 0, 0], ['mac-short', 1440, 780, 0, 0], ['mac-xl', 1913, 1188, 0, 0], ['ipad-landscape', 1180, 820, 24, 20], ['ipad-portrait', 820, 1180, 24, 20],
  ['iphone', 402, 874, 59, 34], ['iphone-max', 440, 956, 59, 34], ['iphone-landscape', 874, 402, 0, 0], ['iphone-max-landscape', 956, 440, 0, 0],
];
const runs = (t: string) => t.trim().split(/ +/).filter(Boolean).flatMap((w, i) => (w.match(/[^\-–—]+[\-–—]*|[\-–—]+/g) ?? [w]).map((p, j) => ({ s: p, sp: i > 0 && j === 0 })));

// Titles that carry more than two lines of clinical qualifiers at the floor: they stay at three lines for now rather than lose a fact the title states (rule 13). The list only goes down.
// A title is listed with the screens it runs over on ('all', or the names of SCREENS).
const THREE_LINES: Record<string, string[] | 'all'> = {
  'Treat the precipitant and give lactulose together; reduce the stent only if HE recurs or persists': 'all',
  'A covered esophageal stent is the preferred bridge to a TIPS; balloon tamponade is the fallback': 'all',
  'TIPS also treats refractory hydrothorax, Budd–Chiari syndrome, selected portal vein thrombosis and fundal bleeding': 'all',
  'Periodontal disease is linked to decompensation; dental care may help': ['iphone'],
};

test('the floor is the one shared ratio of the body text, and a step down never goes under it', () => {
  assert.equal(TITLE_FLOOR_RATIO, FLOORS.titleFit);
  assert.ok(TITLE_FLOOR_RATIO > 1.2, 'a title must read clearly above the body');
  assert.equal(titleFloorPx(20), 20 * TITLE_FLOOR_RATIO);
  let px = 60;
  for (let i = 0; i < 100; i++) px = titleStepDown(px, 25);
  assert.equal(px, 25);
});

test('every title of the 40 talks sets in two lines or fewer at its floor size on every screen', async () => {
  const titles: string[] = [];
  for (const id of ALL_TALKS) for (const s of (await loadBuiltin(id))?.slides ?? []) if (s.title) titles.push(`${id}\u0000${s.title}`);
  assert.ok(titles.length > 500);
  const over: string[] = [];
  for (const [name, w, h, top, bottom] of SCREENS) {
    const vp: Viewport = { w, h, safe: { top, right: 0, bottom, left: 0 } };
    const t = typeFor(w, h), pad = cardPad(w, h);
    const inner = widthOf(vp, false, 0) - 2 * pad.x - 2;
    const floor = Math.min(t.slideTitle, titleFloorPx(t.body));
    const tbl = WIDTHS.opsz[String(floor < 30 ? 24 : floor < 43 ? 36 : 50)]!;
    const measure = (s: string): number => { let a = 0; for (const c of s) a += ((tbl[c] ?? 0.5) * DISPLAY_SIZE_ADJUST - 0.015) * floor; return a; };
    for (const key of titles) {
      const [id, title] = key.split('\u0000') as [string, string];
      let n = 1, line = '';
      for (const r of runs(title)) { const next = line + (r.sp && line ? ' ' : '') + r.s; if (line && measure(next) > inner) { n++; line = r.s; } else line = next; }
      if (n > 2 && !(THREE_LINES[title] === 'all' || (THREE_LINES[title] as string[] | undefined)?.includes(name))) over.push(`${name} ${id}: ${n} lines: ${title}`);
    }
  }
  assert.deepEqual(over, [], `${over.length} titles still set in 3 or more lines at the floor:\n${over.slice(0, 12).join('\n')}`);
});
