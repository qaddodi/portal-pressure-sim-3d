// Slide 18 to 19 of the ascites talk (1 Dec 2026, Mohammad, Mac): going to the next slide, the instrument card's algorithm switched from the big branching chart to the small map for a moment as the card slid out.
// Root cause: CardLayer handed EVERY card of the data stack, a card on its way out as well, the NEW slide's room (`DataCap` = plan.maxH.data, the column less the new words' height). The room is what picks the chart's
// form (pathLayout: the whole chart where it fits, the small map where the room is short), so the leaving card re-fitted to the next slide's room while it left. Every room-taking instrument (path, profile, curve,
// course, saag, plane) reads that one cap, so the same flip could bite all of them. Now the cap rides in the frame's snapshot (frame-props.ts) like the card's other values: the card is let in with it and keeps it.
// Node only; walks every beat of every talk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { frameProps, type FrameLive } from '../src/ui/cards/frame-props.ts';
import { pathLayout } from '../src/ui/charts/path/model.ts';
import { coreBeats } from './core-walk.ts';

const live = (cap: number): FrameLive => ({ vars: undefined, visual: undefined, sig: 's', cap });

test('the cause: the same chart is the whole branching chart in one room and the small map in a shorter one (so a room that changes mid-slide flips its form)', () => {
  let flips = 0;
  for (const algo of ['ascites', 'bleed', 'first-visit', 'gastric', 'recomp']) for (const W of [420, 460, 520]) {
    const big = pathLayout(algo, null, W, { room: 900 }), small = pathLayout(algo, null, W, { room: 200 });
    if (big.compact !== small.compact) flips++;
  }
  assert.ok(flips > 0, 'a shorter room must be able to change the form, or this test pins nothing');
});

test('every slide change in every talk: a card on its way out keeps the cap it was let in with, whatever the next slide\'s room is', async () => {
  const beats = await coreBeats();
  let pairs = 0;
  for (let i = 1; i < beats.length; i++) {
    const a = beats[i - 1]!, b = beats[i]!;
    if (a.deck !== b.deck || !a.view.data) continue;
    const capA = 300 + (a.stop * 13) % 200, capB = capA === 300 ? 220 : 300 + (b.stop * 29) % 200 - 150;
    const snap = live(capA);
    const out = frameProps(false, live(capB), snap);
    pairs++;
    assert.equal(out.cap, capA, `${a.where} to ${b.where}: the leaving card took cap ${out.cap}`);
    assert.equal(frameProps(true, live(capB), snap).cap, capB, `${b.where}: the current card follows the live cap`);
  }
  assert.ok(pairs > 300, `slide changes walked: ${pairs}`);
});

test('CardLayer hands each card its own frame cap, never the live plan, so no instrument can re-fit while it leaves', () => {
  const src = readFileSync('src/ui/cards/CardLayer.tsx', 'utf8');
  const providers = src.match(/<DataCap\.Provider value=\{[^}]*\}>/g) ?? [];
  assert.equal(providers.length, 2);
  for (const p of providers) assert.equal(p, '<DataCap.Provider value={fp.cap ?? 0}>', 'a provider reads the plan');
});
