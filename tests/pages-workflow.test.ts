import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseWorkflow, type Yaml } from './workflow-yaml.ts';
import { keep, seal, MANIFEST } from '../scripts/live-site.mjs';

// The workflow is READ (tests/workflow-yaml.ts), not grepped: each test asks which jobs, steps, conditions and keys it has.
const wf = parseWorkflow(readFileSync('.github/workflows/pages.yml', 'utf8'));
type Obj = { [k: string]: Yaml };
const obj = (y: Yaml | undefined): Obj => { assert.ok(y !== undefined && typeof y === 'object' && !Array.isArray(y), 'a mapping'); return y; };
const str = (y: Yaml | undefined): string => (typeof y === 'string' ? y : '');
const jobs = obj(wf.jobs);
const job = (name: string): Obj => obj(jobs[name]);
const stepsOf = (name: string): Obj[] => { const s = job(name).steps; assert.ok(Array.isArray(s)); return s.map(obj); };
const withOf = (s: Obj): Obj => obj(s.with ?? {});
const usesStep = (name: string, action: string, pick: (s: Obj) => boolean = () => true): Obj => {
  const s = stepsOf(name).find((x) => str(x.uses).startsWith(`${action}@`) && pick(x));
  assert.ok(s, `${name} has a ${action} step`);
  return s;
};
const stepNamed = (name: string, label: string): Obj => { const s = stepsOf(name).find((x) => str(x.name) === label); assert.ok(s, `${name} has a step "${label}"`); return s; };
const indexOfStep = (name: string, label: string): number => stepsOf(name).findIndex((x) => str(x.name) === label);
const runs = (name: string): string[] => stepsOf(name).map((s) => str(s.run)).filter(Boolean);
const lines = (y: Yaml | undefined): string[] => str(y).split('\n').filter(Boolean);

test('Pages builds main to / and the integration branch to /preview/ and runs no tests (10 Dec: the daily Actions run was dropped; 19 Dec: no nightly either, main ships on the pre-push gate)', () => {
  const checkouts = stepsOf('deploy').filter((s) => str(s.uses).startsWith('actions/checkout@'));
  assert.deepEqual(checkouts.map((s) => [withOf(s).ref, withOf(s).path]), [['main', 'live'], ["${{ inputs.sha || 'claude/project-thread-ge1swr' }}", 'preview'], ['${{ github.sha }}', 'tools']]);
  const build = stepNamed('deploy', 'Build the preview (integration branch) into site/preview');
  assert.equal(obj(build.env).VITE_CHANNEL, 'preview');
  assert.ok(str(build.run).includes('cp -r dist ../site/preview'));
  assert.deepEqual(Object.keys(jobs), ['hold', 'deploy'], 'the hold and the deploy: no test job spends Actions minutes');
  assert.ok(Number(job('deploy')['timeout-minutes']) >= 20, 'room for a cold build of main (10 Dec audit 1.2)');
  for (const j of ['hold', 'deploy']) for (const r of runs(j)) assert.ok(!/npm (run )?test\b|npm run check|playwright/i.test(r), `no step runs a push-time suite or a browser: ${r}`);
  assert.ok(!runs('deploy').some((r) => r.includes('tests-daily')), 'the deploy only builds');
});

test('only the preview copy shows the build pill', () => {
  const app = readFileSync('src/App.tsx', 'utf8');
  assert.match(app, /VITE_CHANNEL === 'preview' && <BuildPill/);
});

// ---- Plan 50: the deploy is fast ----
test('the deploy caches node_modules and the baked files, never waits on a fixed sleep, and builds main only when it has the app', () => {
  const modules = stepNamed('deploy', 'Restore node_modules');
  assert.equal(modules.id, 'modules');
  assert.equal(withOf(modules).path, 'preview/node_modules');
  assert.equal(withOf(modules).key, "modules-${{ runner.os }}-node22-${{ hashFiles('preview/package-lock.json') }}");
  const install = stepsOf('deploy').find((s) => str(s.run) === 'npm ci' && s['working-directory'] === 'preview');
  assert.ok(install, 'the preview installs with npm ci');
  assert.equal(install.if, "steps.modules.outputs.cache-hit != 'true'", 'only without a cached node_modules');
  const bakes = withOf(stepNamed('deploy', 'Restore the baked files'));
  // (each run its own key: a second build of a commit, baking what the first one's budget left (scripts/bake-budget.mjs), saves what it adds; the same commit's newest first, then any)
  assert.equal(bakes.key, 'bakes-${{ github.sha }}-${{ github.run_id }}-${{ github.run_attempt }}');
  assert.deepEqual(lines(bakes['restore-keys']), ['bakes-${{ github.sha }}-', 'bakes-']);
  const paths = lines(bakes.path);
  // (public/baked is the Bake workflow's, restored by its own step below; public/patients was never cached and the menu's patients were baked again, ~97 s, on every deploy)
  for (const f of ['preview/public/patients', 'preview/public/lobule', 'skins.bin', 'skins.bin.sig', 'circuit-skins.bin', 'circuit-skins.bin.sig', 'organs-baked.bin', 'organs-baked.bin.sig', 'organs-lod.bin', 'organs-lod.bin.sig']) assert.ok(paths.some((p) => p.endsWith(f)), `${f} is cached`);
  // (a restore must never replace a checked-in source file)
  assert.ok(!paths.some((p) => p === 'preview/public/anatomy/organs.bin' || p.includes('*') || p === 'preview/public/anatomy'));
  assert.ok(!paths.includes('preview/public/baked'), 'the chart numbers are not this cache\'s: a deploy that saved them could overwrite a newer bake with its older copy');
  assert.ok(!runs('deploy').some((r) => /\bsleep 20\b/.test(r)), 'no fixed wait');
  assert.ok(str(stepNamed('deploy', 'Wait until the artifact is listed').run).includes('actions/runs/${{ github.run_id }}/artifacts'), 'the artifact is polled for');
  assert.equal(obj(wf.permissions).actions, 'write', 'write: the run deletes its own artifact and prunes caches (11 Dec storage fix)');
  assert.equal(withOf(stepsOf('deploy')[0])['sparse-checkout'], 'package.json', 'main is a package.json until it has the app');
  assert.match(str(stepNamed('deploy', 'Does main have the app?').run), /^if grep -q '"build"' live\/package\.json/m);
  assert.ok(str(stepNamed('deploy', 'Build the live site (main) into site/').run).includes(`steps.live.outputs.app`));
  assert.equal(runs('deploy').filter((r) => r.includes('npm ci')).length, 2, 'one install for the preview and one for main');
});

test('the live build (main) is cached like the preview: its own node_modules key and its own bake prefix (10 Dec audit 1.2)', () => {
  const modules = stepNamed('deploy', "Restore main's node_modules");
  assert.equal(modules.id, 'live_modules');
  assert.equal(withOf(modules).path, 'live/node_modules');
  assert.equal(withOf(modules).key, "modules-${{ runner.os }}-node22-${{ hashFiles('live/package-lock.json') }}");
  const install = stepsOf('deploy').find((s) => str(s.run) === 'npm ci' && s['working-directory'] === 'live');
  assert.ok(install, 'main installs with npm ci');
  assert.ok(str(install.if).includes("steps.live_modules.outputs.cache-hit != 'true'"), 'only without a cached node_modules');
  const bakes = withOf(stepNamed('deploy', "Restore main's baked files"));
  assert.equal(bakes.key, 'live-bakes-${{ github.sha }}-${{ github.run_id }}-${{ github.run_attempt }}');
  assert.deepEqual(lines(bakes['restore-keys']), ['live-bakes-'], 'never a preview bake');
  const paths = lines(bakes.path);
  assert.ok(paths.every((p) => p.startsWith('live/public/')) && !paths.includes('live/public/anatomy/organs.bin'));
  const save = stepNamed('deploy', "Save main's baked files");
  assert.ok(str(save.if).startsWith('always()'), 'saved even on a cancel');
  assert.ok(indexOfStep('deploy', "Save main's baked files") > indexOfStep('deploy', 'Build the live site (main) into site/'));
});

test('the build runs the bakes at once and each bake skips itself on an unchanged signature', () => {
  const b = readFileSync('scripts/build.mjs', 'utf8');
  assert.match(b, /Promise\.all\(\[\.\.\.\['bake-welds\.mjs', 'bake-skins\.mjs', 'bake-organs\.mjs', 'bake-charts\.mjs', 'bake-patients\.mjs', 'bake-starts\.mjs'\]\.map\(bakeNow\)/);
  assert.doesNotMatch(b, /spawnSync\(process\.execPath, \[fileURLToPath\(new URL\('\.\/bake-/, 'no bake is run one after another');
});

test('a push that cancels a running deploy cannot starve the caches: each is saved the moment its files exist, the bakes even on a cancel', () => {
  // (the plain cache action saves only when the whole job succeeds)
  assert.ok(!stepsOf('deploy').some((s) => str(s.uses).startsWith('actions/cache@')), 'deploy uses restore and save apart');
  const restores = stepsOf('deploy').filter((s) => str(s.uses).startsWith('actions/cache/restore@'));
  assert.deepEqual(restores.map((s) => withOf(s).path.toString().split('\n')[0]), ['preview/node_modules', 'preview/public/patients', 'preview/public/baked', 'preview/printed', 'live-site', 'live/node_modules', 'live/public/baked'],
    'node_modules and the bakes, for the preview and for main, the printed notes (notes.yml), and the released site');
  const saveModules = stepNamed('deploy', 'Save node_modules');
  assert.equal(saveModules.if, "steps.modules.outputs.cache-hit != 'true'");
  assert.ok(str(saveModules.uses).startsWith('actions/cache/save@'));
  const saveBakes = stepNamed('deploy', 'Save the baked files');
  assert.equal(saveBakes.if, "always() && steps.bakes_after.outputs.fp != steps.bakes_before.outputs.fp", 'saved on a cancel too, but only when a bake changed something (11 Dec storage fix)');
  assert.ok(str(saveBakes.uses).startsWith('actions/cache/save@'));
  const upload = stepsOf('deploy').findIndex((s) => str(s.uses).startsWith('actions/upload-pages-artifact@'));
  assert.ok(indexOfStep('deploy', 'Save the baked files') < upload, 'saved before the upload, which a cancel may skip');
});

test('the deploy is tried up to three times, and only the last attempt can fail the job', () => {
  const attempts = stepsOf('deploy').filter((s) => str(s.uses).startsWith('actions/deploy-pages@'));
  assert.deepEqual(attempts.map((s) => s.id), ['deployment', 'deployment2', 'deployment3']);
  assert.deepEqual(attempts.map((s) => s['continue-on-error']), ['true', 'true', undefined]);
  assert.deepEqual(attempts.map((s) => s.if), ["steps.hold.outputs.held != 'true'", "steps.deployment.outcome == 'failure'", "steps.deployment2.outcome == 'failure'"], 'each runs only after the one before failed');
  assert.deepEqual(attempts.map((s) => withOf(s).artifact_name), Array(3).fill('github-pages-${{ github.run_attempt }}'));
  assert.equal(obj(job('deploy').environment).url, '${{ steps.deployment3.outputs.page_url || steps.deployment2.outputs.page_url || steps.deployment.outputs.page_url }}');
  assert.deepEqual(stepsOf('deploy').filter((s) => /^sleep \d+$/.test(str(s.run))).map((s) => str(s.run)), ['sleep 15', 'sleep 45'], 'a wait before each retry');
});

test('a held run never cancels a deploy: the hold is its own job outside the group, and a deploy is never cancelled (20 Dec: the preview froze from 1:17 to 6:08 AM)', () => {
  assert.equal(wf.concurrency, undefined, 'concurrency is per job');
  assert.equal(job('hold').concurrency, undefined, 'the hold is in no group: a held push cannot cancel anything');
  assert.deepEqual(job('deploy').concurrency, { group: 'pages', 'cancel-in-progress': 'false' });
  assert.equal(job('deploy').needs, 'hold');
  assert.equal(job('deploy').if, "needs.hold.outputs.held != 'true'");
  assert.equal(str(obj(job('hold').outputs).held), '${{ steps.hold.outputs.held }}');
  assert.equal(stepNamed('hold', 'Hold the deploy while the chart numbers are being baked').run, 'node scripts/deploy-hold.mjs');
  assert.ok(!stepsOf('deploy').some((s) => str(withOf(s).path).includes('tests-status') || str(withOf(s).path).includes('tests-started')), 'the deploy lays no test result and keeps no test marker');
});

test('no step is given the feedback address, so neither site can ship it (main predates the build\'s own filter)', () => {
  assert.equal(stepsOf('deploy').filter((s) => 'VITE_FEEDBACK_EMAIL' in obj(s.env ?? {})).length, 0);
  for (const j of ['deploy']) assert.ok(!runs(j).some((r) => /echo[^\n]*FEEDBACK_EMAIL|printenv|\benv\b\s*$/m.test(r)), 'no step prints the environment');
});

test('no apt install on Actions: glslang is the glslang-wasm dev dependency (10 Dec audit 1.2)', () => {
  for (const r of runs('deploy')) assert.ok(!r.includes('apt-get'), `no apt step: ${r}`);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { devDependencies?: Record<string, string> };
  assert.ok(pkg.devDependencies?.['glslang-wasm'], 'glslang-wasm is a dev dependency');
});

// 11 Dec: the account's 0.5 GB of Actions storage reached 90% (a ~25 MB Pages artifact per push, ~10 threads pushing, billed as GB-hours; caches saved under a new key every run).
test('storage stays bounded: the Pages artifact lives one day at most and is deleted by the run, caches are saved only on change and pruned, notes-only pushes do not deploy', () => {
  assert.equal(withOf(usesStep('deploy', 'actions/upload-pages-artifact'))['retention-days'], '1');
  const del = stepNamed('deploy', "Delete this run's Pages artifact");
  assert.equal(del.if, 'always()');
  assert.equal(del['continue-on-error'], 'true', 'cleanup can never fail the deploy');
  assert.ok(str(del.run).includes('-X DELETE'));
  const names = stepsOf('deploy').map((s) => str(s.name));
  const lastDeploy = stepsOf('deploy').findIndex((s) => s.id === 'deployment3');
  assert.ok(names.indexOf("Delete this run's Pages artifact") > lastDeploy, 'deleted only after the last deploy attempt');
  const prune = stepNamed('deploy', 'Prune old caches');
  assert.equal(prune['continue-on-error'], 'true');
  for (const prefix of ['bakes-', 'live-bakes-', 'live-site-', 'modules-']) assert.ok(str(prune.run).includes(prefix), `${prefix} caches are pruned`);
  assert.equal(stepNamed('deploy', "Save main's baked files").if, "always() && steps.live.outputs.app == 'true' && steps.live_bakes_after.outputs.fp != steps.live_bakes_before.outputs.fp");
  for (const step of ['live_bakes_before', 'live_bakes_after']) assert.match(str(stepsOf('deploy').find((s) => s.id === step)!.if), /live_site\.outputs\.cache-hit != 'true'$/, 'a kept release has no bakes to read');
  const raw = obj(obj(wf.on).push)['paths-ignore'];
  assert.ok(Array.isArray(raw));
  const ignore = raw.map(str);
  for (const f of ['docs/**', 'HANDOFF.md', 'AGENTS.md', 'CLAUDE.md', 'README.md', 'tests-status.json']) assert.ok(ignore.includes(f), `${f} alone does not deploy`);
  assert.ok(!ignore.some((f) => f.includes('THIRD-PARTY')), 'THIRD-PARTY-NOTICES.md is copied into the site, so it must deploy');
  for (const j of ['deploy']) for (const r of runs(j)) assert.ok(!/gh cache delete[^\n]*--all/.test(r), 'never delete every cache');
});

// 19 Dec: main's refused release gate failed the live build step and with it the whole job, so the integration branch's preview was not published either (13 red tests in the record).
const liveStep = (): string => str(stepNamed('deploy', 'Build the live site (main) into site/').run);
test('a refused or failed main build never stops the preview: the build is tried in an if, warns, and the published release is put back', () => {
  const run = liveStep();
  assert.ok(/elif [^\n]*\(cd live && VITE_CHANNEL=live [^\n]*npm run build\); then/.test(run), 'main builds inside an if: a refusal does not exit the step');
  assert.ok(/::warning title=Live site \(main\) not shipped::/.test(run), 'and it says so on the run');
  assert.ok(/::warning[\s\S]*live-site\.mjs keep "\$SITE_URL" live-site/.test(run), 'the copy back follows the warning');
  assert.ok(!/\|\| true\b/.test(run), 'no blanket ignore: a main that built ships');
  assert.ok(indexOfStep('deploy', 'Build the live site (main) into site/') < indexOfStep('deploy', "Save main's baked files"), 'unchanged order');
  assert.ok(stepsOf('deploy').findIndex((s) => str(s.uses).startsWith('actions/upload-pages-artifact@')) > indexOfStep('deploy', 'Build the live site (main) into site/'));
});

test('the redirect to the preview is written only where no release is published, and a release that cannot be copied back stops the run unpublished (25 Dec review)', () => {
  const run = liveStep();
  assert.equal(run.match(/redirect$|redirect ;;/gm)?.length, 1, 'one call of the redirect');
  assert.match(run, /none\) redirect ;;/, 'and only for "no release is published"');
  assert.match(run, /\*\)\s+echo "::error[^\n]*\n\s+exit 1 ;;/, 'anything else fails the job: nothing is uploaded over the site');
});

test('main is built only when it moved: the released site is kept under main\'s commit and saved only after a build', () => {
  const restore = stepNamed('deploy', 'Restore the released site'), save = stepNamed('deploy', 'Save the released site');
  assert.equal(withOf(restore).key, 'live-site-${{ env.LIVE_RECIPE }}-${{ steps.live.outputs.sha }}');
  assert.equal(withOf(save).key, withOf(restore).key);
  assert.equal(withOf(restore)['restore-keys'], undefined, 'never another commit\'s release');
  assert.equal(save.if, "steps.live_build.outputs.built == 'true'", 'a copy taken back from the site is never filed as this commit\'s');
  for (const label of ["Restore main's node_modules", "Restore main's baked files"]) assert.match(str(stepNamed('deploy', label).if), /live_site\.outputs\.cache-hit != 'true'$/, label);
  assert.match(liveStep(), /if \[ "\$\{\{ steps\.live_site\.outputs\.cache-hit \}\}" = "true" \]; then[^\n]*\n[^\n]*\n\s+cp -r live-site\/\. site\//);
});

test('no workflow names a nightly or a test record: main\'s gate is the pre-push gate every integration push passed (19 Dec, owner: "Forget about nightly runs")', () => {
  for (const f of ['pages.yml', 'bake.yml']) assert.doesNotMatch(readFileSync(`.github/workflows/${f}`, 'utf8'), /nightly|tests-record|release:check/i, f);
  assert.match(readFileSync('.github/workflows/pages.yml', 'utf8'), /fetch-depth: 0/, 'main\'s checkout has the history the gate compares with the integration branch');
});

test('every workflow runs the exact node in .nvmrc: a floating 22 let a runner update move numbers on whoever pushed next', () => {
  const want = readFileSync('.nvmrc', 'utf8').trim();
  const [major, minor, patch] = want.split('.').map(Number);
  assert.ok(major === 22 && Number.isInteger(minor) && Number.isInteger(patch), `an exact release, not a floating major: ${want}`);
  const seen = readdirSync('.github/workflows').flatMap((f) => [...readFileSync(`.github/workflows/${f}`, 'utf8').matchAll(/node-version: *(\S+)/g)].map((m) => `${f} ${m[1]}`));
  assert.ok(seen.length >= 5, 'the workflows set a node version');
  assert.deepEqual(seen.filter((v) => !v.endsWith(` ${want}`)), []);
});

// ---- the released site's copy back (scripts/live-site.mjs) ----
/** A host that serves the files of `dir` (and what `over` says instead for a path: a status, or other bytes). */
const hostOf = (dir: string, over: Record<string, number | string> = {}) => async (url: string | URL | Request): Promise<Response> => {
  const path = decodeURIComponent(new URL(String(url)).pathname.replace(/^\/app\//, ''));
  const o = over[path];
  if (typeof o === 'number') return new Response('', { status: o });
  if (typeof o === 'string') return new Response(o);
  return existsSync(join(dir, path)) ? new Response(readFileSync(join(dir, path))) : new Response('', { status: 404 });
};
const release = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'rel-'));
  mkdirSync(join(d, 'assets')); mkdirSync(join(d, 'brand'));
  writeFileSync(join(d, 'index.html'), 'page'); writeFileSync(join(d, 'assets/a b-1.js'), 'code'); writeFileSync(join(d, 'brand/og.png'), 'png');
  writeFileSync(join(d, 'build-info.txt'), 'version 1\nbranch main\ncommit abc\n'); writeFileSync(join(d, '.nojekyll'), '');
  seal(d, 'abc123');
  return d;
};
const quick = { wait: async () => undefined, stamp: 't' };

test('a published release is copied back whole, every file checked against the list it was sealed with', async () => {
  const d = release(), out = join(mkdtempSync(join(tmpdir(), 'keep-')), 'site');
  const r = await keep('https://x.test/app/', out, { fetch: hostOf(d), ...quick });
  assert.deepEqual(r, { state: 'recovered', commit: 'abc123', files: 4 });
  assert.equal(readFileSync(join(out, 'assets/a b-1.js'), 'utf8'), 'code');
  assert.ok(existsSync(join(out, MANIFEST)), 'the copy can be copied back again');
  assert.ok(!existsSync(join(out, '.nojekyll')), 'the host serves no dot files, so none are listed');
});

test('a release that cannot be copied whole, or whose host does not answer, is stuck: never "none", and no half copy is left', async () => {
  const d = release(), out = join(mkdtempSync(join(tmpdir(), 'keep-')), 'site');
  const faults: Record<string, string | number>[] = [{ 'assets/a b-1.js': 'other bytes' }, { 'brand/og.png': 404 }];
  for (const over of faults) {
    assert.equal((await keep('https://x.test/app', out, { fetch: hostOf(d, over), ...quick })).state, 'stuck');
    assert.ok(!existsSync(out), 'nothing half done');
  }
  assert.equal((await keep('https://x.test/app/', out, { fetch: hostOf(d, { [MANIFEST]: 503, 'build-info.txt': 503 }), ...quick })).state, 'stuck');
  assert.equal((await keep('https://x.test/app/', out, { fetch: async () => { throw new Error('offline'); }, ...quick })).state, 'stuck');
  // the release published before this change has no list: it is still a release
  assert.equal((await keep('https://x.test/app/', out, { fetch: hostOf(d, { [MANIFEST]: 404 }), ...quick })).state, 'stuck');
  // a list that names a file outside the folder is not followed
  const evil = JSON.stringify({ commit: 'x', files: { '../up.txt': 'aa' } });
  assert.equal((await keep('https://x.test/app/', out, { fetch: hostOf(d, { [MANIFEST]: evil }), ...quick })).state, 'stuck');
});

test('only a host with no release at all answers "none" (the redirect to the preview)', async () => {
  const empty = mkdtempSync(join(tmpdir(), 'none-')), out = join(empty, 'out');
  assert.equal((await keep('https://x.test/app/', out, { fetch: hostOf(empty), ...quick })).state, 'none');
  assert.equal((await keep('https://x.test/app/', out, { fetch: hostOf(empty, { 'index.html': 'redirect' }), ...quick })).state, 'none');
});

test('a cache saved by one workflow and read by another names the same paths, or it is never found (29 Dec: 44 printed talks, none on the page)', () => {
  type Step = { uses?: Yaml; with?: Yaml };
  const found = new Map<string, Set<string>>();
  for (const file of ['pages.yml', 'bake.yml', 'notes.yml']) {
    for (const j of Object.values(obj(parseWorkflow(readFileSync(`.github/workflows/${file}`, 'utf8')).jobs))) {
      for (const s of (obj(j).steps as Step[]) ?? []) {
        const prefix = /^(enginebakes|printednotes|modules)-/.exec(str(obj(s.with ?? {}).key))?.[1];
        if (str(s.uses).startsWith('actions/cache/') && prefix) found.set(prefix, (found.get(prefix) ?? new Set()).add(str(obj(s.with!).path)));
      }
    }
  }
  assert.deepEqual([...found].map(([k, v]) => [k, [...v]]).sort(), [['enginebakes', ['preview/public/baked']], ['modules', ['preview/node_modules', 'live/node_modules']], ['printednotes', ['preview/printed']]]);
});
