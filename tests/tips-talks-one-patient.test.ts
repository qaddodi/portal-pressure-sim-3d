// One patient reads the same in the two TIPS talks (4 Dec UI review, W-50 and W-09; rule 13: a number that disagrees with itself is a bug).
// Tips candidacy and Tips complete show the same patients: the stented liver at two months, and the congested heart before and on the stent's first day.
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

test('the stented liver at two months reads the same in both talks (Tips candidacy reserve, Tips complete liver)', async () => {
  same('stented liver', ['liver', 'he', 'ppg'], await readingsOf('tips-candidacy', 'reserve'), await readingsOf('tips-complete', 'liver'));
});

test('the congested heart reads the same before the stent and on its first day, in both talks (Tips candidacy heart and heart-stent, Tips complete heart and "With the stent")', async () => {
  same('heart before the stent', ['ra', 'co'], await readingsOf('tips-candidacy', 'heart'), await readingsOf('tips-complete', 'heart'));
  const cand = await readingsOf('tips-candidacy', 'heart-stent'), comp = await readingsOf('tips-complete', 'heart', 'With the stent');
  same('heart with the stent', ['ra', 'co'], cand, comp);
  // (the stent sends more blood to a full right atrium: both talks' words say it rises)
  const before = await readingsOf('tips-complete', 'heart');
  assert.ok((comp.ra as number) > (before.ra as number), 'the right atrium rises with the stent');
});
