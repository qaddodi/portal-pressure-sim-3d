// A capture writes its timing, log and README to storage as it runs (capture-live.ts), so a run the page did not finish still has them when it is recovered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveFiles, isLiveFile, LIVE_FILES, watchPage, logText, eventLines, type LiveState } from '../src/ui/debug/audit/capture-live.ts';
import { memoryBackend, openSession, reopenSession, recoverable } from '../src/ui/debug/audit/capture-store.ts';
import { reportNames } from '../src/ui/debug/audit/capture-deliver.ts';
import type { FastRow } from '../src/ui/debug/audit/capture-fast-plan.ts';

const row = (i: number, status: FastRow['status'] = 'taken'): FastRow => ({
  file: `01-hvpg/02-0${i}-slide.json`, deck: 'hvpg', stop: i, beat: 0, id: `hvpg-${i}`, status, code: status === 'taken' ? '' : 'moving', note: '', prepareMs: 300, drawMs: 100, verifyMs: 1, totalMs: 450,
  draws: 1, phases: { model: 15 }, tries: 1, log: ['reset 1 ms', 'model 15 ms'], shot: { draw: 6 }, frames: {},
} as unknown as FastRow);
const state = (rows: FastRow[], extra: Partial<LiveState> = {}): LiveState => ({
  rows, steps: { start_host: 1200 }, wallMs: 68000, total: 180, build: 'b057eeac', startedWords: '16:34:43 on 440x736 at 3x', writtenWords: '16:35:53',
  now: { deck: 'Meso-Rex', n: '11', title: 'Only the bypass' }, decksDone: 8, decks: 40, events: [], ...extra,
});

test('the live files are the four a finished run ends with, and the README says where the run was', () => {
  const fs = liveFiles(state([row(1), row(2), row(3, 'skipped')]));
  assert.deepEqual(fs.map((f) => f.name).sort(), [...LIVE_FILES].sort());
  const text = (n: string): string => new TextDecoder().decode(fs.find((f) => f.name === n)!.data);
  assert.match(text('README.txt'), /HAD NOT ENDED/);
  assert.match(text('README.txt'), /Slides finished: 3 of 180 \(2 taken, 1 not taken/);
  assert.match(text('README.txt'), /in 8 of 40 talks/);
  assert.match(text('README.txt'), /Meso-Rex 11 "Only the bypass"/);
  assert.match(text('timing.csv'), /01-hvpg\/02-01-slide\.json/);
  assert.equal(text('timing.csv').trim().split('\n').length, 4);
  assert.match(text('log.txt'), /02-02-slide\.json \(taken, 450 ms\)\n {2}reset 1 ms/);
  assert.match(text('timing-summary.txt'), /Pictures: 2 taken, 1 not taken/);
});

test('with no rows yet the README still writes, and says the first slide had not been reached', () => {
  const fs = liveFiles(state([], { now: null }));
  assert.match(new TextDecoder().decode(fs.find((f) => f.name === 'README.txt')!.data), /not reached its first slide/);
});

test('page events: hidden and shown, left and frozen are noted with how far the run was', () => {
  const doc = new EventTarget() as unknown as Document & { visibilityState: string }, win = new EventTarget() as unknown as Window;
  let ms = 1000, slide = 4;
  (doc as { visibilityState: string }).visibilityState = 'hidden';
  const w = watchPage(doc, win, () => ms, () => slide);
  doc.dispatchEvent(new Event('visibilitychange'));
  ms = 5000; slide = 9; (doc as { visibilityState: string }).visibilityState = 'visible'; doc.dispatchEvent(new Event('visibilitychange'));
  doc.dispatchEvent(new Event('freeze')); win.dispatchEvent(new Event('pagehide'));
  assert.deepEqual(w.events.map((e) => [e.atMs, e.slide]), [[1000, 4], [5000, 9], [5000, 9], [5000, 9]]);
  assert.match(w.events[0]!.what, /hidden/); assert.match(w.events[1]!.what, /in front again/); assert.match(w.events[2]!.what, /froze/); assert.match(w.events[3]!.what, /left/);
  w.stop(); doc.dispatchEvent(new Event('freeze'));
  assert.equal(w.events.length, 4);
  assert.match(eventLines(w.events, 9).join('\n'), /1\.0 s into the run, after slide 4 of 9: the page was hidden/);
  assert.match(eventLines([], 9)[0]!, /no hide, freeze or leave/);
});

test('a run the page did not finish: the recovered session\'s report-only zip holds the README, timing, summary and log beside the slides\' JSON', async () => {
  const be = memoryBackend(), enc = new TextEncoder();
  const s = await openSession(be, { startedAt: new Date().toISOString(), build: 'b', words: 'all', sizes: ['here/'], zipName: 'portal-pressure-all-decks-b.zip' });
  // (a talk's pictures and JSON, then the live files as the run goes, then the page ends: no final write)
  await s.add([{ name: 'here/01-hvpg/02-01-slide.json', data: enc.encode('{}') }, { name: 'here/01-hvpg/02-01-slide.jpg', data: enc.encode('jpg') }]);
  await s.add(liveFiles(state([row(1)])).map((f) => ({ name: `here/${f.name}`, data: f.data })));
  const runs = await be.listRuns(), r = recoverable(runs)!;
  assert.equal(r.status, 'running');
  const back = await reopenSession(be, r);
  const report = reportNames(back.names());
  for (const n of LIVE_FILES) assert.ok(report.includes(`here/${n}`), `${n} is in the report`);
  assert.ok(report.includes('here/01-hvpg/02-01-slide.json')); assert.ok(!report.includes('here/01-hvpg/02-01-slide.jpg'));
});

test('a run that ends writes its whole files under the same names, replacing the live ones, and the frame does not hold them back', async () => {
  const be = memoryBackend(), enc = new TextEncoder();
  const s = await openSession(be, { startedAt: new Date().toISOString(), build: 'b', words: 'all', sizes: [], zipName: 'x.zip' });
  await s.add(liveFiles(state([row(1)])));
  const before = s.names().length;
  await s.add([{ name: 'README.txt', data: enc.encode('whole README') }, { name: 'timing.csv', data: enc.encode('whole') }]);
  assert.equal(s.names().length, before);
  assert.equal(new TextDecoder().decode((await s.read('README.txt'))!), 'whole README');
  // (the frame marks a part's files as handed up so the final message leaves them out, except these)
  const sent = new Set<string>();
  for (const f of liveFiles(state([row(1)]))) if (!isLiveFile(f.name)) sent.add(f.name);
  assert.equal(sent.size, 0);
  assert.ok(logText([row(1)]).length > 0);
});
