// A time-lapse slide plays its days on the live figure, and the figure's own numbers (the callout, the marks, the calipers) read what its tiles read: the state the days begin from at day 0, the live
// model once a day has run, and the slide's own end when the days are done (11 Dec 2026 outside review: "Ascites 5.6 L" at day 22 over a chart at 1.5 L, because the marks were worked out from the
// slide's settled end for the whole lapse). One source per number: every time-lapse slide whose figure words print a model value is walked through the three phases on the real link.
import type { Params } from '../src/shared/params-type.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { computeMetrics } from '../src/engine/hales/portal/metrics.js';
import { fingerprintOf } from '../src/engine/hales/portal/fingerprint.js';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { RW_IDS } from '../src/decks/rw/kit/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import { loadSource } from '../src/decks/source.ts';
import { playsLapse, useLapse } from '../src/decks/hp/lapse.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { figureCalls, type Fp } from '../src/ui/deck/figure-calls.ts';
import { copiedOf } from '../src/decks/hp/copied-of.ts';
import { useStates } from '../src/decks/hp/calc.ts';
import { adoptFrame, patient } from '../src/engine/store.ts';
import { useUi } from '../src/ui/ui-store.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { useFigure } from '../src/scene/labels/store.ts';
import { linkFigure } from '../src/ui/deck/figure-link.ts';
import { loadDeck } from '../src/ui/deck/deck-of.ts';
import type { CopiedDeck, CopiedSlide } from '../src/decks/hp/types.ts';

// three states of the same patient, far enough apart that every number a card prints differs between them
const base = new Engine();
const metricsWith = (k: number) => {
  const m = computeMetrics(base) as Record<string, any>;
  const copy = { ...m, ascites: { ...m.ascites, volume: 200 + k * 5400 }, varix: { ...m.varix, d: 2 + k * 3 }, pv: (m.pv ?? 10) + k * 6, ppg: (m.ppg ?? 5) + k * 6 };
  return copy;
};
const P = base.Pf || base.P, Q = base.Qf || base.Q, D = Float32Array.from(base.edges, (e: { id: string }) => base.diameterShown(e.id));
const fpOf = (k: number) => fingerprintOf(metricsWith(k) as never, { P, Q, D, copy: true, params: base.params }) as unknown as Fp;
const START = fpOf(0), LIVE = fpOf(0.5), END = fpOf(1);

const decks: CopiedDeck[] = [];
for (const id of AG_IDS) decks.push((await loadAgDeck(id)) as unknown as CopiedDeck);
for (const id of RW_IDS) decks.push((await loadSource(id)) as unknown as CopiedDeck);
for (const id of HP_IDS) decks.push(await loadHpDeck(id));

const reads = (fp: Fp) => ({ fp, params: null, indexOf: () => 1 });
const wordsOf = (c: { cards: { text: string }[]; calipers: { text: string }[] }) => JSON.stringify([c.cards.map((k) => k.text), c.calipers.map((k) => k.text)]);

// the time-lapse slides whose figure words change with the model's numbers
const walked: { deck: CopiedDeck; slide: CopiedSlide; i: number }[] = [];
for (const deck of decks) deck.slides.forEach((slide, i) => {
  if (!playsLapse(slide, i)) return;
  const plan = figurePlan(slide);
  const [a, b, c] = [START, LIVE, END].map((fp) => wordsOf(figureCalls(plan, reads(fp) as never)));
  if (a !== b && b !== c && a !== c) walked.push({ deck, slide, i });
});

test('there are time-lapse slides whose figure words print the model (the ascites build is one)', () => {
  assert.ok(walked.some((w) => w.deck.id === 'ascites' && w.slide.id === 'fill'), 'the ascites build is walked');
  assert.ok(walked.length >= 2, `walked ${walked.map((w) => `${w.deck.id}/${w.slide.id}`).join(', ')}`);
});

// (a newer frame of the live model: the engine's own tap, the one the figure link follows)
const emitFrame = () => adoptFrame({ metrics: metricsWith(0.5), P, Q, D } as never);
// (the slide has landed when its camera is still and its cards are in: the link draws the slide's words then, never before)
const settle = async () => {
  const { slideLanded } = await import('../src/ui/deck/landing.ts');
  for (let i = 0; i < 400 && !slideLanded(); i++) await new Promise((r) => setTimeout(r, 25));
  assert.ok(slideLanded(), 'the slide landed');
  await new Promise((r) => setTimeout(r, 25));
};

for (const w of walked) {
  test(`${w.deck.id}/${w.slide.id}: the figure's words follow the lapse (start at day 0, the live model while the days run, the end when they are done)`, { timeout: 120_000 }, async () => {
    const key = `${w.deck.id}/${w.slide.id}`;
    await loadDeck(w.deck.id);
    const copied = copiedOf(w.deck.id)!;
    const index = copied.slides.findIndex((s: { id: string }) => s.id === w.slide.id);
    const results: Record<string, unknown>[] = copied.slides.map(() => ({ fp: END }));
    results[index] = { fp: END, start: { fp: START } };
    if (index > 0) results[index - 1] = { fp: START };
    useStates.setState({ results: { ...useStates.getState().results, [w.deck.id]: results } as never });
    useLapse.setState({ key: '', d: 0, n: 60, done: false });
    adoptFrame({ metrics: metricsWith(0.5), P, Q, D } as never);
    patient.params = base.params as Params;
    const plan = figurePlan(w.slide);
    const expect = (fp: Fp) => wordsOf(figureCalls(plan, reads(fp) as never));
    const loaded = await loadDeck(w.deck.id);
    const stops = stopsOf(loaded as never);
    const at = stops.findIndex((s) => s.kind === 'slide' && (s as { slide: { id: string } }).slide.id === w.slide.id);
    assert.ok(at >= 0, `${key} is a stop`);
    useUi.setState({ deck: loaded as never, stops, pos: { stop: at, beat: 0 } as never });
    const off = linkFigure();
    try {
      await settle();
      const shown = () => wordsOf(useFigure.getState() as never);
      // the days are not begun: the slide's own end, as before
      assert.equal(shown(), expect(END), 'at rest the slide shows its own end');
      // the lapse is under way, no day run yet: where the days begin
      useLapse.setState({ key, d: 0, n: 60, done: false });
      emitFrame();
      assert.equal(shown(), expect(START), 'day 0 shows where the days begin');
      // a day has run: the live model
      useLapse.setState({ key, d: 22, n: 60, done: false });
      emitFrame();
      assert.equal(shown(), expect(LIVE), 'day 22 shows the live model, as the tiles do');
      // the days are done: the slide's own end again
      useLapse.setState({ key, d: 60, n: 60, done: true });
      assert.equal(shown(), expect(END), 'when the days are done the slide\'s own numbers are back');
    } finally { off(); useLapse.setState({ key: '', d: 0, n: 0, done: false }); }
  });
}
