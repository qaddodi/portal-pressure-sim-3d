# Instrument readings and teaching evidence

Logged 20 Dec 2026, 3:52 PM Eastern. The commit adding this file identifies the push.
Status: pushed, not yet seen

## Measurements

The pinned engine can return a finite difference between pressure nodes even when its metrics refuse EUS access. The app's worker and chart generator now carry the sampling verdict and scope exam from the same saved state. They read the snapshot without taking a model step. The engine copy and pin stay at a109254b. A pin that supplies its own EUS verdict keeps it.

The independent engine review reproduced a left hepatic vein closure giving a raw 1.9 mmHg and no measurable EUS-PPG. A right catheter failure still allows 3.7 mmHg in the default fixture. The isolated left portal clot keeps the engine's 2.0 mmHg pending clinical review. The chart, monitor, table, teaching text and spoken and paper paths distinguish a failed reading from a pending one or a measured zero. The scope previously called a pinned 7.5 mm varix small during a transition. Grade, red marks, banding, air response, overlays and spoken measurements now follow the pinned exam. An old slide without a complete exam waits for its matching frame.

The abdominal pressure dial and the number, accessible label, kidney pane and printed lab notes now share the unrounded classification. At 11.6 and 19.8 mmHg, rounding had crossed a band. Pressure alone does not diagnose abdominal compartment syndrome. Tutorial tables omit inaccessible hepatic pressures and show PSG beside a TIPS. The Budd–Chiari example previously printed HVPG 0.5. The TIPS example retains PSG 8.2 and omits HVPG 8.0.

## Teaching and checks

Corrected the early TIPS trial clock and the distinction between overall and transplant-free survival. Qualified trial populations, stent comparisons, hemoglobin timing, albumin after a smaller tap and what can be inferred about ascites after TIPS. The circulation chart's MAP divided by cardiac output is an approximation that omits right atrial pressure. Removed unsupported numerical generalizations from the meal, weight-loss, MAP and ascites lessons. Source checks were performed by AI. Fifteen records remain partial. No clinical cutoffs or treatment effects changed.

The pressure formula stays on a short card. The renal guide clears its label. The Ascites controls preserve their touch targets. The TIPS menu uses the shared target size and its flow unit fits. Treat and Tests use the existing edge fades while a list scrolls. A gesture started between stalled frames no longer reads negative elapsed motion time.

The build plans lint against the available comparison branches and reports a missing base explicitly. The earlier Pages workflow change from the other thread remains intact. No workflow, release-policy or quarantine change here.

## Reproduction

Run the focused tests for reads-one-source, charts-profile, live-numbers-mount, b11-endo, b11-abdomen, audit-card-layout, clinical-citations, clinical-facts, tutorial, clock, sheet-swipe and release-gate. Regenerate charts with node scripts/bake-charts.mjs before npm run pre-push -- --cap 1800 --test-timeout 600. Repeat the engine-owned quarantined cases after the separate pin move. Compare the left and right obstruction fixtures above, then switch from the Large scope slide to the Small comparison and back. On a short phone sheet, open Pressure, Kidney, Ascites and IR. With a TIPS in place, open More views and press Escape. In sideways Treat, scroll to Changes. Chromium viewport checks do not establish real iPhone behavior.
