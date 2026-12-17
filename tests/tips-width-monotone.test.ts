// The portal gradient never RISES as a TIPS is widened (16 Dec 2026, review lane 18 ENG-05; his pick B: soften the buffer's last rise, engine bufferLoss).
// The fine sweep over the 17 presets that open fast: 3 to 12 mm in 0.1 mm steps, each state settled to convergence (the three slow ones: tips-width-monotone-slow.test.ts).
// Before the engine's fix 15 of 20 presets rose somewhere (csph 8.77 mmHg at 6.15 mm to 9.11 at 6.25): the hepatic arterial buffer's eighth-power term climbed from half to full across the 0.05 mm in which
// the portal inflow stopped (tips-width-reversal.test.ts holds the cause). Do not make this pass by raising the tolerance in tips-width-law.ts.
import { gradientNeverRisesWithWidth } from './tips-width-law.ts';
import { PRESET_IDS, SLOW_PRESETS } from './tips-width-sweep.ts';

gradientNeverRisesWithWidth(PRESET_IDS.filter((id) => !SLOW_PRESETS.includes(id)));
