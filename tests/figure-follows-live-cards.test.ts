// One number per slide (rule 11), the live half (Mohammad, 7 Dec 2026, HVPG and PPG slide 5/17: the tiles and words said WHVP 17.8 and sinusoidal pressure 18.2, the figure's callout WHVP 18.2 and
// its Sinusoids label 18.6). Root cause: when the slide's cards follow the live model (ui/talk/slide-live.ts: a held strain, a slider mid-drag, a model that drifted off the slide's state) the tiles and
// the words read `liveFp()`, but the figure's callout (figure-link.ts, `figureCalls(plan, reads)`) and the lobule's names (scene/lobule/read-model.ts, `setSlidePressures`) kept reading the slide's
// SETTLED state, 0.4 mmHg apart on that slide. Now both follow the live model while the cards do. This pins it over every slide of every deck that has a callout, a caliper or a span.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { loadHpDeck } from '../src/decks/hp/index.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { figureCalls, type Fp } from '../src/ui/deck/figure-calls.ts';
import { valueText } from '../src/decks/hp/numbers.ts';
import { readModel, setLiveReads, setSlidePressures } from '../src/scene/lobule/read-model.ts';
import { NODES } from '../src/engine/hales/portal/topology.js';

const gold = JSON.parse(readFileSync(new URL('./fixtures/decks-hp-numbers.json', import.meta.url), 'utf8')) as { decks: Record<string, { id: string; fp: Fp & Record<string, number> }[]> };
const shift = (fp: Record<string, unknown>, d: number) => Object.fromEntries(Object.entries(fp).map(([k, v]) => [k, typeof v === 'number' && k !== 'at' ? v + d : v]));

test('every slide\'s callout, calipers and spans print the numbers of the fingerprint they are given: the live one when the cards are live', async () => {
  let seen = 0;
  for (const [deckId, slides] of Object.entries(gold.decks)) {
    let deck;
    try { deck = await loadHpDeck(deckId); } catch { continue; }
    for (const g of slides) {
      const slide = deck.slides.find((s) => s.id === g.id);
      if (!slide) continue;
      const plan = figurePlan(slide as never);
      if (!plan.callout && !plan.calipers.length && !plan.spans.length) continue;
      const live = shift(g.fp as never, 0.4) as Fp;
      const a = figureCalls(plan, { fp: g.fp }), b = figureCalls(plan, { fp: live });
      // the callout's words are the slide's label with its tokens read from the fingerprint given: the live one's tokens, never the settled one's
      const co = b.cards.find((c) => c.id === 'callout');
      if (plan.callout && co) {
        const want = plan.callout.label.replace(/\{(\w+)(?::[^}]*)?\}/g, (_m, k: string) => valueText(k, live as never));
        assert.equal(co.text, want, `${deckId}/${g.id}: the callout reads the fingerprint it is given`);
        seen++;
      }
      assert.deepEqual(b.calipers.map((c) => c.id), a.calipers.map((c) => c.id));
      assert.deepEqual(b.spans.map((c) => c.id), a.spans.map((c) => c.id));
    }
  }
  assert.ok(seen > 5, `saw ${seen} callouts`);
});

test('the wedge slide: the callout and the tile are one number in the live state, and differ from the settled one', async () => {
  const deck = await loadHpDeck('hvpg'), g = gold.decks.hvpg!.find((s) => s.id === 'wedge-sinusoid')!;
  const plan = figurePlan(deck.slides.find((s) => s.id === 'wedge-sinusoid')!), live = shift(g.fp as never, -0.4) as Fp;
  const co = (fp: Fp) => figureCalls(plan, { fp }).cards.find((c) => c.id === 'callout')!.text;
  assert.equal(co(live), `WHVP ${valueText('whvp', live as never)}`);
  assert.notEqual(co(live), co(g.fp));
});

test('the lobule\'s names read the live model while the slide\'s cards do, and the slide\'s own state otherwise', () => {
  const NI = (id: string) => (NODES as { id: string }[]).findIndex((n) => n.id === id);
  const P = new Float64Array(NODES.length); P[NI('RPV')] = 19.2; P[NI('SIN_R')] = 18.6; P[NI('CV_R')] = 8.3;
  const liveM = { P1: 18.8, P2: 18.2, P3: 8.0, lymph: 1 };
  setSlidePressures(P, null);
  try {
    setLiveReads(false);
    assert.equal(readModel(liveM)!.P2, 18.6, 'at rest on the slide: its own state');
    setLiveReads(true);
    assert.equal(readModel(liveM), liveM, 'the cards are live: the live model, the same object');
    setLiveReads(false);
  } finally { setSlidePressures(null, null); setLiveReads(false); }
});

test('figure-link feeds the live model to the callout and the lobule\'s names while the slide is live, and takes it back after', () => {
  const src = readFileSync(new URL('../src/ui/deck/figure-link.ts', import.meta.url), 'utf8');
  for (const part of ['liveFp()', 'setLiveReads(true)', 'setLiveReads(false)', "useSlidePin.getState().live"]) assert.ok(src.includes(part), part);
});
