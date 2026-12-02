// A node:test reporter that writes ONE json file of what each test file did: how many tests passed, failed and were skipped, and the name and reason of every skip.
// scripts/tests-daily.mjs runs it beside the TAP reporter (--test-reporter-destination), because TAP names no file for a passing or a skipped test, and a gate that skips must be seen
// (review 2 Dec, F-06). Pure parts are in scripts/tests-status.mjs (`skipReport`), so tests/tests-status.test.ts can pin them.
export default async function* tapeOfFiles(source) {
  const files = {};
  for await (const e of source) {
    if (e.type !== 'test:pass' && e.type !== 'test:fail') continue;
    const d = e.data;
    if (!d.file || d.todo) continue;
    // (a subtest that has subtests of its own is a suite: only the tests themselves are counted, and a test that failed because a child did is counted by the child)
    const f = (files[d.file] ??= { pass: 0, fail: 0, skip: 0, skips: [] });
    const skipped = d.skip !== undefined && d.skip !== false;
    if (skipped) { f.skip++; f.skips.push({ name: d.name, reason: typeof d.skip === 'string' ? d.skip : '' }); }
    else if (e.type === 'test:pass') f.pass++;
    else f.fail++;
  }
  yield `${JSON.stringify({ files })}\n`;
}
