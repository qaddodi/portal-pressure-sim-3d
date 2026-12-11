// One patient reads the same in the two TIPS talks (4 Dec UI review, W-50 and W-09; rule 13: a number that disagrees with itself is a bug).
// Tips candidacy and Tips complete showed the same patients until 11 Dec 2026; since then Tips complete links to Tips candidacy for them (below).
// (Both talks show the stent's first day as "days": 1 from the heart slide's settled state: Tips candidacy heart-stent and Tips complete "With the stent", variant-state.ts.)
// Each pair below is worked out in node with the function the page presses with (debug/export/lecture.ts buttonStates, the chain the slides read), and its
// readings must print the same in both talks, as the tiles print them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../src/decks/source.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { trustBaked } from '../src/ui/charts/baked/store.ts';
import { nodeEngine } from '../src/ui/charts/baked/make.ts';
import { chainOf, sequencer, type StepResult } from '../src/decks/hp/numbers.ts';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { buttonStates, deckResults } from '../src/ui/debug/export/lecture.ts';
import { reading } from '../src/ui/charts/fmt.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { ensureChartsBaked } from './baked-decks.ts';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
type Fp = Record<string, number | null | undefined>;
ensureChartsBaked();

async function resultsOf(copied: CopiedDeck): Promise<(StepResult | undefined)[]> {
  trustBaked(copied);
  const baked = deckResults(copied);
  if (baked) return baked;
  const seq = sequencer(1), out: (StepResult | undefined)[] = [];
  const core = createCore((m: Any) => { seq.message(m); if (m.type === 'seqStep' && m.i >= 1) out[m.i - 1] = seq.results[m.i]; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps: chainOf(copied.slides), reqId: 1 });
  core.dispose();
  await seq.done;
  return out;
}

/** A slide's own readings, or (with `button`) the readings its compare button gives. */
async function readingsOf(id: string, slide: string, button?: string): Promise<Fp> {
  const copied = await loadSource(id), deck = toDeck(copied as never), results = await resultsOf(copied);
  const i = deck.slides.findIndex((s) => s.id === slide);
  assert.ok(i >= 0, `${id}/${slide} is a slide`);
  if (!button) return (results[i]?.fp ?? {}) as Fp;
  const eng = nodeEngine();
  try {
    const got = (await buttonStates(deck, copied, results, eng.sequence))[slide] ?? [];
    const b = got.find((x) => x.label === button);
    assert.ok(b?.fp, `${id}/${slide} has a "${button}" button with a state`);
    return b!.fp as Fp;
  } finally { (eng as Any).dispose?.(); }
}

const same = (what: string, keys: readonly string[], a: Fp, b: Fp) => {
  for (const k of keys) assert.equal(reading(k, b), reading(k, a), `${what}: ${k}`);
};

// 11 Dec 2026 (Mohammad, deck review: "rebuild ... tips candidacy, tips complete ... I agree"): the candidacy section the two talks shared slide for slide
// (pre, rescue, ascites, price, liver, heart, brain) is taught in Tips candidacy only, and Tips complete links to it. So one patient can no longer read two ways.
test('Tips complete no longer repeats the candidacy patients, and its indications and work-up slides send the reader to Tips candidacy', async () => {
  const comp = await loadSource('tips-complete'), cand = await loadSource('tips-candidacy');
  const words = (s: { title?: string | null; line?: string | null; vignette?: string | null }) => [s.title, s.line, s.vignette].filter(Boolean).join(' ');
  const candWords = new Set(cand.slides.map((s) => words(s as never)));
  const repeated = comp.slides.filter((s) => candWords.has(words(s as never))).map((s) => s.id);
  assert.deepEqual(repeated, [], 'a Tips complete slide says word for word what a Tips candidacy slide says');
  for (const id of ['indications', 'workup']) {
    const s = comp.slides.find((x) => x.id === id);
    assert.match(String(s?.line ?? ''), /Who should get a TIPS|tips-candidacy/, `tips-complete/${id} links to Tips candidacy`);
  }
});

test('the congested heart (right heart failure with TR since 11 Dec, not constriction) fills the atrium further on the stent\'s first day', async () => {
  const before = await readingsOf('tips-candidacy', 'heart'), on = await readingsOf('tips-candidacy', 'heart-stent');
  assert.ok((on.ra as number) > (before.ra as number), 'the right atrium rises with the stent');
  assert.ok((before.ra as number) > 12, 'the heart patient\'s right atrium is raised');
});
