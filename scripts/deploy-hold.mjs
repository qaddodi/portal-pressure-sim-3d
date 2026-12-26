#!/usr/bin/env node
// Holds the preview deploy while its chart numbers are being baked (13 Dec 2026, the owner: "no slide may compute charts live, ever, including after a repin").
//
// An engine re-pin makes all 49 decks' chart files stale at once, and the Bake workflow (.github/workflows/bake.yml) needs about 13 minutes to make them again. A deploy that ran in those minutes published a
// build whose every chart was worked out live in the learner's page: his run of f485b9bd (11:25 UTC, a re-pin) took 55 s on Landmark trials 14 ("a chart on a card is still working out the patient on screen")
// and 9 to 11 s on HVPG 17, Ascites 22 and Hyperdynamic 9, whose states and charts were live too. So the deploy asks first: when the files for this commit are not all in the cache and a Bake run is going or waiting,
// the deploy publishes nothing (the preview keeps the build before it, whose files match its own engine); the Bake run starts a deploy of the branch tip the moment it has saved the files
// (bake.yml `Start a deploy of the branch tip`). When no Bake run is going or waiting (it failed, or never started), the deploy publishes as it was (a stale deck is slower, not wrong) and starts one.
//
//   node scripts/deploy-hold.mjs        writes `held=true|false` to $GITHUB_OUTPUT (and prints it); needs GH_TOKEN and GITHUB_REPOSITORY for the Bake runs
import { spawnSync, execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { INFO_URL, parseBuildInfo } from './preview-live.mjs';

/** What the deploy does: `left` decks whose files are not in the cache for this commit, `active` Bake runs going or waiting. Hold only when decks are left AND a Bake run will bring them. */
export function decide({ left, active, newer = false }) {
  // (20 Dec: a finished Bake run deploys the commit it baked; a newer push may have gone live while that deploy waited, and the preview never steps back)
  if (newer) return { held: true, startBake: false, why: 'the preview already serves a newer build: this older commit publishes nothing' };
  if (!(left > 0)) return { held: false, startBake: false, why: 'every deck\'s chart numbers are in the cache: the deploy publishes' };
  if (active > 0) return { held: true, startBake: false, why: `${left} deck(s) not baked yet and a Bake run is going or waiting: the deploy publishes nothing, the Bake run starts one when it has saved them` };
  return { held: false, startBake: true, why: `${left} deck(s) not baked and no Bake run going or waiting: the deploy publishes as it is (those decks work out live) and starts a Bake run` };
}

/** A push to main: its run cannot read the preview's chart caches, so a run on the preview branch publishes the release (25 Dec: the merge published nothing). */
export const handsOver = (ref) => ref === 'refs/heads/main';

/** Whether the served build is newer than this commit: GitHub's compare of this commit with the served one says `ahead`. Anything else (same, behind, diverged, unknown) publishes. */
export const servedIsNewer = (compareStatus) => compareStatus === 'ahead';

/** How many decks `public/baked/LEFT` names (none: 0). */
export const leftCount = (text) => String(text ?? '').split('\n').filter(Boolean).length;

const gh = (...a) => { try { return execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
/** Bake runs going or waiting; null when GitHub cannot say (then the deploy publishes: never a frozen preview on a failed question). */
function activeBakes(repo) {
  let n = 0;
  for (const status of ['in_progress', 'queued']) {
    const t = gh('api', `repos/${repo}/actions/workflows/bake.yml/runs?status=${status}&per_page=1`, '--jq', '.total_count');
    if (t == null) return null;
    n += Number(t) || 0;
  }
  return n;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url)), repo = process.env.GITHUB_REPOSITORY ?? '';
  // (a dispatch that fails falls through, so the run still decides for itself)
  if (repo && handsOver(process.env.GITHUB_REF) && gh('api', '-X', 'POST', `repos/${repo}/actions/workflows/pages.yml/dispatches`, '-f', 'ref=claude/project-thread-ge1swr') != null) {
    console.log('deploy hold: main moved; started a deploy on the preview branch, which holds the chart caches, to publish it');
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'held=true\n');
    process.exit(0);
  }
  // (the same clean-up and count the build makes: files of another engine out, what is missing named in LEFT)
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./bake-charts.mjs', import.meta.url)), '--none'], { cwd: root, stdio: 'inherit' });
  const leftFile = `${root}public/baked/LEFT`;
  const left = r.status === 0 && existsSync(leftFile) ? leftCount(readFileSync(leftFile, 'utf8')) : 0;
  let active = left > 0 && repo ? activeBakes(repo) : 0;
  // (a push starts the Bake run and the deploy together: the run may not be listed yet when this asks, so a miss is asked once more after a pause)
  if (left > 0 && active === 0) { spawnSync('sleep', ['20']); active = repo ? activeBakes(repo) : 0; }
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const served = parseBuildInfo(await fetch(INFO_URL, { signal: AbortSignal.timeout(10000) }).then((r) => (r.ok ? r.text() : ''), () => '')).commit;
  const newer = !!(repo && served && servedIsNewer(gh('api', `repos/${repo}/compare/${head}...${served}`, '--jq', '.status')));
  const d = newer ? decide({ left, active: active ?? 0, newer }) : active == null ? { held: false, startBake: false, why: 'GitHub could not say whether a Bake run is going: the deploy publishes' } : decide({ left, active });
  console.log(`deploy hold: ${d.why}`);
  if (d.startBake && repo) gh('api', '-X', 'POST', `repos/${repo}/actions/workflows/bake.yml/dispatches`, '-f', 'ref=claude/project-thread-ge1swr');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `held=${d.held}\n`);
  process.exit(0);
}
