// The static slide renderer (src/debug/snapshot/static): slides compiled to immutable states before the page is touched, refused ones never reaching it, warm and cold timed apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileSlideStates, refusalOf, type StaticDeck } from '../src/debug/snapshot/static/compile.ts';
import { renderStatic, warmCold, warmColdText } from '../src/debug/snapshot/static/renderer.ts';
import { planFast, targetId, type FastApi, type FastItem, type FastRow } from '../src/ui/debug/audit/capture-fast-plan.ts';
import { checkAny } from '../src/debug/snapshot/targets.ts';
import type { Ticket } from '../src/debug/snapshot/types.ts';

const decks: StaticDeck[] = [{
  id: 'ascites', title: 'Ascites', stops: [
    { kind: 'title', title: 'title', beats: 1 },
    { kind: 'slide', slideId: 'tap', title: 'The first tap', beats: 2 },
    { kind: 'slide', slideId: 'scope', title: 'The scope', beats: 1, tool: 'endo-scope' },
    { kind: 'slide', slideId: 'days', title: 'Days', beats: 1, lapsePlays: true },
    { kind: 'slide', slideId: 'balance', title: 'Balance', beats: 1, tool: 'ladders' },
  ],
}];
const opts = { pick: null, look: 'light', idOf: targetId };

test('every beat is compiled once, in talk order, forward only, and each state is frozen', () => {
  const st = compileSlideStates(decks, opts);
  assert.deepEqual(st.map((s) => `${s.stop}.${s.beat}`), ['0.0', '1.0', '1.1', '2.0', '3.0', '4.0']);
  assert.deepEqual([st[0]!.target.edge, st[0]!.target.slide, st[1]!.target.edge], ['title', 'title', undefined]);
  assert.ok(Object.isFrozen(st) && st.every((s) => Object.isFrozen(s) && Object.isFrozen(s.target)));
  for (const s of st) assert.deepEqual(checkAny(s.target), s.target);
});

test('a moving instrument and a played time-lapse are refused from the data, with the host\'s own code', () => {
  const st = compileSlideStates(decks, opts);
  assert.equal(st[3]!.refusal?.code, 'unsupported-moving');
  assert.equal(st[4]!.refusal?.code, 'unsupported-moving');
  assert.equal(st[2]!.refusal, null);
  assert.equal(st[0]!.refusal, null, 'a title stop is a still');
  assert.equal(refusalOf({ kind: 'slide', title: 'x', beats: 1, tool: 'doppler' })?.code, 'unsupported-moving');
});

test('a pick takes each picked slide once on its last beat; the first state of a talk is the cold one', () => {
  const st = compileSlideStates(decks, { ...opts, pick: new Set(['ascites:1', 'ascites:4']) });
  assert.deepEqual(st.map((s) => `${s.stop}.${s.beat}`), ['1.1', '4.0']);
  assert.deepEqual(st.map((s) => s.first), [true, false]);
  assert.deepEqual(compileSlideStates(decks, opts).map((s) => s.first), [true, false, false, false, false, false]);
});

test('the compiler and the plan agree on which pictures there are', () => {
  const plan = planFast(decks.map((d) => ({ id: d.id, title: d.title, stops: d.stops })), null, (id) => id);
  const st = compileSlideStates(decks, opts);
  assert.deepEqual(st.map((s) => s.target.id), plan.map((i) => i.id));
});

test('refused states become skipped rows with no request; the rest go through the host; cold is timed apart', async () => {
  const plan = planFast(decks.map((d) => ({ id: d.id, title: d.title, stops: d.stops })), null, (id) => id);
  const names = new Map<string, FastItem>(plan.map((i) => [`${i.deck}/${i.stop}/${i.beat}`, i]));
  const st = compileSlideStates(decks, opts), asked: string[] = [];
  let t = 0, draws = 0, n = 0;
  const api: FastApi = {
    async prepare(target) { asked.push(target.id); t += asked.length === 1 ? 900 : 40; draws++; return { id: target.id, revision: ++n, draw: draws, renderKey: 'r', modelKey: 'm', layoutKey: 'l', actualView: 'anatomic', actualPreset: 'healthy' } as Ticket; },
    verify: () => ({ valid: true, reasons: [] }), release() {}, stats: () => ({ draws, phases: {}, revision: n, busyRejects: 0 }), trace: () => [],
  };
  const r = await renderStatic<number>(st, names, {
    api, look: 'light', now: () => t, stop: () => false, status() {}, progress() {}, shoot: async () => 1, taken() {},
  });
  assert.equal(asked.length, 4, 'the two refused slides never reached the page');
  assert.equal(r.refused, 2);
  assert.deepEqual(r.rows.filter((x) => x.status === 'skipped').map((x) => x.stop), [2, 3]);
  assert.equal(r.rows.filter((x) => x.status === 'taken').length, 4);
  const w = warmCold(r.rows as FastRow[], r.coldKeys);
  assert.equal(w.cold.n, 1); assert.equal(w.warm.n, 3);
  assert.ok(w.cold.medianMs >= 900 && w.warm.medianMs < 100, 'the cold start does not count against the warm numbers');
  assert.match(warmColdText(w).join('\n'), /warm median under 150 ms and p95 under 300 ms/);
});
