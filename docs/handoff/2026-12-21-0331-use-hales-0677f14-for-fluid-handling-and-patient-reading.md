# Use HALES 0677f14 for fluid handling and patient readings

Logged: 21 Dec 2026 3:31 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

The preview used a109254b. It now uses HALES 0677f14 from engine main for fluid exchange, heart filling and reflexes. The fluid review still blocks release. Ordinary drug treatment is unchanged.

At systemic arteriolar tone 2.5, restoring only the earlier heart response in an isolated copy reproduced the prior 61.575 bpm, 4.244 mmHg right atrial pressure and 1.697 L/min portal flow. As approved on 21 Dec, the app checks for exactly 68.138 bpm, 4.062 mmHg and 1.728 L/min at that setting. The usual bounds and study targets remain unchanged.

The generator runs independent calculations in parallel. It checks the text of every case before requesting chart data for any typed measurement. All 12 histories and both tutorial PDFs were rebuilt. The worker startup test now runs alone so other tests cannot distort its 400 ms limit.

The owner approved pushing the preview while checks continue on 21 Dec. Public release remains blocked. The first local run saw timeouts while rendering the model warnings and kidney cards. Chart-dependent tests await new data.

In-thread app tests now load the worker's saved starting patients. Pulse measurements cover a full breath at the same threshold. The three treated kidney slides share one patient whose lymph production now falls below capacity. They must show no overflow. All 36 overflowing slides must still show it.

**To test** run `npm run repin -- --check` and `node --test tests/engine-pinned.test.ts tests/engine-departures.test.ts tests/advanced.test.ts`.
