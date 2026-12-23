// A test file whose process does not end (a clock hold left mid-ease in a test's own made-up time, 27 Nov: dive-always-to-the-liver waited half an hour and held the whole TAP run, whose report
// is in file order) must never stall the suite: every way the suite is run asks node to end a file's process once its tests are done.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseAst } from 'rolldown/parseAst';
import { runnerArgs } from '../scripts/gate-lib.mjs';

test('every runner of the test files passes --test-force-exit', (t) => {
  const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  for (const p of ['package.json', 'scripts/tests-daily.mjs', 'scripts/test-time.mjs']) assert.ok(read(p).includes('--test-force-exit'), `${p} runs node --test without --test-force-exit`);
  // (the push gate builds its arguments in gate-lib, so it is judged by running a file that never ends with them)
  const dir = mkdtempSync(join(tmpdir(), 'force-exit-')), file = join(dir, 'open.test.js');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(file, "import { test } from 'node:test';\nsetInterval(() => {}, 1000);\ntest('passes', () => {});\n");
  for (const shared of [false, true]) assert.equal(spawnSync(process.execPath, [...runnerArgs(shared), file], { timeout: 30_000, env: { ...process.env, NODE_TEST_CONTEXT: undefined } }).status, 0, `the push gate waits on an open file (shared ${shared})`);
});

// The other side of that flag: it ends the process once the tests DECLARED SO FAR are done. A test declared after a top-level `await` that outlasts them is never run and the file still passes
// (22 Dec: five of eight tests of deck-procedure-landing, and one each of two other files, had not run). So every top-level await stands over the file's first test.
type Node = { type: string; start: number; callee?: Node; [k: string]: unknown };
/** True when `pred` holds for a node of `n` outside any function body. */
const atTop = (n: unknown, pred: (x: Node) => boolean): boolean => {
  if (Array.isArray(n)) return n.some((c) => atTop(c, pred));
  if (!n || typeof (n as Node).type !== 'string') return false;
  const x = n as Node;
  return pred(x) || (!/Function/.test(x.type) && Object.values(x).some((v) => typeof v === 'object' && atTop(v, pred)));
};
/** The line of the first top-level await that a test stands over, or null. */
export function lateAwait(source: string): number | null {
  const declares = (x: Node): boolean => x.type === 'CallExpression' && /^(test|it|describe|suite)$/.test(source.slice(x.callee!.start, (x.callee as unknown as { end: number }).end));
  const awaits = (x: Node): boolean => x.type === 'AwaitExpression' || (x.type === 'ForOfStatement' && x.await === true);
  let declared = false;
  for (const s of (parseAst(source, { lang: 'ts' }) as unknown as { body: Node[] }).body) {
    const loops = /^(For|While|DoWhile)/.test(s.type) && atTop(s, declares);   // (a loop that declares and awaits, turn by turn)
    if (atTop(s, awaits) && (declared || loops)) return source.slice(0, s.start).split('\n').length;
    declared ||= atTop(s, declares);
  }
  return null;
}

test('no test is declared before a top-level await: the forced exit would drop what comes after it, unrun and unreported', () => {
  assert.equal(lateAwait("test('a', f);\nawait load();\ntest('b', f);"), 2, 'the check sees one');
  assert.equal(lateAwait("for (const id of ids) { await load(id); test(id, f); }"), 1, 'and one made turn by turn');
  assert.equal(lateAwait("await load();\ntest('a', async () => { await x(); });"), null, 'an await over the tests, or inside one, is fine');
  const dir = new URL('./', import.meta.url);
  const late = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).flatMap((f) => { const line = lateAwait(readFileSync(new URL(f, dir), 'utf8')); return line ? [`tests/${f}:${line}`] : []; });
  assert.deepEqual(late, [], 'move the await over the first test, or into the test that needs it');
});
