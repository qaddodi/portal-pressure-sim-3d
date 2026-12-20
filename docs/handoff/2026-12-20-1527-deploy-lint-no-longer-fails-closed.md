# deploy-lint-no-longer-fails-closed

Logged: 20 Dec 2026 3:27 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the preview build reported `checks lint failed` in `/preview/build-info.txt`, and on `main` a failed lint fails the build, so a release
would have stopped there. The reason is in the deploy's log, not in the code: `ratchets against the fork point: the file versions at the fork point
could not be read (no origin/claude/project-thread-ge1swr or origin/main to compare with)`. The Pages workflow checks the integration branch out
shallow and single-branch, so there is no ref for the ratchets to compare against, and the lint fails closed, as it is meant to. It only bites when a
push touches a ratchet-watched file, which is why it showed for the first time on this morning's engine pin move and not on the push before it.

**Fix:** the build step sets `PPS_SKIP_GIT=1` (`.github/workflows/pages.yml`). Root cause: the ratchets are a branch-diff check and a deploy of the
integration branch has no branch to diff against — the comparison is against that branch's own fork point, which for the branch itself is itself.
Nothing is weakened: every other lint rule still runs in the build, and the ratchets are enforced where they mean something, by `npm run pre-push`
before each push and by the Gate workflow on the runner. The lint's rule that it must never pass quietly when it cannot run also stands: skipping the
git checks is now deliberate and said so in the workflow, which is the escape the lint itself documents.

**To test:** `PPS_SKIP_GIT=1 node scripts/lint.mjs` prints `lint: ok`; after the next deploy `/preview/build-info.txt` says `checks ok` on a push that
touches a generated or ratchet-watched file. `node --test tests/pages-workflow.test.ts` passes (13 checks).

**What could still be wrong:** if the ratchets ever need to run in the build, the answer is `fetch-depth: 0` on the preview checkout instead, which
costs a full clone on every deploy; that is why this takes the cheaper road.
