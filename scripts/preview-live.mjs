#!/usr/bin/env node
// "Is my push live?" (F5/D5 of the 25 Nov review: a thread reported a fix live while /preview/ still served a build two commits old, after two deploys failed with a GitHub-side 500).
//
//   node scripts/preview-live.mjs [commit]      default: HEAD. Polls /preview/build-info.txt every 10 s until it names the commit; gives up after 11 minutes.
//
// Exit 0 and "live: <commit>" only when the deployed file names the commit (or names a later commit that contains it); exit 1 and "NOT LIVE" (with what is served instead) otherwise. No thread says "live" without this printing it.
// A deploy GitHub never started is started here (2 Dec: GitHub took 16 minutes to start a run for a push, and one push had none after 8): when no Pages run names the commit KICK_AFTER_S
// after the poll begins, the workflow is dispatched once on the preview branch (`gh api`, the same build a push starts; pushes and dispatches share the deploy's concurrency group).
// PREVIEW_INFO_URL overrides the address; PREVIEW_WAIT_S and PREVIEW_EVERY_S shorten the wait. The fetch is curl, so the cloud's proxy settings apply as they do for every other tool.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CONTEXT } from './gate-result.mjs';

export const INFO_URL = 'https://qaddodi.github.io/portal-pressure-sim-3d/preview/build-info.txt';

/** build-info.txt's lines ("commit 1a2b3c4d") as an object; {} for anything unreadable. */
export function parseBuildInfo(text) {
  const out = /** @type {Record<string, string>} */ ({});
  for (const line of String(text ?? '').split('\n')) { const m = /^(\w+) (.*)$/.exec(line.trim()); if (m) out[m[1]] = m[2]; }
  return out;
}
/** Whether the served commit is the wanted one (either may be the longer form of the other; both must be at least 7 characters). */
export function namesCommit(served, want) {
  const a = (served ?? '').trim().toLowerCase(), b = (want ?? '').trim().toLowerCase();
  return a.length >= 7 && b.length >= 7 && (a.startsWith(b) || b.startsWith(a));
}
/** What build-info.txt says was checked, for the live line: failed static checks, and always what is known of the tests ("not verified" is said, never left out). Older builds wrote `checks ok`. */
export const checksNote = (info) => `${info.checks && info.checks !== 'ok' && /fail|error/.test(info.checks) ? `; checks: ${info.checks}` : ''}${info.tests ? `; tests: ${info.tests}` : ''}`;
/** The one line a thread may report: "live: …" only for a match, or for a newer build that CONTAINS the commit (`inside`: git says the wanted commit is an ancestor of the served one; parallel pushes
 *  cancel each other's deploys, so the preview often serves a later commit that carries this work). */
export function verdict(info, want, minutes, inside = false) {
  if (!namesCommit(info.commit, want) && inside) return { live: true, line: `live: ${want} is inside the served build ${info.commit} (built ${info.built ?? 'time unknown'}${checksNote(info)})` };
  if (namesCommit(info.commit, want)) return { live: true, line: `live: ${want} (built ${info.built ?? 'time unknown'}${checksNote(info)})` };
  const serving = info.commit ? `preview serves ${info.commit}${info.built ? ` (built ${info.built})` : ''}` : 'preview build-info.txt could not be read';
  return { live: false, line: `NOT LIVE after ${minutes} min: ${serving}, expected ${want}. The deploy may have failed or still be running: check the Pages run before saying "live".` };
}

export const KICK_AFTER_S = 60, PREVIEW_BRANCH = 'claude/project-thread-ge1swr', REPO = 'qaddodi/portal-pressure-sim-3d';
/** Whether no run among `runs` ({head_sha}) builds the commit or one that contains it (`inside(sha)`): then GitHub never started its deploy and the poll starts one. */
/** @param {{ head_sha: string }[]} runs @param {string} want @param {(sha: string) => boolean} [inside] */
export function kickNeeded(runs, want, inside = () => false) {
  return !runs.some((r) => namesCommit(r.head_sha, want) || inside(r.head_sha));
}
const gh = (...a) => { try { return execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
/** Dispatches the Pages workflow when no run builds the commit; says what it did. Null when nothing was needed or `gh` cannot answer. */
function kick(want) {
  const out = gh('api', `repos/${REPO}/actions/runs?branch=${PREVIEW_BRANCH}&per_page=10`, '--jq', '[.workflow_runs[] | {head_sha}]');
  if (out == null) return null;
  let runs = [];
  try { runs = JSON.parse(out); } catch { return null; }
  if (!kickNeeded(runs, want, (sha) => git('merge-base', '--is-ancestor', want, sha))) return null;
  const ok = gh('api', '-X', 'POST', `repos/${REPO}/actions/workflows/pages.yml/dispatches`, '-f', `ref=${PREVIEW_BRANCH}`) != null;
  return ok ? `no deploy started for ${want} after ${KICK_AFTER_S} s: started one (workflow_dispatch on ${PREVIEW_BRANCH})` : `no deploy started for ${want}, and starting one failed`;
}

/** What a live build says it left: `charts_left` decks' chart numbers were not in the cache it built from (the Bake workflow, .github/workflows/bake.yml, makes them; scripts/bake-budget.mjs). The Bake
 *  workflow runs on every push and starts a deploy when it has added files, so this only asks it to run again (a run in progress is never cancelled by it, one waits) and says so. */
export const chartsLeft = (info) => { const n = Number(info?.['charts_left']); return Number.isFinite(n) && n > 0 ? n : 0; };
function bakeRest(info) {
  const n = chartsLeft(info);
  if (!n) return null;
  const ok = gh('api', '-X', 'POST', `repos/${REPO}/actions/workflows/bake.yml/dispatches`, '-f', `ref=${PREVIEW_BRANCH}`) != null;
  return ok ? `the build left ${n} talk(s)' chart numbers to bake: asked the Bake workflow for them (it starts a deploy when it has added files; until then they are worked out live)` : `the build left ${n} talk(s)' chart numbers to bake, and asking the Bake workflow failed`;
}

/** The server gate's word on a commit, from its statuses (newest first): green, amber, red, or not judged. "Live" alone said nothing about checked. */
export function gateNote(statuses) {
  const s = statuses?.find((x) => x.context === CONTEXT);
  if (!s) return 'gate: no verdict on this build yet (it runs after the deploy; a notes-only push gets none)';
  const word = s.state === 'success' && /^complete\b/.test(s.description ?? '') ? 'green' : s.state === 'failure' || s.state === 'error' ? 'RED' : s.description?.startsWith('PARTIAL') ? 'amber' : s.state === 'pending' ? 'running' : s.state;
  return `gate: ${word}${s.description ? ` (${s.description})` : ''}`;
}
function gateOf(sha) {
  const out = gh('api', `repos/${REPO}/commits/${sha}/statuses?per_page=100`);
  try { return out == null ? 'gate: its status could not be read' : gateNote(JSON.parse(out)); } catch { return 'gate: its status could not be read'; }
}

const fetchInfo = (url) => {
  try { return execFileSync('curl', ['-fsS', '--max-time', '15', '-H', 'Cache-Control: no-cache', `${url}${url.includes('?') ? '&' : '?'}t=${process.hrtime.bigint()}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; }
};
// (is the wanted commit an ancestor of the served one? needs both in this checkout: the served one is fetched once if it is not here yet)
const git = (...a) => { try { execFileSync('git', a, { stdio: 'ignore' }); return true; } catch { return false; } };
const containedIn = (want, served, branch) => {
  if (!served || !/^[0-9a-f]{7,40}$/i.test(served)) return false;
  if (!git('cat-file', '-e', `${served}^{commit}`) && branch) git('fetch', '-q', 'origin', branch);
  return git('merge-base', '--is-ancestor', want, served);
};
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const want = process.argv[2] || execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim();
  const url = process.env.PREVIEW_INFO_URL || INFO_URL;
  const waitS = Number(process.env.PREVIEW_WAIT_S) || 660, everyS = Number(process.env.PREVIEW_EVERY_S) || 10;
  const t0 = process.hrtime.bigint();
  const elapsedS = () => Number((process.hrtime.bigint() - t0) / 1_000_000_000n);
  let info = /** @type {Record<string, string>} */ ({}), kicked = false;
  for (;;) {
    info = parseBuildInfo(fetchInfo(url));
    if (namesCommit(info.commit, want) || elapsedS() >= waitS || containedIn(want, info.commit, info.branch)) break;
    if (!kicked && elapsedS() >= KICK_AFTER_S && !process.env.PREVIEW_INFO_URL) { kicked = true; const said = kick(want); if (said) console.log(said); }
    await sleep(everyS * 1000);
  }
  const v = verdict(info, want, Math.round(elapsedS() / 60), !namesCommit(info.commit, want) && containedIn(want, info.commit, info.branch));
  console.log(v.line);
  if (v.live && !process.env.PREVIEW_INFO_URL) { console.log(gateOf(info.commit)); const said = bakeRest(info); if (said) console.log(said); }
  process.exit(v.live ? 0 : 1);
}
