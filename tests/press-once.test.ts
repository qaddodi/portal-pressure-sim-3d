// Mohammad, 13 Dec (?audit capture of Ten years 6, "Add diuretics"): the same press cost 13.65 s in the expanded view and 11.57 s in the tucked one, each a worker 'sequence' job of the whole patient
// (13,417 and 11,335 ms), with the model's own restore queued behind it. Root cause (variant-state.ts keep): a press that found the answer worked out ahead still pending raced it, and the winner was
// kept as a fresh promise that was never marked as arrived, so every later press took the kept answer for "pending", worked the patient out again on the live worker and queued the model behind it.
// The patient is now worked out once for the same inputs (steps and starting state), and a press with other inputs is never given another start's answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { variantStateOf, type Picked, type Seq } from '../src/ui/talk/variant-state.ts';
import { inputSig } from '../src/ui/talk/input-sig.ts';
import type { CompareOpt } from '../src/decks/controls.ts';

const FP = { fp: { asc: 4.2 } };
const diuretics = { label: 'Add diuretics', how: 'params', params: { diuretics: true } } as CompareOpt;
const step = { params: { carvedilol: true }, days: 1460 };
const before = (_base: unknown) => ({ base: { start: 1 }, snap: { s: 1 }, fp: { asc: 1 } });

/** The slide as the capture finds it: a slide that lives days, so a parameter button replays them from the slide before's state. */
const ctxOf = (base: unknown, press?: boolean) => ({ slideKey: 'ten-years/ascites', replay: { step, base }, ...(press ? { press: true } : {}) });

test('a press that raced the answer worked out ahead is worked out once: the second press (the other view of the slide) is given the kept answer, not another job on the live worker', async () => {
  const cache = new Map<string, Promise<Picked>>(), base = { patient: [1, 2, 3] };
  let liveJobs = 0;
  const stuck: Seq = () => new Promise(() => {});   // (the second engine, queued behind the deck's own states: never arrives)
  const live: Seq = async () => { liveJobs++; return [FP]; };
  void variantStateOf(stuck, cache, ctxOf(base), diuretics, before(base), undefined);   // (warmControls on the slide's arrival)
  const expanded = await variantStateOf(live, cache, ctxOf(base, true), diuretics, before(base), undefined);
  const tucked = await variantStateOf(live, cache, ctxOf(base, true), diuretics, before(base), undefined);
  const again = await variantStateOf(live, cache, ctxOf(base, true), diuretics, before(base), undefined);
  assert.deepEqual(expanded?.state?.fp, FP.fp);
  assert.deepEqual(tucked?.state?.fp, FP.fp, 'the tucked view reads the same patient');
  assert.deepEqual(again?.state?.fp, FP.fp);
  assert.equal(liveJobs, 1, 'one working-out on the live worker for three presses of the same button (it was one for each)');
});

test('the same holds for every kind of button: a patient, a parameter change, days of its own and a changed action', async () => {
  const own = { base: { x: 1 }, snap: { s: 1 }, fp: { asc: 1 } };
  const opts: [CompareOpt, ReturnType<typeof ctxOf> | { slideKey: string; press?: boolean }][] = [
    [{ label: 'Preset', how: 'state', preset: 'cirr-decomp' } as CompareOpt, { slideKey: 'k' }],
    [{ label: 'Params', how: 'params', params: { tips: { on: false } } } as CompareOpt, { slideKey: 'k' }],
    [{ label: 'Days', how: 'params', params: { spleen: 0.5 }, days: 28 } as CompareOpt, { slideKey: 'k' }],
    [{ label: 'Action', how: 'params', action: { kind: 'paracentesis', albumin: true } } as CompareOpt, ctxOf({ b: 1 })],
  ];
  for (const [o, ctx] of opts) {
    const cache = new Map<string, Promise<Picked>>();
    let n = 0;
    const live: Seq = async () => { n++; return [FP]; };
    const stuck: Seq = () => new Promise(() => {});
    void variantStateOf(stuck, cache, { ...ctx }, o, own, undefined);
    for (let i = 0; i < 3; i++) await variantStateOf(live, cache, { ...ctx, press: true }, o, own, undefined);
    assert.equal(n, 1, `${o.label}: worked out once`);
  }
});

test('a kept answer is reused only for the same inputs: the same state held by another object is the same, a changed start is worked out again', async () => {
  const cache = new Map<string, Promise<Picked>>();
  let n = 0;
  const live: Seq = async () => { n++; return [FP]; };
  const press = (base: unknown) => variantStateOf(live, cache, ctxOf(base, true), diuretics, before(base), undefined);
  await press({ patient: [1, 2, 3], h: { a: 1, b: 2 } });
  await press({ h: { b: 2, a: 1 }, patient: [1, 2, 3] });   // (a copy, keys in another order)
  assert.equal(n, 1, 'the same start, held by another object: reused');
  await press({ patient: [1, 2, 4], h: { a: 1, b: 2 } });
  assert.equal(n, 2, 'another start: worked out again');
});

test('the signature of a state reads its content: order of keys, typed arrays, numbers, and what is missing', () => {
  assert.equal(inputSig({ a: 1, b: [1, 2] }), inputSig({ b: [1, 2], a: 1 }));
  assert.notEqual(inputSig({ a: 1 }), inputSig({ a: 2 }));
  assert.notEqual(inputSig({ a: 1 }), inputSig({ a: 1, b: undefined }));
  assert.notEqual(inputSig([0]), inputSig([-0]), 'a sign is content');
  assert.equal(inputSig({ p: Float32Array.from([1, 2, 3]) }), inputSig({ p: Float32Array.from([1, 2, 3]) }));
  assert.notEqual(inputSig({ p: Float32Array.from([1, 2, 3]) }), inputSig({ p: Float32Array.from([1, 2, 4]) }));
  assert.notEqual(inputSig({ a: 'x', b: 'y' }), inputSig({ a: 'xy', b: '' }));
  const cyc: Record<string, unknown> = { a: 1 }; cyc.self = cyc;
  assert.equal(typeof inputSig(cyc), 'string', 'a cycle ends');
});
