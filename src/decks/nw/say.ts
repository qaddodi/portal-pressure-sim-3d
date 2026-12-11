// The say lines of the talks written in 3D (nw/raw.ts), one block per talk, in the same voice and under the same rules as say/core.ts and say/more.ts (tests/say-lines.test.ts).
import { expandFactsIn } from '../../clinical/expand.ts';

const SAY_NW_DATA: Record<string, Record<string, string>> = {
  'first-tap': {
    tap: 'Ask what they would send before you show it. Most say exudate or transudate; the albumin gradient replaced that split a generation ago.',
    cirrhosis: 'Do the subtraction out loud once: serum albumin minus ascitic albumin. A high gradient and a low protein is the cirrhotic fluid.',
    heart: 'Same gradient, but the protein is high. The sinusoids are congested and still leak protein, so look at the neck veins first.',
    veins: 'The heart is normal, so look past the sinusoids at the hepatic veins. Postpartum pain and a big tender liver fit Budd–Chiari syndrome.',
    peritoneum: 'A low gradient means the peritoneum made this fluid, not portal hypertension. Cytology is positive in nearly every carcinomatosis.',
    tb: 'Lymphocytes, a low gradient and a negative cytology. Send adenosine deaminase, then get a peritoneal biopsy; the smear is almost always negative.',
    infection: 'Same man, same corner of the map, and he has a fever. Only the neutrophil count tells you this fluid is infected.',
    summary: 'The gradient and the protein put each fluid in a corner. Then something else settles it: the neck veins, the Doppler, the cytology, the deaminase or the neutrophils.',
  },
};

export const SAY_NW: Record<string, Record<string, string>> = expandFactsIn(SAY_NW_DATA);
