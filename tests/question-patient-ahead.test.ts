// A question slide that opens a new patient shows that patient the moment the learner arrives (12 Dec, "show question slide patients instantly"). Before, the patient as it starts was worked out on the second
// engine when the slide was reached (1 to 10 s, six on a phone queued behind other work), and the figure stayed on the old patient meanwhile. Now: the next slide's patient is asked for ahead (answer-hold.ts
// prefetchStart, beside warmControls), a patient is made once and kept (fresh-bank.ts: memory, the browser's storage, the talk's baked file), so a second visit makes nothing, and the build bakes the patients
// of each talk's questions into the talk's file (scripts/bake-starts.mjs, charts/baked/starts.ts). The decks and the engine here are the real ones (the node engine core, as the bake runs it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';
import { setCopied } from '../src/decks/hp/copied-of.ts';
import { holdOf, startsOfDeck, startNeeded } from '../src/decks/hp/answer-hold.ts';
import { linkStates } from '../src/decks/hp/link.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { useUi } from '../src/ui/ui-store.ts';
import { earlyCount, earlyPeek } from '../src/engine/boot.ts';
import { setLiveSlide, judgeLive } from '../src/ui/talk/slide-live.ts';
import { slideLive } from '../src/ui/tests/slide/pin.ts';
import { setShownFp } from '../src/scene/labels/settled.ts';
import { nodeEngine, bakeDeck } from '../src/ui/charts/baked/make.ts';
import { setBaked, forgetBaked } from '../src/ui/charts/baked/store.ts';
import { encodeStarts, forgetStarts, holdStarts, startFrom, startKey, startStep, type StartState } from '../src/ui/charts/baked/starts.ts';
import { fresh, freshMaker, isFresh, seqFresh, startOf } from '../src/ui/talk/fresh-bank.ts';
import { engineKey } from '../src/ui/charts/baked/key.ts';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('every question that opens a patient is found, and a talk names each patient once', async () => {
  let slides = 0, talks = 0;
  for (const id of SOURCE_IDS) {
    const d = await loadSource(id);
    const need = startsOfDeck(d.slides as never);
    const held = d.slides.filter((s, i) => holdOf(s as never, s as never, 'case', i) === 'patient').length;
    slides += held;
    if (need.length) talks++;
    assert.equal(new Set(need.map((n) => startKey(n.preset, n.days))).size, need.length, `${id}: a patient named twice`);
    assert.ok(need.length <= held, `${id}: more patients than questions`);
    d.slides.forEach((s, i) => { if (holdOf(s as never, s as never, 'case', i) === 'patient') assert.deepEqual(startNeeded(s as never, s as never, i)?.preset, (s as { preset?: string }).preset); });
  }
  assert.ok(slides >= 60 && talks >= 20, `${slides} question slides in ${talks} talks`);
});

test('the baked file keeps a patient whole, with its typed arrays, and names the engine it was made on', () => {
  const state: StartState = { snap: { v: new Float32Array([1.5, 2.5]), n: 3 }, params: { a: 1 }, fp: { hvpg: 11.2 } };
  const file = JSON.parse(JSON.stringify(encodeStarts([['csph|', state], ['cirr-decomp|', { snap: 1, params: null }]])));
  const back = startFrom(file, 'csph|')!;
  assert.ok((back.snap as { v: unknown }).v instanceof Float32Array);
  assert.deepEqual(Array.from((back.snap as { v: Float32Array }).v), [1.5, 2.5]);
  assert.deepEqual(back.fp, { hvpg: 11.2 });
  assert.equal(startFrom(file, 'healthy|'), null, 'a patient the file does not name');
  assert.equal(startFrom({ ...file, key: 'another-engine' }, 'csph|'), null, 'a file for another engine is never read');
});

test('a fresh patient is made once; a button that stands on a slide\'s own state is not kept', async () => {
  forgetStarts();
  let made = 0;
  const eng = nodeEngine();
  freshMaker.run = async (steps) => { made++; return eng.sequence(steps as unknown[]); };
  try {
    assert.ok(isFresh([{ preset: 'healthy' }]) && !isFresh([{ preset: 'healthy' }], { snap: 1 }) && !isFresh([{ params: {} }]) && !isFresh([{ preset: 'a' }, { preset: 'b' }]));
    const live = async () => { throw new Error('the slide\'s own path must not be taken for a fresh patient'); };
    const a = await seqFresh([{ preset: 'healthy' }], undefined, live);
    const b = await seqFresh([{ preset: 'healthy' }], undefined, live);
    assert.equal(made, 1, 'the second ask is the first\'s patient');
    assert.ok(a[0]!.snap && a[0]!.fp);
    assert.deepEqual(Object.keys(a[0]!.snap as object), Object.keys(b[0]!.snap as object));
    // (the params a caller gets are its own: changing them leaves the bank's alone)
    (a[0]!.params as Record<string, unknown>).cirrhosis = 0.99;
    assert.notEqual(((await seqFresh([{ preset: 'healthy' }], undefined, live))[0]!.params as Record<string, unknown>).cirrhosis, 0.99);
    let own = 0;
    await seqFresh([{ params: { x: 1 } }], { base: 1 }, async () => { own++; return []; });
    assert.equal(own, 1);
  } finally { eng.dispose(); }
});

test('a patient in the talk\'s file is read from it: no engine is asked', async () => {
  forgetStarts();
  const key = startKey('pvt-chronic');
  const state: StartState = { snap: { baked: true }, params: { p: 1 }, fp: { f: 1 } };
  holdStarts('x-talk', JSON.parse(JSON.stringify(encodeStarts([[key, state]]))));
  freshMaker.run = async () => { throw new Error('the engine must not be asked'); };
  const got = await startOf('pvt-chronic');
  assert.deepEqual(got.snap, { baked: true });
  assert.equal(fresh.stat.memory >= 0, true);
  forgetStarts();
});

test('mounted on a real talk: the patient of the next question is made ahead, and arriving on it lays it on the figure in the same step; a second visit makes nothing', { timeout: 240_000 }, async () => {
  forgetStarts();
  // (the talk's first three slides: the first, one more, and a question that opens a csph patient; its own copy, so the real talk's baked file is not touched)
  const id = 'tipping';
  const full = await loadBuiltin(id), whole = await loadSource(id);
  const copied = { ...whole, slides: whole.slides.slice(0, 3) };
  // (without the slides' compare buttons, which warmControls works out one after another on the one test engine)
  const deck = { ...full!, slides: full!.slides.slice(0, 3).map((s) => ({ ...s, controls: undefined })) };
  setCopied(copied);
  const eng = nodeEngine();
  // (its states baked as the build does, so the second engine is not asked for them)
  const baked = await bakeDeck(copied, eng, null);
  setBaked(id, baked);
  const asked: string[] = [];
  // (one engine, one request at a time, as the second engine's queue serves them: decks/hp/calc.ts)
  let line: Promise<unknown> = Promise.resolve();
  freshMaker.run = (steps) => {
    asked.push(JSON.stringify(steps));
    const p = line.then(() => eng.sequence(steps as unknown[]));
    line = p.catch(() => undefined);
    return p;
  };
  const stops = stopsOf(deck);
  const q = 2;
  assert.equal(holdOf(copied.slides[q] as never, copied.slides[q] as never, 'case', q), 'patient', 'the third slide is a question that opens a patient');
  const stopAt = (i: number) => i + 1;   // (the title is stop 0)
  const caseBeat = { stop: stopAt(q), beat: 0 };
  const before = { stop: stopAt(q - 1), beat: 0 };
  // standing on the slide before the question
  useUi.setState({ stops, pos: before, page: 0, pageCount: 1 });
  const off = linkStates(deck);
  const key = startKey(copied.slides[q]!.preset as string, copied.slides[q]!.presetDays);
  // (the patient comes in whenever the second engine has made it; the learner is still on the slide before)
  await startOf(copied.slides[q]!.preset as string, copied.slides[q]!.presetDays);
  await wait(20);
  const patientKey = JSON.stringify([startStep(copied.slides[q]!.preset as string, copied.slides[q]!.presetDays)]);
  assert.ok(asked.includes(patientKey), `the next question's patient (${key}) was asked for while the learner was on the slide before: ${asked.join(' ')}`);
  const madeAhead = asked.length;
  // arriving on the question: the patient is on the figure in the same step (no wait for the second engine)
  const n0 = earlyCount();
  useUi.setState({ pos: caseBeat });
  const sent = earlyPeek().slice(n0);
  const morph = sent.find((m) => m.type === 'morph');
  assert.ok(morph, 'a morph to the patient was sent on arrival, not later');
  const want = (await startOf(copied.slides[q]!.preset as string, copied.slides[q]!.presetDays)).snap;
  assert.deepEqual((morph as { snap: unknown }).snap, want, 'and it carries the patient as it starts');
  // (the held patient is not the slide's: the case card's numbers must not follow it, however the model rests and moves; spleen talk 25 Dec)
  const rest = [17.75, 5.5, 3], away = [24.4, 9, 6], frame = (P: number[]) => ({ P, Pf: P, Q: [1, 1], Qf: [1, 1], morphing: false });
  setShownFp({ pv: 17.7, at: { P: [17.7, 5.5, 3], Q: [1, 1] } });
  judgeLive(frame(rest)); judgeLive(frame(away));
  assert.equal(slideLive(), false, 'the question beat never has its cards follow the held patient');
  useUi.setState({ pos: { stop: stopAt(q), beat: 1 } });
  setShownFp({ pv: 17.7, at: { P: [17.7, 5.5, 3], Q: [1, 1] } });
  judgeLive(frame(rest)); judgeLive(frame(away));
  assert.equal(slideLive(), true, 'on the answered beat the rule stands as before');
  setLiveSlide(null); setShownFp(null);
  assert.equal(asked.length, madeAhead, 'arriving made nothing');
  // a second visit (back and forth): the same patient, nothing made
  useUi.setState({ pos: before });
  await wait(50);
  const n1 = earlyCount();
  useUi.setState({ pos: caseBeat });
  assert.ok(earlyPeek().slice(n1).some((m) => m.type === 'morph'), 'the second visit lands at once too');
  assert.equal(asked.length, madeAhead, 'a second visit made nothing');
  off(); eng.dispose(); forgetBaked(); forgetStarts();
  assert.ok(engineKey());
});
