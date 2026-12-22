// A picture at the end of every procedure step (?audit's capture, docs/snapshot.md "Procedure steps"): which pictures a slide has, what they are called, that every target the plan makes passes the tool's
// own check, the rule that decides which key to press next, and that every slide of every talk that plays a procedure is planned with the steps its card lists, on the beat the link plays them on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { picturesOf, pictureKey } from '../src/debug/snapshot/static/pictures.ts';
import { compileSlideStates, type StaticDeck } from '../src/debug/snapshot/static/compile.ts';
import { planFast, slideTargetOf, targetId } from '../src/ui/debug/audit/capture-fast-plan.ts';
import { checkAny, SAFE_ID } from '../src/debug/snapshot/targets.ts';
import { nextMove, reached, settled, type ProcView } from '../src/debug/snapshot/proc-walk.ts';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { procOfStop } from '../src/ui/deck/proc-of-stop.ts';
import { copiedOf } from '../src/decks/hp/copied-of.ts';
import { procPlanOf, stepsOfPlan } from '../src/ui/deck/procs-plan.ts';

const proc = { steps: 3, beat: 1, titles: ['Catheter in', 'Needle across', 'Stent in'] };
const stops = [
  { kind: 'title' as const, title: 'title', beats: 1 },
  { kind: 'slide' as const, slideId: 'tips', title: 'The TIPS', beats: 2, proc },
  { kind: 'slide' as const, slideId: 'plain', title: 'Plain', beats: 1 },
  { kind: 'check' as const, title: 'check', beats: 1 },
];
const deck: StaticDeck = { id: 'tipsd', title: 'TIPS', stops };

// (every top-level await stands over the first test: the run ends with --test-force-exit, which drops a test declared after an await that outlasts the ones before it)
// every slide of every talk: the plan reads the procedure the link plays, and takes its steps on a beat where the link is up
await Promise.all(lazyDecks().map((l) => loadBuiltin(l.id)));

test('a slide without a procedure has one picture a beat; with one, the step pictures follow the beat it plays on', () => {
  assert.deepEqual(picturesOf(2, null, false), [{ beat: 0, step: null }, { beat: 1, step: null }]);
  assert.deepEqual(picturesOf(2, proc, false), [{ beat: 0, step: null }, { beat: 1, step: null }, { beat: 1, step: 0 }, { beat: 1, step: 1 }, { beat: 1, step: 2 }]);
  assert.deepEqual(picturesOf(1, { steps: 2, beat: 0, titles: [] }, false).map((p) => p.step), [null, 0, 1]);
});

test('a picked slide is its last beat and every step: after it when they play on it, before it when they play on an earlier beat', () => {
  assert.deepEqual(picturesOf(2, proc, true).map((p) => `${p.beat}/${p.step}`), ['1/null', '1/0', '1/1', '1/2']);
  assert.deepEqual(picturesOf(3, { steps: 2, beat: 1, titles: [] }, true).map((p) => `${p.beat}/${p.step}`), ['1/0', '1/1', '2/null']);
  assert.deepEqual(picturesOf(2, { steps: 0, beat: 1, titles: [] }, true).map((p) => p.step), [null]);
});

test('the plan numbers and names every picture, and every target it makes passes the tool\'s own check with a plain unique id', () => {
  // (the talk's title and check stops are pictures too: the plan's first and last)
  const all = planFast([deck], null, (id) => id), items = all.filter((i) => i.slideId === 'tips' || i.slideId === 'plain');
  assert.deepEqual(items.map((i) => i.n), ['2', '2.2', '2.3', '2.4', '2.5', '3']);
  assert.deepEqual(items.map((i) => i.step), [null, null, 0, 1, 2, null]);
  assert.equal(items[3]!.title, 'The TIPS, step 2 of 3: Needle across');
  assert.deepEqual(items.map((i) => i.base), ['tipsd/02-01-the-tips', 'tipsd/02-02-the-tips', 'tipsd/02-03-the-tips-step-1', 'tipsd/02-04-the-tips-step-2', 'tipsd/02-05-the-tips-step-3', 'tipsd/03-01-plain']);
  for (const it of all) { assert.match(it.id, SAFE_ID); assert.deepEqual(checkAny(slideTargetOf(it, 'light')), slideTargetOf(it, 'light')); }
  assert.equal(new Set(all.map((i) => i.id)).size, all.length);
  assert.equal(new Set(all.map((i) => i.base)).size, all.length);
  assert.equal(slideTargetOf(items[3]!, 'light').step, 1);
  assert.equal('step' in slideTargetOf(items[1]!, 'light'), false);
  assert.match(targetId('x'.repeat(90), 3, 1, 4), /^s3b1p5-/);
  assert.ok(targetId('x'.repeat(90), 3, 1, 4).length <= 63);
});

test('a long slide title keeps every step\'s file name apart', () => {
  const long = { ...stops[1]!, title: 'A very long slide title that the file name cuts off at forty characters' };
  const items = planFast([{ id: 'd', title: 'D', stops: [stops[0]!, long] }], null, (id) => id).filter((i) => i.step !== null);
  assert.equal(items.length, 3);
  assert.equal(new Set(items.map((i) => i.base)).size, items.length);
});

test('the compiler and the plan agree on which pictures there are, and a slide with a moving instrument keeps its steps', () => {
  const plan = planFast([deck], null, (id) => id), st = compileSlideStates([deck], { pick: null, look: 'light', idOf: targetId });
  assert.deepEqual(st.map((s) => s.target.id), plan.map((i) => i.id));
  assert.deepEqual(st.map((s) => s.key), plan.map((i) => pictureKey(i.deck, i.stop, i.beat, i.step)));
  assert.deepEqual(st.map((s) => s.step), plan.map((i) => i.step));
  const moving = compileSlideStates([{ id: 'd', title: 'D', stops: [stops[0]!, { ...stops[1]!, tool: 'doppler' }] }], { pick: null, look: 'light', idOf: targetId });
  const slides = moving.filter((s) => s.slideId === 'tips');
  assert.equal(slides.length, 5);
  assert.ok(slides.every((s) => s.refusal === null), 'a moving instrument is taken (its steps too)');
  const picked = compileSlideStates([deck], { pick: new Set(['tipsd:1']), look: 'light', idOf: targetId });
  assert.deepEqual(picked.map((s) => s.step), [null, 0, 1, 2]);
});

test('the tool refuses a step that is not a step, or one with no numbered beat', () => {
  const base = { kind: 'slide', id: 's', deck: 'hvpg', slide: 'wedge', beat: 1, hides: [], look: 'light', chevrons: false };
  assert.equal((checkAny({ ...base, step: 2 }) as { step?: number }).step, 2);
  for (const step of [-1, 1.5, '1', 64, null]) assert.throws(() => checkAny({ ...base, step }), (e: { code: string }) => e.code === 'bad-step', String(step));
  assert.throws(() => checkAny({ ...base, beat: 'rest', step: 0 }), (e: { code: string }) => e.code === 'bad-step');
});

const v = (o: Partial<ProcView>): ProcView => ({ phase: 'wait', steps: 4, at: -1, ring: 0, why: '', moving: false, ...o });
test('the walk presses Next from the slide as it opens, waits for each step to land, and stops at the end of the one asked for', () => {
  assert.equal(nextMove(v({}), 0).act, 'press');
  assert.equal(nextMove(v({ phase: 'play', at: -1, ring: 0, moving: true }), 0).act, 'wait');
  assert.equal(nextMove(v({ phase: 'play', at: 0, ring: 0, moving: true }), 0).act, 'wait');
  assert.equal(nextMove(v({ phase: 'play', at: 0, ring: 0 }), 0).act, 'arrived');
  assert.equal(nextMove(v({ phase: 'play', at: 0, ring: 0 }), 2).act, 'press');
  assert.equal(nextMove(v({ phase: 'play', at: 1, ring: 2, moving: true }), 2).act, 'wait');
  assert.equal(nextMove(v({ phase: 'play', at: 2, ring: 2 }), 2).act, 'arrived');
  // (played through: the last step stands, and the run's card says done)
  assert.equal(nextMove(v({ phase: 'done', at: 3, ring: -1 }), 3).act, 'arrived');
  assert.equal(nextMove(v({ phase: 'done', at: 3, ring: -1 }), 1).act, 'restart');
  assert.equal(reached(v({ phase: 'done', at: 3 })), 3);
  assert.equal(settled(v({ phase: 'play', at: 1, ring: 2 })), false);
});

test('a reading played after the run (TIPS, then its gradient) is steps on the same card: the run waits between, and the reading is one more Next', () => {
  const between = v({ phase: 'wait', at: 3, ring: 4, steps: 6 });
  assert.equal(nextMove(between, 3).act, 'arrived');
  assert.equal(nextMove(between, 4).act, 'press');
});

test('a procedure that cannot play on this patient, a step past the card, and a slide with no steps are refused by name, never pressed (a Next would leave the slide)', () => {
  assert.equal((nextMove(v({ phase: 'idle', why: 'A TIPS is already in place.' }), 0) as { code: string }).code, 'procedure-cannot-play');
  assert.equal((nextMove(v({ why: 'The right hepatic vein is thrombosed.' }), 0) as { code: string }).code, 'procedure-cannot-play');
  assert.equal((nextMove(v({}), 4) as { code: string }).code, 'bad-step');
  assert.equal((nextMove(v({ steps: 0 }), 0) as { code: string }).code, 'no-procedure');
});

test('every procedure slide of every talk is planned with the steps its card lists, on a beat that shows the slide\'s own words', () => {
  let slides = 0, steps = 0;
  for (const d of builtinDecks()) {
    const all = stopsOf(d), copied = copiedOf(d.id);
    assert.ok(copied, `${d.id}: no copied talk`);
    all.forEach((s, stop) => {
      if (s.kind !== 'slide') return;
      const plan = procPlanOf(copied!.slides[d.slides.indexOf(s.slide)]!), p = procOfStop(d, all, stop);
      if (!plan) { assert.equal(p, null, `${d.id}/${s.slide.id}: a plan for a slide with no procedure`); return; }
      assert.ok(p, `${d.id}/${s.slide.id}: a procedure with no plan`);
      assert.equal(p!.steps, stepsOfPlan(plan).length, `${d.id}/${s.slide.id}`);
      assert.equal(p!.titles.length, p!.steps);
      assert.ok(p!.titles.every((x) => x.length > 0), `${d.id}/${s.slide.id}: a step with no title`);
      assert.ok(p!.beat >= 0 && p!.beat < s.beats, `${d.id}/${s.slide.id}: beat ${p!.beat} of ${s.beats}`);
      slides++; steps += p!.steps;
    });
  }
  assert.ok(slides >= 20 && steps >= 70, `${slides} procedure slides, ${steps} steps`);
});
