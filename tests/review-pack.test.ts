// The AI Review and AI Changes exports (src/ui/debug/audit/review-*.ts): a record from a state file, the duplicate and baseline comparison, and the two packs made from a run in storage, with
// a fake decoder (the browser's is review-image.ts) and the baseline in memory. Pure: no page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  visibleWords, readerWords, type TNode, recOf, valuesOf, keyOf, jpegSize, lumaGrid, sigDistance, duplicateGroups, compareRuns, sampleSize, pickSample, parseCsv, problemsOf, flagsOf, bytesSig, baseRowOf, normalizeText,
  CHANGED_MEAN, type StateFile, type Pic, type BaseRow,
} from '../src/ui/debug/audit/review-model.ts';
import { memoryBaseline, readBaseline, saveBaseline, MAX_SETS } from '../src/ui/debug/audit/review-baseline.ts';
import { makePacks, type ImageTool } from '../src/ui/debug/audit/review-pack.ts';
import { memoryBackend, openSession } from '../src/ui/debug/audit/capture-store.ts';
import { aiReviewZipName, aiChangesZipName, hasStates } from '../src/ui/debug/audit/review-ui.ts';

const enc = new TextEncoder(), dec = new TextDecoder();
const src = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** A state file as the fast capture writes it. */
const state = (o: { slide?: string; title?: string; text?: string; beat?: number; choice?: string; screen?: string; look?: string; cards?: StateFile['cards']; hits?: StateFile['hits']; ai?: StateFile['ai'] } = {}): StateFile => ({
  deck: 'ten-years', deckTitle: 'One patient, ten years', stop: 18, beat: o.beat ?? 1, beats: 2, title: o.title ?? 'Year 9: what comes first?',
  ...(o.choice ? { choice: o.choice } : {}),
  cards: o.cards ?? [{ card: 'case', box: 600, content: 590, past: 0, lowest: 'p', fit: '1', room: '0', tk: '', dk: '' }], hits: o.hits ?? [],
  screen: o.screen ?? '440x956 at 2x', link: 'https://x/?script=ten-years&slide=18', build: 'abc1234',
  state: { preset: 'cirr-decomp', x: { look: o.look ?? 'light' } },
  snapshot: { ticket: { slide: { deck: 'ten-years', slide: o.slide ?? 'encephalopathy', stop: 18, beat: o.beat ?? 1, cards: o.text ?? 'Year 9. HVPG 15.9 mmHg, platelets 88K. What comes first?' } } },
  ...(o.ai ? { ai: o.ai } : {}),
});
const j = (f: StateFile): Uint8Array => enc.encode(JSON.stringify(f));
/** A JPEG that is only a header: SOI, a start-of-frame marker with the size. */
const jpeg = (w: number, h: number, fill: number): Uint8Array => Uint8Array.from([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0, fill, fill, fill, fill]);

test('a record has an id from the file, a key with no words of the title, the card words, and values with units', () => {
  const r = recOf('iphone-max/35-ten-years/18-01-year-9-what-comes-first-choice02-look-for-a-precipitant.json', state({ choice: 'Look for a precipitant' }))!;
  assert.equal(r.id, 'iphone-max/35-ten-years/18-01-year-9-what-comes-first-choice02-look-for-a-precipitant');
  assert.equal(r.key, 'iphone-max|ten-years|encephalopathy|b1|c2');
  assert.equal(r.set, 'iphone-max|440x956 at 2x|light');
  assert.equal(r.choiceIndex, 2); assert.equal(r.preset, 'cirr-decomp');
  assert.deepEqual(r.values.map((v) => [v.value, v.unit]), [[15.9, 'mmHg'], [88, 'K']]);
  const renamed = recOf('iphone-max/35-ten-years/18-01-another-title-choice02-other-words.json', state({ title: 'A new title', choice: 'Other words' }))!;
  assert.equal(renamed.key, r.key, 'a renamed title or button is the same picture');
  assert.equal(recOf('iphone-max/cases/manifest.json', {} as StateFile), null, 'a file with no deck and beat is no picture');
  assert.equal(recOf('README.txt', state()), null, 'a top-level file is not a picture\'s state');
});

test('a slide with two views and a procedure step keeps them in its key; the walk\'s state file reads its words from ai.words', () => {
  const f = { ...state(), card: 'tucked', procedureStep: 3 };
  assert.equal(recOf('mac/01-a/02-01-x-tucked.json', f)!.key, keyOf('mac', 'ten-years', 'encephalopathy', 1, { step: 3, view: 'tucked' }));
  const walk = state({ ai: { words: '[case]  Hello   world 12 mmHg' } });
  delete walk.snapshot;
  const r = recOf('mac/01-a/02-01-x.json', walk)!;
  assert.equal(r.text, '[case] Hello world 12 mmHg'); assert.equal(r.slideId, 's18', 'no ticket: the slide id falls back to the stop');
  assert.equal(valuesOf(r.text)[0]!.value, 12);
});

test('values: a number with a unit, with its words, no number inside a word, a comma decimal, at most max', () => {
  const v = valuesOf('HVPG 5 and 10 mmHg; MPV 67 cm/s; albumin 2,8 g/dL; stage F4; 12.5% fall; version 3.1.4; 9 mmHg, 9 mmHg');
  assert.deepEqual(v.map((x) => [x.value, x.unit]), [[10, 'mmHg'], [67, 'cm/s'], [2.8, 'g/dL'], [12.5, '%'], [9, 'mmHg'], [9, 'mmHg']]);
  assert.equal(valuesOf('free pressure 9 mmHg in the hepatic vein, and then the wedged pressure 9 mmHg at the end').length, 2, 'the same number in two places is two values: each has its own words');
  assert.ok(v[0]!.text.includes('10 mmHg'));
  assert.equal(valuesOf('1 mmHg 2 mmHg 3 mmHg', 2).length, 2);
  assert.deepEqual(valuesOf('no numbers here'), []);
  assert.equal(normalizeText('  a \n b\t c '), 'a b c');
});

test('a JPEG\'s size is read from its header, and a header with none is null', () => {
  assert.deepEqual(jpegSize(jpeg(880, 1912, 0)), { w: 880, h: 1912 });
  assert.equal(jpegSize(Uint8Array.from([1, 2, 3, 4, 5])), null);
  assert.equal(jpegSize(Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])), null);
});

test('the signature moves when a corner of the slide changes and not for the encoder\'s noise', () => {
  const w = 64, h = 128, base = new Uint8Array(w * h * 4).fill(128);
  const noise = base.map((v, i) => (i % 4 === 3 ? 255 : v + ((i * 7) % 3) - 1));
  const moved = base.slice(); for (let y = 0; y < 30; y++) for (let x = 0; x < 20; x++) { const i = (y * w + x) * 4; moved[i] = 255; moved[i + 1] = 255; moved[i + 2] = 255; }
  const a = lumaGrid(base, w, h), b = lumaGrid(noise, w, h), c = lumaGrid(moved, w, h);
  assert.equal(a.length, 256);
  assert.ok(sigDistance(a, b).mean < CHANGED_MEAN && sigDistance(a, b).max < 3, 'noise is under the tolerance');
  assert.ok(sigDistance(a, c).max > 24, 'a bright corner is over it');
  assert.deepEqual(sigDistance(a, new Uint8Array(3)), { mean: 255, max: 255 }, 'signatures of different sizes are never alike');
});

const pic = (n: string, o: Parameters<typeof state>[0], img: string, sig: number): Pic =>
  ({ rec: recOf(`mac/01-a/${n}.json`, state(o))!, imgHash: img, sig: new Uint8Array(256).fill(sig) });

test('duplicates: sibling choices with the same words and the same picture, never two beats that look alike, never a group without a button', () => {
  const own = pic('02-01-x', {}, 'h1', 100), c1 = pic('02-01-x-choice01-a', { choice: 'A' }, 'h1', 100), c2 = pic('02-01-x-choice02-b', { choice: 'B' }, 'h2', 100.1 as number);
  const c3 = pic('02-01-x-choice03-c', { choice: 'C', text: 'Different words' }, 'h1', 100), other = pic('03-01-y', { slide: 'other' }, 'h1', 100);
  const g = duplicateGroups([own, c1, c2, c3, other]);
  assert.equal(g.length, 1, 'own, c1 and c2 (the signature is within the tolerance) are one group; c3 has other words; other is another slide');
  assert.deepEqual(g[0]!.length, 3);
  const beats = duplicateGroups([pic('02-01-x', {}, 'h1', 90), pic('02-02-x', { beat: 2 }, 'h1', 90)]);
  assert.deepEqual(beats, [], 'two beats are different pictures by key; no button, no group');
  assert.deepEqual(duplicateGroups([own, pic('02-01-x-choice01-a', { choice: 'A' }, 'h9', 200)]), [], 'a button that changed the picture is no duplicate');
});

test('comparison: new, gone, changed (and why), unchanged, and bytes that differ under the tolerance are noise', () => {
  const a = pic('02-01-x', {}, 'h1', 100), b = pic('03-01-y', { slide: 'y' }, 'h2', 50), c = pic('04-01-z', { slide: 'z' }, 'h3', 60), d = pic('05-01-w', { slide: 'w' }, 'h4', 70);
  const prev = new Map<string, BaseRow>([a, b, c, d].map((p) => [p.rec.key, baseRowOf(p, 'image/webp')]));
  prev.set('mac|ten-years|gone|b1', { ...baseRowOf(a, 'image/webp'), key: 'mac|ten-years|gone|b1', deck: 'ten-years' });
  const text = pic('03-01-y', { slide: 'y', text: 'New words 9 mmHg' }, 'h2', 50), noise = pic('04-01-z', { slide: 'z' }, 'h3b', 60.4 as number), moved = pic('05-01-w', { slide: 'w' }, 'h4b', 140);
  const fresh = pic('06-01-n', { slide: 'n' }, 'h5', 10);
  const diff = compareRuns(prev, [a, text, noise, moved, fresh], new Set(['ten-years']));
  assert.deepEqual(diff.added, [fresh.rec.key]);
  assert.deepEqual(diff.removed, ['mac|ten-years|gone|b1']);
  assert.deepEqual(diff.changed.map((c1) => [c1.id.split('/')[2], c1.why]), [['05-01-w', ['picture']], ['03-01-y', ['text', 'data']]], 'in key order');
  assert.deepEqual(diff.same.sort(), [a.rec.key, noise.rec.key].sort());
  assert.equal(diff.noise, 1);
  assert.deepEqual(compareRuns(prev, [a], null).removed, [], 'a partial run reports none gone');
  assert.deepEqual(compareRuns(prev, [a], new Set(['other-talk'])).removed, [], 'a talk the run did not cover whole reports none gone');
});

test('the sample: 2 % of the unchanged, 5 to 40, never more than there are; fresh each time, sorted, with no repeat', () => {
  assert.deepEqual([0, 3, 100, 1000, 5000].map(sampleSize), [0, 3, 5, 20, 40]);
  const keys = Array.from({ length: 50 }, (_, i) => `k${String(i).padStart(2, '0')}`);
  const s = pickSample(keys, 7, () => 0.3);
  assert.equal(s.length, 7); assert.equal(new Set(s).size, 7); assert.deepEqual(s, [...s].sort());
  assert.notDeepEqual(pickSample(keys, 7), pickSample(keys, 7).map((x) => x), 'a random pick is not a fixed one (a 1 in 99 million chance of a false alarm)');
});

test('timing.csv: the pictures not taken, with their reasons, quoted cells and all', () => {
  const csv = 'file,deck,stop,beat,choice,status,code,total_ms,note\n'
    + 'a/01-x,ten-years,1,1,,taken,,10,\n'
    + 'a/02-y,ten-years,2,1,,failed,inconsistent,0,"the slide prints two values, ""PPG 16.8"" and 10.6"\n'
    + 'a/03-z,ten-years,3,1,,skipped,moving,0,a moving figure\n';
  assert.equal(parseCsv(csv).length, 4);
  const p = problemsOf('mac', csv);
  assert.deepEqual(p.map((x) => [x.file, x.status, x.code]), [['a/02-y', 'failed', 'inconsistent'], ['a/03-z', 'skipped', 'moving']]);
  assert.equal(p[0]!.note, 'the slide prints two values, "PPG 16.8" and 10.6');
});

test('flags: a finding, a card past its foot, a collision, a duplicate', () => {
  const r = recOf('mac/01-a/02-01-x.json', state({ cards: [{ card: 'case', box: 600, content: 640, past: 40, lowest: 'p', fit: '', room: '', tk: '', dk: '' }], hits: [{ kind: 'covered', role: 'control', what: 'Back', at: 'button', card: 'case', by: 'the footer', px: 5, share: 0.2 }] }))!;
  assert.deepEqual(flagsOf(r, true, true), ['finding', 'past-foot', 'collision', 'duplicate']);
  assert.deepEqual(flagsOf(recOf('mac/01-a/02-01-x.json', state())!, false, false), []);
});

test('the baseline keeps a run\'s rows and previews, replaces by key, drops what is asked, and forgets the oldest sets', async () => {
  const be = memoryBaseline(), a = pic('02-01-x', {}, 'h1', 1), b = pic('03-01-y', { slide: 'y' }, 'h2', 2);
  const prev = (p: Pic): [string, Uint8Array] => [p.rec.key, Uint8Array.of(1, 2, 3)];
  await saveBaseline(be, { set: 'mac|1|light', run: 'r1', build: 'b1', at: '2026-12-12T10:00:00Z' }, [baseRowOf(a, 'image/webp'), baseRowOf(b, 'image/webp')], new Map([prev(a), prev(b)]), []);
  assert.equal((await readBaseline(be, 'mac|1|light'))!.meta.rows, 2);
  await saveBaseline(be, { set: 'mac|1|light', run: 'r2', build: 'b2', at: '2026-12-12T11:00:00Z' }, [{ ...baseRowOf(a, 'image/webp'), title: 'T2' }], new Map([prev(a)]), [b.rec.key]);
  const got = (await readBaseline(be, 'mac|1|light'))!;
  assert.deepEqual([got.meta.run, got.meta.rows, got.rows.get(a.rec.key)!.title, got.rows.has(b.rec.key)], ['r2', 1, 'T2', false]);
  assert.equal(await be.readPreview('mac|1|light', b.rec.key), null);
  for (let i = 0; i < MAX_SETS + 2; i++) await saveBaseline(be, { set: `s${i}`, run: 'r', build: 'b', at: `2026-12-13T10:${String(i).padStart(2, '0')}:00Z` }, [baseRowOf(a, 'image/webp')], new Map(), []);
  const left = (await be.listSets()).map((m) => m.set);
  assert.equal(left.length, MAX_SETS); assert.ok(!left.includes('mac|1|light') && !left.includes('s0') && left.includes(`s${MAX_SETS + 1}`));
  assert.equal(await readBaseline(be, 'nope'), null);
});

// ---- the packs, end to end ----

/** A fake decoder: the preview is two bytes, the signature is filled from the JPEG's fill byte (so a "changed picture" is a changed fill). */
const tool: ImageTool = { async thumb(jpg) { return { bytes: Uint8Array.of(0x52, 0x49, jpg[jpg.length - 1]!), type: 'image/webp', sig: new Uint8Array(256).fill(jpg[jpg.length - 1]!) }; } };

interface Slide { f: string; o: Parameters<typeof state>[0]; fill: number }
/** A run's files in a session: a state file and a picture for each slide, a findings.json, a timing.csv and a REPORT.md. */
async function run(slides: Slide[], opts: { findings?: string[]; timing?: string } = {}) {
  const s = await openSession(memoryBackend(), { startedAt: 'x', build: 'b', words: 'w', sizes: ['mac'], zipName: 'z.zip' });
  const files = slides.flatMap((x) => [{ name: `mac/01-a/${x.f}.json`, data: j(state(x.o)) }, { name: `mac/01-a/${x.f}.jpg`, data: jpeg(880, 1912, x.fill) }]);
  await s.add([...files, { name: 'REPORT.md', data: enc.encode('# report') }, { name: 'findings.json', data: enc.encode(JSON.stringify({ findings: (opts.findings ?? []).map((where) => ({ where })) })) },
    { name: 'mac/timing.csv', data: enc.encode(opts.timing ?? 'file,deck,stop,beat,choice,status,code,note\n') }, { name: 'mac/README.txt', data: enc.encode('r') }]);
  return s;
}
const body = async (p: { read(n: string): Promise<Uint8Array | null> }, n: string): Promise<string> => dec.decode((await p.read(n)) ?? new Uint8Array());
const lines = async (p: { read(n: string): Promise<Uint8Array | null> }, n = 'slides.jsonl'): Promise<Record<string, any>[]> => (await body(p, n)).split('\n').filter(Boolean).map((l) => JSON.parse(l));

const SLIDES: Slide[] = [
  { f: '02-01-x', o: { slide: 'x' }, fill: 100 },
  { f: '02-01-x-choice01-a', o: { slide: 'x', choice: 'A' }, fill: 100 },
  { f: '02-01-x-choice02-b', o: { slide: 'x', choice: 'B', text: 'Other words' }, fill: 140 },
  ...Array.from({ length: 30 }, (_, i): Slide => ({ f: `03-${String(i).padStart(2, '0')}-s${i}`, o: { slide: `s${i}`, text: `Slide ${i} has ${i + 1} mmHg` }, fill: 10 + i })),
];

test('AI Review: a record, a preview and the run\'s reports for every slide; flagged ones carry their full picture; duplicates and problems listed', async () => {
  const s = await run(SLIDES, { findings: ['iphone-max/01-a/02-01-x-choice02-b.jpg', 'mac/01-a/03-04-s4.jpg'], timing: 'file,deck,stop,beat,choice,status,code,note\nmac/01-a/09-q,ten-years,9,1,,failed,inconsistent,two values\n' });
  const out = await makePacks({ names: s.names(), read: (n) => s.read(n), tool, baseline: null, runId: s.id, partial: false });
  assert.equal(out.stats.pictures, 33); assert.equal(out.changes, null); assert.match(out.changesWhy, /no storage/);
  const rows = await lines(out.review);
  assert.equal(rows.length, 33);
  const c2 = rows.find((r) => r.id.endsWith('choice02-b'))!, c1 = rows.find((r) => r.id.endsWith('choice01-a'))!, own = rows.find((r) => r.id === 'mac/01-a/02-01-x')!;
  assert.equal(c2.preview, 'tiles/mac/01-a/02-01-x-choice02-b.webp'); assert.equal(c2.evidence, 'evidence/mac/01-a/02-01-x-choice02-b.jpg'); assert.ok(c2.flags.includes('finding'));
  assert.equal(rows.find((r) => r.id.endsWith('03-04-s4'))!.evidence, 'evidence/mac/01-a/03-04-s4.jpg');
  assert.equal(rows.filter((r) => r.evidence).length, 4, 'the two findings and the two duplicates');
  assert.deepEqual([own.duplicate, c1.duplicate], [1, 1], 'a button that drew the same picture with the same words as the slide\'s own');
  assert.equal(c2.duplicate, undefined, 'other words and another picture: no duplicate');
  assert.ok(out.review.names.includes('tiles/mac/01-a/02-01-x.webp') && out.review.names.includes('evidence/mac/01-a/02-01-x-choice02-b.jpg') && out.review.names.includes('REPORT.md') && out.review.names.includes('mac/timing.csv'));
  assert.deepEqual(await out.review.read('tiles/mac/01-a/02-01-x.webp'), Uint8Array.of(0x52, 0x49, 100));
  assert.equal((await out.review.read('evidence/mac/01-a/02-01-x-choice02-b.jpg'))!.length, 19, 'the evidence is the capture\'s own picture, untouched');
  const problems = JSON.parse(await body(out.review, 'problems.json')) as { code: string; file: string }[];
  assert.deepEqual(problems.map((p) => [p.file, p.code]), [['mac/01-a/09-q', 'inconsistent']]);
  const dups = JSON.parse(await body(out.review, 'duplicate-candidates.json')) as { ids: string[] }[];
  assert.equal(dups.length, 1); assert.equal(dups[0]!.ids.length, 2);
  assert.match(await body(out.review, 'START.md'), /33 pictures/);
  assert.ok(rows.every((r) => !('dataHash' in r) && !('set' in r)), 'internal hashes stay out of the records');
});

test('AI Changes: the first run is the baseline; the second carries the changed, new and flagged slides, a sample of the rest, and the before picture and words', async () => {
  const be = memoryBaseline();
  const first = await run(SLIDES), a = await makePacks({ names: first.names(), read: (n) => first.read(n), tool, baseline: be, runId: first.id, partial: false });
  assert.equal(a.changes, null); assert.match(a.changesWhy, /becomes|now the baseline|no earlier run/i);
  const sets = await be.listSets(); assert.equal(sets.length, 1); assert.equal(sets[0]!.rows, 33);
  // run two: one slide's words change, one slide's picture changes, one slide is new, one is gone, the rest are as they were
  const next = SLIDES.filter((x) => x.f !== '03-29-s29').map((x) => (x.f === '03-03-s3' ? { ...x, o: { ...x.o, text: 'Slide 3 has 99 mmHg now' } } : x.f === '03-07-s7' ? { ...x, fill: 220 } : x));
  next.push({ f: '04-00-new', o: { slide: 'new' }, fill: 33 });
  const second = await run(next);
  const b = await makePacks({ names: second.names(), read: (n) => second.read(n), tool, baseline: be, runId: second.id, partial: false, rand: () => 0.5 });
  assert.ok(b.changes, b.changesWhy);
  assert.deepEqual([b.stats.changed, b.stats.added, b.stats.removed], [2, 1, 1]);
  const doc = JSON.parse(await body(b.changes!, 'changes.json')) as { changed: { id: string; why: string[]; before?: { preview: string } }[]; added: string[]; removed: string[]; sampled: string[]; unchanged: number };
  assert.deepEqual(doc.changed.map((c) => [c.id.split('/')[2], c.why]), [['03-03-s3', ['text', 'data']], ['03-07-s7', ['picture']]]);
  assert.deepEqual(doc.added, ['mac/01-a/04-00-new']); assert.deepEqual(doc.removed, ['mac|ten-years|s29|b1']);
  assert.equal(doc.unchanged, 30); assert.equal(doc.sampled.length, 5, '2 % of 28 is under the least, 5');
  assert.ok(doc.sampled.every((id) => !id.includes('02-01-x')), 'the sample is of the unflagged: the flagged are in the pack already');
  assert.equal(await body(b.changes!, 'before/mac/01-a/03-03-s3.txt'), 'Slide 3 has 4 mmHg', 'the words from before');
  assert.deepEqual(await b.changes!.read(doc.changed[1]!.before!.preview), Uint8Array.of(0x52, 0x49, 17), 'the preview from before');
  const rows = await lines(b.changes!);
  const ids = rows.map((r) => r.id.split('/')[2] as string);
  assert.ok(['03-03-s3', '03-07-s7', '04-00-new'].every((x) => ids.includes(x)));
  // the first slide and its choice 1 are duplicates (flagged), so they are in the pack though they did not change; 3 changed/new + 2 flagged + 5 sampled, no repeat
  assert.ok(ids.includes('02-01-x') && ids.includes('02-01-x-choice01-a'));
  assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, 3 + 2 + 5);
  assert.ok(b.changes!.names.includes('REPORT.md') && b.changes!.names.includes('problems.json') && b.changes!.names.includes('START.md'));
  // the baseline is now the second run: the gone slide is dropped, the new one is in
  const base = (await readBaseline(be, sets[0]!.set))!;
  assert.equal(base.meta.run, second.id); assert.equal(base.rows.size, 33); assert.ok(base.rows.has('mac|ten-years|new|b1') && !base.rows.has('mac|ten-years|s29|b1'));
  // the same run offered again (a recovered run) is already the baseline
  const again = await makePacks({ names: second.names(), read: (n) => second.read(n), tool, baseline: be, runId: second.id, partial: false });
  assert.equal(again.changes, null); assert.match(again.changesWhy, /already the baseline/);
});

test('AI Changes: a partial run reports nothing gone and keeps what it did not take; a new look has no baseline to compare with', async () => {
  const be = memoryBaseline();
  const first = await run(SLIDES);
  await makePacks({ names: first.names(), read: (n) => first.read(n), tool, baseline: be, runId: first.id, partial: false });
  const some = await run(SLIDES.slice(3, 10).map((x) => ({ ...x, fill: x.fill + 100 })));
  const p = await makePacks({ names: some.names(), read: (n) => some.read(n), tool, baseline: be, runId: some.id, partial: true });
  assert.deepEqual([p.stats.changed, p.stats.removed], [7, 0]);
  assert.equal((await readBaseline(be, 'mac|440x956 at 2x|light'))!.rows.size, 33, 'the baseline keeps the 26 it was not asked about');
  const dark = await run(SLIDES.map((x) => ({ ...x, o: { ...x.o, look: 'dark' } })));
  const d = await makePacks({ names: dark.names(), read: (n) => dark.read(n), tool, baseline: be, runId: dark.id, partial: false });
  assert.equal(d.changes, null); assert.equal((await be.listSets()).length, 2, 'dark is a set of its own');
});

test('a run with no slide state (a promotion set) has no AI exports; the zips are named for the run', async () => {
  assert.equal(hasStates(['README.txt', 'mac/pictures/a.png', 'mac/cases/manifest.json']), true, 'a folder/folder/file json is a state (the packs skip one that is no picture)');
  assert.equal(hasStates(['README.txt', 'timing.csv', 'a/b.jpg']), false);
  assert.equal(aiReviewZipName('portal-pressure-capture-abc-mac-20261212-101010.zip'), 'portal-pressure-capture-abc-mac-20261212-101010-ai-review.zip');
  assert.equal(aiChangesZipName('x.zip'), 'x-ai-changes.zip');
  const s = await openSession(memoryBackend(), { startedAt: 'x', build: 'b', words: 'w', sizes: [], zipName: 'z.zip' });
  await s.add([{ name: 'mac/cases/manifest.json', data: enc.encode('{}') }]);
  const out = await makePacks({ names: s.names(), read: (n) => s.read(n), tool, baseline: memoryBaseline(), runId: s.id, partial: false });
  assert.equal(out.stats.pictures, 0); assert.match(out.changesWhy, /state file/i);
});

test('the capture writes the page\'s extras into its state file, and the delivery offers the buttons', () => {
  assert.match(src('src/ui/debug/audit/capture-fast.ts'), /ai: aiExtras\(document\)/);
  assert.match(src('src/ui/debug/audit/capture-all.ts'), /ai: aiExtras\(document\)/);
  assert.match(src('src/ui/debug/audit/capture-deliver.ts'), /ai\.offer\(session, zipName, at,/);
  assert.match(src('src/ui/debug/audit/capture-outer.ts'), /partial: stop \|\| !!sel\.pick/);
  assert.equal(bytesSig(Uint8Array.of(1, 2, 3)).startsWith('3-'), true);
});

// ---- the words as a person sees them (his reviewer, f49e1913: NCPH 14 exported "1010 mmHg", "2.32.3 mmHg") ----

const txt = (v: string): TNode => ({ nodeType: 3, nodeValue: v, childNodes: [] });
const el = (cls: string, ...kids: TNode[]): TNode => ({ nodeType: 1, nodeValue: null, childNodes: kids, classList: { contains: (c: string) => cls.split(' ').includes(c) }, hasAttribute: (n: string) => n === 'hidden' && cls.includes('is-hidden') });
/** A table cell as the card draws it: the number, then a screen-reader span that says it with its unit. */
const cell = (shown: string, said: string): TNode => el('', txt(shown), el('sr-only', txt(said)));

test('a card\'s words leave out the screen-reader spans, so a number is not printed twice; the reader\'s words are kept apart', () => {
  const card = el('dk-card', el('', txt('Portal pressure')), cell('10', '10 mmHg'), el('', txt('HVPG')), cell('2.3', '2.3 mmHg'), el('', txt('Liver stiffness')), cell('5.0', '5.0 kPa'));
  assert.equal(visibleWords(card), 'Portal pressure 10 HVPG 2.3 Liver stiffness 5.0');
  assert.equal(readerWords(card), '10 mmHg 2.3 mmHg 5.0 kPa');
  // (what the ticket's innerText made of the same card, and what the pattern read from it)
  assert.equal(valuesOf('Portal pressure 1010 mmHg HVPG 2.32.3 mmHg')[0]!.value, 1010, 'the bug: the words as the ticket read them');
  assert.deepEqual(valuesOf('Portal pressure 10 mmHg HVPG 2.3 mmHg Liver stiffness 5.0 kPa').map((v) => [v.value, v.unit]), [[10, 'mmHg'], [2.3, 'mmHg'], [5, 'kPa']]);
  assert.equal(visibleWords(el('', txt('a'), el('is-hidden', txt('closed panel')), txt('b'))), 'a b', 'a hidden element is not seen');
  assert.equal(visibleWords(el('', el('', txt('10')), el('', txt('mmHg')))), '10 mmHg', 'two cells are two words');
  assert.equal(readerWords(el('', txt('no reader words here'))), '');
  assert.equal(visibleWords(el('', txt('HVPG 18.0'), el('pz-hi pz-probe', txt('HVPG'), el('', txt('00.0')), txt('mmHg')))), 'HVPG 18.0', 'a width probe is not a reading (Varices 6, 13 Dec audit)');
  assert.equal(visibleWords(el('', txt('RA 14.5'), el('dk-roll-sizer', txt('00.0')))), 'RA 14.5', 'nor are the zeros that hold a rolling number');
});

test('a record reads the page\'s own words, keeps the ticket\'s apart when they differ, and carries the app\'s readings', () => {
  const f = state({ text: 'Portal pressure 1010 mmHg', ai: { words: 'Portal pressure 10 mmHg', reader: '10 mmHg', readings: { ppg: 10, hvpg: 2.3 } } });
  const r = recOf('mac/01-a/14-01-x.json', f)!;
  assert.equal(r.text, 'Portal pressure 10 mmHg'); assert.equal(r.rendered, 'Portal pressure 1010 mmHg'); assert.equal(r.reader, '10 mmHg');
  assert.deepEqual(r.values.map((v) => v.value), [10]); assert.deepEqual(r.readings, { ppg: 10, hvpg: 2.3 });
  const same = recOf('mac/01-a/14-01-x.json', state({ text: 'Plain 5 mmHg', ai: { words: 'Plain 5 mmHg' } }))!;
  assert.equal(same.rendered, undefined, 'no copy when the two agree');
  const older = recOf('mac/01-a/14-01-x.json', state({ text: 'From an older run 7 mmHg' }))!;
  assert.equal(older.text, 'From an older run 7 mmHg', 'a run without the page\'s words falls back to the ticket\'s');
  const other = recOf('mac/01-a/14-01-x.json', state({ text: 'x', ai: { words: 'x', readings: { ppg: 11, hvpg: 2.3 } } }))!;
  assert.notEqual(other.dataHash, recOf('mac/01-a/14-01-x.json', state({ text: 'x', ai: { words: 'x', readings: { ppg: 10, hvpg: 2.3 } } }))!.dataHash, 'a reading that moved is a data change');
});

test('the packs carry the run\'s section files, so REPORT.md\'s links open', async () => {
  const s = await run(SLIDES.slice(0, 3));
  await s.add([{ name: 'sections/01-deck-hvpg.md', data: enc.encode('# hvpg') }, { name: 'manifest.json', data: enc.encode('{}') }]);
  const out = await makePacks({ names: s.names(), read: (n) => s.read(n), tool, baseline: null, runId: s.id, partial: false });
  assert.ok(out.review.names.includes('sections/01-deck-hvpg.md') && out.review.names.includes('manifest.json'));
  assert.equal(await body(out.review, 'sections/01-deck-hvpg.md'), '# hvpg');
});

test('the page side, run on a stand-in card: the words, the reader words and a table cell come out without the doubled number', async () => {
  const { cardWordsNow, readerWordsNow, tablesNow, aiExtras } = await import('../src/ui/debug/audit/review-page.ts');
  type Fake = TNode & { getAttribute(n: string): string | null; querySelectorAll(q: string): Fake[]; querySelector(q: string): Fake | null; closest(q: string): Fake | null; textContent: string };
  const withApi = (n: TNode, attrs: Record<string, string> = {}, extra: Partial<Fake> = {}): Fake => Object.assign(n, { getAttribute: (k: string) => attrs[k] ?? null, querySelectorAll: () => [], querySelector: () => null, closest: () => null, textContent: '' }, extra) as Fake;
  const td = (shown: string, said: string): Fake => withApi(cell(shown, said), {}, { querySelectorAll: () => [], textContent: shown + said });
  const row = (...cells: Fake[]): Fake => withApi(el('', ...cells), {}, { querySelectorAll: (q: string) => (q.includes('th') ? cells : []) });
  const r1 = row(td('Portal pressure', ''), td('10', '10 mmHg')), r2 = row(td('HVPG', ''), td('2.3', '2.3 mmHg'));
  const table = withApi(el('', r1, r2), {}, { querySelectorAll: (q: string) => (q === 'tr' ? [r1, r2] : []), closest: () => withApi(el('dk-card'), { 'data-card': 'data' }) });
  const card = withApi(el('dk-card', txt('Where the pressure falls'), table), { 'data-card': 'data' });
  const doc = Object.assign(Object.create(null), { querySelectorAll: (q: string) => (q.startsWith('.dk-card[data-card]') ? [card] : q === '.dk-card table' ? [table] : []), querySelector: () => null }) as Document;
  assert.equal(cardWordsNow(doc), '[data] Where the pressure falls Portal pressure 10 HVPG 2.3');
  assert.equal(readerWordsNow(doc), '[data] 10 mmHg 2.3 mmHg');
  const t = tablesNow(doc);
  assert.deepEqual(t[0]!.rows.map((r) => r.join(' ')), ['Portal pressure 10', 'HVPG 2.3'], 'a cell is what is seen: 10, not 1010');
  assert.equal(aiExtras(doc).words, '[data] Where the pressure falls Portal pressure 10 HVPG 2.3');
});

test('a chart label drawn twice in a row is one word (an outline under its fill), a different one next to it is not', () => {
  const svgText = (w: string): TNode => Object.assign(el('', txt(w)), { nodeName: 'text' });
  const chart = el('', svgText('FHVP 6.9'), svgText('FHVP 6.9'), svgText('WHVP 18.1'), svgText('WHVP 18.1'), svgText('FHVP 6.9'));
  assert.equal(visibleWords(chart), 'FHVP 6.9 WHVP 18.1 FHVP 6.9');
});

// ---- a run on the device itself (?audit=here) has no size folder: 12 Dec headless run on 9ccf7294, 1501 pictures, no AI button ----

test('a run with no size folder (the device\'s own) has its AI exports: its states are found, its timing.csv is read, its report files go along', async () => {
  const s = await openSession(memoryBackend(), { startedAt: 'x', build: 'b', words: 'w', sizes: [], zipName: 'z.zip' });
  await s.add([
    { name: '01-hvpg/02-01-x.json', data: j(state({ slide: 'x' })) }, { name: '01-hvpg/02-01-x.jpg', data: jpeg(880, 1472, 9) },
    { name: '01-hvpg/02-01-x-choice01-a.json', data: j(state({ slide: 'x', choice: 'A' })) }, { name: '01-hvpg/02-01-x-choice01-a.jpg', data: jpeg(880, 1472, 9) },
    { name: 'timing.csv', data: enc.encode('file,deck,stop,beat,choice,status,code,note\n01-hvpg/05-01-q,hvpg,5,1,,skipped,moving,a moving figure\n') },
    { name: 'REPORT.md', data: enc.encode('# r') }, { name: 'sections/01-deck-hvpg.md', data: enc.encode('# s') }, { name: 'cases-manifest.json', data: enc.encode('{}') },
  ]);
  assert.equal(hasStates(s.names()), true, 'the button is offered');
  const out = await makePacks({ names: s.names(), read: (n) => s.read(n), tool, baseline: memoryBaseline(), runId: s.id, partial: true });
  assert.equal(out.stats.pictures, 2);
  const rows = await lines(out.review);
  assert.deepEqual(rows.map((r) => [r.size, r.id]), [['device', '01-hvpg/02-01-x-choice01-a'], ['device', '01-hvpg/02-01-x']], 'the id is the file\'s own path');
  assert.equal(rows[1]!.preview, 'tiles/01-hvpg/02-01-x.webp');
  assert.ok(rows.every((r) => r.key.startsWith('device|')));
  assert.deepEqual((JSON.parse(await body(out.review, 'problems.json')) as { size: string; code: string }[]).map((p) => [p.size, p.code]), [['device', 'moving']]);
  assert.ok(out.review.names.includes('timing.csv') && out.review.names.includes('REPORT.md') && out.review.names.includes('sections/01-deck-hvpg.md'));
  assert.equal(out.stats.duplicateGroups, 1, 'the button drew the slide\'s own picture: a duplicate');
  assert.equal(hasStates(['REPORT.md', 'findings.json', 'cases-manifest.json']), false, 'a top-level json is no picture\'s state');
});
