// The say lines of the talks written in 3D (nw/raw.ts), one block per talk, in the same voice and under the same rules as say/core.ts and say/more.ts (tests/say-lines.test.ts).
import { expandFactsIn } from '../../clinical/expand.ts';

const SAY_NW_DATA: Record<string, Record<string, string>> = {
  'bleed-72h': {
    door: 'Ask how big this bleed is before you show the numbers. The pulse and blood pressure already show it; the first hemoglobin has not caught up.',
    'first-hour': 'Ask what goes in before the endoscope. Octreotide and ceftriaxone start at the door; plasma for the INR does not.',
    volume: 'Ask the target, then show the curve. Every unit that raises his blood pressure raises his portal pressure too.',
    scope: 'Ask when, then show the varix. Have the room add up his Child–Pugh score from the card and remember the word spurting.',
    ptips: 'Let someone argue for waiting. The bands stopped the bleed, but what the endoscopist saw decides the TIPS.',
    slot: 'Ask whether a slot past 72 hours is too late. Baveno VIII keeps a late window, a weak recommendation, and his is a week.',
    rebleed: 'Ask what to call it before what to do. A rebleed in the first five days is treatment failure, not a new bleed.',
    salvage: 'Name the three kinds of TIPS: preemptive at the endoscopy, salvage when the bleeding fails, rescue for a later rebleed on prophylaxis.',
    week: 'Go through the first week drug by drug. Only the octreotide stopped with the TIPS.',
    summary: 'Run down the table. The pulse and the pressure track the blood lost, the bands stop the bleed, and the TIPS lowers the pressure.',
  },
  'first-tap': {
    tap: 'Ask what they would send before you show it. Most say exudate or transudate; the albumin gradient replaced that distinction a generation ago.',
    cirrhosis: 'Do the subtraction out loud once: serum albumin minus ascitic albumin. A high gradient and a low protein is the cirrhotic fluid.',
    heart: 'Same gradient, but the protein is high. The sinusoids are congested and still leak protein, so look at the neck veins first.',
    veins: 'The heart is normal, so look past the sinusoids at the hepatic veins. Postpartum pain and a big tender liver fit Budd–Chiari syndrome.',
    peritoneum: 'A low gradient means the peritoneum made this fluid, not portal hypertension. Cytology is positive in nearly every carcinomatosis.',
    tb: 'Lymphocytes, a low gradient and a negative cytology. Send adenosine deaminase, then get a peritoneal biopsy; the smear is almost always negative.',
    infection: 'Same man, same corner of the map, and he has a fever. Only the neutrophil count tells you this fluid is infected.',
    summary: 'The gradient and the protein place each fluid in a corner of the map. A second finding then settles it: the neck veins, Doppler, cytology, adenosine deaminase or the neutrophil count.',
  },
  'history': {
    lebrec: 'Get a number from the room before you show it. The dose here was set by the heart rate; the pressure target comes from the next papers.',
    'garcia-tsao': 'One look at 93 patients, and nobody who had bled was below 12. Ask whether that alone proves that lowering the pressure protects.',
    groszmann: 'Same man, now on propranolol. Here the line became a target: those who got there did not bleed, on either arm.',
    feu: 'After a bleed the bar is higher. Ask for the cutoff before you show it; most carry over the smaller fall from primary prophylaxis.',
    richter: 'Three patients, a stent in each tract. Rösch had described this shunt as experimental work about twenty years before.',
    rossle: 'A hundred patients and no control group. The pressure fell as hoped; the stents narrowed or closed in about a third.',
    bureau: 'The same man a month later, with the bare stent narrowed inside. Covering the stent is what changed that.',
    'early-tips': 'By 2010 the question was no longer whether a TIPS works but when. Ask who was enrolled before you show the survival.',
    'gines-1987': 'Ask which arm had more trouble. Then point out that every paracentesis came with albumin, which is the next question.',
    'gines-1988': 'Same man, after paracentesis. Albumin did not change survival here; it protected the kidneys and the sodium.',
    sort: 'The antibiotic cleared the infection in both arms. What albumin changed was the kidneys, and the deaths in hospital.',
    summary: 'Read the table across one patient. Then ask which of these numbers the room uses every week.',
  },
};

export const SAY_NW: Record<string, Record<string, string>> = expandFactsIn(SAY_NW_DATA);
