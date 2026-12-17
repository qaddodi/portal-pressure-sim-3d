// The pure parts of the snapshot runner (scripts/snapshot-lib.mjs): the command line, the numbers, the atomic write, the contact sheet. No browser starts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, summary, sameStateReasons, writeAtomic, deviceOf, contactSheet, runCounts, countsLine } from '../scripts/snapshot-lib.mjs';
import { DEVICES } from '../src/ui/debug/devices.ts';
import { SETS } from '../scripts/snapshot-manifest.ts';

test('parseArgs: the defaults', () => {
  assert.deepEqual(parseArgs([]), { base: '', set: 'smoke', device: 'desktop', benchmark: false, out: '', baseline: '', shots: 20, boots: 1, probes: true, noSandbox: false, startCapMs: 300000, shotCapMs: 120000, microCapMs: 1020000, dpr: 0, headed: false });
  assert.equal(parseArgs(['--']).set, 'smoke');
});

test('parseArgs: each option', () => {
  const o = parseArgs(['--set', 'smoke', '--device', DEVICES[0].id, '--benchmark', '--out', 'o', '--baseline', 'b', '--shots', '7', '--boots', '3', '--no-probes', '--no-sandbox', '--start-cap', '60', '--shot-cap', '30', '--base', 'http://localhost:5173/']);
  assert.deepEqual(o, { base: 'http://localhost:5173/', set: 'smoke', device: DEVICES[0].id, benchmark: true, out: 'o', baseline: 'b', shots: 7, boots: 3, probes: false, noSandbox: true, startCapMs: 60000, shotCapMs: 30000, microCapMs: 1020000, dpr: 0, headed: false });
  assert.equal(parseArgs(['--shots', '9999']).shots, 200);
  assert.equal(parseArgs(['--shots', 'many']).shots, 20);
  assert.equal(parseArgs(['--boots', '99']).boots, 10);
});

test('parseArgs: a wrong choice throws a plain sentence', () => {
  const known = SETS.map((x) => x.id).join(', ');   // (the sets the manifest holds: a new set is a new word in the sentence, not a failing test)
  assert.ok(known.startsWith('smoke, slides, micro, steps'), 'the four first sets stay in their order');
  assert.throws(() => parseArgs(['--set', 'big']), (e: Error) => e.message === `unknown set big (known: ${known})`);
  assert.throws(() => parseArgs(['--device', 'toaster']), /unknown device toaster \(known: desktop, /);
  assert.throws(() => parseArgs(['--wat']), /unknown option --wat/);
  assert.throws(() => parseArgs(['--out']), /--out needs a value/);
});

test('--base takes a local address or the preview copy and nothing else', () => {
  for (const b of ['http://localhost:5173/', 'http://127.0.0.1:4173/x/', 'https://qaddodi.github.io/portal-pressure-sim-3d/preview/']) assert.equal(parseArgs(['--base', b]).base, b);
  for (const b of ['https://example.com/', 'https://qaddodi.github.io/portal-pressure-sim-3d/', 'http://localhost.evil.com/']) assert.throws(() => parseArgs(['--base', b]), /--base must be a local address or the preview copy/, b);
});

test('summary: median, 95th percentile, min and max', () => {
  assert.deepEqual(summary([3, 1, 2]), { n: 3, min: 1, median: 2, p95: 3, max: 3, mean: 2 });
  const even = summary([4, 1, 3, 2])!;
  assert.deepEqual([even.n, even.min, even.median, even.p95, even.max], [4, 1, 2.5, 4, 4]);
  assert.equal(summary(Array.from({ length: 20 }, (_, i) => i + 1))!.p95, 19);
  assert.equal(summary([]), null);
  assert.equal(summary([NaN, Infinity]), null);
  const nan = summary([1, NaN, 3])!;
  assert.deepEqual([nan.n, nan.median, nan.min, nan.max], [2, 2, 1, 3]);
});

test('sameStateReasons names each key that differs', () => {
  const t = { modelKey: 'm', renderKey: 'r', layoutKey: 'l', actualView: 'anatomic', actualPreset: 'healthy' };
  assert.deepEqual(sameStateReasons({ ticket: t }, { ticket: { ...t } }), []);
  assert.deepEqual(sameStateReasons({ ticket: t }, { ticket: { ...t, modelKey: 'x', layoutKey: 'y' } }), ['modelKey differs', 'layoutKey differs']);
  assert.deepEqual(sameStateReasons({ ticket: t }, {}), ['modelKey differs', 'renderKey differs', 'layoutKey differs', 'actualView differs', 'actualPreset differs']);
});

test('writeAtomic writes the whole file and leaves no temporary one', () => {
  const dir = mkdtempSync(join(tmpdir(), 'snap-'));
  writeAtomic(join(dir, 'deep', 'a.png'), 'hello');
  assert.equal(readFileSync(join(dir, 'deep', 'a.png'), 'utf8'), 'hello');
  writeAtomic(join(dir, 'deep', 'a.png'), 'again');
  assert.equal(readFileSync(join(dir, 'deep', 'a.png'), 'utf8'), 'again');
  assert.deepEqual(readdirSync(join(dir, 'deep')), ['a.png']);
});

test('writeAtomic that cannot finish throws and leaves nothing behind', () => {
  const dir = mkdtempSync(join(tmpdir(), 'snap-'));
  mkdirSync(join(dir, 'taken'));
  assert.throws(() => writeAtomic(join(dir, 'taken'), 'x'));
  assert.deepEqual(readdirSync(dir), ['taken']);
  assert.deepEqual(readdirSync(join(dir, 'taken')), []);
});

test('deviceOf: the timing screen, the repository\'s devices, and nothing else', () => {
  const d = deviceOf('desktop')!;
  assert.deepEqual([d.id, d.w, d.h, d.dpr, d.touch, d.phone], ['desktop', 1200, 820, 1, false, false]);
  assert.notEqual(deviceOf('desktop'), d, 'a copy each time');
  for (const x of DEVICES) assert.deepEqual(deviceOf(x.id), { id: x.id, w: x.w, h: x.h, dpr: x.dpr, touch: x.touch, phone: x.phone });
  assert.equal(deviceOf('toaster'), null);
});

test('contactSheet: each id, escaped reasons, failures marked, the true counts', () => {
  const run = { id: 'r1', set: 'smoke', device: 'desktop', renderer: 'swiftshader', commit: 'abc' };
  const rows = [
    { id: 'anatomy', note: 'same', state: 'taken', baseline: 'b.png', candidate: 'c.png', diff: 'd.png', reason: '' },
    { id: 'pressure', note: 'failed', state: 'failed', baseline: '', candidate: '', diff: '', reason: 'wrong <view> & "more"' },
  ];
  const html = contactSheet(run, rows, (p: string) => `data:${p}`);
  for (const r of rows) assert.ok(html.includes(`<h3>${r.id}`), r.id);
  assert.ok(html.includes('wrong &lt;view&gt; &amp; &quot;more&quot;'));
  assert.ok(!html.includes('<view>'));
  assert.equal(html.split('<section class="bad">').length - 1, 1);
  assert.ok(html.includes('1 of 2 taken'));
  assert.ok(html.includes('FAIL'));
  assert.ok(html.includes('src="data:c.png"'));
});

// (the owner's run of 3ebae30d3, 12 Dec: "10 of 10 taken" over 8 pictures, two slides refused by name, and a repeat check that had failed)
test('runCounts: a refusal by name is not a picture, a failed repeat check fails the run, and the sheet says both', () => {
  const rows = [...Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, state: 'taken' })), { id: 'lapse', state: 'unsupported' }, { id: 'free', state: 'unsupported' }];
  const repeats = [{ of: 's0', repeat: 's7', ok: false, reasons: ['9588 pixels differ by more than 12 levels'], changed0: 12000, changed12: 9588 }];
  const c = runCounts(rows, repeats);
  assert.deepEqual([c.taken, c.unsupported, c.failed, c.repeatsFailed, c.ok], [8, 2, 0, 1, false]);
  const line = countsLine(c);
  assert.match(line, /^8 of 10 taken, 2 not taken by name/);
  assert.match(line, /0 of 1 repeat check\(s\) agreed: FAIL$/);
  const html = contactSheet({ id: 'r', set: 'slides', device: 'desktop', renderer: 'x', commit: 'c' }, rows.map((r) => ({ ...r, note: '', baseline: '', candidate: '', diff: '', reason: '' })), (p: string) => p, repeats);
  assert.ok(!html.includes('10 of 10'));
  assert.ok(html.includes('8 of 10 taken'));
  assert.ok(html.includes('Repeat: s7 against s0 DISAGREES'));
  assert.ok(html.includes('class="verdict bad"'));
  assert.ok(countsLine(runCounts(rows, [{ ...repeats[0], ok: true }])).endsWith('PASS'));
});

// (12 Dec, the first run of d73ff0cfb: the repeated slide was at the same model moment, 40.000 s paused, with no pixel off by more than 12 levels, and failed on the frame count alone)
test('sameStateReasons: the frame count is the page\'s history, the model moment is compared', () => {
  const t = (modelKey: string) => ({ ticket: { modelKey, renderKey: 'r', layoutKey: 'l', actualView: 'anatomic', actualPreset: 'healthy' } });
  assert.deepEqual(sameStateReasons(t('healthy|5:40.000000:40.000000:paused|shown=live'), t('healthy|28:40.000000:40.000000:paused|shown=live')), []);
  assert.deepEqual(sameStateReasons(t('healthy|5:40.000000:40.000000:paused|shown=live'), t('healthy|5:43.500000:43.500000:paused|shown=live')), ['modelKey differs']);
});

test('equal times cannot hide changed vessel widths, beats or card text', () => {
  const shot = (gen: number, width: number, beat: number, cards: string) => ({
    ticket: { modelKey: `healthy|${gen}:40:40:paused|shown=live|D=${width}`, slide: { beat, cards } },
  });
  const a = shot(3, 1, 0, 'question');
  assert.deepEqual(sameStateReasons(a, shot(8, 1, 0, 'question')), []);
  assert.deepEqual(sameStateReasons(a, shot(8, 2, 0, 'question')), ['modelKey differs']);
  assert.deepEqual(sameStateReasons(a, shot(8, 1, 1, 'answer')), ['slide.beat differs', 'slide.cards differs']);
});
