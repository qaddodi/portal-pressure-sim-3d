# From readings: the common cause leads

His rulings, 8 Dec 2026 (clinical, final):
- "I'd rather have a general right heart failure or something in the prediction model rather than constrictive pericarditis ... right heart failure, pulmonary hypertension, etc." Approved: "Yes, please". One prediction, "Cardiac congestion (right heart failure)", causes under it, constriction last with "echo to tell apart".
- "Cirrhosis more common than SOS"
- "PVT more common than presinusoidal"
- "CHF way more common than web"

Built: engine `RARER_PRIOR` (inverse-families.js) charged in `costOf` (inverse.js) to constriction, IVC web, SOS (postsinusoidal) and the presinusoidal block, so the common cause leads whenever both fit; the rarer one stays in play after it. It leads only where the common one misses by more than the prior. Test: hales-engine test/inverse-common-first.mjs.
Library gained rhf points at severity 0.58 and 0.61 (RA 11 to 16 had only constriction points).
Source check: no source found ranks these causes by frequency; the MSD Manual lists the causes of congestive hepatopathy as cardiomyopathy, tricuspid regurgitation, mitral insufficiency, cor pulmonale, constrictive pericarditis. The order is his clinical ruling.
Slides and cases: none change. The "Try a case" Porto-sinusoidal example now leads with portal vein thrombosis, presinusoidal block second.
