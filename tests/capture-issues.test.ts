// Brief export: the report, the contact sheets and the pictures a finding names (capture-issues.ts), one of the two ways to save a capture beside Full export (capture-deliver.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findingPlaces, flaggedPictures, briefZipName, briefNames, sheetNames, sheetsZipName } from '../src/ui/debug/audit/capture-issues.ts';
import { memoryBackend, openSession } from '../src/ui/debug/audit/capture-store.ts';
import { installFakeDom, type FakeEl } from './fr-fake-dom.ts';

const root = installFakeDom();
Object.assign(document, { getElementById: () => null, head: root, body: root, defaultView: {} });
const { deliverUi, reportNames } = await import('../src/ui/debug/audit/capture-deliver.ts');

const findings = JSON.stringify({ schema: 1, findings: [
  { rule: 'picture:cards-fit-their-boxes', where: '31-variceal-bleed/18-01-where-next.jpg', id: 'F-1' },
  { rule: 'x', where: '29-treatment/18-01-effect.jpg', id: 'F-2' },
  { rule: 'y', where: 'deck:variceal-bleed', id: 'F-3' },
  { rule: 'z', id: 'F-4' },
] });

test('a finding names its picture by where; a finding that names no picture names none', () => {
  assert.deepEqual(findingPlaces(findings), ['31-variceal-bleed/18-01-where-next.jpg', '29-treatment/18-01-effect.jpg']);
  assert.deepEqual(findingPlaces('not json'), []);
  assert.deepEqual(findingPlaces('{}'), []);
});

test('the flagged pictures are found in every size folder, and no other picture comes with them', () => {
  const names = [
    'iphone/31-variceal-bleed/18-01-where-next.jpg', 'mac/31-variceal-bleed/18-01-where-next.jpg', 'iphone/31-variceal-bleed/17-01-other.jpg',
    'iphone/29-treatment/18-01-effect.jpg', 'iphone/29-treatment/18-01-effect.json', 'iphone/01-hvpg-contact-sheet.png', 'README.txt',
  ];
  assert.deepEqual(flaggedPictures(names, findingPlaces(findings)), ['iphone/31-variceal-bleed/18-01-where-next.jpg', 'mac/31-variceal-bleed/18-01-where-next.jpg', 'iphone/29-treatment/18-01-effect.jpg']);
  // (a run on one size has no size folder)
  assert.deepEqual(flaggedPictures(['31-variceal-bleed/18-01-where-next.jpg', '31-variceal-bleed/19-01-n.jpg'], findingPlaces(findings)), ['31-variceal-bleed/18-01-where-next.jpg']);
  assert.deepEqual(flaggedPictures(names, []), []);
});

test('the brief export is the report plus the flagged pictures, a small zip, named -brief', async () => {
  const be = memoryBackend(), enc = new TextEncoder();
  const s = await openSession(be, { startedAt: new Date().toISOString(), build: 'b', words: 'w', sizes: [], zipName: 'x.zip' });
  const big = new Uint8Array(200_000);
  await s.add([
    { name: 'findings.json', data: enc.encode(findings) }, { name: 'README.txt', data: enc.encode('r') },
    { name: '31-variceal-bleed/18-01-where-next.jpg', data: big }, { name: '31-variceal-bleed/17-01-other.jpg', data: big }, { name: '31-variceal-bleed/18-01-where-next.json', data: enc.encode('{}') },
  ]);
  const flagged = flaggedPictures(s.names(), findingPlaces(new TextDecoder().decode((await s.read('findings.json'))!)));
  const issues = await s.zip(new Date(), () => {}, [...reportNames(s.names()), ...flagged]), full = await s.zip(new Date(), () => {});
  assert.ok(issues.size < full.size, 'smaller than the full zip');
  assert.ok(issues.size > 150_000, 'holds the flagged picture');
  assert.equal(briefZipName('portal-pressure-all-decks-b-2026.zip'), 'portal-pressure-all-decks-b-2026-brief.zip');
});

test('mounted: Brief export and Full export are buttons that save, not a choice; the full zip is made only when its button is pressed', async () => {
  const be = memoryBackend(), enc = new TextEncoder();
  const s = await openSession(be, { startedAt: new Date().toISOString(), build: 'b', words: 'w', sizes: [], zipName: 'x.zip' });
  await s.add([
    { name: 'findings.json', data: enc.encode(findings) }, { name: 'README.txt', data: enc.encode('r') },
    { name: '31-variceal-bleed/18-01-where-next.jpg', data: new Uint8Array(1000) }, { name: '31-variceal-bleed/17-01-other.jpg', data: new Uint8Array(1000) }, { name: '31-variceal-bleed-contact-sheet.png', data: new Uint8Array(1000) },
  ]);
  const d = deliverUi(document);
  d.offer(s, 'portal-pressure-x.zip', new Date());
  await new Promise<void>((ok) => setTimeout(ok, 50));
  const all = (e: FakeEl): FakeEl[] => [e, ...e.children.flatMap(all)];
  const act = (b: FakeEl) => (b as unknown as { onclick: (() => void) | null }).onclick;
  const hidden = (b: FakeEl): boolean => !!(b as unknown as { hidden: boolean }).hidden;
  // (the AI Review and AI Changes buttons are in the tree but hidden: this run has no slide state files)
  const btns = all(d.el as unknown as FakeEl).filter((e) => e.tagName === 'button' && !hidden(e));
  assert.equal(btns.length, 3, 'three buttons, no mode toggle');
  assert.ok(btns.every((b) => b.className === 'au-primary' && !(b.className.includes('cap-seg'))), 'both are the page\'s own buttons');
  const sheets = btns.find((b) => /^Contact sheets/.test(b.textContent)), brief = btns.find((b) => /^Brief export/.test(b.textContent))!, full = btns.find((b) => /^Full export/.test(b.textContent))!;
  assert.match(brief.textContent, /^Brief export \(.*, with 1 picture of problem slides\)/);
  assert.ok(!hidden(brief) && typeof act(brief) === 'function', 'pressing Brief export saves its zip');
  assert.ok(sheets && !hidden(sheets) && typeof act(sheets) === 'function', 'pressing Contact sheets saves them');
  assert.ok(!hidden(full) && typeof act(full) === 'function', 'pressing Full export does something');
  assert.ok(!btns.some((b) => /^(Making|Save full)/.test(b.textContent)), 'the full zip is not made until its button is pressed');
  act(full)!();
  await new Promise<void>((ok) => setTimeout(ok, 50));
  assert.match(full.textContent, /^Save full export/, 'made: the next tap saves it');
});

test('the brief export is every file that is not a picture; the contact sheets are their own export, and no picture is in both', () => {
  const names = ['README.txt', 'findings.json', 'iphone/01-hvpg/02-01-x.json', 'iphone/01-hvpg/02-01-x.jpg', 'iphone/01-hvpg-contact-sheet.png', 'mac/02-lobule-contact-sheet.png', 'mac/log.txt'];
  assert.deepEqual(briefNames(names), ['README.txt', 'findings.json', 'iphone/01-hvpg/02-01-x.json', 'mac/log.txt']);
  assert.deepEqual(sheetNames(names), ['iphone/01-hvpg-contact-sheet.png', 'mac/02-lobule-contact-sheet.png']);
  assert.equal(sheetsZipName('portal-pressure-all-decks-b-2026.zip'), 'portal-pressure-all-decks-b-2026-contact-sheets.zip');
});
