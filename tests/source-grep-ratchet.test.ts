// The source-grep ratchet (scripts/source-grep-ratchet.mjs, Plan 42): a test may not add a regex against raw source text. Each rule has a passing and a failing source. The lint holds each test file to the count it had at the fork point (scripts/fork-counts.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countGreps, countReads, judgeGreps, grepExempt } from '../scripts/source-grep-ratchet.mjs';

test('a regex on a source file or a raw shader string is counted; the same on the assembled text, on a plain value or in a file that reads no source is not', () => {
  const read = "const src = readFileSync(new URL('../src/scene/x.ts', import.meta.url), 'utf8');\nassert.match(src, /foo/);\nassert.doesNotMatch(src, /bar/);";
  assert.equal(countGreps(read), 2, 'a file read from src/ is raw source');
  assert.equal(countGreps("import { VESSEL_FS } from '../src/x.ts';\nassert.match(VESSEL_FS, /discard/);"), 1, 'a shader string as written is raw source');
  assert.equal(countGreps("import { VESSEL_FS } from '../src/x.ts';\nassert.match(shaderText(VESSEL_FS), /discard/);\nassert.match(block(shaderText(VESSEL_FS), 'if (a)'), /b/);"), 0, 'the assembled text (tests/shader-text.ts) is not');
  assert.equal(countGreps("assert.match(label.text, /Portal/);"), 0, 'a file that reads no source and imports no shader is not');
  const bool = "const s = readFileSync('../src/a.ts', 'utf8');\nassert(s.includes('x'));\nassert.ok(!s.match(/y/));\nassert.ok(/z/.test(s));\nassert.ok(shaderText(s).includes('w'));";
  assert.equal(countGreps(bool), 3, 'a grep written as includes / match / test on raw source counts, the assembled text does not');
  assert.equal(countGreps("assert.ok(list.includes('a'));"), 0, 'a file that reads no source is not counted');
  assert.equal(countGreps("const s = readFileSync('../src/a.ts', 'utf8');\n// assert.match(s, /commented/);\nconst t = `assert.match(s, /in a string, not stripped/)`;"), 1, 'a comment is not a grep');
});

test('a test file may not have more greps than it had at the fork point; a new file has none; fixtures are exempt', () => {
  assert.deepEqual(judgeGreps({ 'tests/new.test.ts': 4, 'tests/a.test.ts': 1 }, { 'tests/a.test.ts': 2 }), { over: ['tests/new.test.ts: 4 > 0'], under: ['tests/a.test.ts: 1 < 2'] });
  assert.deepEqual(judgeGreps({ 'tests/a.test.ts': 2 }, { 'tests/a.test.ts': 2 }), { over: [], under: [] }, 'the same count is fine');
  assert.equal(grepExempt('tests/lint-rules.test.ts'), true);
  assert.equal(grepExempt('tests/a11y.test.ts'), false);
});

test('a test file that reads a code file as text is counted, however it then asserts; data files and non-source reads are not (the source-read ratchet)', () => {
  assert.equal(countReads("const a = readFileSync(new URL('../src/scene/scene.ts', import.meta.url), 'utf8');\nconst b = readFileSync('src/ui/x.tsx', 'utf8');"), 2);
  assert.equal(countReads("import { sceneSource } from './helpers/scene-source.ts';\nconst s = sceneSource();"), 1, 'the helper that joins the scene\'s files is a read, its import is not');
  assert.equal(countReads("const j = readFileSync('src/clinical/signoff.json', 'utf8');\nconst c = readFileSync('src/ui/x.css', 'utf8');"), 0, 'data and styles are not code');
  assert.equal(countReads("// readFileSync('src/a.ts')\nconst s = readFileSync('tests/fixtures/a.ts', 'utf8');"), 0, 'a comment and a fixture are not reads of source');
});
