// Review 3 Dec, CH-01: the lint walked only .ts/.tsx and skipped every `.copied.`/`.generated.` file, so 208 owned .js files sat outside every rule and two real breaks hid there
// (the trial fit's own "HVPG not measurable", a second Reduce Motion read). Every code file under src/ is linted now; what the once-skipped files broke on 3 Dec is held per file in
// scripts/lint-js-baseline.json, which only goes down (frozen), so a file may not gain a hit and a new .js file starts clean.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { lintFiles, legacyFile, legacyCounts, judgeLegacy, lowerLegacy, LEGACY_BASELINE, longLines } from '../scripts/lint-rules.mjs';
import { FROZEN } from '../scripts/frozen.mjs';

type Hit = { rule: string; path: string; line: number; text: string };

test('every rule reads .js, .mjs, .copied. and .generated. files like any other', () => {
  const rules = (path: string, text: string) => (lintFiles([{ path, text }]) as Hit[]).map((h) => h.rule);
  assert.deepEqual(rules('src/ui/x.js', 'const t = performance.now();'), ['raw-time']);
  assert.deepEqual(rules('src/ui/copied/x.copied.js', "import { hvBlocked } from '../engine/hales/portal/pressure-cuts.js';"), ['hv-blocked-direct']);
  assert.deepEqual(rules('src/scene/x.generated.ts', "const id = 'IVC_IS_1';"), ['piece-id-literal']);
  assert.deepEqual(rules('src/ui/x.mjs', 'requestAnimationFrame(f);'), ['raf-outside-clock']);
  assert.deepEqual(rules('src/ui/x.js', 'const A = () => <div>{1}</div>;'), [], 'a .js file with JSX parses');
  assert.ok(legacyFile('src/a.js') && legacyFile('src/a.copied.ts') && legacyFile('src/x/copied/b.ts') && !legacyFile('src/a.ts'));
});

test('a once-skipped file is held to its own count: a new hit, or a hit in a new file, fails; fewer is a prompt to lower', () => {
  const base = { 'src/a.js': { 'raw-time': 2 } };
  const two: Hit[] = [{ rule: 'raw-time', path: 'src/a.js', line: 1, text: '' }, { rule: 'raw-time', path: 'src/a.js', line: 2, text: '' }];
  assert.deepEqual(judgeLegacy(legacyCounts(two), base).over, []);
  assert.equal(judgeLegacy(legacyCounts([...two, { rule: 'raw-time', path: 'src/a.js', line: 3, text: '' }]), base).over.length, 1, 'a third hit');
  assert.equal(judgeLegacy(legacyCounts([{ rule: 'layout-read', path: 'src/b.js', line: 1, text: '' }]), base).over.length, 1, 'a new file starts at 0');
  assert.equal(judgeLegacy(legacyCounts([], { 'src/c.js': 1 }), base).over.length, 1, 'long lines count too');
  assert.deepEqual(lowerLegacy(legacyCounts(two.slice(0, 1)), base), { 'src/a.js': { 'raw-time': 1 } }, 'lowered, never raised');
  assert.deepEqual(lowerLegacy(legacyCounts([...two, ...two]), base), base);
});

test('the repo: the baseline is frozen and every once-skipped file is within it', () => {
  assert.ok(FROZEN.includes(LEGACY_BASELINE), 'only goes down');
  const base = JSON.parse(readFileSync(LEGACY_BASELINE, 'utf8')) as Record<string, Record<string, number>>;
  const src = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' }).split('\n').filter((p) => /\.(m?jsx?|tsx?)$/.test(p) && !p.endsWith('.d.ts') && !p.startsWith('src/engine/') && legacyFile(p));
  const files = src.map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  const now = legacyCounts((lintFiles(files) as Hit[]).filter((h) => h.rule !== 'parse-error'), longLines(files));
  assert.deepEqual(judgeLegacy(now, base).over, []);
  assert.deepEqual((lintFiles(files) as Hit[]).filter((h) => h.rule === 'parse-error'), [], 'every file parses');
});
