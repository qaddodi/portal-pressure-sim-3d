// Every declared face is read in the background after the cover lifts, the maths face first (16 Dec 2026: the first slide to draw an equation, or an accented or Greek letter, fetched its face mid-talk and a slow
// link held the cards for 8 s). The faces are the page's own @font-face rules, so a face added to public/fonts/fonts.css is read ahead with no list to keep.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fontsAhead, pendingFaces, type FaceLike, type FaceSet } from '../src/boot/fonts-ahead.ts';
import { startWarm } from '../src/boot/warm.ts';

const face = (family: string, status = 'unloaded', log: string[] = []): FaceLike => ({ family, status, load: async () => { log.push(family); } });
const setOf = (faces: FaceLike[]): FaceSet => ({ forEach: (fn) => faces.forEach(fn) });

test('the maths face is asked for first, then the rest in the sheet\'s order; a face already loaded or loading is left alone', async () => {
  const log: string[] = [];
  const faces = [face('Inter', 'unloaded', log), face('Fraunces', 'unloaded', log), face('"STIX Two Math"', 'unloaded', log), face('JetBrains Mono', 'loading', log), face('Inter', 'loaded', log)];
  assert.deepEqual(pendingFaces(setOf(faces)).map((f) => f.family), ['"STIX Two Math"', 'Inter', 'Fraunces']);
  assert.deepEqual(await fontsAhead(setOf(faces), () => false), ['STIX Two Math', 'Inter', 'Fraunces']);
  assert.deepEqual(log, ['"STIX Two Math"', 'Inter', 'Fraunces'], 'each is loaded once, one after the other');
});

test('the maths face\'s whole file is never read ahead: only a character outside its 47 kB part asks for it', () => {
  const part: FaceLike = { ...face('"STIX Two Math"'), unicodeRange: 'U+20-7E, U+A0-FF' }, whole: FaceLike = { ...face('STIX Two Math'), unicodeRange: 'U+0-1F, U+7F-9F' };
  assert.deepEqual(pendingFaces(setOf([whole, part])), [part]);
});

test('Save-Data stops it between faces, and a face that fails does not stop the next', async () => {
  const log: string[] = []; let saving = false;
  const a = face('A', 'unloaded', log), b: FaceLike = { family: 'B', status: 'unloaded', load: async () => { throw new Error('offline'); } }, c = face('C', 'unloaded', log);
  a.load = async () => { log.push('A'); saving = false; };
  assert.deepEqual(await fontsAhead(setOf([a, b, c]), () => saving), ['A', 'B', 'C']);
  const d = face('D', 'unloaded', log), e = face('E', 'unloaded', log);
  d.load = async () => { log.push('D'); saving = true; };
  assert.deepEqual(await fontsAhead(setOf([d, e]), () => saving), ['D'], 'turned on in the middle: no more');
  assert.deepEqual(await fontsAhead(setOf([face('F')]), () => true), [], 'on from the start: nothing is read');
  assert.deepEqual(await fontsAhead(undefined), []);
});

test('a face a slide asked for while an earlier one was loading is not asked for again', async () => {
  const log: string[] = [], a = face('A', 'unloaded', log), b = face('B', 'unloaded', log);
  a.load = async () => { log.push('A'); b.status = 'loading'; };
  assert.deepEqual(await fontsAhead(setOf([a, b]), () => false), ['A']);
});

test('the page starts the loader beside the ladder, but only once the cover has lifted', async () => {
  const log: string[] = []; let lift!: () => void;
  const cover = new Promise<void>((ok) => { lift = ok; });
  const parts = startWarm({ ladder: async () => { log.push('ladder'); }, fonts: async () => { log.push('fonts'); }, cover: () => cover });
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(log, ['ladder'], 'the faces wait for the cover (the first picture has the line)');
  lift(); await Promise.all(parts);
  assert.deepEqual(log, ['ladder', 'fonts']);
});
