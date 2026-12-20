// A node:test reporter for the pre-push gate: one JSON line per finished test (name, file, result, the failure's own message) in the file the gate names with --test-reporter-destination.
// The gate matches quarantined tests by name and expected failure text (scripts/gate-lib.mjs judgeQuarantine), which the TAP text on stdout cannot give it without parsing prose.
const FAIL_ROLLUP = 'subtestsFailed';

/** @param {AsyncIterable<{ type: string, data: any }>} source */
export default async function* gateReporter(source) {
  for await (const e of source) {
    if (e.type !== 'test:fail' && e.type !== 'test:pass') continue;
    const d = e.data, err = d.details?.error;
    if (err?.failureType === FAIL_ROLLUP) continue;   // (a parent whose child failed: the child is the failure)
    const text = String(err?.cause?.message ?? err?.message ?? '');
    yield `${JSON.stringify({ r: e.type === 'test:fail' ? 'fail' : d.skip !== undefined || d.todo !== undefined ? 'skip' : 'pass', name: String(d.name), file: d.file ?? '', nesting: d.nesting ?? 0, message: text.slice(0, 2000) })}\n`;
  }
}
