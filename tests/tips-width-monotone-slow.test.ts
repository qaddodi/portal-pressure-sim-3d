// The same law for the three patients that take about 10 s each to open (cirr-decomp, gastric-varix, budd-chiari). See tips-width-monotone.test.ts.
import { gradientNeverRisesWithWidth } from './tips-width-law.ts';
import { SLOW_PRESETS } from './tips-width-sweep.ts';

gradientNeverRisesWithWidth(SLOW_PRESETS);
