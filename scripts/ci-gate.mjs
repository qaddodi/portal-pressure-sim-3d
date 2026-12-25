#!/usr/bin/env node
// The server-side gate (Gate workflow, 20 Dec audit H1): `npm run pre-push` plus the core walks, where `--no-verify` cannot skip them, split over runners (docs/ci-gate.md).
// Run as `plan`, then `shard i/N --base <ref>` on every runner, then `verdict N`, which writes the status `gate/quality`; a PARTIAL run is never called green.
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { readQuarantine } from './gate-lib.mjs';
import { BAKE_WAIT_SECONDS, CAP_SECONDS, CONTEXT, ancestorsOf, bakeState, gateBase, gateResult, isComplete, mergeShards, reconcileRecord, statusFor, summaryMarkdown, withBrowser, withRecord } from './gate-result.mjs';
import { codeTree } from './gate-record.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).trim();
const env = process.env;
const repo = env.GITHUB_REPOSITORY ?? '', token = env.GITHUB_TOKEN ?? '', head = git('rev-parse', 'HEAD');
const send = async (path, init = /** @type {RequestInit} */ ({})) => fetch(`https://api.github.com/repos/${repo}/${path}`, { ...init, headers: { authorization: `Bearer ${token}`,
  accept: 'application/vnd.github+json', 'user-agent': 'ci-gate', ...init.headers } });
// (a socket kept idle through a long run is dead by the time it is used again: EPIPE on 20 Dec, so a failed request is made again on a fresh one)
const api = async (path, init = {}) => { for (let i = 1; ; i++) { try { return await send(path, init); } catch (e) { if (i >= 4) throw e; await new Promise((r) => setTimeout(r, 2000 * i)); } } };
const statusOf = async (sha) => { const r = await api(`commits/${sha}/statuses?per_page=100`); return r.ok ? ((await r.json()).find((s) => s.context === CONTEXT) ?? null) : null; };
const out = (text) => { console.log(text); if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${text}\n`); };
const output = (name, value) => { if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `${name}=${value}\n`); else console.log(`${name}=${value}`); };

/** Waits for the commit's own chart bake, so the shards read current numbers. A push the bake ignores has no run: three looks, then on. */
async function waitForBake() {
  if (!token || !repo) return;
  const until = Date.now() + BAKE_WAIT_SECONDS * 1000;
  for (let none = 0; ;) {
    const r = await api(`actions/workflows/bake.yml/runs?head_sha=${head}&per_page=20`);
    if (!r.ok) return console.log(`gate: the bake's runs could not be read (${r.status}): not waiting`);
    const state = bakeState((await r.json()).workflow_runs);
    if (state === 'done') return console.log('gate: the chart bake of this commit is finished');
    if (state === 'none' && ++none >= 3) return console.log('gate: no chart bake for this commit');
    if (Date.now() > until) return console.log(`gate: the chart bake is still running after ${BAKE_WAIT_SECONDS} s: judging without it (a PARTIAL run is made again when it lands)`);
    await new Promise((done) => setTimeout(done, state === 'none' ? 10_000 : 20_000));
  }
}

/** The base: the newest ancestor with a complete green status (a cancelled or amber run covers nothing), else what the push replaced. */
async function plan() {
  await waitForBake();
  const ancestors = ancestorsOf(git, head);
  const greens = new Set();
  if (token && repo) for (const sha of ancestors) { if (isComplete(await statusOf(sha))) { greens.add(sha); break; } }
  const has = (sha) => { try { git('cat-file', '-e', `${sha}^{commit}`); return true; } catch { return false; } };
  const base = gateBase({ shas: ancestors, isGreen: (s) => greens.has(s), before: env.GATE_BEFORE ?? '', has });
  console.log(`gate: judging ${head.slice(0, 9)} against ${base.slice(0, 9) || '(nothing)'}${greens.size ? ' (the newest complete green gate)' : ' (no complete green gate found: the push before, or the parent)'}`);
  output('head', head);
  output('base', base || 'HEAD~1');
}

/** One share of the run. The result goes on as a job output (packed: the lists of what was not run are long), so a run stores no artifact. */
function shard(share) {
  const at = process.argv.indexOf('--base');
  const resultFile = `${env.RUNNER_TEMP ?? '/tmp'}/gate-result.json`;
  const run = spawnSync(process.execPath, ['scripts/pre-push.mjs', '--shard', share, '--base', process.argv[at + 1], '--core', '--json', resultFile, '--budget', '420', '--cap', String(CAP_SECONDS), '--test-timeout', '600'],
    { cwd: root, stdio: 'inherit', env: { ...env, PPS_BASE: '' } });
  let result;
  // (no result file: the share did not finish, and the verdict says so)
  try { result = JSON.parse(readFileSync(resultFile, 'utf8')); } catch { process.exit(1); }
  if (run.status !== 0) result.ok = false;
  output(`r${share.split('/')[0]}`, gzipSync(JSON.stringify(result)).toString('base64'));
  process.exit(result.ok ? 0 : 1);
}

async function verdict(count) {
  const unpack = (text) => { try { return JSON.parse(gunzipSync(Buffer.from(text, 'base64')).toString()); } catch { return null; } };
  const shares = Array.from({ length: count }, (_, i) => unpack(env[`GATE_R${i + 1}`] ?? ''));
  const merged = count ? mergeShards(shares, count) : gateResult({ ok: false, failed: ['the gate did not run'] });

  // the record of the last full run, reconciled with the one list of known red
  const today = new Date().toISOString().slice(0, 10);
  const q = readQuarantine(JSON.parse(readFileSync(`${root}tests/quarantine.json`, 'utf8')), today, (f) => existsSync(`${root}${f}`));
  let rec = null;
  try { rec = reconcileRecord(JSON.parse(readFileSync(`${root}tests-status.json`, 'utf8')), new Set(q.active.keys())); } catch { /* no record: nothing to reconcile */ }

  const result = withBrowser(withRecord(merged, rec), env.GATE_BROWSER ?? '');
  const st = statusFor(result);
  const lines = shares.map((s, i) => (s ? `Runner ${i + 1}: ${s.ran} test file(s) in ${s.seconds} s${s.failed.length ? `, failed: ${s.failed.join(', ')}` : ''}` : `Runner ${i + 1}: did not finish`));
  out(summaryMarkdown(result, rec, { lines: [lines.join('  \n')] }));
  if (result.partial) console.log(`::warning title=Gate PARTIAL::${st.description}`);
  for (const line of result.stopwatch) console.log(`::warning title=Stopwatch::${line}`);
  if (token && repo) {
    const r = await api(`statuses/${head}`, { method: 'POST', body: JSON.stringify({ state: st.state, context: CONTEXT, description: st.description, target_url: env.GITHUB_SERVER_URL ? `${env.GITHUB_SERVER_URL}/${repo}/actions/runs/${env.GITHUB_RUN_ID}` : undefined }) });
    console.log(`gate: status ${st.state} written on ${head.slice(0, 9)} (${r.status})`);
    // a complete gate on the code main holds starts main's deploy again (main was refused while this ran)
    if (st.state === 'success') {
      try {
        git('fetch', '--quiet', 'origin', 'main');
        const sameAsMain = codeTree(git('ls-tree', '-r', 'FETCH_HEAD')) === codeTree(git('ls-tree', '-r', head));
        if (sameAsMain) console.log(`gate: main holds this code; deploy started (${(await api('actions/workflows/pages.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'claude/project-thread-ge1swr' }) })).status})`);
      } catch { /* (main may not exist yet or may differ: nothing to start) */ }
    }
  }
  process.exit(result.ok ? 0 : 1);
}

const [mode, arg] = process.argv.slice(2);
if (mode === 'plan') await plan();
else if (mode === 'shard') shard(arg);
else if (mode === 'verdict') await verdict(Number(arg));
else { console.error('ci-gate: plan, shard i/N --base <ref>, or verdict N'); process.exit(2); }
