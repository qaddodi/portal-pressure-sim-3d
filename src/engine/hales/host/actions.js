// What a message or a slide does to a patient at the bedside, and the ramp of a time-lapse as the engine accepts it.

import { acceptRampReport } from '../portal/scenario.js';

export const acceptRamp = (ramp, base) => (ramp ? acceptRampReport(ramp, base).ramp : ramp);

export function applyAction(e, a) {
  switch (a.kind) {
    case 'infuse': e.infuse(a.fluid); break;
    case 'hemorrhage': e.hemorrhage(a.mL); break;
    case 'retain': e.retain(a.mL); break;   // salt and water kept (a failing or constricted heart, as a preset's `volume`) or given up again (negative mL): the patient's own volume, which the tissues do not refill away
    case 'band': e.band(); break;
    // (a tap with no mL drains the whole belly, as a large-volume paracentesis is run to dryness: a slide that names the litres would name a
    // volume the patient may not hold once the model moves on (the ascites deck's 6.5 L against a tense 8.4 L, 7 Dec 2026))
    case 'paracentesis': e.paracentesis(a.mL ?? e.slow.ascites, a.albumin); break;
    case 'valsalva': e.startValsalva(a.sec || 10); break;
    case 'strain': e.holdStrain(!!a.on); break;
    case 'rupture': e.rupture(a.site || 'VAR', a.tear || 0.6); break;
    case 'stopBleed': e.stopBleed('clot'); break;
  }
}
