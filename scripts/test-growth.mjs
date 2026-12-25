// A guard is one more case in the feature's test file; a new tests/**/*.test.ts is for a new feature and says `// new-feature: <path>` in its first lines (docs/decisions.md 17 Dec).
// The path must exist; whether it is "really" a new feature is for review. Only files this branch adds are judged.
export const NEW_FEATURE = /^\s*\/\/\s*new-feature:\s*(\S+)/m;
const HEAD_LINES = 12;

// The test files among `added` (paths new on this branch) that do not name the feature they belong to. Pure: `read(path)` and `exists(path)` are passed in.
export function newTestFileProblems(/** @type {string[]} */ added, /** @type {(p: string) => string} */ read, /** @type {(p: string) => boolean} */ exists) {
  const out = [];
  for (const p of added) {
    if (!/^tests\/.*\.test\.ts$/.test(p)) continue;
    const head = read(p).split('\n').slice(0, HEAD_LINES).join('\n');
    const m = head.match(NEW_FEATURE);
    const why = 'a new guard is one more case in the feature\'s existing test file; a new test file is for a new feature and starts with `// new-feature: <its folder or docs/approved sheet>`';
    if (!m) { out.push(`new-test-file: ${p} is a new test file without a \`// new-feature: <path>\` line in its first ${HEAD_LINES} lines (${why})`); continue; }
    const target = m[1].replace(/[`'",.;:)]+$/, '').replace(/\/$/, '');
    if (!target.includes('/') || !exists(target)) out.push(`new-test-file: ${p} says new-feature: ${m[1]}, which is not a path in this repo (name the feature's folder or sheet: src/..., docs/approved/...)`);
  }
  return out;
}
