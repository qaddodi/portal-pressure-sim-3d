// What a gate run reports, as plain data: pre-push.mjs writes it (--json), scripts/ci-gate.mjs reads it, posts it on the commit and prints it, scripts/gate-record.mjs reads it back before main ships.
// Pure functions only (tests/ci-gate.test.ts pins them): nothing here touches git, the network or the disk.

/** The status context the server gate writes on a commit, and the one main's release gate reads. */
export const CONTEXT = 'gate/quality';

/** The longest the server's gate may run, seconds (ci-gate.mjs hands it to pre-push as --cap). After a red streak the diff against the last green is large and every test that names a changed
 *  file runs: 634 files took the runner past 1,500 s on 21 Dec, so no run could end and none could turn green. An ordinary push still ends in five minutes. */
export const CAP_SECONDS = 5400;

/** How long the server gate's `plan` waits for the commit's chart bake, so the gate judges once and complete (owner, 22 Dec). */
export const BAKE_WAIT_SECONDS = 1500;

/** The Bake runs of one commit: 'none' (not started, or a push the bake ignores), 'busy', or 'done' (finished, whatever it made). */
export const bakeState = (runs) => (!runs?.length ? 'none' : runs.some((r) => r.status !== 'completed') ? 'busy' : 'done');

/** NOT RUN lists that make a run PARTIAL: stale chart data, and files a late run never started (25 Dec: those read green before). The other lists are by design and are only named. */
export function gateResult(o) {
  const notRun = { charts: [], late: [], deep: [], slow: [], budget: [], sweeps: [], treeWide: [], ...o.notRun };
  const names = (l) => l.map((x) => (typeof x === 'string' ? x : x.file ?? String(x)));
  const flat = Object.fromEntries(Object.entries(notRun).map(([k, v]) => [k, names(v)]));
  const partial = flat.charts.length > 0 || flat.late.length > 0;
  return {
    version: 1, ok: !!o.ok, partial, base: o.base ?? '', fork: o.fork ?? '', changed: o.changed ?? 0, ran: o.ran ?? 0, seconds: Math.round(o.seconds ?? 0),
    checks: o.checks ?? {}, failed: o.failed ?? [], failedQuarantined: o.failedQuarantined ?? [], passedQuarantined: o.passedQuarantined ?? [],
    quarantineExpired: o.quarantineExpired ?? [], staleDecks: o.staleDecks ?? 0, notRun: flat, stopwatch: o.stopwatch ?? [],
  };
}

/** One result from the shards of a run (`count` of them). A share that did not report, or a list the shards did not cover between them, is a failure: what never ran is never read as green. */
export function mergeShards(results, count) {
  const got = results.filter((r) => r?.shard);
  const all = (k) => [...new Set(got.flatMap((r) => r[k] ?? []))];
  const failed = all('failed');
  const missing = Array.from({ length: count }, (_, i) => i + 1).filter((i) => !got.some((r) => r.shard.index === i));
  for (const i of missing) failed.push(`shard ${i} did not finish`);
  const files = got.flatMap((r) => r.shard.files);
  if (new Set(got.map((r) => r.shard.plan)).size > 1) failed.push('the shards planned different test lists');
  else if (!missing.length && (files.length !== got[0].shard.planned || new Set(files).size !== files.length)) failed.push('the shards did not cover the planned list');
  const checks = Object.assign({}, ...got.map((r) => r.checks));
  if (!missing.includes(1) && [checks.typecheck, checks.lint].some((v) => typeof v !== 'boolean')) failed.push('the typecheck or the lint was not run');
  const lists = [...new Set(got.flatMap((r) => Object.keys(r.notRun)))];
  const most = (k) => Math.max(0, ...got.map((r) => r[k]));
  return {
    ...gateResult({
      ok: got.every((r) => r.ok) && !failed.length, failed, failedQuarantined: all('failedQuarantined'), passedQuarantined: all('passedQuarantined'), quarantineExpired: all('quarantineExpired'), stopwatch: all('stopwatch'),
      base: got[0]?.base, fork: got[0]?.fork, changed: most('changed'), ran: got.reduce((n, r) => n + r.ran, 0), seconds: most('seconds'), checks, staleDecks: most('staleDecks'),
    }),
    notRun: Object.fromEntries(lists.map((k) => [k, [...new Set(got.flatMap((r) => r.notRun[k] ?? []))]])),
    partial: got.some((r) => r.partial),
  };
}

/** One line per list that was left out, so a run that left things out says what and how many. */
export function notRunLines(r) {
  const why = { charts: 'read the baked chart data, which is stale', late: 'not started before the run ran out of time', deep: 'reach the change deeper than the depth budget', slow: 'too long to run on a push', budget: 'past the time budget', sweeps: 'sweeps over their time limit', treeWide: 'slow tree-wide tests (tests/global-slow.json)' };
  return Object.entries(why).filter(([k]) => r.notRun[k]?.length).map(([k, w]) => `${r.notRun[k].length} test file(s) ${w}: ${r.notRun[k].slice(0, 6).join(', ')}${r.notRun[k].length > 6 ? ', ...' : ''}`);
}

/** GitHub commit status for a result: red for a failure, amber (pending) for PARTIAL so it never reads as green, green for a complete run. The description is cut to the 140 characters GitHub keeps. */
export function statusFor(r) {
  const cut = (s) => (s.length > 140 ? `${s.slice(0, 137)}...` : s);
  const badChecks = Object.keys(r.checks).filter((k) => r.checks[k] === false);
  if (!r.ok) return { state: 'failure', description: cut(`FAILED: ${[...badChecks, ...r.failed].join(', ') || 'see the run'}`) };
  if (r.partial) return { state: 'pending', description: cut(`PARTIAL: ${partialReasons(r).join('; ')}; ${r.notRun.charts.length ? 're-run when the bake lands' : 'push again or re-run the gate'}`) };
  return { state: 'success', description: cut(`complete: ${r.ran} test file(s), typecheck and lint ok${r.failedQuarantined.length ? `, ${r.failedQuarantined.length} known red (quarantined)` : ''}`) };
}

/** Why a run is PARTIAL, as words: stale chart data, and files the time ran out on. */
export function partialReasons(r) {
  const charts = r.notRun.charts.length, late = r.notRun.late?.length ?? 0;
  return [charts ? `${charts} chart-data test file(s) not run, ${r.staleDecks} deck(s) of baked numbers stale` : '', late ? `${late} test file(s) not started in time` : ''].filter(Boolean);
}

/** Red in the last full run that no quarantine entry owns fails the run: a known-red list that cannot block is not a list (25 Dec). */
export function withRecord(result, rec) {
  if (!rec?.unaccounted.length) return result;
  const why = rec.unaccounted.map((f) => `${f} (red in tests-status.json, nobody owns it: fix and record it as rechecked, or quarantine it)`);
  return { ...result, ok: false, failed: [...result.failed, ...why] };
}

/** The browser job's own result (gate.yml): anything but success fails the run, a job that never reported included. */
export function withBrowser(result, state) {
  if (state === 'success') return result;
  return { ...result, ok: false, failed: [...result.failed, `browser check (${state || 'did not report'}: the browser jobs' logs name the faults)`] };
}

/** Whether a recorded status is a complete green run (the only thing main accepts). */
export const isComplete = (s) => !!s && s.state === 'success' && /^complete\b/.test(s.description ?? '');

// A record failure is accounted for when an active quarantine entry owns it or a later re-run (`rechecked`) passed; the rest is unaccounted, named in every summary, never a block.
export function reconcileRecord(record, active) {
  const re = record?.rechecked?.results ?? {};
  const files = [...new Set((record?.failures ?? []).map((f) => f.file))];
  const unaccounted = [], quarantined = [], fixed = [];
  for (const f of files) {
    if (active.has(f)) quarantined.push(f);
    else if (re[f] === 'pass' || re[f] === 'removed') fixed.push(f);
    else unaccounted.push(f);
  }
  const stillRed = Object.entries(re).filter(([f, v]) => v === 'fail' && !active.has(f)).map(([f]) => f);
  for (const f of stillRed) if (!unaccounted.includes(f)) unaccounted.push(f);
  return { unaccounted, quarantined, fixed, commit: record?.commit ?? '', recheckedAt: record?.rechecked?.at ?? '' };
}

/** The Markdown of the run's summary page: the verdict first, then what was left out and what the record still owes. */
export function summaryMarkdown(r, rec, extra = /** @type {{ lines?: string[], [key: string]: unknown }} */ ({})) {
  const st = statusFor(r);
  const head = !r.ok ? '## Gate FAILED' : r.partial ? '## Gate PARTIAL (not a green run)' : '## Gate complete';
  const out = [head, '', `${st.description}`, '', `Judged against \`${(r.base || '?').slice(0, 9)}\`; ${r.changed} changed file(s), ${r.ran} test file(s) run in ${r.seconds} s.`];
  if (r.failed.length) out.push('', `**Failed:** ${r.failed.join(', ')}`);
  if (r.failedQuarantined.length) out.push('', `**Known red (quarantined, did not fail the run):** ${r.failedQuarantined.join(', ')}`);
  if (r.passedQuarantined.length) out.push('', `**Quarantined and passing, delete their entries:** ${r.passedQuarantined.join(', ')}`);
  if (r.quarantineExpired.length) out.push('', `**Quarantine expired (ordinary tests again):** ${r.quarantineExpired.join(', ')}`);
  if (r.stopwatch?.length) out.push('', '**Stopwatch warnings (timing only, did not fail the run):**', ...r.stopwatch.map((l) => `- ${l}`));
  const nr = notRunLines(r);
  if (nr.length) out.push('', '**Not run here:**', ...nr.map((l) => `- ${l}`));
  if (rec) {
    out.push('', `**Last full-suite record** (${rec.commit || 'no commit'}${rec.recheckedAt ? `, failing files re-run at ${rec.recheckedAt}` : ''}): ${rec.unaccounted.length ? `${rec.unaccounted.length} red file(s) nobody owns: ${rec.unaccounted.join(', ')}. Fix each or quarantine it (an owner and an expiry), so the known red is one list.` : 'every red file is fixed or quarantined with an owner.'}`);
  }
  for (const l of extra.lines ?? []) out.push('', l);
  return `${out.join('\n')}\n`;
}

/** HEAD's ancestors, newest first, through every parent: a merge thread's first parents skip the preview's own green commits (22 Dec). */
export const ancestorsOf = (git, head, n = 200) => git('rev-list', '--date-order', '-n', String(n + 1), head).split('\n').filter(Boolean).slice(1);

/** The commit the run is judged against: the newest earlier commit that has a complete green gate status, else what the push replaced, else the parent. `shas` are HEAD's ancestors, newest first. */
export function gateBase({ shas, isGreen, before = '', has = /** @type {(sha: string) => boolean} */ (() => true) }) {
  const green = shas.find((s) => isGreen(s));
  if (green) return green;
  if (before && !/^0+$/.test(before) && has(before)) return before;
  return shas[0] ?? '';
}

/** The banner a PARTIAL run ends with, so a run that did not check everything cannot read as a clean pass (empty for a complete run). */
export function partialBanner(r) {
  if (!r.partial) return '';
  const bar = '='.repeat(100);
  const fix = r.notRun.charts.length ? 'Run `node scripts/bake-cache.mjs refresh` or `npm run pre-push -- --bake`, then the gate again,' : 'Run the gate again (`--deep` runs the rest locally)';
  return [bar, `PARTIAL, NOT FULLY CHECKED: ${partialReasons(r).join('; ')}.`, `${fix} before you call this push checked. \`--strict\` makes this a failure.`, bar].join('\n');
}

/** The line that says where the last full run's red stands against the one list of known red (empty when the record is absent or all of it is accounted for). */
export function knownRedLine(rec) {
  if (!rec || (!rec.unaccounted.length && !rec.quarantined.length)) return '';
  return `the last full run (${rec.commit || '?'}${rec.recheckedAt ? `, failing files re-run at ${rec.recheckedAt}` : ''}): ${rec.quarantined.length} red file(s) quarantined, ${rec.fixed.length} re-run green, ${rec.unaccounted.length} nobody owns${rec.unaccounted.length ? `: ${rec.unaccounted.join(', ')}` : ''}`;
}

/** The files the active quarantine owns: each entry's own test file and any shared suite file it names in `covers` (a record can name the suite file a test file runs). */
export const quarantineFiles = (active) => new Set([...active].flatMap(([f, e]) => [f, ...(Array.isArray(e?.covers) ? e.covers : [])]));
