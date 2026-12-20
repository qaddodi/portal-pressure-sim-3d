# memo-keys-named-boundaries

Logged: 19 Dec 2026 7:04 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** disk-memo users keyed on huge import graphs or none at all: controls-effect on 913 files (any UI or scene edit made it cold), and the slides-rest sweep re-ran every deck's engine chain (about 13 min) whenever the baked chart file was stale or absent, which the gate's 150 s limit reports as a failure.
**Fix:** a memo now names its boundary (`BOUNDARIES` in tests/disk-memo.ts: scene, components) and keys on the files up to it, with what it reads past it in the salt (controls-effect: 913 to 361 files, lens list in the salt). The chain run (tests/chain-results.ts) keeps the engine's messages on disk keyed on the engine host alone and replays them through the sequencer: cold 740 s, warm 3 s, and a scene edit leaves it warm. Guard: a new case in tests/bake-sig.test.ts loads the controls-effect run live and fails if any file it reads is outside the key or a named reader. Memo files unread for a week are evicted. The other users (engine-keyed, glsl, skins) were already small or bounded; histories (126 files) is left as is.
**To test:** `node --test tests/bake-sig.test.ts`; add a line to src/scene/scene.ts and rerun controls-effect-d (stays warm).
