// The node text measure (scripts/text/measure.ts) and the words card model (scripts/text/words-model.ts) against the page (review 16 Dec, lane 23, root cause A: text never shrinks,
// a slide is split per screen from a model of the card's height). The page record is tests/fixtures/words-model-sample.json, a sample of what scripts/card-drift-probe.mjs read from
// headless Chromium at four screen sizes (scripts/words-model-fixture.mjs); the readings the cards showed are kept in it, so the test needs no browser and no baked chart file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { breakLines } from '../scripts/text/measure.ts';
import { wordsHeight, wordsSheet, wordsInOf } from '../scripts/text/words-model.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { runsFromPage } from '../scripts/card-drift-lib.mjs';

interface Para { at: string; cw: number; lines: number; lh: number; runs: Parameters<typeof runsFromPage>[0] }
interface Card { size: string; deck: string; slide: string; h: number; rows: number[]; tab: boolean; keyRise: number; reads: Record<string, number | null>; seens?: Record<string, string[] | undefined> }
const FIX = JSON.parse(readFileSync(new URL('./fixtures/words-model-sample.json', import.meta.url), 'utf8')) as { vp: Record<string, [number, number]>; paragraphs: Para[]; cards: Card[] };

test('every paragraph breaks into the lines the page drew', () => {
  assert.ok(FIX.paragraphs.length > 200, `${FIX.paragraphs.length} paragraphs judged`);
  const off = FIX.paragraphs.filter((p) => breakLines(runsFromPage(p.runs), p.cw).lines !== p.lines);
  // (a line whose last word fits the page by less than the measure's half a pixel is the one kind allowed to go a line longer, the safe side: never one line shorter)
  const short = off.filter((p) => breakLines(runsFromPage(p.runs), p.cw).lines < p.lines);
  assert.deepEqual(short.map((p) => p.at), [], 'the model never sets a paragraph in fewer lines than the page');
  assert.ok(off.length <= Math.floor(FIX.paragraphs.length * 0.02), `${off.length} of ${FIX.paragraphs.length} paragraphs off: ${off.slice(0, 6).map((p) => p.at).join('; ')}`);
});

test('a teaching card\'s height from its slide alone stands within 2 px of the page', async () => {
  const decks = new Map<string, Awaited<ReturnType<typeof loadBuiltin>>>();
  const shorter: string[] = [], taller: string[] = [];
  let judged = 0;
  for (const c of FIX.cards) {
    if (!decks.has(c.deck)) decks.set(c.deck, await loadBuiltin(c.deck));
    const deck = decks.get(c.deck)!, slide = deck.slides.find((s) => s.id === c.slide);
    assert.ok(slide, `${c.deck}/${c.slide} is still a slide`);
    const [w, h] = FIX.vp[c.size];
    const vp = { w, h, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
    const read = (k: string, at?: string) => c.reads[`${k}|${at ?? ''}`] ?? null;
    const seen = c.seens && ((k: string, whole?: boolean) => c.seens![`${k}|${whole ? 1 : 0}`]);
    const m = wordsHeight({ ...wordsInOf(deck, slide!, read, seen), rows: c.rows, tab: c.tab, keyRise: c.keyRise }, vp, wordsSheet(vp));
    // (the model may stand taller than the page by a line where a last word fits by less than the measure's error: the safe side, a split a little early, never a card cut short)
    judged++;
    const gap = m.h - c.h, at = `${c.size} ${c.deck}/${c.slide}: page ${c.h}, model ${m.h.toFixed(1)}`;
    if (gap < -2) shorter.push(at);
    else if (gap > 2) taller.push(at);
  }
  assert.ok(judged > 100, `${judged} cards judged`);
  assert.deepEqual(shorter, [], 'the model never stands shorter than the page by more than 2 px');
  assert.ok(taller.length <= Math.floor(FIX.cards.length * 0.02), taller.join('\n'));
});
