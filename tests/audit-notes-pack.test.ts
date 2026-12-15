// ?audit's Notes pages, the zip's words (src/ui/debug/audit/notes-pack.ts): the README a reviewer reads first, the manifest that lists every page, and the file names.
import test from 'node:test';
import assert from 'node:assert/strict';
import { manifestJson, notesZipName, pageStem, pagesMd, readmeFirst, SCHEMA, type NotesRun } from '../src/ui/debug/audit/notes-pack.ts';

const page = (n: number, over: Partial<NotesRun['talks'][0]['devices']['letter']> = {}) => ({
  page: n, of: 7, file: `pages/hvpg-letter-0${n}.jpg`, text: `text/hvpg-letter-0${n}.txt`, figures: n, charts: 0, figureNos: Array.from({ length: n }, (_, i) => `Fig. ${i + 1}`), picture: 'ok', ink: 0.2, ...over,
});
const RUN: NotesRun = {
  build: 'abc1234', at: '2026-12-14T08:00:00.000Z', userAgent: 'Test/1', command: 'npm run notes-pages -- --talks hvpg,ascites --pages first,last', seed: '99', devices: ['letter', 'iphone'], asked: ['hvpg', 'ascites', 'kidney'], stopWhy: 'the Stop button was pressed',
  talks: [{
    id: 'hvpg', title: 'HVPG', figures: { asked: 12, drawn: 12, how: 'drawn now' },
    devices: {
      letter: { sheets: 7, sheet: 'Letter 215.9 x 279.4 mm', html: 'html/hvpg-letter.html', pages: [page(1), { ...page(7), file: null, picture: 'the browser would not give the sheet\'s pixels back' }] },
      iphone: { sheets: 11, sheet: 'iPhone print dialog sheet, 186 x 212 mm', html: 'html/hvpg-iphone.html', pages: [{ ...page(1), file: 'pages/hvpg-iphone-01.jpg', ink: 0.0001 }] },
    },
  }],
  failed: { ascites: '3 of 9 figures were not drawn (a, b, c)' }, stopped: false, notes: ['--out is not used here: the zip is the answer'],
  contact: { letter: ['contact-letter.jpg'], iphone: ['contact-iphone.jpg'] }, seconds: 91.4,
};

test('the manifest lists every page with its figure count, and counts the ones without a picture', () => {
  const m = JSON.parse(manifestJson(RUN));
  assert.equal(m.schema, SCHEMA);
  assert.deepEqual(m.counts, { talks: 1, failedTalks: 1, pdfs: 0, pages: 3, pictures: 2, withoutPicture: 1 });
  assert.equal(m.talks[0].devices.letter.pages[0].figures, 1);
  assert.deepEqual(m.talks[0].devices.letter.pages[0].figureNos, ['Fig. 1']);
  assert.equal(m.talks[0].devices.iphone.sheet, 'iPhone print dialog sheet, 186 x 212 mm');
  assert.equal(m.taken.command, RUN.command);
  assert.deepEqual(m.failed, RUN.failed);
});

test('the README says what it is, how to read the zip, what it is not, and what failed', () => {
  const r = readmeFirst(RUN);
  assert.match(r, /^# Printed lecture notes: pages to review/);
  for (const w of ['contact-<device>.jpg', 'manifest.json', 'text/<talk>-<device>-NN.txt', 'html/<talk>-<device>.html', 'no PDF is in this zip', 'never printed with a stand-in']) assert.ok(r.includes(w), w);
  assert.match(r, /## Talks that gave no pages\n\n- ascites: 3 of 9 figures/);
  assert.match(r, /## Pages without a picture\n\n- hvpg letter page 7: the browser would not give/);
  assert.match(r, /## Pictures that look blank\n\n1 picture\(s\)/);
  assert.match(r, /\*\*iphone\*\*: an iPhone print/);
  assert.ok(!/stopped early/.test(r) && /stopped early/.test(readmeFirst({ ...RUN, stopped: true })));
});

test('pages.md lists a line a page, per device, and the failures', () => {
  const t = pagesMd(RUN);
  assert.match(t, /## letter\n\n- contact sheet: contact-letter.jpg\n- hvpg page 1 of 7: 1 figure · pages\/hvpg-letter-01.jpg\n- hvpg page 7 of 7: 7 figures · no picture \(the browser/);
  assert.match(t, /FAILED ascites: 3 of 9/);
});

test('names: the zip carries the build and the time, a page the talk, the device and a two-digit number', () => {
  assert.equal(notesZipName('abc 1234!', new Date(2026, 11, 14, 3, 4, 5)), 'portal-pressure-notes-pages-abc-1234--20261214-030405.zip');
  assert.equal(pageStem('hvpg', 'iphone', 3), 'hvpg-iphone-03');
  assert.equal(pageStem('hvpg', 'letter', 12), 'hvpg-letter-12');
});

test('a talk the run never reached is named, with why the run ended, in the README and the manifest', () => {
  assert.deepEqual(JSON.parse(manifestJson(RUN)).taken.notReached, ['kidney']);
  const r = readmeFirst({ ...RUN, stopped: true });
  assert.match(r, /Asked for 3 talks \(hvpg, ascites, kidney\): 1 made, 1 failed \(below\), 1 NOT REACHED \(kidney\): the run ended early because the Stop button was pressed/);
});

test('a run of PDFs lists each talk\'s PDF in the manifest, pages.md and the README, and says what a PDF is', () => {
  const run: NotesRun = { ...RUN, devices: [], contact: {}, failed: {}, talks: [{ id: 'sites', title: 'Sites', figures: { asked: 3, drawn: 3, how: 'drawn now' }, pdf: { file: 'pdf/sites.pdf', bytes: 3_072_000 }, devices: {} }] };
  const m = JSON.parse(manifestJson(run));
  assert.equal(m.counts.pdfs, 1);
  assert.deepEqual(m.talks[0].pdf, { file: 'pdf/sites.pdf', bytes: 3_072_000 });
  assert.match(pagesMd(run), /## PDFs\n\n- sites: pdf\/sites\.pdf \(3000 KB\)/);
  const r = readmeFirst(run);
  assert.match(r, /1 PDF from 1 talk/);
  assert.match(r, /`pdf\/<talk>\.pdf`: each talk's notes as one PDF/);
  assert.equal(notesZipName('abc', new Date(2026, 11, 14, 8, 0, 0), true), 'portal-pressure-notes-pdfs-abc-20261214-080000.zip');
});

test('a PDF run says, for each talk, how many of its letters were drawn and how many had no glyph, so a missing letter is a number in the zip', () => {
  const run: NotesRun = { ...RUN, devices: [], contact: {}, failed: {}, talks: [{ id: 'sites', title: 'Sites', figures: { asked: 3, drawn: 3, how: 'drawn now' },
    pdf: { file: 'pdf/sites.pdf', bytes: 3_072_000, pages: 11, letters: 9000, drawn: 9000, lost: 0 }, devices: {} }] };
  assert.match(pagesMd(run), /- sites: pdf\/sites\.pdf \(3000 KB, 11 pages, 9000 of 9000 letters drawn, 0 without a glyph\)/);
});
