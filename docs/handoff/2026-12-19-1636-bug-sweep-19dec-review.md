# bug-sweep-19dec-review

Logged: 19 Dec 2026 4:36 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the no-look-change bug sweep from the 19 Dec whole-codebase review (REPORT.md section 4, step 1). Each item was reproduced by a failing test (or read from the code where node cannot run it), then fixed at its shared root.
**Fix, by item and root cause:**
- D-2 From readings dead after one failed load: a held `import()` kept its rejection for the session. Both holders (`FromReadings`, `shunt courses`) now use `lazyPart` (asks again after a failure); lint rule `cached-import-no-reset` bans `x ??= import(...)`.
- F-1 phone toolbar tint: `applyLook` set only the first of the two `theme-color` tags; it now sets every tag.
- E-6 Why? stuck on "Calculating": switching metric left the old metric's re-ask timer pending, and its ask overtook the new one; `watch` now stops the old watch and timer first.
- E-11 `stopTalk` closed a talk started during its fade: it now checks the start number after the fade and lets go of its own veil fade and bar mark.
- E-12 `startCase` had no stale-start check: it installed a case after `endCase` or a newer start; a start number now guards both awaits.
- E-13 a pinned Compare survived hidden into a talk: the talk-start close of Compare also lets go of the pin.
- D-3 "−0.0" and "−0 mmHg": the trace chart, the time chart's HVPG reading and the lobule line bypassed the one rounding rule (`charts/fmt.ts`); they use it now; lint rule `minus-after-tofixed`.
- F-2 Esc in From readings fields: the page's keys leave a text field every key, so a plain field had no Esc; `Menu` now closes on Esc from a field that did not take it (`escapeInField`).
- C-1 late fonts in Lobule, Sinusoid and Circuit labels: they listened to `fonts.ready` once and kept widths measured in the stand-in face; they now measure again on every later batch (`onFontsArrive`, `src/shared/fonts-arrive.ts`) and reset their measure cache.
- A-2 up to five second engines resident all session: `Second` lets its worker go 60 s after its last answer (silent; the next message starts a fresh one).
- F-7 Settings group "Figure depth (3D only)" is now "Figure depth" (the 2D app is retired).
- A-1 `Ease` had a second stall clamp (100 ms) beside the one rule (`MOTION_HITCH_MS` 50): rate and follow steps now count the frame's `motionDt`.
- L-6 nine shader tests skipped silently when the parser import failed: they share `tests/glsl-parse.ts` (a static import, so a missing parser fails the run).
**Not done:** R7 chart bake key (a code-graph key reaches 245 to 765 files, including `clock/frame.ts`, so every unrelated push would re-bake all 49 decks: needs his word); the Reset dialog body (F-8): its words are accurate (a reload to a healthy patient clears the in-memory timeline, comparisons and changes, and keeps settings), so only the review's suspicion remains and it is his wording call; the raw-clock glides of I-1 and D-11 (camera, patient glide, wheel, probe tracks: part of the motion-module thread).
**To test:** `node --test tests/lint-rules.test.ts tests/shell-gaps.test.ts tests/talk-start-newest-wins.test.ts tests/talk-closes-everything.test.ts tests/why-follows.test.ts tests/case-bar.test.ts tests/fmt-rounding.test.ts tests/gesture-table.test.ts tests/arrival-gate.test.ts tests/engine-pool.test.ts tests/ease.test.ts tests/scene-shaders.test.ts`. On a device: switch Why? between two numbers quickly (never stuck on Calculating); Esc inside a From readings field closes the menu.
