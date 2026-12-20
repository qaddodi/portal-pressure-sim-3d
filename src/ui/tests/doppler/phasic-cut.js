// @ts-check

// Where a portal vein's trace stops being "Phasic" and reads "Monophasic" (23 Nov 2026, TIPS Doppler review, item 15a; moved 14 Dec 2026, review of the portal vein's breathing swing).
// The cut was 0.15, below every patient the model makes, so a cirrhotic portal vein read "Phasic", the normal pattern (a trace that has lost its
// phasicity is the sign of a stiff liver). The index is the median whole beat's (max - min) / the larger extreme (doppler-marks.js pulsatility), the number the
// Doppler's calipers read. The engine's median beats since the 14 Dec change (hales-engine PR 102, test/portal-breath.mjs): a healthy portal vein 0.13, a vein after a meal 0.08,
// compensated cirrhosis 0.073, clinically significant portal hypertension and decompensated cirrhosis 0.04 to 0.05, a periportal vein with no sinusoidal block 0.02,
// a patent TIPS 0.105; a failing right heart 1.0 and constrictive pericarditis 0.32 (both above the 0.5 / "Pulsatile" line only for the first).
// (Until 14 Dec the numbers were 0.27, 0.17 to 0.21, 0.10 and 0.04 with the cut at 0.24: most of that index was the slope of the breath inside each beat, the quiet breath
// swung the vein 57 % of its mean; the heart's own ripple was 0.03. Source: the healthy portal vein is "slightly pulsatile" in all 54 healthy subjects and flat in a minority of
// cirrhotic patients, Barakat 2004, PMID 15238399; no paper gives a numeric cut, so the cut is the model's, between its healthy and its compensated vein.)
// tests/doppler-portal-phasic.test.ts runs them. 0.095 sits between them (0.022 above compensated, 0.034 below healthy).
export const PORTAL_PHASIC_PI = 0.095;
