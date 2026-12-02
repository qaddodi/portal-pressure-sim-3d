// The nightly record's pure parts (the ten-out-of-ten plan, move 4): one row a night, green or red, kept in `tests-record.json` and shown in `docs/nightly-record.md`.
// scripts/nightly-check.mjs makes the rows; tests/nightly-record.test.ts pins these.

/** Rows kept in tests-record.json (about three months of nights). */
export const KEEP_ROWS = 90;
/** Rows shown in docs/nightly-record.md. */
export const SHOW_ROWS = 30;
/** The four checks (every talk since 1 Dec, tests/core-walk.ts ALL_TALKS), as test files: what a row's `core` names, in the order they are shown. */
export const CORE_CHECKS = [
  { file: 'tests/card-box-sequences.test.ts', name: 'No size change' },
  { file: 'tests/key-fits-card.test.ts', name: 'Nothing outside its card' },
  { file: 'tests/catheter-ring-turns.test.ts', name: 'Every tube smooth' },
  { file: 'tests/core-asks-nothing.test.ts', name: 'Nothing asks unprompted' },
];

/** One night's row from the core checks' results (`{ [file]: { ok, seconds } }`) and tests-status.json (`status`). Green means every core check passed, the full suite had 0 failing AND nothing skipped that tests/may-skip.json does not allow. */
export function rowOf(core, status, now = new Date()) {
  const coreOk = CORE_CHECKS.every((c) => core[c.file]?.ok === true);
  const full = status && Number.isInteger(status.failing) ? status.failing : null;
  // (a status with no skip result vouches for nothing: -1 and not 0)
  const unexpected = Number.isInteger(status?.unexpectedSkipsTotal) ? status.unexpectedSkipsTotal : -1;
  return {
    date: (status?.date ?? now.toISOString()),
    commit: String(status?.commit ?? ''),
    result: coreOk && full === 0 && unexpected === 0 ? 'green' : 'red',
    core: Object.fromEntries(CORE_CHECKS.map((c) => [c.file, core[c.file]?.ok === true])),
    total: status?.total ?? null,
    failing: full,
    minutes: status?.minutes ?? null,
    skipped: Number.isInteger(status?.skipped) ? status.skipped : null,
    unexpectedSkips: unexpected,
    skipNames: (status?.unexpectedSkips ?? []).slice(0, 20).map((k) => ({ file: k.file, name: k.name, reason: k.reason })),
    failures: (status?.failures ?? []).slice(0, 20).map((f) => ({ file: f.file, line: f.line, name: f.name })),
  };
}

/** The record with the row added (newest first), one row for a commit and a date: a second run of the same night at the same commit replaces it. */
export function addRow(rows, row) {
  const day = (r) => String(r.date).slice(0, 10);
  const rest = (rows ?? []).filter((r) => !(r.commit === row.commit && day(r) === day(row)));
  return [row, ...rest].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, KEEP_ROWS);
}

/** Eastern time for a date, as the owner reads it ("28 Nov 11:40 PM"). */
export function easternOf(iso) {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return String(iso);
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(d);
  const p = Object.fromEntries(f.map((x) => [x.type, x.value]));
  return `${p.day} ${p.month} ${p.hour}:${p.minute} ${p.dayPeriod}`;
}

/** docs/nightly-record.md: is it green, one table, and what failed in the newest night. */
export function renderRecord(rows) {
  const out = ['# Nightly record', '',
    'One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.', ''];
  if (!rows.length) return [...out, 'No night has run yet.', ''].join('\n');
  const head = rows[0];
  out.push(`**Latest: ${head.result.toUpperCase()}** at ${head.commit || '(no commit)'}, ${easternOf(head.date)}.`, '');
  out.push(`| Night | Commit | Result | ${CORE_CHECKS.map((c) => c.name).join(' | ')} | Full suite | Skips |`, `| --- | --- | --- | ${CORE_CHECKS.map(() => '---').join(' | ')} | --- | --- |`);
  for (const r of rows.slice(0, SHOW_ROWS)) {
    const full = r.failing == null ? 'no run' : `${r.failing} failing of ${r.total}${r.minutes != null ? ` (${r.minutes} min)` : ''}`;
    const skips = r.skipped == null ? 'not recorded' : r.unexpectedSkips > 0 ? `${r.skipped} (${r.unexpectedSkips} UNEXPECTED)` : r.unexpectedSkips < 0 ? `${r.skipped} (not checked)` : String(r.skipped);
    out.push(`| ${easternOf(r.date)} | ${r.commit} | ${r.result === 'green' ? 'GREEN' : 'RED'} | ${CORE_CHECKS.map((c) => (r.core?.[c.file] ? 'pass' : 'FAIL')).join(' | ')} | ${full} | ${skips} |`);
  }
  if (head.failures?.length) {
    out.push('', `## Failing in the latest night (${head.failures.length}${head.failing > head.failures.length ? ` of ${head.failing}` : ''})`, '');
    for (const f of head.failures) out.push(`- \`${f.file || '(no file)'}${f.line ? `:${f.line}` : ''}\`  ${f.name}`);
  }
  if (head.skipNames?.length) {
    out.push('', `## Skipped in the latest night, and not allowed to (${head.unexpectedSkips})`, '');
    for (const k of head.skipNames) out.push(`- \`${k.file}\`  ${k.name}  (${k.reason})`);
  }
  return [...out, ''].join('\n');
}
