# sinusoid psvd labels honest

Logged: 18 Dec 2026 2:03 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the PSVD Sinusoid said "Fenestrae 100% open" and "Hepatic lymph 2,950 mL/day" as facts. No source gives either for PSVD (EASL lists sinusoidal dilatation as non-specific; the engine thread found no PubMed lymph rate).
**Fix:** the pore share is `1 - (lymphSigma - 0.15) / 0.45`, so a patient whose sinusoid wall the model leaves healthy prints 100% by default; the lymph is the engine's Starling rate, 0.5 + 0.775 per mmHg of sinusoid pressure above its offset, so a 2.3 mmHg rise reads four times healthy. One rule in `sinusoidUnsettled` (lobule/model.ts: `psvdU` > 0, or a venule lesion with healthy sinusoid wall and no septa) makes the Sinusoid captions print "not established" for both, on screen and on paper. Cirrhosis, the healthy liver and every other patient print as before. The dark band along the lumen's upper third is not a fault: it is the vessels' one hard cel shade (owner, 20 Nov, two flat tones) on the trough's upper wall, same colour ratio in the healthy Sinusoid; left alone. The Lobule's lymph label and the Fluid card still show the engine's number.
**To test:** `node --test tests/scene-sinusoid-captions.test.ts`. On a device: Porto-sinusoidal vascular disorder, Sinusoid view: Fenestrae and Hepatic lymph read "not established"; Healthy and cirrhosis still read 100% open and a rate.
