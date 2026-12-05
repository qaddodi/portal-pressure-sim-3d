// The pre-push runs a test by WHAT A CHANGE CAN AFFECT, not only by what imports it (tests/area-sweeps.json, 5 Dec): all seven recorded nights were red, and on 5 Dec a deck wording change broke
// title-two-lines and notes-live-numbers and a camera change broke the label sweeps, which the import-depth budget had left out. These pin the general rule on a made-up graph, and on the real repo:
// a change under every `when` prefix of every sweep selects that sweep's tests, whatever depth the imports put them at.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const { areaSweeps, addSweeps, shareGroups, sharedSweeps, selectWithDepth, withinBudget, SECONDS_UNKNOWN } = await import('../scripts/pre-push-select.mjs');
const { buildGraph } = await import('../scripts/import-graph.mjs');

const config = { sweeps: [{ name: 'deck walks', when: ['src/decks/'], anchors: ['tests/walk.ts'] }, { name: 'label sweeps', when: ['src/scene/camera/'], anchors: ['tests/labels-helper.ts'], shared: true }], maxSeconds: 30 };
// a.test.ts walks the decks through a helper that reaches the deck file four files deep; b.test.ts imports nothing of it; c.test.ts is a label sweep
const graph = new Map<string, Set<string>>([
  ['tests/a.test.ts', new Set(['tests/walk.ts'])],
  ['tests/walk.ts', new Set(['src/decks/registry.ts'])],
  ['src/decks/registry.ts', new Set(['src/decks/all.ts'])],
  ['src/decks/all.ts', new Set(['src/decks/hp/deck.ts'])],
  ['tests/b.test.ts', new Set(['src/ui/other.ts'])],
  ['tests/c.test.ts', new Set(['tests/labels-helper.ts'])],
  ['tests/labels-helper.ts', new Set(['src/scene/camera/rig.ts'])],
  ['tests/slow.test.ts', new Set(['tests/walk.ts'])],
  ['tests/far.test.ts', new Set(['src/x/far.ts'])],
  ['src/x/far.ts', new Set(['src/decks/registry.ts'])],
]);
const tests = ['a.test.ts', 'b.test.ts', 'c.test.ts', 'slow.test.ts', 'far.test.ts'];

test('a change under a sweep\'s area selects every test that names its helper, and nothing else; a change elsewhere selects none', () => {
  assert.deepEqual([...areaSweeps(['src/decks/hp/words.ts'], tests, graph, config)].sort(), [['a.test.ts', ['deck walks']], ['slow.test.ts', ['deck walks']]]);
  assert.deepEqual([...areaSweeps(['src/scene/camera/shots.ts'], tests, graph, config)], [['c.test.ts', ['label sweeps']]]);
  assert.equal(areaSweeps(['src/ui/other.ts', 'docs/x.md'], tests, graph, config).size, 0);
  assert.equal(areaSweeps(['src/decksx/y.ts'], tests, graph, config).size, 0, 'a prefix is a directory, not the start of a name');
});

test('a sweep test deep in the graph takes the deep budget before a nearer test that only imports the change from far off; one over the seconds is named, not dropped quietly', () => {
  const changed = ['src/decks/hp/deck.ts'];
  const depths = selectWithDepth(changed, tests, () => '', graph);
  assert.equal(depths.get('a.test.ts'), 4, 'the helper reaches the deck four files deep');
  assert.equal(depths.get('far.test.ts'), 4);
  // room for one file on one lane, two at the same depth: the cheap far-off one wins it today (the 5 Dec miss: the walks lost to ~800 files the imports put as near or nearer)
  const timings = { 'slow.test.ts': 90, 'far.test.ts': 1 };
  assert.deepEqual(withinBudget(depths, timings, 1, 1).run, ['far.test.ts'], 'without the sweeps the cheap far-off test takes the room');
  const { first, slow } = addSweeps(depths, areaSweeps(changed, tests, graph, config), timings, config.maxSeconds);
  assert.deepEqual([...first], ['a.test.ts']);
  assert.deepEqual(slow, ['slow.test.ts']);
  assert.ok(!depths.has('slow.test.ts'), 'a slow sweep is named, not budgeted');
  const plan = withinBudget(depths, timings, 1, 5, first);
  assert.deepEqual(plan.run, ['a.test.ts'], 'the sweep takes the room first');
  assert.deepEqual(plan.left, ['far.test.ts'], 'and what is left over is still named');
});

test('a sweep test the graph does not reach at all still runs, after the near ones', () => {
  const depths = new Map<string, number>();
  const { first } = addSweeps(depths, new Map([['x.test.ts', ['deck walks']]]), {}, 30);
  assert.deepEqual([[...first], depths.get('x.test.ts')], [['x.test.ts'], 2]);
});

test('only a sweep marked shared runs in shared processes, and a file another unshared sweep also picked runs alone', () => {
  assert.deepEqual([...sharedSweeps(new Map([['c.test.ts', ['label sweeps']], ['a.test.ts', ['deck walks']], ['both.test.ts', ['deck walks', 'label sweeps']]]), config)], ['c.test.ts']);
});

test('a sweep test the imports already put near is left as it is (it runs whatever it costs, as before)', () => {
  const depths = new Map([['slow.test.ts', 1]]);
  const { first, slow } = addSweeps(depths, new Map([['slow.test.ts', ['deck walks']]]), { 'slow.test.ts': 90 }, 30);
  assert.deepEqual([[...first], slow, depths.get('slow.test.ts')], [[], [], 1]);
});

test('the shared groups split the sweeps by seconds, the longest first into the lightest group, and keep every file once', () => {
  const t = { 'a.test.ts': 20, 'b.test.ts': 10, 'c.test.ts': 9, 'd.test.ts': 2 };
  assert.deepEqual(shareGroups(['d.test.ts', 'c.test.ts', 'b.test.ts', 'a.test.ts'], t, 2), [['a.test.ts'], ['b.test.ts', 'c.test.ts', 'd.test.ts']]);
  assert.deepEqual(shareGroups(['x.test.ts'], {}, 4), [['x.test.ts']], 'no empty groups');
  assert.equal(SECONDS_UNKNOWN, 5);
});

// The real repo: the config names files that exist, and the rule reaches the tests that broke on 5 Dec.
const areas = JSON.parse(readFileSync('tests/area-sweeps.json', 'utf8')) as typeof config;
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
const realGraph = buildGraph(files, (f: string) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } });
const realTests = files.filter((f) => /^tests\/[^/]+\.test\.ts$/.test(f)).map((f) => f.slice(6));

test('tests/area-sweeps.json: every anchor is a file, every area a directory, and every sweep has tests', () => {
  for (const s of areas.sweeps) {
    for (const a of s.anchors) assert.ok(existsSync(a), `${s.name}: anchor ${a} is gone`);
    for (const w of s.when) assert.ok(w.endsWith('/') && files.some((f) => f.startsWith(w)), `${s.name}: area ${w} names no directory of the repo`);
    const one = files.find((f) => f.startsWith(s.when[0]))!;
    assert.ok([...areaSweeps([one], realTests, realGraph, { sweeps: [s] }).keys()].length > 0, `${s.name} selects no test`);
  }
});

test('on the real repo, a change in each area runs the walks and sweeps that broke unseen on 5 Dec', () => {
  const want: Record<string, string[]> = {
    'src/decks/ag/choose-treatment.copied.ts': ['title-two-lines.test.ts', 'notes-live-numbers.test.ts', 'labels-everywhere.test.ts'],
    'src/clinical/facts.ts': ['title-two-lines.test.ts', 'notes-live-numbers.test.ts', 'sheet-content-fits.test.ts', 'sheet-detents.test.ts'],
    'src/scene/camera/shots.ts': ['labels-everywhere.test.ts', 'figure-leads-sweep.test.ts', 'heart-name-beside.test.ts', 'labels-asked-drawn.test.ts', 'sheet-detents.test.ts', 'sheet-content-fits.test.ts'],
    'src/scene/labels/geometry.ts': ['labels-everywhere.test.ts', 'figure-leads-sweep.test.ts'],
    'src/ui/layout/plan.ts': ['labels-everywhere.test.ts', 'title-two-lines.test.ts', 'sheet-detents.test.ts'],
  };
  const read = (t: string): string => readFileSync(`tests/${t}`, 'utf8');
  for (const [f, ts] of Object.entries(want)) {
    assert.ok(files.includes(f), `${f} is gone: pick another file in its area`);
    // what the push runs before any budget: the near tests (distance 0 or 1) and the sweeps it puts first
    const depths = selectWithDepth([f], realTests, read, realGraph);
    const { first } = addSweeps(depths, areaSweeps([f], realTests, realGraph, areas), {}, Infinity);
    for (const t of ts) assert.ok(first.has(t) || (depths.get(t) ?? 9) <= 1, `a change to ${f} does not run ${t}`);
  }
});
