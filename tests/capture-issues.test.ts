// Issues only: the report and the pictures a finding names (capture-issues.ts), the third way to save a capture beside Report only and Full (capture-deliver.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findingPlaces, flaggedPictures, issuesZipName, briefNames } from '../src/ui/debug/audit/capture-issues.ts';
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

test('issues-only is the report plus the flagged pictures, a small zip, named -issues', async () => {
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
  assert.equal(issuesZipName('portal-pressure-all-decks-b-2026.zip'), 'portal-pressure-all-decks-b-2026-issues.zip');
});

test('mounted: the delivery opens on Issues only with its small zip, and the full zip is not made until Full is chosen', async () => {
  const be = memoryBackend(), enc = new TextEncoder();
  const s = await openSession(be, { startedAt: new Date().toISOString(), build: 'b', words: 'w', sizes: [], zipName: 'x.zip' });
  await s.add([
    { name: 'findings.json', data: enc.encode(findings) }, { name: 'README.txt', data: enc.encode('r') },
    { name: '31-variceal-bleed/18-01-where-next.jpg', data: new Uint8Array(1000) }, { name: '31-variceal-bleed/17-01-other.jpg', data: new Uint8Array(1000) },
  ]);
  const d = deliverUi(document);
  d.offer(s, 'portal-pressure-x.zip', new Date());
  await new Promise<void>((ok) => setTimeout(ok, 50));
  const all = (e: FakeEl): FakeEl[] => [e, ...e.children.flatMap(all)];
  const btns = all(d.el as unknown as FakeEl).filter((e) => e.tagName === 'button');
  const by = (t: RegExp): FakeEl => btns.find((b) => t.test(b.textContent))!;
  const press = (b: FakeEl): void => { (b as unknown as { onclick: () => void }).onclick(); };
  const shown = (b: FakeEl): boolean => !(b as unknown as { hidden: boolean }).hidden;
  assert.equal(by(/^Issues only$/).getAttribute('aria-pressed'), 'true');
  assert.equal(by(/^Brief report$/).getAttribute('aria-pressed'), 'false');
  assert.match(by(/^Save issues only/).textContent, /Save issues only \(.*, brief report and 1 picture\)/);
  assert.ok(shown(by(/^Save issues only/)), 'the issues zip is on offer');
  assert.ok(!shown(by(/^Save brief report/)), 'the report zip waits for its choice');
  // (Report only shows the report zip, Full starts the full zip)
  press(by(/^Brief report$/)); assert.ok(shown(by(/^Save brief report/))); assert.ok(!shown(by(/^Save issues only/)));
  assert.equal(by(/^Brief report$/).getAttribute('aria-pressed'), 'true');
  const fullBtn = btns.find((b) => b.className === 'au-primary' && /Save zip|Making zip|Making/.test(b.textContent) && !/only/.test(b.textContent));
  assert.equal(fullBtn, undefined, 'the full zip is not made yet');
  press(by(/^Full$/));
  await new Promise<void>((ok) => setTimeout(ok, 50));
  assert.ok(btns.some((b) => /^Save zip/.test(b.textContent)), 'the full zip is made once Full is chosen');
});

test('the brief report is every file that is not a picture plus each talk\'s contact sheet, and no other picture', () => {
  const names = ['README.txt', 'findings.json', 'iphone/01-hvpg/02-01-x.json', 'iphone/01-hvpg/02-01-x.jpg', 'iphone/01-hvpg-contact-sheet.png', 'mac/02-lobule-contact-sheet.png', 'mac/log.txt'];
  assert.deepEqual(briefNames(names), ['README.txt', 'findings.json', 'iphone/01-hvpg/02-01-x.json', 'iphone/01-hvpg-contact-sheet.png', 'mac/02-lobule-contact-sheet.png', 'mac/log.txt']);
});
