// RED ON PURPOSE, quarantined (tests/quarantine.json) until Mohammad rules: the portal gradient must never RISE as a TIPS is widened.
// Found by the 16 Dec whole-app review (lane 18, ENG-05): in the CSPH patient the gradient rises from 8.77 mmHg at 6.15 mm to 9.11 at 6.25 mm.
// This is the fine sweep behind it, over the 17 presets that open fast: 3 to 12 mm in 0.1 mm steps, each state settled to convergence (the three slow ones: tips-width-monotone-slow.test.ts).
// Cause (shown by tips-width-reversal.test.ts): the hepatic arterial buffer. As the stent takes the portal blood the liver's portal inflow falls toward
// zero, `loss` goes to 1, and the buffer's eighth-power term (HABR_FULL * loss ** 8, engine.js step) opens the artery faster than the portal inflow falls;
// the arterial blood into the sinusoids lifts the sinusoid and so the portal confluence pressure. With the buffer off, none of the 12 presets tried rises
// (4 of them are held in tips-width-reversal.test.ts), nor does Budd-Chiari; the eighth-power term alone off does the same in those 12. pvt-acute is the exception: its
// gradient still rises 0.28 mmHg from 5 to 12 mm with the buffer off (portal flow already reversed at 5 mm; a second, smaller cause, not traced). Do not make this green by raising the tolerance; the model is his to rule on (his options: keep and explain, soften
// the last part of the buffer's rise, or keep and test with a stated tolerance).
import { gradientNeverRisesWithWidth } from './tips-width-law.ts';
import { PRESET_IDS, SLOW_PRESETS } from './tips-width-sweep.ts';

gradientNeverRisesWithWidth(PRESET_IDS.filter((id) => !SLOW_PRESETS.includes(id)));
