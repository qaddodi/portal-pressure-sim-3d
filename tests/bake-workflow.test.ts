// 13 Dec 2026: the preview stood on 05980cbe with 40 of 49 decks' chart numbers left (build-info.txt `charts_left 40`) because the deploy baked them and a newer push cancels a running deploy:
// five deploys in a row were cancelled before one deck was whole (a deck takes 40 to 230 s on the runner), and each new one began the same decks again. The learner's page then worked each deck's
// charts out live on the engine's worker (his captures of 05980cbe: Stiffness 17 25.6 s, Budd-Chiari 10 23.9 s, Carvedilol 7 20.0 s, Choose treatment 12 18.1 s, Albumin 2 10.0 s). The bake is now
// its own workflow, which a push never cancels. This holds that: what each workflow does, with the workflow files READ (tests/workflow-yaml.ts), and the arguments the build gives the bakes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseWorkflow, type Yaml } from './workflow-yaml.ts';
import { decide, handsOver, leftCount, servedIsNewer } from '../scripts/deploy-hold.mjs';
import { BAKES_ELSEWHERE, BAKE_BUDGET_S, bakesElsewhere, BAKE_WORKFLOW_BUDGET_S, LONGEST_DECK_S, chartArgsFor, startsArgsFor } from '../scripts/bake-budget.mjs';

type Obj = { [k: string]: Yaml };
const obj = (y: Yaml | undefined): Obj => { assert.ok(y !== undefined && typeof y === 'object' && !Array.isArray(y), 'a mapping'); return y; };
const str = (y: Yaml | undefined): string => (typeof y === 'string' ? y : '');
const read = (f: string) => parseWorkflow(readFileSync(f, 'utf8'));
const bake = read('.github/workflows/bake.yml'), pages = read('.github/workflows/pages.yml');
const steps = (wf: Obj, job: string): Obj[] => { const s = obj(obj(wf.jobs)[job]).steps; assert.ok(Array.isArray(s)); return s.map(obj); };
const named = (wf: Obj, job: string, label: string): Obj => { const s = steps(wf, job).find((x) => str(x.name) === label); assert.ok(s, `step "${label}"`); return s; };
const idx = (wf: Obj, job: string, label: string) => steps(wf, job).findIndex((x) => str(x.name) === label);
const lines = (y: Yaml | undefined): string[] => str(y).split('\n').filter(Boolean);
const withOf = (s: Obj): Obj => obj(s.with ?? {});

test('a push never cancels a running bake: its own group, nothing cancelled in progress', () => {
  assert.deepEqual(bake.concurrency, { group: 'bake', 'cancel-in-progress': 'false' });
  assert.deepEqual(obj(obj(bake.on).push).branches, ['claude/project-thread-ge1swr']);
  assert.ok('workflow_dispatch' in obj(bake.on), 'the deploy, the bake itself and preview-live.mjs start it by hand');
  assert.equal(obj(bake.permissions).actions, 'write', 'it starts the deploy and its next run, and prunes its caches');
});

test('a full run\'s record push (tests-status.json) starts neither a bake nor a deploy: its result changes nothing the site is made from', () => {
  for (const [name, wf] of [['bake', bake], ['pages', pages]] as const) {
    const ignore = obj(obj(wf.on).push)['paths-ignore'];
    assert.ok(Array.isArray(ignore), `${name} has paths-ignore`);
    assert.ok(ignore.map(str).includes('tests-status.json'), `${name}: tests-status.json alone does not run it`);
  }
});

test('the bake run fits its job: the budget, the longest deck started just before it and the setup, inside the timeout with a fifth to spare', () => {
  const minutes = Number(obj(obj(bake.jobs).bake)['timeout-minutes']);
  const args = str(named(bake, 'bake', 'Bake the chart numbers').run);
  assert.ok(args.includes(`--budget ${BAKE_WORKFLOW_BUDGET_S}`), 'the workflow hands out decks for the budget the constant names');
  const around = 2 * 90;   // (checkout, the caches, the question patients' bake, the save and the prune; doubled)
  assert.ok(BAKE_WORKFLOW_BUDGET_S + LONGEST_DECK_S * 1.5 + around <= 0.8 * minutes * 60, `${BAKE_WORKFLOW_BUDGET_S} s of decks and the tail against ${minutes * 60} s`);
  assert.ok(BAKE_WORKFLOW_BUDGET_S > BAKE_BUDGET_S, 'it is not the deploy\'s three minutes: that is what never finished a deck');
});

test('the bake saves what it made even when it fails, only when it made something, and starts the deploy and its own next run only then', () => {
  const save = named(bake, 'merge', 'Save the chart numbers and question patients');
  assert.equal(save.if, 'always() && steps.after.outputs.fp != steps.before.outputs.fp');
  assert.ok(str(save.uses).startsWith('actions/cache/save@'));
  assert.equal(withOf(save).path, 'preview/public/baked');
  assert.match(str(withOf(save).key), /^enginebakes-\$\{\{ github\.sha \}\}-\$\{\{ github\.run_id \}\}-\$\{\{ github\.run_attempt \}\}$/);
  for (const job of ['bake', 'merge']) assert.deepEqual(lines(withOf(named(bake, job, 'Restore the chart numbers and question patients'))['restore-keys']), ['enginebakes-'], 'the newest of its own');
  assert.equal(obj(obj(bake.jobs).merge).needs, 'bake');
  assert.equal(obj(obj(bake.jobs).merge).if, 'always()', 'what the shards that finished made is kept even when another failed');
  const deploy = named(bake, 'merge', 'Start a deploy of the branch tip');
  const restart = "always() && (steps.after.outputs.fp != steps.before.outputs.fp || (steps.stale.outputs.left == '0' && steps.held.outputs.held == '1'))";
  assert.equal(deploy.if, restart, 'files added, or every deck is current and this commit\'s own deploy was held (the preview stayed a push behind, 22 Dec)');
  assert.equal(named(bake, 'merge', 'Run the gate again for the branch tip').if, restart);
  const held = named(bake, 'merge', "See whether this commit's own deploy was held");
  assert.equal(held.id, 'held');
  assert.match(str(held.run), /pages\.yml\/runs\?head_sha=\$\{\{ github\.sha \}\}&event=push[\s\S]*\.name == "deploy" and \.conclusion == "skipped"[\s\S]*held=/);
  assert.ok(str(deploy.run).includes('workflows/pages.yml/dispatches') && str(deploy.run).includes('ref=claude/project-thread-ge1swr'));
  assert.ok(str(deploy.run).includes('inputs[sha]=${{ github.sha }}'), 'the deploy publishes the commit this run baked, not whatever the tip is by then (20 Dec)');
  for (const j of ['bake', 'merge']) assert.equal(withOf(steps(bake, j).find((x) => str(x.uses).startsWith('actions/checkout@'))!).ref, '${{ github.sha }}', `${j} bakes one fixed commit`);
  const next = named(bake, 'merge', 'Start the next bake for what is left');
  assert.ok(str(next.if).includes('steps.after.outputs.fp != steps.before.outputs.fp'), 'a bake that adds nothing cannot start itself for ever');
  assert.ok(str(next.if).includes("steps.stale.outputs.left == '1'"), 'only with decks left');
  assert.ok(str(next.run).includes('workflows/bake.yml/dispatches'));
  for (const s of [deploy, next]) assert.equal(s['continue-on-error'], 'true');
});

test('no artifact: the bake stores a cache only, the newest two', () => {
  for (const s of [...steps(bake, 'bake'), ...steps(bake, 'merge')]) assert.ok(!/upload-artifact|upload-pages-artifact/.test(str(s.uses)), 'no artifact is uploaded (Actions storage)');
  const prune = named(bake, 'merge', 'Prune old caches');
  assert.equal(prune['continue-on-error'], 'true');
  assert.ok(str(prune.run).includes('--key enginebakes-') && str(prune.run).includes(".[2:]"), 'the newest two are kept');
  assert.ok(!/gh cache delete[^\n]*--all/.test(str(prune.run)));
});

test('the bake and the deploy read and write the same layout, so the cache of one is the other\'s', () => {
  const dep = withOf(named(pages, 'deploy', 'Restore the chart numbers and question patients (the Bake workflow\'s)'));
  assert.equal(dep.path, 'preview/public/baked');
  assert.deepEqual(lines(dep['restore-keys']), ['enginebakes-']);
  assert.ok(str(named(pages, 'deploy', 'Restore the chart numbers and question patients (the Bake workflow\'s)').uses).startsWith('actions/cache/restore@'), 'the deploy only restores: it never saves the bake\'s key');
  assert.ok(!steps(pages, 'deploy').some((s) => str(s.uses).startsWith('actions/cache/save@') && str(withOf(s).key).startsWith('enginebakes-')), 'only the Bake workflow writes enginebakes-');
  const co = steps(bake, 'bake').find((s) => str(s.uses).startsWith('actions/checkout@'));
  assert.equal(withOf(co!).path, 'preview', 'the same checkout folder as the deploy: a cache\'s paths are part of its version');
  assert.ok(idx(pages, 'deploy', 'Restore the chart numbers and question patients (the Bake workflow\'s)') > idx(pages, 'deploy', 'Restore the baked files'), 'laid over the deploy\'s own restore, never under it');
  assert.ok(idx(pages, 'deploy', 'Restore the chart numbers and question patients (the Bake workflow\'s)') < idx(pages, 'deploy', 'Build the preview (integration branch) into site/preview'));
});

test('the deploy builds the preview with the bakes elsewhere, and main with them in', () => {
  assert.equal(obj(named(pages, 'deploy', 'Build the preview (integration branch) into site/preview').env)[BAKES_ELSEWHERE], '1');
  assert.ok(!(BAKES_ELSEWHERE in obj(named(pages, 'deploy', 'Build the live site (main) into site/').env ?? {})), 'main bakes everything and ships none left to the page');
  assert.deepEqual(chartArgsFor({ onMain: false, elsewhere: true }), ['--none']);
  assert.deepEqual(chartArgsFor({ onMain: false, elsewhere: false }), ['--budget', String(BAKE_BUDGET_S)], 'a local branch build still bakes for its budget');
  assert.deepEqual(chartArgsFor({ onMain: true, elsewhere: false }), [], 'main bakes every deck');
  assert.deepEqual(startsArgsFor({ elsewhere: true }), ['--none']);
  assert.deepEqual(startsArgsFor({ elsewhere: false }), []);
  assert.equal(bakesElsewhere({ onMain: false, env: { [BAKES_ELSEWHERE]: '1' } }), true);
  assert.equal(bakesElsewhere({ onMain: true, env: { [BAKES_ELSEWHERE]: '1' } }), false, 'main ignores the setting: nothing ships from main with a deck left');
  assert.equal(bakesElsewhere({ onMain: false, env: {} }), false, 'a local build bakes as before');
});

// 13 Dec, the owner: "no slide may compute charts live, ever, including after a repin". His run of f485b9bd (11:25 UTC) fell in the 13 minutes the Bake needed after an engine re-pin: Landmark trials 14
// took 54.8 s, HVPG 17, Ascites 22 and Hyperdynamic 9 9 to 11 s each, "landmark-trials is NOT baked in this build, so its states are worked out live".
test('the deploy publishes nothing while decks are unbaked and a Bake run will bring them; it never freezes the preview when none will', () => {
  assert.deepEqual(decide({ left: 0, active: 0 }).held, false);
  assert.deepEqual(decide({ left: 0, active: 2 }).held, false, 'every deck baked: publish, whatever else runs');
  const repin = decide({ left: 49, active: 1 });
  assert.equal(repin.held, true, 'an engine re-pin: the preview keeps the build before it for the minutes the Bake needs');
  assert.equal(repin.startBake, false);
  const none = decide({ left: 3, active: 0 });
  assert.equal(none.held, false, 'no Bake run going or waiting: holding would freeze the preview for ever');
  assert.equal(none.startBake, true, 'and one is started');
  assert.equal(decide({ left: 0, active: 0, newer: true }).held, true, 'a newer build is live (a push went out while the baked commit waited): the preview never steps back');
  assert.equal(servedIsNewer('ahead'), true);
  for (const s of ['identical', 'behind', 'diverged', null]) assert.equal(servedIsNewer(s), false, `${s}: publish`);
  assert.equal(leftCount('a\nb\n'), 2);
  assert.equal(leftCount(''), 0);
  assert.equal(leftCount(undefined), 0);
});

test('a push to main hands over to a run on the preview branch, which can read the chart caches; the preview\'s own runs decide for themselves', () => {
  assert.equal(handsOver('refs/heads/main'), true);
  assert.equal(handsOver('refs/heads/claude/project-thread-ge1swr'), false);
  assert.equal(handsOver(undefined), false);
  const hold = obj(obj(pages.jobs).hold);
  assert.ok((hold.steps as Obj[]).some((s) => str(s.run).includes('scripts/deploy-hold.mjs')), 'the hold job runs it');
  assert.equal(obj(pages.permissions).actions, 'write', 'it may start that run');
});

test('every step that publishes waits on the hold, and the hold comes before the build', () => {
  const hold = named(pages, 'deploy', 'Hold the deploy while the chart numbers are being baked');
  assert.equal(hold.id, 'hold');
  assert.ok(idx(pages, 'deploy', 'Hold the deploy while the chart numbers are being baked') > idx(pages, 'deploy', 'Restore the chart numbers and question patients (the Bake workflow\'s)'));
  assert.ok(idx(pages, 'deploy', 'Hold the deploy while the chart numbers are being baked') < idx(pages, 'deploy', 'Build the preview (integration branch) into site/preview'));
  const gate = "steps.hold.outputs.held != 'true'";
  for (const label of ['Build the preview (integration branch) into site/preview', 'Build the live site (main) into site/', 'Wait until the artifact is listed']) assert.equal(named(pages, 'deploy', label).if, gate, label);
  const all = steps(pages, 'deploy');
  assert.equal(all.find((x) => str(x.uses).startsWith('actions/upload-pages-artifact@'))!.if, gate);
  assert.equal(all.find((x) => x.id === 'deployment')!.if, gate, 'the first deploy attempt (the others follow its outcome)');
  assert.equal(named(pages, 'deploy', "Delete this run's Pages artifact").if, 'always()', 'cleaned up whether or not it published');
});

test('the decks are baked by six machines at once and merged: every shard\'s share is saved under its own key, and the merge restores all six', () => {
  const j = obj(obj(bake.jobs).bake), m = obj(j.strategy);
  assert.equal(m['fail-fast'], 'false', 'a failed shard does not stop the others: their share is kept');
  const shards = (obj(m.matrix).shard as Yaml[]).map(str);
  assert.deepEqual(shards, ['0', '1', '2', '3', '4', '5']);
  assert.ok(str(named(bake, 'bake', 'Bake the chart numbers').run).includes(`--shard \${{ matrix.shard }}/${shards.length}`), 'each shard bakes the i-th of n shares');
  assert.equal(withOf(named(bake, 'bake', "Save this shard's chart numbers")).key, 'enginepart-${{ github.run_id }}-${{ github.run_attempt }}-${{ matrix.shard }}');
  for (const i of shards) assert.equal(withOf(named(bake, 'merge', `Restore share ${i}`)).key, `enginepart-\${{ github.run_id }}-\${{ github.run_attempt }}-${i}`);
  assert.ok(idx(bake, 'merge', 'Restore share 0') > idx(bake, 'merge', 'Restore the chart numbers and question patients'), 'the shares are laid over the newest whole set');
  assert.equal(named(bake, 'bake', 'Bake the question patients').if, 'matrix.shard == 0', 'the question patients are baked once');
});
