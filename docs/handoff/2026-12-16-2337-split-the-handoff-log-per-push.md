# Split the handoff log per push

Logged: 16 Dec 2026 11:37 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** HANDOFF.md took a line from every push (866 of a week's 1,728 commits), so every thread conflicted on it; tests grew 88% in three weeks (one new test file per bug) and about 18% of src/ was comment, much of it dated diaries.
**Fix:** a push is now its own file, `docs/handoff/<date>-<HHMM>-<slug>.md` (`npm run handoff -- new <words>`, `-- list`); HANDOFF.md keeps rules, state and open questions (the newest 14 lines moved to files, 144 older to docs/handoff-archive.md). Two ratchets, judged against the fork point so old excess stands: a new test file must say `// new-feature: <path>` (a guard is a case in the existing file), and a file may not gain comment lines past the second of a run. Rationale in docs/decisions.md.
**To test:** `node --test tests/lint-rules.test.ts tests/docs-exist.test.ts`, then `npm run lint`. No app behaviour changed.
