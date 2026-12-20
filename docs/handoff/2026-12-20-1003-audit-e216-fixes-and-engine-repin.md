# audit e216 fixes

Logged: 20 Dec 2026 10:03 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 20 Dec engineering and clinical review of release e216ef40 (H1–H4, M1–M6, L1–L2).
- H1: removing TIPS said all portal blood crosses the sinusoids while collaterals still carried 55%.
- H2: the flows bar capped the stent, so it showed TIPS 71% where the engine's own share is 75.9%.
- H3: the EUS-PPG printed a number when the left hepatic vein was shut.
- M3: the EUS bracket spanned PV and HV while its operands were LPV and LHV.
- M4: an LPV-only change left the Pressure chart and its spoken table stale.
- M1: a blank dock bar painted over Previous in a talk when blur was unavailable.
- M2: reversed flow subtracted resistance.
- M5: one patient's relaxation settled into a two-step oscillation.
- M6: build info said "checks ok" with two reds; quarantine hid whole files.
- L1, L2: import loops; a texture fill that allocated and kept state between patients.

**Fix:**
- H1: "No stent" now says "Without TIPS, portal pressure rises. Some blood still bypasses the liver through spontaneous collaterals." (owner's wording). `tests/lecture-export.test.ts` fails on any all-or-none claim while a non-stent bypass flows, and checks rises/falls against the paired state.
- H2: one selector (`src/ui/charts/flows/route-flows.ts`) gives gross forward flow by route over one denominator; no cap.
- H3: one verdict (`src/engine/hv-flag.ts`: `eusValid`, `eusReason`). Null never draws as 0; the EUS run refuses or ends cleanly if access or patient changes.
- M3: a line under the Pressure chart reads "EUS-PPG x = LPV a − LHV b".
- M4: `profile/target.ts` re-aims the motion and the table on any value change.
- M1: the dock's fill in a talk is the fading face only (`glass.css`, `chrome-3d.css`).
- M2: signed ΔP/Q with an explicit unavailable state (`src/engine/liver-res.ts`; engine `rihValid`).
- M6: quarantine names tests; the gate writes a release manifest; build-info says what was checked. `device-presence` and `dive-blur` reds are root-caused, and a refused veil now draws nothing instead of a raw visibility switch.
- L2: the vessel fill keeps its history per renderer and resets it on a patient jump.
- H4: superseded by the owner's pick already on the branch (view pill in the top bar).
- L1: the cycles were cut by the other thread's 5714678, whose version was kept.
- Engine: hales-engine#117 is merged on the engine's main (EUS validity, signed resistance, bounded settle fallback, `shuntRoutesOf`). The app stays on the other thread's pin a109254b (hales-engine#114, not yet on main), so the engine half lands at the next repin once #114 and main are joined. Until then the app's own guards carry H3 live and M2 in the circuit and table; baked EUS for a left-only block, the engine `rih` fallback and M5 wait for it.

**To test:**
- TIPS talk, slide 2: "No stent" reads the new line; "TIPS 8 mm" shows TIPS 76%.
- Tests › Pressure: the line under the chart names both veins.
- Settings: shut only the left hepatic vein; the EUS-PPG says not measurable and the HVPG still reads.
- In a talk on a browser with no blur: no bar over Previous.
