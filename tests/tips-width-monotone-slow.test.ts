// RED ON PURPOSE, quarantined with tips-width-monotone.test.ts: the same law for the three patients that take about 10 s each to open (cirr-decomp 4.6 to 4.7 mm,
// gastric-varix 4.3 to 4.4 mm, budd-chiari a slow rise over the whole range). See that file for the cause and what Mohammad has to rule.
import { gradientNeverRisesWithWidth } from './tips-width-law.ts';
import { SLOW_PRESETS } from './tips-width-sweep.ts';

gradientNeverRisesWithWidth(SLOW_PRESETS);
