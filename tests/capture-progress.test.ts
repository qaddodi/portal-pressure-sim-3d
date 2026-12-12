// ?audit's capture progress (src/ui/debug/audit/capture-progress.ts, capture-progress-ui.ts): the pace and the end time from the slides done, the per-slide events from the shared capture loop,
// the finished summary, and the panel mounted on a stand-in DOM (rows built once; a tick writes only text and a bar; the buttons are real framed buttons with a chosen state).
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, type FakeEl } from './fr-fake-dom.ts';
import {
  newTrack, onProgress, onDetail, onEnd, onLoading, viewOf, overallOf, summaryOf, etaText, leftText, durationText, slideTimeText, nowText, countsText, MIN_TIMED, type CaptureDetail,
} from '../src/ui/debug/audit/capture-progress.ts';
import { readdirSync, readFileSync } from 'node:fs';
import { planFast, runFast, type FastApi, type FastDeck } from '../src/ui/debug/audit/capture-fast-plan.ts';
import type { Ticket } from '../src/debug/snapshot/types.ts';

// (the stand-in DOM and the form pieces are read before any test registers)
const root = installFakeDom();
Object.assign(document, { getElementById: () => null, head: root, body: root });
const { progressUi, runStage } = await import('../src/ui/debug/audit/capture-progress-ui.ts');
const { whatUi } = await import('../src/ui/debug/audit/capture-what.ts');
const { pickerUi } = await import('../src/ui/debug/audit/capture-pick.ts');

const slide = (status: 'taken' | 'skipped' | 'failed', tries = 1, ms = 2000, code = ''): CaptureDetail =>
  ({ kind: 'slide', i: 0, of: 5, deck: 'Ascites', n: '5', title: 'The first tap', status, code, tries, ms, setupMs: 1, pictureMs: 1 });

test('the pace is the median of the slide times so far, and it waits for three slides before it says a time', () => {
  const t = newTrack('mac', 'Mac 1440', 0);
  onProgress(t, 1, 100, '', 5000);          // (the first step pays for the app's start: no gap)
  onProgress(t, 2, 100, '', 7000); onProgress(t, 3, 100, '', 9000);
  assert.equal(viewOf(t).etaMs, null, 'two slides timed say nothing');
  onProgress(t, 4, 100, '', 11000);
  assert.equal(t.gaps.length, MIN_TIMED);
  assert.equal(viewOf(t).medianMs, 2000);
  assert.equal(viewOf(t).etaMs, 2000 * 96);
  assert.equal(viewOf(t).pct, 4);
});

test('a slow cold slide does not pull the median, and a step that moved several slides counts each', () => {
  const t = newTrack('a', 'A', 0);
  onProgress(t, 1, 50, '', 0); onProgress(t, 2, 50, '', 9000);        // a cold one: 9 s
  onProgress(t, 3, 50, '', 10000); onProgress(t, 4, 50, '', 11000); onProgress(t, 6, 50, '', 13000);   // two slides in 2 s: 1 s each
  assert.equal(viewOf(t).medianMs, 1000);
  assert.equal(t.gaps.length, 5);
});

test('the run ends with its slowest size, and says "estimating" until every size running has a pace', () => {
  const a = newTrack('a', 'A', 0), b = newTrack('b', 'B', 0);
  for (const [t, step] of [[a, 1000], [b, 3000]] as const) { onProgress(t, 1, 10, '', 0); for (let k = 2; k <= 5; k++) onProgress(t, k, 10, '', (k - 1) * step); }
  const o = overallOf([a, b], 0, 12000);
  assert.equal(o.etaMs, 5 * 3000, 'the slowest size, five slides left at 3 s');
  assert.equal(o.n, 10); assert.equal(o.total, 20); assert.equal(o.pct, 50);
  const c = newTrack('c', 'C', 0); onLoading(c, 'Loading the app');
  assert.equal(overallOf([a, b, c], 0, 12000).etaMs, null);
  onEnd(a, 12000); onEnd(b, 12000);
  assert.equal(overallOf([a, b], 0, 12000).etaMs, 0, 'nothing left');
});

test('a size that has not said its count yet is assumed as long as the ones that have', () => {
  const a = newTrack('a', 'A', 0), b = newTrack('b', 'B', 0);
  onProgress(a, 5, 40, '', 0);
  assert.equal(overallOf([a, b], 0, 1).total, 80);
});

test('the slide events give the name, what it waits on, and the counts of taken again, skipped and failed', () => {
  const t = newTrack('iphone', 'iPhone 402', 0); onProgress(t, 1, 5, 'x', 0);
  onDetail(t, { kind: 'phase', phase: 'model', i: 0, of: 5, deck: 'Ascites', n: '5', title: 'The first tap' });
  assert.equal(nowText(t), 'Setting the model: Ascites 5 “The first tap”');
  onDetail(t, { kind: 'phase', phase: 'settle', i: 0, of: 5, deck: 'Ascites', n: '5', title: 'The first tap' });
  assert.match(nowText(t), /^Settling: /);
  onDetail(t, slide('taken', 2, 3100)); onDetail(t, slide('taken', 1, 900)); onDetail(t, slide('skipped', 0, 0, 'unsupported-moving')); onDetail(t, slide('failed', 2, 0, 'not-drawn'));
  assert.deepEqual([t.taken, t.retaken, t.skipped, t.failed], [2, 1, 1, 1]);
  assert.equal(t.slowest!.ms, 3100);
  assert.equal(countsText(t), '1 failed, 1 retaken, 1 skipped');
  onDetail(t, { kind: 'phase', phase: 'files', i: 0, of: 0, deck: '', n: '', title: '' });
  assert.equal(nowText(t), 'Writing the files');
});

test('the finished summary names the time, the pictures, each size and every problem', () => {
  const a = newTrack('a', 'iPhone 402', 1000), b = newTrack('b', 'Mac 1440', 1000);
  for (const t of [a, b]) { onProgress(t, 1, 4, '', 0); for (let k = 2; k <= 4; k++) onProgress(t, k, 4, '', (k - 1) * 2000); }
  for (let k = 0; k < 4; k++) onDetail(a, slide('taken', k === 1 ? 2 : 1, 2000 + k)); for (let k = 0; k < 3; k++) onDetail(b, slide('taken')); onDetail(b, slide('failed', 2, 0, 'not-drawn'));
  onEnd(a, 9000); onEnd(b, 12000);
  const s = summaryOf([a, b], 12000);
  assert.equal(s.headline, 'Finished in 12 s. 7 pictures in 2 sizes.');
  assert.match(s.sizes[0]!, /^iPhone 402: 4 of 4 taken · in 8 s · median 2\.0 s a slide · slowest Ascites 5 “The first tap” 2\.0 s · 1 retaken$/);
  assert.match(s.sizes[1]!, /1 failed$/);
  assert.deepEqual(s.problems, ['iPhone 402: Ascites 5 “The first tap”: taken again (2 tries)', 'Mac 1440: Ascites 5 “The first tap”: failed (not-drawn)']);
  assert.match(summaryOf([a], 1000, { stopped: true }).headline, /^Stopped after 1 s\./);
  assert.equal(summaryOf([a, b], 1, { max: 1 }).problems.at(-1), "and 1 more (every one is in the zip's report)");
});

test('a frame that did not finish is told apart from one the person stopped', () => {
  const a = newTrack('a', 'A', 0), b = newTrack('b', 'B', 0);
  onEnd(a, 5, 'silent for 5 minutes'); onEnd(b, 5, 'cut off', true);
  assert.equal(a.stage, 'failed'); assert.equal(b.stage, 'done');
  assert.match(nowText(a), /^Did not finish: silent/); assert.match(nowText(b), /^Stopped: cut off/);
});

test('times are written the way a person plans with them', () => {
  assert.equal(durationText(42000), '42 s'); assert.equal(durationText(252000), '4 min 12 s'); assert.equal(durationText(3900000), '1 h 05 min');
  assert.equal(slideTimeText(240), '240 ms'); assert.equal(slideTimeText(2940), '2.9 s');
  assert.equal(leftText(2000), 'under 3 s'); assert.equal(leftText(47000), '45 s'); assert.equal(leftText(250000), '4 min 10 s'); assert.equal(leftText(3000000), '50 min 00 s');
  assert.equal(etaText(null), 'estimating'); assert.equal(etaText(300000), 'about 5 min 00 s left');
});

// the shared loop tells the panel what each slide waits on, in order, and what each ended as
test('the capture loop reports each slide\'s phases in order and its row when it ends', async () => {
  const decks: FastDeck[] = [{ id: 'asc', title: 'Ascites', stops: [{ kind: 'title', title: 't', beats: 1 }, { kind: 'slide', slideId: 'a', title: 'A', beats: 1 }, { kind: 'slide', slideId: 'b', title: 'B', beats: 1 }] }];
  const its = planFast(decks, null, (id) => id), seen: string[] = [];
  let rev = 0, ms = 0;
  const api: FastApi = {
    async prepare(t) { ms += 5; return { id: t.id, revision: ++rev, draw: 1, renderKey: 'r', modelKey: 'm', layoutKey: 'l', actualView: 'anatomic', actualPreset: 'healthy' } as Ticket; },
    verify: () => ({ valid: true, reasons: [] }), release: () => {}, stats: () => ({ draws: 1, phases: {}, revision: rev, busyRejects: 0 }), trace: () => [],
  };
  const ops: string[] = [];
  await runFast(its, {
    api, look: 'light', now: () => ms, stop: () => false, status: () => {}, progress: () => {}, shoot: async () => ({}), taken: () => {},
    phase: (p, it, i, of) => seen.push(`${p}:${it.n}:${i}/${of}`), row: (r, it, i) => { seen.push(`row:${it.n}:${r.status}:${i}`); ops.push(r.op ?? ''); },
  });
  // (the loop says what each picture cost to reach: the first of the talk is its opening)
  assert.equal(ops[0], 'talk'); assert.ok(ops.slice(1).every((o) => o === 'slide' || o === 'panel'));
  // (the talk's title stop is a picture too: it is the first of the three)
  assert.deepEqual(seen, [
    'model:1:0/3', 'picture:1:0/3', 'check:1:0/3', 'row:1:taken:0', 'model:2:1/3', 'picture:2:1/3', 'check:2:1/3', 'row:2:taken:1', 'model:3:2/3', 'picture:3:2/3', 'check:3:2/3', 'row:3:taken:2',
  ]);
});

// the panel, mounted on a stand-in DOM
test('the panel builds its rows once, shows each size, and a tick writes only text and a bar', () => {
  let t = 0;
  const ui = progressUi(document as unknown as Document, { now: () => t, every: () => 1 as never, cancel: () => {} });
  const el = ui.el as unknown as FakeEl;
  assert.equal((el as unknown as { hidden: boolean }).hidden, true);
  ui.start([{ id: 'a', label: 'iPhone 402' }, { id: 'b', label: 'Mac 1440' }]);
  const nodes = el.all().length;
  ui.loading('a', 'Loading the app');
  t = 1000; ui.progress('a', 1, 20, 'x'); ui.progress('b', 1, 20, 'x');
  for (let k = 2; k <= 5; k++) { t += 2000; ui.progress('a', k, 20, ''); ui.progress('b', k, 20, ''); }
  ui.detail('a', { kind: 'phase', phase: 'picture', i: 4, of: 20, deck: 'Ascites', n: '5', title: 'The first tap' });
  ui.render();
  assert.equal(el.all().length, nodes, 'no row is built again');
  const text = el.text;
  assert.match(text, /Capturing/); assert.match(text, /10 of 40/); assert.match(text, /iPhone 402/); assert.match(text, /Mac 1440/); assert.match(text, /5 of 20/);
  assert.match(text, /Drawing the picture: Ascites 5 “The first tap”/); assert.match(text, /about 30 s left/);
  assert.match(text, /A slide2\.0 s/);
  assert.match(text, /Opening another talk/); assert.match(text, /Moving to another slide/); assert.match(text, /Changing the panel on the same slide/);
  const fills = el.querySelectorAll('div').filter((d) => d.className.includes('cap-fill'));
  assert.equal(fills.length, 3);
  ui.ended('a'); ui.ended('b'); ui.finish(false);
  assert.match(el.text, /Finished/); assert.match(el.text, /Finished in 9 s\. 10 pictures in 2 sizes\./);
  ui.stop();
});

test('the Capture screens\' choice rows are real framed buttons with a chosen state, not flat text', () => {
  const w = whatUi(document as unknown as Document, 'slides'), el = w.el as unknown as FakeEl;
  const btns = el.querySelectorAll('button');
  assert.equal(btns.length, 3);
  for (const b of btns) assert.ok(b.classList.contains('cap-seg'), 'each choice carries the button frame');
  assert.deepEqual(btns.map((b) => b.getAttribute('aria-pressed')), ['true', 'false', 'false']);
  (btns[1] as unknown as { onclick(): void }).onclick();
  assert.deepEqual(btns.map((b) => b.getAttribute('aria-pressed')), ['false', 'true', 'false']);
  assert.equal(w.read(), 'cases');
  const p = pickerUi(document as unknown as Document, () => [], '').el as unknown as FakeEl;
  const pb = p.querySelectorAll('button.cap-seg');
  assert.equal(pb.length, 8);
  assert.equal(pb.filter((b) => b.getAttribute('aria-pressed') === 'true').length, 1);
  const css = root.querySelector('style');
  assert.ok(css, 'the stylesheet is in the page');
  assert.match(css!.textContent, /button\.cap-seg\[aria-pressed=true\]\{background:#408cff/);
  assert.match(css!.textContent, /border:1px solid color-mix\(in srgb,currentColor 40%/, 'the frame follows the text colour, so it shows on a light page and a dark one');
});

test('Stop sits below the progress, in one block with the status, and nothing in it is positioned', () => {
  const d = document as unknown as Document, mkEl = (tag: string, cls = ''): HTMLElement => { const e = document.createElement(tag) as unknown as HTMLElement; if (cls) e.className = cls; return e; };
  const prog = progressUi(d, { now: () => 0, every: () => 1 as never, cancel: () => {} });
  const status = mkEl('div', 'status'), bar = mkEl('progress', 'bar'), words = mkEl('div', 'words'), stop = mkEl('button', 'stop');
  const stage = runStage(d, { status, bar, words, prog, stop }) as unknown as FakeEl;
  assert.deepEqual(stage.children.map((c) => c.className), ['status', 'bar', 'words', 'cap-prog', 'stop']);
});

test('no class the capture screens\' stylesheet defines is also a class of the app\'s own styles (the panel once took .pz-rail\'s container and padding)', () => {
  const css = root.querySelector('style')!.textContent, mine = new Set([...css.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]!));
  const dir = 'src/ui/styles', app = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
  const taken = [...mine].filter((c) => new RegExp(`\\.${c}(?![\\w-])`).test(app));
  assert.deepEqual(taken, [], `these classes are the app's too: ${taken.join(', ')}`);
  assert.ok([...mine].every((c) => /^(cap-|au-)/.test(c)), 'every class carries the capture prefix');
});

test('a typed number of slides makes a Random draw of that size, a fresh draw each run', () => {
  const decks = [{ id: 'a', title: 'A', slides: Array.from({ length: 30 }, (_, i) => ({ title: `a${i}` })) }, { id: 'b', title: 'B', slides: Array.from({ length: 30 }, (_, i) => ({ title: `b${i}` })) }];
  const p = pickerUi(document as unknown as Document, () => decks, '');
  const el = p.el as unknown as FakeEl;
  const inputs = el.querySelectorAll('input');
  const count = inputs.find((i) => i.getAttribute('aria-label') === 'Number of slides for a Random draw') as unknown as { value: string; oninput(): void };
  assert.ok(count, 'the number box is there');
  count.value = '17'; count.oninput();
  const r = p.read();
  assert.equal(r.pick?.length, 17, 'seventeen slides');
  assert.match(r.words, /^random 17 /);
  count.value = '500'; count.oninput();
  assert.equal(p.read().pick?.length, 60, 'never more than the talks have');
  const btns = el.querySelectorAll('button.cap-seg');
  assert.equal(btns.filter((b) => b.getAttribute('aria-pressed') === 'true').length, 1);
});
