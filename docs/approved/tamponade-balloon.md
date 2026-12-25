# Tamponade gastric balloon

Code: src/scene/devices/balloons/tamponade-path.ts. Tests: tests/tamponade-balloon.test.ts, tamponade-soft-balloon.test.ts.

## Approved traits (his words)
- 26 Nov 2026: "the catheter should be middle of the spherical balloon then tugs against GE junction from stomach side and deforms slightly on the GEJ side".
- 26 Nov 2026: "it has to be contained within the lumen of the stomach/GEJ/esophagus".
- 26 Nov 2026: "the balloon needs to look symmetrical as it's tugged against the GE junction".
- Translucent, cel ink look unchanged.

## 1 Dec 2026: "the gastric balloon should definitely be bigger"
- Before: widest half width 11.9 figure units (capped by the lumen at the cardia and by 0.8 of the old cap of 20), face at most 16 below the opening.
- Now: the old cap is gone (GAS_B_MAX 30); the largest ball wholly inside the lumen wins, face up to 26 below the opening. Result 18.3 (about 1.55x wide, about 3.7x the volume), 2.3x the opening's radius.
- Tradeoff, told to him: the cardia is a funnel, so a bigger ball sits a little further below the opening (27.5 vs 15.5) and the opening may sit up to 8 units outside its outline from the front.
- Not changed: shape, look, inflation and traction timing, esophageal balloon.
