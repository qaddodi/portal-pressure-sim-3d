#!/usr/bin/env node
// The server-side gate (Gate workflow, 20 Dec audit H1): the same checks as `npm run pre-push`, run on the runner where `--no-verify` cannot skip them, plus the four core walks.
// It judges the push against the newest earlier commit that has a complete green status, writes the result on the commit (`gate/quality`) and in the run's summary, and never calls a PARTIAL run green.
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readQuarantine } from './gate-lib.mjs';
import { CAP_SECONDS, CONTEXT, gateBase, gateResult, isComplete, reconcileRecord, statusFor, summaryMarkdown } from './gate-result.mjs';
import { codeTree } from './gate-record.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).trim();
const env = process.env;
const repo = env.GITHUB_REPOSITORY ?? '', token = env.GITHUB_TOKEN ?? '', head = git('rev-parse', 'HEAD');
const send = async (path, init = {}) => fetch(`https://api.github.com/repos/${repo}/${path}`, { ...init, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'ci-gate', ...init.headers } });
// (a socket kept idle through the 5-minute run is dead by the time the result is posted: EPIPE on 20 Dec, so a failed request is made again on a fresh one)
const api = async (path, init = {}) => { for (let i = 1; ; i++) { try { return await send(path, init); } catch (e) { if (i >= 4) throw e; await new Promise((r) => setTimeout(r, 2000 * i)); } } };
const statusOf = async (sha) => { const r = await api(`commits/${sha}/statuses?per_page=100`); return r.ok ? ((await r.json()).find((s) => s.context === CONTEXT) ?? null) : null; };
const out = (text) => { console.log(text); if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${text}\n`); };

// the base: the newest ancestor with a complete green status (a cancelled or amber run covers nothing), else what the push replaced
const ancestors = git('rev-list', '--first-parent', '-n', '60', `${head}^`).split('\n').filter(Boolean);
const greens = new Set();
if (token && repo) for (const sha of ancestors) { if (isComplete(await statusOf(sha))) { greens.add(sha); break; } }
const has = (sha) => { try { git('cat-file', '-e', `${sha}^{commit}`); return true; } catch { return false; } };
const base = gateBase({ shas: ancestors, isGreen: (s) => greens.has(s), before: env.GATE_BEFORE ?? '', has });
console.log(`gate: judging ${head.slice(0, 9)} against ${base.slice(0, 9) || '(nothing)'}${greens.size ? ' (the newest complete green gate)' : ' (no complete green gate found: the push before, or the parent)'}`);

// the restored chart numbers decide whether the tests that read them can run; stale ones make the run PARTIAL (named, amber), never a silent pass
const resultFile = `${env.RUNNER_TEMP ?? '/tmp'}/gate-result.json`;
const run = spawnSync(process.execPath, ['scripts/pre-push.mjs', '--base', base || 'HEAD~1', '--core', '--json', resultFile, '--budget', '420', '--cap', String(CAP_SECONDS), '--test-timeout', '240'], { cwd: root, stdio: 'inherit', env: { ...env, PPS_BASE: '' } });
let result;
try { result = JSON.parse(readFileSync(resultFile, 'utf8')); } catch { result = gateResult({ ok: false, failed: ['the gate did not finish (no result file)'], base }); }
if (run.status !== 0) result.ok = false;

// the record of the last full run, reconciled with the one list of known red
const today = new Date().toISOString().slice(0, 10);
const q = readQuarantine(JSON.parse(readFileSync(`${root}tests/quarantine.json`, 'utf8')), today, (f) => existsSync(`${root}${f}`));
let rec = null;
try { rec = reconcileRecord(JSON.parse(readFileSync(`${root}tests-status.json`, 'utf8')), new Set(q.active.keys())); } catch { /* no record: nothing to reconcile */ }

const st = statusFor(result);
out(summaryMarkdown(result, rec));
if (result.partial) console.log(`::warning title=Gate PARTIAL::${st.description}`);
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
