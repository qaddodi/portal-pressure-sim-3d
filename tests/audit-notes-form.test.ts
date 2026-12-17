// ?audit's Notes pages form (src/ui/debug/audit/notes-form.ts): every choice makes a line the command reader accepts and plans, so the form cannot ask for what the terminal command does not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { formLine, formWords, START, type FormState } from '../src/ui/debug/audit/notes-form.ts';
import { readCommand, planOf } from '../src/ui/debug/audit/notes-command.ts';

const CORE = ['circulation', 'sites', 'hvpg'], ALL = [...CORE, 'ascites', 'kidney', 'doppler'];
const line = (s: FormState): string => { const m = formLine(s, CORE); assert.ok(m.ok, JSON.stringify(m)); return m.ok ? m.line : ''; };

test('the form starts as the core talks, first, middle and last page, with the PDFs', () => {
  assert.equal(line(START), '--talks circulation,sites,hvpg --pages first,middle,last --device letter --with-pdf');
});

test('every talk choice, page choice and save choice makes a line that reads and plans', () => {
  const talks: FormState['talks'][] = [{ kind: 'core' }, { kind: 'all' }, { kind: 'random', n: 4 }, { kind: 'pick', ids: ['kidney', 'hvpg'] }];
  const pages: FormState['pages'][] = [{ kind: 'all' }, { kind: 'edges' }, { kind: 'random', n: 2 }, { kind: 'these', text: '1, 3, 5-7' }];
  for (const t of talks) for (const p of pages) for (const save of ['both', 'pages', 'pdfs'] as const) {
    const l = line({ talks: t, pages: p, save });
    const r = readCommand(l);
    assert.ok(r.ok, `${l}: ${JSON.stringify(r)}`);
    if (!r.ok) continue;
    const plan = planOf(r.cmd, ALL, '7', l);
    assert.equal(plan.pdf, save !== 'pages', l);
    assert.equal(plan.pictures, save !== 'pdfs', l);
    assert.ok(plan.talks.length >= 1, l);
    if (t.kind === 'random') assert.equal(plan.talks.length, 4);
    if (t.kind === 'pick') assert.deepEqual(plan.talks, ['kidney', 'hvpg']);
  }
});

test('a page list is tidied, and a list that is not pages, or no talk ticked, says so in words', () => {
  assert.match(line({ talks: START.talks, pages: { kind: 'these', text: ' 1 ,3,  5-7 ' }, save: 'pages' }), /--pages 1,3,5-7 /);
  const bad = formLine({ talks: START.talks, pages: { kind: 'these', text: 'first' }, save: 'pages' }, CORE);
  assert.ok(!bad.ok && /not a list of pages/.test(bad.error));
  const none = formLine({ talks: { kind: 'pick', ids: [] }, pages: START.pages, save: 'both' }, CORE);
  assert.ok(!none.ok && /Choose at least one talk/.test(none.error));
  const empty = formLine({ talks: START.talks, pages: { kind: 'these', text: '  ' }, save: 'both' }, CORE);
  assert.ok(!empty.ok && /Write which pages/.test(empty.error));
});

test('a PDF-only line has no pages (the whole talk is one PDF), and the words say what will be made', () => {
  assert.equal(line({ talks: { kind: 'all' }, pages: START.pages, save: 'pdfs' }), '--talks all --device letter --pdf');
  assert.equal(formWords({ ...START, save: 'pdfs' }, 12, 42), 'One PDF of each of the 12 core talks.');
  assert.equal(formWords(START, 12, 42), 'A PDF of each talk, and pictures of the first, middle and last page of each of the 12 core talks.');
  assert.equal(formWords({ talks: { kind: 'all' }, pages: { kind: 'random', n: 1 }, save: 'pages' }, 12, 42), 'Pictures of 1 random page of each of all 42 talks.');
});
