// Mohammad, 4 Dec 2026 (iPhone, Stiffness, "Case 3: Baveno VIII leaves him indeterminate": "This teaching card is a problem. Needs to be abbreviated a lot more"): the two columns under the
// words (`sides`) ran under the slide pill and the copyright line, and each column said the other's numbers (ANTICIPATE ≥75%, SSM >55 kPa twice).
// Root cause: every estimate of a teaching card's height (the split table's walk, tests/card-fit-rule.test.ts, the lecture export's +90) counted the title and the line and left out what the card
// prints under the line (the columns, the caveat, the citation), so a card whose extras ran long was never cut or flagged; and nothing held the columns to say something the line and each other do not.
// The rule held here, over every slide of every talk, on every screen he tests:
//   1. the WHOLE card (title, line, columns, caveat, citation, and on a stacked screen the foot that the pill and the copyright line stand in) fits its room at full size on an upright iPhone 18 Pro,
//      18 Pro Max and an upright iPad: nothing sits under the pill or the copyright line, and nothing waits on the fit's zoom;
//   2. on a Mac, a sideways iPad and a sideways phone, where the card fits by zooming (card-fit.ts), it fits at the 12 px floor at the latest: never cut off;
//   3. no column, caveat or line repeats another: no run of four words with three that carry meaning, and no clinical fact, said twice on one card.
// Node has no layout engine: the heights are a character estimate at the screen's own type (Inter about .44 em a character as the 4 Dec iPhone capture measures it, 8% for ragged wrapping,
// the display face at tests/ui-fit-estimate.test.ts's .55 em), against the planner's own room with the instrument card at a small phone's height.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { parseLine, plainLine } from '../src/ui/text/line.ts';
import { typeFor } from '../src/ui/layout/device.ts';
import { cardPad, cardScale, layoutOf } from '../src/ui/layout/card-rules.ts';
import { planLayout, widthOf, credRow } from '../src/ui/layout/plan.ts';
import { floorOf } from '../src/ui/cards/card-fit.ts';
import type { Viewport } from '../src/ui/layout/device.ts';

const none = { top: 0, right: 0, bottom: 0, left: 0 };
/** Full size: the card must fit with no zoom (the pill and the copyright line hang in its foot). */
const FULL: Record<string, Viewport> = {
  'iPhone 18 Pro': { w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  'iPhone 18 Pro Max': { w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  'iPad up': { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
};
/** Fitted: the card zooms to its room (card-fit.ts) and must be inside it at the floor at the latest. */
const FITTED: Record<string, Viewport> = {
  'Mac 1280': { w: 1280, h: 800, safe: none },
  'Mac 1440': { w: 1440, h: 900, safe: none },
  'Mac 1512': { w: 1512, h: 982, safe: none },
  'iPad side': { w: 1180, h: 820, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  'iPhone 18 Pro side': { w: 874, h: 402, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
  'iPhone 18 Pro Max side': { w: 956, h: 440, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
};

const EM = 0.44, DISPLAY_EM = 0.55, RAGGED = 1.08;
const plain = (m: string) => plainLine(parseLine(m), () => 11.6);
const lines = (chars: number, px: number, w: number, em = EM) => (chars ? Math.max(1, Math.ceil((chars * px * em * RAGGED) / w)) : 0);

interface Card { title: string; line: string; sides?: { who: string; text: string }[]; caveat?: string; cite?: string }

/** The whole teaching card's height at a screen (TeachingCard.tsx; guideline-sides.css for the columns, app-04-presenter.css for the caveat and the citation). */
export function teachHeight(vp: Viewport, s: Card): { h: number; body: number } {
  const t = typeFor(vp.w, vp.h), pad = cardPad(vp.w, vp.h), inner = widthOf(vp) - 2 * pad.x - 2;
  const lay = layoutOf(vp.w, vp.h), stacked = lay === 'stack' || lay === 'tab';
  const cap = cardScale({ vw: vp.w, vh: vp.h, layout: lay, part: 'text', card: true }).cap;
  let h = 2 * pad.y + 2 + lines(s.title.length, t.slideTitle, inner, DISPLAY_EM) * t.slideTitle * t.slideTitleLead + 12 + lines(plain(s.line).length, t.body, inner) * t.body * t.bodyLead;
  if (s.sides?.length) {
    // (grid auto-fit, minmax(9.5em, 1fr), 8 px gap; each block .55em/.7em padding, its name 1.2 lead, .25em gap, the words 1.4 lead)
    const cols = Math.max(1, Math.min(s.sides.length, Math.floor((inner + 8) / (9.5 * cap + 8))));
    const cw = (inner - 8 * (cols - 1)) / cols - 1.4 * cap;
    const rows: number[] = [];
    s.sides.forEach((x, k) => {
      const r = Math.floor(k / cols);
      rows[r] = Math.max(rows[r] ?? 0, 1.1 * cap + lines(x.who.length, cap, cw, 0.6) * cap * 1.2 + 0.25 * cap + lines(plain(x.text).length, cap, cw) * cap * 1.4);
    });
    h += 0.6 * t.body + rows.reduce((a, b) => a + b, 0) + 8 * (rows.length - 1);
  }
  for (const extra of [s.caveat, s.cite]) if (extra) h += 0.5 * cap + lines(plain(extra).length, cap, inner) * cap * 1.4;
  // (a stacked screen's card runs to the screen's foot: the slide pill and the copyright line stand in its last 50 px plus the copyright row, so the words end above them)
  if (stacked) h += 50 + credRow(vp);
  return { h: Math.ceil(h), body: t.body };
}

/** The words card's room with the instrument card at a small height (a phone's tile row or chart; 260 px on a wider screen). */
// (a data card keeps its size, as the card layer holds it: ui/cards/keeps-size.ts, so the figure gives its room to the pair, plan.ts FIG_GIVE)
function roomOf(vp: Viewport, hasData: boolean, keeps = false): number {
  const needs = [{ id: 'teach', slot: 'words', h: 5000 }, ...(hasData ? [{ id: 'ladder', slot: 'data', h: vp.w < 500 || vp.h < 500 ? 200 : 260, ...(keeps ? { keeps: true, hold: true } : {}) }] : [])];
  return planLayout(vp, needs as Parameters<typeof planLayout>[1], 'words', 0, false).maxH.words;
}

async function everySlide(fn: (deck: string, n: number, s: Card & { id: string; tool?: unknown; tiles?: unknown; table?: unknown; visual?: unknown; scores?: unknown }) => void): Promise<number> {
  let n = 0;
  for (const { id } of UI.decks) {
    const d = (await loadBuiltin(id))!;
    d.slides.forEach((s, i) => { if (s.line) { n++; fn(id, i + 1, s as never); } });
  }
  return n;
}

test('every teaching card of every talk fits its room whole at full size on an upright iPhone 18 Pro, 18 Pro Max and iPad: nothing under the pill or the copyright line', async () => {
  const over: string[] = [];
  const n = await everySlide((deck, i, s) => {
    const data = !!(s.tool || s.tiles || s.table || s.visual || s.scores);
    for (const [name, vp] of Object.entries(FULL)) {
      const { h } = teachHeight(vp, s), room = roomOf(vp, data, true);
      if (h > room) over.push(`${deck} ${i} "${s.title}" ${name}: ${h} px of card in ${room}`);
    }
  });
  assert.ok(n > 300, `${n} slides looked at`);
  assert.deepEqual(over, [], 'cards that run under the pill: shorten their words, columns or caveat');
});

test('on a Mac, a sideways iPad and a sideways phone every teaching card fits by the 12 px floor at the latest: never cut off', async () => {
  const over: string[] = [];
  await everySlide((deck, i, s) => {
    const data = !!(s.tool || s.tiles || s.table || s.visual || s.scores);
    for (const [name, vp] of Object.entries(FITTED)) {
      const { h, body } = teachHeight(vp, s), room = roomOf(vp, data);
      if (h * floorOf(body) > room) over.push(`${deck} ${i} "${s.title}" ${name}: ${h} px at the floor ${Math.round(h * floorOf(body))} in ${room}`);
    }
  });
  assert.deepEqual(over, []);
});

const STOP = new Set('the a an of to in and or is are be on for with at by as it its his her he she this that from than not no'.split(' '));
function runs(markup: string): Set<string> {
  const w = plain(markup).toLowerCase().replace(/[^a-z0-9≥≤<>.%/ ]/g, ' ').split(/\s+/).filter(Boolean), out = new Set<string>();
  for (let i = 0; i + 4 <= w.length; i++) { const g = w.slice(i, i + 4); if (g.filter((x) => !STOP.has(x)).length >= 3) out.add(g.join(' ')); }
  return out;
}
const facts = (markup: string) => new Set([...markup.matchAll(/\{fact:([\w.-]+)\}/g)].map((m) => m[1]!));

test('no part of a teaching card repeats another: the columns, the caveat and the line each say their own thing', async () => {
  const twice: string[] = [];
  await everySlide((deck, i, s) => {
    const parts: [string, string][] = [['line', s.line], ...(s.sides ?? []).map((x) => [x.who, x.text] as [string, string]), ...(s.caveat ? [['caveat', s.caveat] as [string, string]] : [])];
    for (let a = 0; a < parts.length; a++) for (let b = a + 1; b < parts.length; b++) {
      const A = runs(parts[a]![1]), B = runs(parts[b]![1]), both = [...A].filter((x) => B.has(x));
      const fa = facts(parts[a]![1]), fb = [...facts(parts[b]![1])].filter((x) => fa.has(x));
      if (both.length || fb.length) twice.push(`${deck} ${i} "${s.title}": ${parts[a]![0]} and ${parts[b]![0]} both say ${[...both, ...fb].join(', ')}`);
    }
  });
  assert.deepEqual(twice, []);
});

test('the estimate is the one that caught the 4 Dec card: the old Case 3 columns run under the pill on an iPhone 18 Pro and repeat each other', () => {
  const old: Card = {
    title: 'Case 3: Baveno VIII leaves him indeterminate',
    line: 'LSM is 21.0 kPa, platelets 100K. Neither Baveno VIII rule applies, so he is in the indeterminate zone.',
    sides: [
      { who: 'Baveno VIII', text: 'Indeterminate zone: neither rule applies. Re-evaluating in 12 months may be the preferred strategy (1.17), or ANTICIPATE ≥75% or an SSM >55 kPa decides. Endoscopy or an HVPG settles the grey zone; there is no beta-blocker indication until CSPH is shown (1.19).' },
      { who: 'What decides it', text: 'ANTICIPATE ≥75% or an SSM >55 kPa rules CSPH in (1.14, 1.16), and an SSM <40 kPa spares the screening endoscopy (1.19). If none of them decides, re-evaluate in 12 months (1.17).' },
    ],
  };
  const vp = FULL['iPhone 18 Pro']!;
  assert.ok(teachHeight(vp, old).h > roomOf(vp, true), 'the old card is over its room');
  assert.ok([...runs(old.sides![0]!.text)].some((g) => runs(old.sides![1]!.text).has(g)), 'and its columns repeat');
});
