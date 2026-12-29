#!/usr/bin/env node
// Production build to dist/ (bundled, minified, hashed file names). The build id (short commit) is stamped into the bundle for ?perf
// and written to dist/build-info.txt so "which build am I looking at" has one answer.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkRelease, manifestVerdict, policyOf, readManifest } from './release-gate.mjs';
import { deployLint } from './deploy-lint.mjs';
import { contentTree } from './gate-manifest.mjs';
import { bundleEnv } from './dist-addresses.mjs';
import { channelManifest } from './channel.mjs';
import { githubStatusOf, recordProblem, sameCode } from './gate-record.mjs';
import { bakedOrgansCurrent, organsDigest } from './organs-digest.mjs';
import { bakesElsewhere, chartArgsFor, startsArgsFor } from './bake-budget.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const sh = (...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim(); } catch { return ''; } };
// (VITE_BUILD, when the caller sets it, is the build id as "branch@commit": the Pages workflow builds two checkouts and names each.)
const preset = process.env.VITE_BUILD?.split('@');
const commit = preset?.[1] || sh('rev-parse', '--short=8', 'HEAD') || process.env.GITHUB_SHA?.slice(0, 8) || 'local';
const branch = preset?.[0] || sh('rev-parse', '--abbrev-ref', 'HEAD') || process.env.GITHUB_REF_NAME || 'unknown';

// The code Print notes' figures are drawn by (VITE_FIGURE_CODE): the git trees of the folders that make a figure's picture. A device keeps each figure under its slide view's key and this
// (src/ui/deck/figures/keep.ts, figure-key.ts), so a push that changes none of these folders leaves every kept figure in use; '' (no git) falls back to the build, which draws them again.
const FIGURE_CODE_DIRS = ['src/scene', 'src/ui/deck/figures', 'src/ui/capture', 'src/looks', 'src/ui/debug/audit', 'src/ui/styles', 'src/engine'];
const figureTrees = FIGURE_CODE_DIRS.map((d) => sh('rev-parse', `HEAD:${d}`));
const figureCode = figureTrees.every(Boolean) ? figureTrees.map((t) => t.slice(0, 6)).join('') : '';

// The release: package.json's version, stamped into the bundle as VITE_RELEASE (About and the feedback draft show it; docs/release.md says how it is bumped).
// The commit's own date (YYYY-MM-DD), stamped as VITE_BUILT: About's "Updated" line is read from it, never typed (audit F-10). '' when there is no git.
const built = sh('log', '-1', '--format=%cs', 'HEAD');
const release = JSON.parse(readFileSync(`${root}package.json`, 'utf8')).version;

// The five bakes (the weld plan, the Anatomy's junction skins, the finished organs, every deck's chart data, the Lobule's collagen times) run AT ONCE, and each one skips itself when what it is made from is unchanged (Plan 50: a signature of its
// import graph beside its file, scripts/bake-sig.mjs; the charts' own key): the deploy restores last run's files from the Actions cache, so a typical push bakes nothing. A failure only warns on a branch preview,
// and the page then does that work live as before; on main (the shipped site) nothing is allowed to fail quietly.
const onMain = branch === 'main';
const failed = [];
const bakeNow = (script) => new Promise((done) => { const c = spawn(process.execPath, [fileURLToPath(new URL(`./${script}`, import.meta.url)), ...(script === 'bake-charts.mjs' ? chartArgs : script === 'bake-starts.mjs' ? startsArgs : [])], { cwd: root, stdio: 'inherit' }); c.once('error', () => done(1)); c.once('close', (code) => done(code ?? 1)); });
// (the typecheck and the lint, about 8 s together, run beside the bakes: they read the source, the bakes write files)
const lintPlan = deployLint(root);
const capture = (args, env = process.env) => new Promise((done) => { let out = '', err = ''; const c = spawn(process.execPath, args, { cwd: root, env }); c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; }); c.once('error', () => done({ status: 1, stdout: out, stderr: err })); c.once('close', (code) => done({ status: code ?? 1, stdout: out, stderr: err })); });
// (a branch build bakes the charts for at most BAKE_BUDGET_S and leaves the rest to the next build: scripts/bake-budget.mjs; main bakes them all)
// (on the integration branch's deploy the Bake workflow makes the chart numbers and the question patients, and the deploy takes them from the cache: PPS_BAKES_ELSEWHERE, scripts/bake-budget.mjs)
const elsewhere = bakesElsewhere({ onMain, env: process.env });
const chartArgs = chartArgsFor({ onMain, elsewhere }), startsArgs = startsArgsFor({ elsewhere });
// (no Lobule collagen-times bake since 10 Dec: the strands replaced that atlas and nothing on the page read the file, yet a failed bake could stop a main build; audit 5.1)
const [weldCode, skinCode, organCode, chartCode, patientsCode, startsCode, tsc, lint] = await Promise.all([...['bake-welds.mjs', 'bake-skins.mjs', 'bake-organs.mjs', 'bake-charts.mjs', 'bake-patients.mjs', 'bake-starts.mjs'].map(bakeNow),
  capture([fileURLToPath(new URL('./typecheck.mjs', import.meta.url))]), capture([fileURLToPath(new URL('./lint.mjs', import.meta.url))], lintPlan.env)]);
// (the Lobule's weld plan: a phone plans nothing, it fetches the file)
if (weldCode !== 0) { console.warn('warning: the Lobule weld plan was not baked; the page will plan it in a worker'); failed.push('weld bake'); }
// (the Anatomy's junction skins: planning and meshing the 14 of them is seconds of CPU, a stall before the first picture)
if (skinCode !== 0) { console.warn('warning: the Anatomy skins were not baked; the page will build them at load'); failed.push('skin bake'); }
// (the organs are finished here too, src/scene/organs/prepare.ts: the digest of their inputs goes into the page, VITE_ORGANS_DIGEST, which lays the file in only when it is equal; no digest, and the page makes the organs live)
if (organCode !== 0) { console.warn('warning: the organs were not baked; the page will make them at load'); failed.push('organ bake'); }
// (every deck's chart data, Plan 33: the page fetches a talk's file when it opens and draws its first frame from it)
if (chartCode !== 0) { console.warn('warning: the charts were not baked; the page will work their data out live'); failed.push('chart bake'); }
// (the patients a talk's questions open on, scripts/bake-starts.mjs: the page reads each from its talk's file, and works it out live where there is none)
if (startsCode !== 0) { console.warn('warning: the question patients were not baked; a question that opens a patient will make it when the learner arrives'); failed.push('starts bake'); }
// (and the file the bake leaves is asked the page's own question before the page is told its digest: a file for another digest would be fetched, thrown away, and the organs made live on every start)
const organsCurrent = organCode === 0 && (await bakedOrgansCurrent());
if (organCode === 0 && !organsCurrent) { console.warn('warning: the baked organs are not for this build; the page will make them at load'); failed.push('organ bake stale'); }
const organsId = organsCurrent ? organsDigest() : '';

// (the menu's patients, scripts/bake-patients.mjs: the address carries the bake's signature; no file, no signature, and the worker loads a patient the slow way, seconds for a cirrhotic one)
const patientsFile = fileURLToPath(new URL('../public/patients/baked.json', import.meta.url));
const patientsSig = patientsCode === 0 && existsSync(patientsFile) && existsSync(`${patientsFile}.sig`) ? readFileSync(`${patientsFile}.sig`, 'utf8').trim() : '';
if (!patientsSig) { console.warn('warning: the patients were not baked; picking a cirrhotic patient will take seconds'); failed.push('patients bake'); }

// The two fast checks (about 5 s, in this one deploy job: no new workflow): the typecheck and the project's lint. A preview still ships (fast previews), but the result is stamped on the
// build log and in build-info.txt (scripts/preview-live.mjs reads it); never on the pill, which beta testers see. On main any failure fails the build.
const typeErrors = tsc.status === 0 ? 0 : ((tsc.stdout ?? '').match(/error TS\d+/g) ?? []).length || 1;
if (typeErrors) console.warn(`warning: ${typeErrors} type error(s)\n${(tsc.stdout ?? '').split('\n').slice(0, 20).join('\n')}`);
if (lint.status !== 0) console.warn(`warning: lint failed\n${lint.stderr ?? ''}`);
const checks = [typeErrors ? `types: ${typeErrors} error${typeErrors === 1 ? '' : 's'}` : '', lint.status !== 0 ? 'lint failed' : '', ...failed.map((f) => `${f} failed`)].filter(Boolean).join(', ');
if (onMain && checks) { console.error(`main does not ship with a failed check: ${checks}`); process.exit(1); }

// The release gate (19 Dec): main ships only what went through the integration branch, whose every push passes the pre-push gate (scripts/release-gate.mjs), and a manifest the commit carries must match its files (20 Dec audit M6).
// What the build says of the tests comes from that manifest (scripts/gate-manifest.mjs), never from a bare "ok": with none, build-info.txt says "not verified".
const chartKey = await import('../src/ui/charts/baked/key.ts').then((m) => String(m.engineKey()), () => '');
const enginePin = (() => { try { return JSON.parse(readFileSync(`${root}src/engine/PINNED.json`, 'utf8')).engine?.commit ?? ''; } catch { return ''; } })();
let testsVerdict = manifestVerdict(readManifest(root), { tree: contentTree(root), enginePin, chartKey }, policyOf(root));
if (onMain) {
  const gate = checkRelease(root, { chartKey }); testsVerdict = gate.tests;
  if (gate.problem) { console.error(`main does not ship: ${gate.problem}`); process.exit(1); }
  if (testsVerdict.status === 'absent') console.warn(`warning: ${testsVerdict.label}`);
}
// And the server gate (Gate workflow, 20 Dec audit H1): HEAD's code must carry a complete green `gate/quality` status, written by a run no push option can skip. No token or no answer is a refusal.
if (onMain) {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
  const { GITHUB_REPOSITORY: repo, GITHUB_TOKEN: token } = process.env;
  const why = repo && token ? await recordProblem({ head: git('rev-parse', 'HEAD'), same: sameCode(root, 'refs/remotes/origin/claude/project-thread-ge1swr', git), statusOf: githubStatusOf({ repo, token }) }) : 'no GITHUB_TOKEN / GITHUB_REPOSITORY, so the server gate record cannot be read (main is built by the Pages workflow only)';
  if (why) { console.error(`main does not ship: ${why}`); process.exit(1); }
}

const r = spawnSync(process.execPath, [fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url)), 'build'], { cwd: root, stdio: 'inherit', env: { ...bundleEnv(process.env), VITE_BUILD: `${branch}@${commit}`, VITE_RELEASE: release, VITE_BUILT: built, VITE_ORGANS_DIGEST: organsId, VITE_PATIENTS: patientsSig, VITE_FIGURE_CODE: figureCode, VITE_NOTES_PAGE: '1' } });
if (r.status !== 0) process.exit(r.status ?? 1);
// (the preview installs under its own name; before the worker, which holds the manifest)
const manifestFile = `${root}dist/manifest.webmanifest`;
writeFileSync(manifestFile, channelManifest(readFileSync(manifestFile, 'utf8'), process.env.VITE_CHANNEL));
// No email address may be in the shipped files (scripts/dist-addresses.mjs); it stops the build on a branch as well as on main, because a published address cannot be taken back.
const da = spawnSync(process.execPath, [fileURLToPath(new URL('./dist-addresses.mjs', import.meta.url)), `${root}dist`], { cwd: root, stdio: 'inherit' });
if (da.status !== 0) process.exit(da.status ?? 1);
// The MIT notices go with the app (About › Licenses links them; audit 10 Dec: the file stayed in the repo, so the shipped app carried none)
copyFileSync(`${root}THIRD-PARTY-NOTICES.md`, `${root}dist/third-party-notices.txt`);
// Rules that style what this app never makes are cut from the BUILT file (scripts/css-unused.mjs; src/ui/styles was pruned once, so this finds what has gone dead since). PPS_NO_CSS_PRUNE=1 skips it.
if (!process.env.PPS_NO_CSS_PRUNE) { const cp = spawnSync(process.execPath, [fileURLToPath(new URL('./css-unused.mjs', import.meta.url)), '--write'], { cwd: root, stdio: 'inherit' }); if (cp.status !== 0) { console.warn('warning: the stylesheet was not pruned; it ships whole'); failed.push('css prune'); if (onMain) { console.error('main does not ship with an unpruned stylesheet'); process.exit(1); } } }
// The figure's data files get content-hashed names under assets/ (scripts/hash-data.mjs): a deploy that does not touch the figure downloads none of them again, and the worker needs no special case for them. A failure stops the build: the page would fetch a name that does not exist.
const hd = spawnSync(process.execPath, [fileURLToPath(new URL('./hash-data.mjs', import.meta.url)), `${root}dist`], { cwd: root, stdio: 'inherit' });
if (hd.status !== 0) process.exit(hd.status ?? 1);
// Every name a page, style sheet or script gives must be a file the build wrote (scripts/dist-refs.mjs): a dangling name is a 404 for every visitor, so it stops the build on a branch as well as on main.
const dr = spawnSync(process.execPath, [fileURLToPath(new URL('./dist-refs.mjs', import.meta.url)), `${root}dist`], { cwd: root, stdio: 'inherit' });
if (dr.status !== 0) process.exit(dr.status ?? 1);
// The baked patients must be read as well as made: the worker's own address for the file, and its keys, are checked in the built output (scripts/check-patients-dist.mjs; stops the build, on a branch too).
const cp2 = spawnSync(process.execPath, [fileURLToPath(new URL('./check-patients-dist.mjs', import.meta.url)), `${root}dist`, patientsSig], { cwd: root, stdio: 'inherit' });
if (cp2.status !== 0) process.exit(cp2.status ?? 1);
// (the decks whose chart numbers a branch build's budget left for the next build: scripts/bake-budget.mjs; preview-live.mjs starts that build)
const leftFile = `${root}public/baked/LEFT`, chartsLeft = existsSync(leftFile) ? readFileSync(leftFile, 'utf8').split('\n').filter(Boolean).length : 0;
// (what was checked, by name: "checks ok" said nothing of the tests and little of the rest)
const checksLine = [typeErrors ? `typecheck ${typeErrors} error${typeErrors === 1 ? '' : 's'}` : 'typecheck ok', lintPlan.label(lint.status), failed.length ? `${failed.join(', ')} failed` : 'bakes ok'].join(', ');
writeFileSync(`${root}dist/build-info.txt`, `version ${release}\nbranch ${branch}\ncommit ${commit}\nbuilt ${new Date().toISOString()}\nchecks ${checksLine}\ntests ${testsVerdict.label}\ncharts_left ${chartsLeft}\n`);
const pw = spawnSync(process.execPath, [fileURLToPath(new URL('./pwa.mjs', import.meta.url)), `${root}dist`, `${commit}`], { cwd: root, stdio: 'inherit' });
if (pw.status !== 0) process.exit(pw.status ?? 1);
// What a first visit downloads before the app is usable (scripts/boot-bytes.mjs, the budget in scripts/boot-budget.json): printed, written to build-info.txt, and a build over the budget fails on main and says so on a branch.
const bb = spawnSync(process.execPath, [fileURLToPath(new URL('./boot-bytes.mjs', import.meta.url)), `${root}dist`, '--check'], { cwd: root, encoding: 'utf8' });
process.stdout.write(bb.stdout ?? ''); process.stderr.write(bb.stderr ?? '');
writeFileSync(`${root}dist/build-info.txt`, `${readFileSync(`${root}dist/build-info.txt`, 'utf8')}boot ${((bb.stdout ?? '').match(/before usable: \d+ files, ([\d,]+) kB/) ?? [])[1] ?? '?'} kB before usable${bb.status === 1 ? ', OVER BUDGET' : ''}\n`);
if (onMain && bb.status === 1) { console.error('main does not ship over its boot-byte budget'); process.exit(1); }
// Source maps never ship (audit H3, 20 Dec): they leave dist/ last, for dist-maps/ (a stack trace is read against them there), and a map or a script naming one that is still in dist/ stops the build.
const nm = spawnSync(process.execPath, [fileURLToPath(new URL('./no-maps.mjs', import.meta.url)), `${root}dist`, '--move', `${root}dist-maps`], { cwd: root, stdio: 'inherit' });
if (nm.status !== 0) process.exit(nm.status ?? 1);
console.log(`built v${release} ${branch}@${commit} → dist/`);
// The plain download page of the printed notes (scripts/notes-site.mjs), after the worker's list is written: the PDFs are never held offline.
const ns = spawnSync(process.execPath, [fileURLToPath(new URL('./notes-site.mjs', import.meta.url)), `${root}dist`], { cwd: root, stdio: 'inherit' });
if (ns.status !== 0) { console.warn('warning: the notes download page was not written'); if (onMain) process.exit(1); }
