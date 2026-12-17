// ?audit's Notes pages: the pasted command is read as `npm run notes-pages` reads it, and the same seed draws the same talks and pages in the page and in the terminal
// (src/ui/debug/audit/notes-command.ts against scripts/notes-pages.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readCommand, words, planOf, pagesOf, rng, sample, chooseTalks, choosePages, chooseDevices, spreadRandomPages, EXAMPLE } from '../src/ui/debug/audit/notes-command.ts';
import * as cli from '../scripts/notes-pages.mjs';

const ALL = ['hvpg', 'ascites', 'tips-complete', 'kidney', 'varices', 'doppler', 'sites', 'ten-years', 'circulation', 'outflow'];

test('a line pasted from the terminal reads, with or without the npm words, quotes and line breaks', () => {
  const a = readCommand('npm run notes-pages -- --talks tips-complete,ascites --pages first,last --device both');
  assert.ok(a.ok && a.cmd.talks === 'tips-complete,ascites' && a.cmd.pages === 'first,last' && a.cmd.devices === 'both');
  const b = readCommand('--talks "random:3"   --pages \'1,3-5\' --device=letter --seed 4471');
  assert.ok(b.ok && b.cmd.talks === 'random:3' && b.cmd.pages === '1,3-5' && b.cmd.devices === 'letter' && b.cmd.seed === '4471');
  const c = readCommand('npm run notes-pages -- \\\n  --talks hvpg \\\n  --random-pages 6 --fresh');
  assert.ok(c.ok && c.cmd.talks === 'hvpg' && c.cmd.randomPages === 6 && c.cmd.fresh && c.cmd.pages === 'all' && c.cmd.devices === 'letter');
  assert.deepEqual(words('a "b c" \'d e\' f\\\ng'), ['a', 'b c', 'd e', 'f', 'g']);
});

test('talk ids written after --talks without quotes are joined, as the terminal does', () => {
  const r = readCommand('node scripts/notes-pages.mjs --talks hvpg ascites kidney --device letter');
  assert.ok(r.ok && r.cmd.talks === 'hvpg ascites kidney');
});

test('a phone keyboard\'s dashes and curly quotes are put right', () => {
  const r = readCommand('npm run notes-pages — —talks “hvpg” —pages first');
  assert.ok(r.ok, JSON.stringify(r));
  if (r.ok) assert.deepEqual([r.cmd.talks, r.cmd.pages], ['hvpg', 'first']);
});

test('what cannot be read is said in words, with an example', () => {
  for (const [line, want] of [
    ['', /No flags/], ['npm run notes-pages', /No flags/], ['--pages first', /--talks is needed/], ['--talks', /needs a value/],
    ['--talks hvpg --colour red', /Unknown option --colour/], ['--talks hvpg --random-pages many', /needs a number/], ['stray --talks hvpg', /--talks hvpg|ok/],
  ] as const) {
    const r = readCommand(line);
    if (want.source === '--talks hvpg|ok') { assert.ok(r.ok); continue; }
    assert.ok(!r.ok && want.test(r.error), `${line}: ${JSON.stringify(r)}`);
  }
  const r = readCommand('--pages first');
  assert.ok(!r.ok && r.error.includes(EXAMPLE));
});

test('flags the terminal has and a page does not are said, never an error; --list asks for no run', () => {
  const r = readCommand('--talks hvpg --out ./x --port 5000 --figure-s 300');
  assert.ok(r.ok && r.cmd.notes.length === 3);
  const l = readCommand('npm run notes-pages -- --list');
  assert.ok(l.ok && l.cmd.list && l.cmd.talks === '');
});

test('the same seed draws the same talks, pages and devices here as in the terminal', () => {
  for (const seed of [1, 7, 4471, 123456789]) {
    const a = rng(seed), b = cli.rng(seed);
    for (let i = 0; i < 20; i++) assert.equal(a(), b());
    assert.deepEqual(sample(ALL, 4, rng(seed)), cli.sample(ALL, 4, cli.rng(seed)));
    assert.deepEqual(chooseTalks('random:3 hvpg', ALL, rng(seed)), cli.chooseTalks('random:3 hvpg', ALL, cli.rng(seed)));
    assert.deepEqual(choosePages('first,middle,last,2-4,random:2', 17, rng(seed)), cli.choosePages('first,middle,last,2-4,random:2', 17, cli.rng(seed)));
    assert.deepEqual(spreadRandomPages(9, ALL.slice(0, 4), rng(seed)), cli.spreadRandomPages(9, ALL.slice(0, 4), cli.rng(seed)));
  }
  assert.deepEqual(chooseDevices('both'), cli.chooseDevices('both'));
  assert.deepEqual(chooseDevices('letter,both'), cli.chooseDevices('letter,both'));
  assert.deepEqual(chooseDevices('both'), ['letter'], 'one sheet: both is read as Letter');
  assert.throws(() => chooseDevices('iphone'), /--device is letter/, 'the iPhone\'s sheet is gone');
  assert.throws(() => chooseDevices('tablet'), /--device is letter/);
  assert.throws(() => chooseTalks('nope', ALL, rng(1)), /no talk "nope"/);
  assert.throws(() => choosePages('sometimes', 5, rng(1)), /is not all, first, last/);
});

test('a plan draws the talks first, then the pages talk by talk, in the terminal\'s order', () => {
  const r = readCommand('--talks random:3 --pages random:2 --device both --seed 99');
  assert.ok(r.ok);
  if (!r.ok) return;
  const plan = planOf(r.cmd, ALL, '5', 'line');
  const rand = cli.rng(99), talks = cli.chooseTalks('random:3', ALL, rand);
  assert.deepEqual(plan.talks, talks);
  assert.deepEqual(plan.devices, ['letter']);
  const mine = plan.talks.flatMap((id) => plan.devices.map(() => pagesOf(plan, id, 12)));
  const theirs = talks.flatMap(() => ['letter'].map(() => cli.choosePages('random:2', 12, rand)));
  assert.deepEqual(mine, theirs);
  const spread = readCommand('--talks hvpg,ascites --random-pages 5 --seed 3');
  assert.ok(spread.ok);
  if (spread.ok) {
    const p = planOf(spread.cmd, ALL, '1', 'x');
    assert.equal(Object.values(p.perTalk!).reduce((a, b) => a + b, 0), 5);
    assert.equal(pagesOf(p, 'hvpg', 9).length, p.perTalk!.hvpg);
  }
});

test('a line with no seed gets the one the page gives it, printed in the plan', () => {
  const r = readCommand('--talks hvpg');
  assert.ok(r.ok);
  if (r.ok) assert.equal(planOf(r.cmd, ALL, '42', 'npm run notes-pages -- --talks   hvpg').seed, '42');
});

test('--pdf asks for each talk as one PDF, in the line and in the plan; a line without it asks for page pictures', () => {
  const a = readCommand('--talks all --pdf');
  assert.ok(a.ok && a.cmd.pdf && a.cmd.talks === 'all');
  const plan = planOf(a.cmd, ALL, '1', '--talks all --pdf');
  assert.equal(plan.pdf, true);
  assert.deepEqual(plan.talks, ALL, 'every talk');
  const b = readCommand('--talks hvpg');
  assert.ok(b.ok && !b.cmd.pdf && !planOf(b.cmd, ALL, '1', '--talks hvpg').pdf);
});

test('--with-pdf asks for the PDFs and the page pictures; --pdf alone is the PDFs only; neither is the pictures only', () => {
  const both = readCommand('--talks hvpg --with-pdf');
  assert.ok(both.ok && both.cmd.pdf && both.cmd.pictures);
  const p = planOf(both.cmd, ALL, '1', '--talks hvpg --with-pdf');
  assert.deepEqual([p.pdf, p.pictures], [true, true]);
  const only = readCommand('--talks hvpg --pdf');
  assert.ok(only.ok && only.cmd.pdf && !only.cmd.pictures);
  const none = readCommand('--talks hvpg');
  assert.ok(none.ok && !none.cmd.pdf && none.cmd.pictures);
});

test('the terminal command takes --pdf and --with-pdf too (it always makes both), so a line from the form pastes there', () => {
  const o: Record<string, unknown> = cli.parseArgs(['--talks', 'hvpg', '--pages', 'first', '--device', 'letter', '--with-pdf']);
  assert.equal(o['with-pdf'], true);
  assert.equal(o.talks, 'hvpg');
});
