// Mohammad, 29 Nov (tips-complete 1, iPhone): "No stent" and the instrument card does not change. Root cause: a compare button's answer was worked out ahead on the second engine, which queues behind the
// deck's own states (the whole deck: 20 s in node, far more on a phone); a press that found that answer still pending waited for it, so the card, the figure's label and the words stood on the slide's
// own TIPS numbers. (A button that only redraws the lobule's unit, how 'unit', leaves the model alone, so it has no state to race for.) A press now races the same step on the live engine and takes whichever arrives first. This pins it over every model-moving compare button of every deck.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { variantStateOf, type Picked, type Seq } from '../src/ui/talk/variant-state.ts';
import type { CompareOpt } from '../src/decks/controls.ts';

const FP = { fp: { ppg: 16.7 } };
const stuck: Seq = () => new Promise(() => {});   // (the second engine, queued behind the deck)
const live: Seq = async () => [FP];
const own = { base: { x: 1 }, snap: { s: 1 }, fp: { ppg: 8.6 } };

test('a press is answered by the live engine while the answer worked out ahead is still queued, for every model-moving compare button of every deck', async () => {
  let pressed = 0;
  for (const d of UI.decks) {
    const deck = await loadBuiltin(d.id);
    if (!deck) continue;
    for (const s of deck.slides) for (const o of s.controls?.compare?.opts ?? []) {
      if (o.how === 'lens' || o.how === 'unit' || o.how === 'stain' || o.gate || o.tool || o.own || o.how === 'state' && !o.preset) continue;
      const cache = new Map<string, Promise<Picked>>(), ctx: { slideKey: string; press?: boolean } = { slideKey: `${deck.id}/${s.id}` };
      void variantStateOf(stuck, cache, ctx, o as CompareOpt, own, undefined);   // (warmed on the second engine, never arrives)
      const got: Picked | null | 'waited' = await Promise.race([
        variantStateOf(live, cache, { ...ctx, press: true }, o as CompareOpt, own, undefined),
        new Promise<'waited'>((r) => setTimeout(() => r('waited'), 200)),
      ]);
      assert.notEqual(got, 'waited', `${deck.id}/${s.id} "${o.label}": the press waited for the second engine`);
      assert.deepEqual((got as Picked | null)?.state?.fp, FP.fp, `${deck.id}/${s.id} "${o.label}": the press shows its own state`);
      pressed++;
    }
  }
  assert.ok(pressed >= 40, `${pressed} buttons pressed`);
});

test('without the press flag a pending answer is still shared (the warm-up is not repeated)', async () => {
  const cache = new Map<string, Promise<Picked>>(), o = { label: 'No stent', how: 'params', params: { tips: { on: false } } } as CompareOpt;
  let n = 0;
  const counting: Seq = async () => { n++; return [FP]; };
  await variantStateOf(counting, cache, { slideKey: 'k' }, o, own, undefined);
  await variantStateOf(counting, cache, { slideKey: 'k' }, o, own, undefined);
  await variantStateOf(counting, cache, { slideKey: 'k', press: true }, o, own, undefined);
  assert.equal(n, 1, 'one working-out; an arrived answer is reused by a press');
});

test('every press in controls-run carries the press flag', () => {
  const src = readFileSync(new URL('../src/ui/talk/controls-run.ts', import.meta.url), 'utf8');
  const calls = src.split('\n').filter((l) => l.includes('variantStateOf(') && !l.includes('slideKey: key, ...(replay') || l.includes('press'));
  const presses = calls.filter((l) => /\b(seq|engine\(\)\.sequence|st, base)/.test(l) && !l.includes('secondSeq'));
  assert.ok(presses.length >= 3);
  for (const l of presses) assert.match(l, /press: true/, l.trim());
});
