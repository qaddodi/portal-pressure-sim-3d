# endoscope shaft made ahead and walk names a leaving device

Logged: 22 Dec 2026 9:49 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after bada8a75 the endoscope's first frame on the figure was still the highest "scene probes" frame of the frame cost walk (4.3 to 7.0 ms in node, limit 7.0 at the reference speed): about 2 ms of it was the one write of the shaft's mesh. And the walk's message had named the wrong step: it said "open the tips procedure" for frames that were the endoscope of the step before, still leaving.
**Fix:** the shaft's write is one method (`EndoScope.layShaft`), run once ahead by the quiet background (`probes/layer.ts` prepareJobs, "scope shaft", after the oesophagus's middle is baked) and again only for another path or a newly placed organ. Same picture: every part's mesh at every frame of 15 scope jobs is byte for byte the old code's, with and without the make-ahead. `tests/first-open-walk.ts` adds ", a device of the step before still leaving" to a step's tag when that is so. The walk stays in `tests/quarantine.json` until the server gate's runner has passed it three times.
**To test:** `node --test tests/scope-enters-at-fade.test.ts tests/background-step-cap.test.ts`. On a device: Tests, Endoscopy: the scope comes in as before.
