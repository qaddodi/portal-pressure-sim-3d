// Batch B13b: the numbers on the slides are the recorded ones. The copied decks' steps are replayed through the 3D app's pinned engine (the same
// 'sequence' the presenter runs) and every reading is compared with what the recorded engine gave for the same slide (tests/fixtures/decks-hp-numbers.json,
// from `node the retired copy script --from <checkout> --numbers`), and every {token} of every line must print as the card prints it.
// Fast by default: one whole deck and the first slide of two others (a few seconds). DECKS_HP_FULL=1 replays all 138 slides (about a minute: for the Mac).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import { chainOf, sequencer, plainText, parseToken, tokensOf, valueText, stepOf, changes, type Fp } from '../src/decks/hp/numbers.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { inPlayOrder } from '../scripts/play-order.mjs';

interface Gold { from: string; decks: Record<string, { id: string; fp: Record<string, number>; tokens: [string, string][] }[]> }
const read = (f: string) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8')) as Gold;
// The recorded numbers, except for the decks where this app's engine has deliberately moved on since the copy (decks-hp-numbers-3d.json,
// scripts/gen-hp-numbers-3d.mjs: engine ac66c99b, ascites forms and clears gradually, and c92bf66b, a retained volume builds up over 20 days;
// with the engine before them every deck replays to the recorded fixture). Those decks are recorded from this engine, so any further drift still fails.
const gold: Gold = { from: read('decks-hp-numbers.json').from, decks: { ...read('decks-hp-numbers.json').decks, ...read('decks-hp-numbers-3d.json').decks } };
// (the recorded rows are in the slide order; a talk a review moved a slide of plays in its own order, so its rows are joined by slide id: scripts/play-order.mjs)
for (const id of Object.keys(gold.decks)) gold.decks[id] = inPlayOrder(id, gold.decks[id]!);
const FULL = process.env.DECKS_HP_FULL === '1';
const WHOLE = 'pregnancy';
const FIRST = 1;
/** The default run: one whole deck, and the first slide of two others (other patients, other presets). */
const QUICK = new Set([WHOLE, 'hvpg', 'kidney']);

async function replay(d: CopiedDeck, upTo: number): Promise<Fp[]> {
  const seq = sequencer(1);
  const core = createCore((m: never) => seq.message(m));
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps: chainOf(d.slides.slice(0, upTo)), reqId: 1 });
  core.dispose();
  // the rule: a slide that changes nothing is the state of the last one that did
  const out: Fp[] = [];
  let last = seq.results[1]!.fp;
  for (let i = 0; i < upTo; i++) { if (changes(d.slides[i]!) || i === 0) last = seq.results[i + 1]!.fp; out.push(last); }
  return out;
}

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 + 2e-5 * Math.max(Math.abs(a), Math.abs(b));

for (const id of HP_IDS.filter((x) => FULL || QUICK.has(x))) {
  const upTo = (d: CopiedDeck) => (FULL || id === WHOLE ? d.slides.length : Math.min(FIRST, d.slides.length));
  test(`${id}: the engine's readings on each slide equal the recorded ones, and each {token} prints as recorded`, async () => {
    const d = await loadHpDeck(id), g = gold.decks[id]!, n = upTo(d);
    const fps = await replay(d, n);
    for (let i = 0; i < n; i++) {
      const want = g[i]!;
      assert.equal(want.id, d.slides[i]!.id);
      for (const [k, v] of Object.entries(want.fp)) {
        const got = fps[i]![k];
        assert.ok(typeof got === 'number' && close(got, v), `${id}/${want.id}: ${k} is ${got}, the record has ${v}`);
      }
      // the line's braces, printed from this engine's numbers
      const at = (sid: string): Fp | null => { const j = d.slides.findIndex((s) => s.id === sid); return j >= 0 && j < n ? fps[j]! : null; };
      const text = `${d.slides[i]!.line} ${d.slides[i]!.vignette ?? ''}`;
      const found = tokensOf(text);
      assert.equal(found.length, want.tokens.length, `${id}/${want.id}: the braces`);
      found.forEach(({ raw }, j) => {
        const t = parseToken(raw.slice(1, -1));
        if (t.kind === 'value' && t.at && !at(t.at)) return;   // (a slide later in the deck than this replay went)
        assert.equal(plainText(raw, fps[i]!, at), want.tokens[j]![1], `${id}/${want.id}: ${raw}`);
      });
    }
  });
}

test('a reading prints with its tile\'s unit and decimals; whole on request; a reading not known prints an ellipsis', () => {
  assert.equal(valueText('hvpg', { hvpg: 11.1 }), '11.1 mmHg');
  assert.equal(valueText('hvpg', { hvpg: 11.1 }, true), '11 mmHg');
  assert.equal(valueText('hvpg', {}), '…');
  assert.equal(valueText('plt', { plt: 90.1 }), '90K');
  assert.equal(plainText('{>=10 mmHg} and {2 to 3 mg/24 h}', null), '≥10 mmHg and 2 to 3 mg/24 h');
});

test('a slide that changes nothing asks the engine for nothing; the first slide keeps its patient through the outline, as before', () => {
  assert.deepEqual(stepOf({ id: 'a', kicker: '', title: '', line: '', notes: '', ask: ['', ''], cam: 'fit' }), {});
  const c = chainOf([{ id: 'a', kicker: '', title: '', line: '', notes: '', ask: ['', ''], preset: 'csph' }, { id: 'b', kicker: '', title: '', line: '', notes: '', ask: ['', ''] }]);
  assert.equal(c.length, 3);
  assert.equal(c[0]!.preset, 'csph');
  assert.deepEqual(c[1], {});
});

test('a slide may start from another slide\'s state and still take steps of its own', () => {
  const s = (id: string, more: object) => ({ id, kicker: '', title: '', line: '', notes: '', ask: ['', ''], ...more }) as never;
  const c = chainOf([s('a', { preset: 'csph' }), s('b', { days: 30 }), s('c', { sameAs: 'a', params: { cirrhosis: 0.9 } }), s('d', { sameAs: 'a' })]);
  assert.deepEqual(c[3]!.params, { cirrhosis: 0.9 });
  assert.equal(c[3]!.restoreStep, c[4]!.restoreStep, 'both start from the first slide\'s state');
  assert.equal(c[4]!.params, undefined);
});
