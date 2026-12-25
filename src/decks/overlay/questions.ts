import type { Interact } from '../interact.ts';

/** Questions inside the talk, by slide (decks/interact.ts). His 11 Dec 2026 picks (ask first, a decision a year in Ten years); the words come from the slides' own notes and statements. */
export const INTERACT_DATA: Readonly<Record<string, Interact>> = {
  'variceal-bleed/path': {
    prompt: 'Band ligation controlled the bleed. He is 54, Child–Pugh C 10, and otherwise fit for a TIPS. Does he qualify for a preemptive TIPS?',
    commit: { kind: 'choose', options: [
      { text: 'No: the bleed is controlled, so carvedilol and banding', why: 'Control of the bleed does not decide it. If he meets the criteria, a preemptive TIPS is indicated (5.31).' },
      { text: 'Only if his HVPG is {fact:tips.preemptive.hvpg}', why: 'The HVPG is one of three routes in. Child–Pugh C 10 to 13 alone qualifies (5.31).' },
      { text: 'Yes, within {fact:tips.window.max}', right: true, why: 'Child–Pugh C 10 to 13 meets a preemptive TIPS criterion, ideally {fact:tips.within-24-hours} (Baveno VIII 5.31).' },
    ] },
    back: 'band',
  },
  'ten-years/d0': {
    prompt: 'His HVPG excludes CSPH. Does he need carvedilol?',
    commit: { kind: 'choose', options: [
      { text: 'Start carvedilol now', why: 'Baveno VIII 3.16 advises against a beta-blocker to prevent decompensation when CSPH is absent.' },
      { text: 'No beta-blocker yet; treat the cause and screen for HCC', right: true,
        why: 'Without CSPH, skip carvedilol for decompensation prevention (Baveno VIII 3.16). Screen for HCC with ultrasound and AFP {fact:surveillance.every-6-months}.' },
    ] },
  },
  // the two albumin papers' questions (11 Dec 2026, moved here from the copied deck: a copy carries no 3D field)
  'albumin/gines': {
    prompt: "What happened to the patients given no albumin after each paracentesis?",
    commit: {
      kind: "choose",
      options: [
        {
          text: "Nothing different",
          why: "11 of 53 without albumin developed renal impairment or severe hyponatremia, against 1 of 52 with it."
        },
        {
          text: "More deaths",
          why: "Survival was the same in both groups. Renal impairment or severe hyponatremia: 11 of 53 without albumin, 1 of 52 with it."
        },
        {
          text: "A longer hospital stay",
          why: "The stay was about 11 days in both groups. Renal impairment or severe hyponatremia: 11 of 53 without albumin, 1 of 52 with it."
        },
        {
          text: "More renal impairment or low sodium",
          right: true,
          why: "11 of 53 without albumin, against 1 of 52 with it."
        }
      ]
    }
  },
  'albumin/sort': {
    prompt: "How many of the 63 patients on the antibiotic alone died in hospital?",
    commit: {
      kind: "choose",
      options: [
        {
          text: "About 1 in 10",
          why: "That was the albumin arm: 6 of 63 (10%). On the antibiotic alone it was 18 of 63 (29%)."
        },
        {
          text: "About 3 in 10",
          right: true,
          why: "18 of 63 (29%) on the antibiotic alone, against 6 of 63 (10%) with albumin."
        },
        {
          text: "About half",
          why: "18 of 63 (29%) died in hospital on the antibiotic alone; at 3 months it was 41%."
        },
        {
          text: "Almost none",
          why: "18 of 63 (29%) died in hospital on the antibiotic alone."
        }
      ]
    }
  },
  // the two papers Mohammad picked for the study card (11 Dec 2026): the room guesses the paper's share, then the card says what the paper found
  'next-bleed/nsbb-paper': {
    prompt: 'Of the 25 whose HVPG fell 20% or more on propranolol, what share rebled?',
    commit: { kind: 'choose', options: [
      { text: 'Almost none: about 1 in 12', right: true, why: '2 of the 25 rebled, against 23 of the 44 whose HVPG fell less (Feu 1995).' },
      { text: 'About 1 in 4', why: 'Fewer than that: 2 of the 25 rebled, against 23 of the 44 whose HVPG fell less (Feu 1995).' },
      { text: 'About 1 in 2', why: 'That is closer to the patients whose HVPG fell less: 23 of 44 rebled (Feu 1995).' },
      { text: 'Most of them', why: 'The reverse: 2 of the 25 rebled, and 23 of the 44 whose HVPG fell less (Feu 1995).' },
    ] },
  },
  'variceal-bleed/blood-paper': {
    prompt: 'What share of the restrictive group was alive at 6 weeks?',
    commit: { kind: 'choose', options: [
      { text: 'About 80%', why: 'Higher: 95% of the restrictive group were alive at 6 weeks, against 91% of the liberal group (Villanueva 2013).' },
      { text: 'About 88%', why: 'Higher: 95% of the restrictive group were alive at 6 weeks, against 91% of the liberal group (Villanueva 2013).' },
      { text: 'About 95%', right: true, why: '95% of the restrictive group were alive at 6 weeks, against 91% of the liberal group (Villanueva 2013).' },
      { text: 'About 99%', why: 'Lower: 95% of the restrictive group were alive at 6 weeks, against 91% of the liberal group (Villanueva 2013).' },
    ] },
  },
  'ten-years/y2-lsm': {
    prompt: 'Year 2. His LSM is now past the rule-in line for non-obese MASLD. Measure the HVPG first, or start carvedilol?',
    commit: { kind: 'choose', options: [
      { text: 'Measure the HVPG first', why: 'An LSM of {fact:lsm.rulein} rules CSPH in non-obese MASLD without an HVPG (Baveno VIII 1.16).' },
      { text: 'Start carvedilol', right: true, why: 'An LSM of {fact:lsm.rulein} rules CSPH in non-obese MASLD without an HVPG (1.16), and Baveno VIII recommends carvedilol at CSPH (3.15).' },
    ] },
    back: 'path-ladder',
  },
  'ten-years/diuretics': {
    prompt: 'Year 6. His first ascites, on carvedilol, and the transplant referral is made. What else today?',
    commit: { kind: 'choose', options: [
      { text: 'Diuretics and less sodium; continue carvedilol', right: true, why: 'Ascites with varices is a reason to keep carvedilol, not to stop it (Baveno VIII 4.4).' },
      { text: 'Stop carvedilol and add diuretics',
        why: 'Carvedilol stays unless the systolic pressure stays {fact:carvedilol.hold.sbp}, the MAP {fact:carvedilol.hold.map}, or HRS-AKI develops (Baveno VIII 4.4, 4.6).' },
      { text: 'Place a TIPS', why: 'He has not bled, and a TIPS is considered when bleeding continues despite secondary prophylaxis (4.13).' },
    ] },
    back: 'ascites',
  },
  'ten-years/bands': {
    prompt: 'Year 8. He has bled on carvedilol, and the bleed is controlled. What prevents the next one?',
    commit: { kind: 'choose', options: [
      { text: 'Carvedilol and banding', right: true, why: 'Baveno VIII 4.8 combines them as first-line, whether or not he took carvedilol before the bleed.' },
      { text: 'Banding alone: carvedilol has failed', why: 'A bleed on carvedilol is not, on that fact alone, a failure of it. Baveno VIII 4.8 keeps carvedilol with the banding.' },
      { text: 'A preemptive TIPS now',
        why: 'He does not meet the criteria: Child–Pugh B 8, no active bleeding at endoscopy, and an HVPG that does not reach {fact:tips.preemptive.hvpg} (Baveno VIII 5.31).' },
    ] },
    back: 'bleed',
  },
  'ten-years/tips': {
    prompt: 'Year 9. He rebleeds on carvedilol and repeat banding. What next?',
    commit: { kind: 'choose', options: [
      { text: 'Consider a covered TIPS', right: true, why: 'Baveno VIII 4.13 says to consider a TIPS when bleeding continues despite secondary prophylaxis.' },
      { text: 'Continue both and band again', why: 'Carvedilol and banding have been given and have failed, so continuing them alone is unlikely to help.' },
    ] },
    back: 'rebleed',
  },
  'ten-years/he-answer': {
    prompt: 'Two months after the TIPS he has grade 2 overt encephalopathy. What do you do first?',
    commit: { kind: 'choose', options: [
      { text: 'Look for a precipitant and start lactulose', right: true,
        why: 'Infection, GI bleeding, constipation, sedatives, hyponatremia and hypokalemia are treated while lactulose is given.' },
      { text: 'Reduce the stent', why: 'Reduction comes last: a narrower stent raises the portal pressure again and brings back the risk of bleeding.' },
    ] },
    back: 'he',
  },
  'ten-years/list': {
    prompt: 'Year 10. When should he have been referred for transplant evaluation?',
    commit: { kind: 'choose', options: [
      { text: 'At year 2, when CSPH was ruled in', why: 'He was still compensated. Baveno VIII 4.3 asks for the referral to be considered with decompensated cirrhosis.' },
      { text: 'At year 6, with the first ascites', right: true, why: 'The first decompensation (Baveno VIII 4.3). Further decompensation makes the evaluation a strong recommendation (6.1).' },
      { text: 'At year 9, after the encephalopathy', why: 'By then he had had four decompensating events.' },
    ] },
    back: 'ascites',
  },
  // (Mohammad picked the paper card for this slide, 11 Dec: the room guesses the lowest HVPG among the 49 who had bled, Garcia-Tsao, Hepatology 1985, PMID 3873388)
  'hvpg/hvpg-paper': {
    prompt: 'No patient who had bled had an HVPG below which value?',
    commit: {
      kind: 'choose',
      options: [
        { text: '8 mmHg', why: 'The line is higher: none of the 49 who had bled had an HVPG less than 12 mmHg.' },
        { text: '10 mmHg', why: 'Ten is where clinically significant portal hypertension begins. None of the 49 who had bled had an HVPG less than 12 mmHg.' },
        { text: '12 mmHg', right: true, why: 'None of the 49 who had bled had an HVPG less than 12 mmHg. Their mean was 20.4 mmHg, against 16.0 in the 44 who had not bled.' },
        { text: '16 mmHg', why: 'Sixteen is the mean of the 44 who had not bled. None of the 49 who had bled had an HVPG less than 12 mmHg.' },
      ],
    },
  },
  // (owner, 11 Dec, deck review: the room commits before the criteria card shows its answer)
  'budd-chiari/shunt': {
    prompt: 'Anticoagulation did not clear his ascites, and none of the three hepatic veins can be opened. What decompresses the liver?',
    commit: {
      kind: 'choose',
      options: [
        {
          text: 'A TIPS from a hepatic vein',
          why: 'A TIPS starts in a hepatic vein, and none can be used. Press TIPS to see the portal pressure stay high.',
        },
        {
          text: 'A stent in a hepatic vein',
          why: 'That is the second step, for a short stenosis. All three veins are occluded, so there is nothing to open.',
        },
        {
          text: 'A shunt from the IVC through the caudate lobe (DIPS)',
          right: true,
          why: 'Baveno VIII names a TIPS as the third step (8.34); with no usable hepatic vein the stent runs from the IVC, and the portal pressure falls.',
        },
      ],
    },
  },
  'prehepatic/anticoag': {
    prompt: 'She starts therapeutic anticoagulation at diagnosis and takes it for {fact:interval.ge-6-months}. What does the model show for the thrombus and the HVPG?',
    commit: {
      kind: 'choose',
      options: [
        {
          text: 'The vein reopens and the PPG falls; the HVPG was normal and stays so',
          right: true,
          why: 'In the model it shows the favorable case: real veins reopen less often. The HVPG never moved, because the clot sits upstream of the sinusoids.',
        },
        {
          text: 'The thrombus persists; only extension is prevented',
          why: 'Early anticoagulation is what recanalizes the vein (Baveno VIII 9.6). Press No anticoagulation to see the clot that does persist.',
        },
        {
          text: 'The vein reopens, but the HVPG rises as the portal flow returns',
          why: 'The HVPG does not follow the thrombus. The sinusoids are downstream of it, so the wedge pressure was the same before and after.',
        },
      ],
    },
  },
  'recompensation/recomp': {
    prompt: 'He is abstinent. His ascites cleared and he has now been off diuretics for 60 days, with no ascites on imaging. Has he recompensated?',
    commit: {
      kind: 'choose',
      options: [
        {
          text: 'Yes, he is abstinent and off diuretics',
          why: 'Every criterion holds but the time: the events must stay absent for {fact:interval.gt-6-months} in a row, and he is at 60 days (Baveno VIII 7.4).',
        },
        {
          text: 'Not yet',
          right: true,
          why: 'Only the time is open: {fact:interval.gt-6-months} with no ascites off diuretics, no HE and no bleeding, and then Child–Pugh A5 or A6.',
        },
        {
          text: 'No, ascites that clears on diuretics does not count',
          why: 'That rule is real (7.6), but he is already off diuretics. It also covers HE on lactulose or rifaximin (7.7) and bleeding prevented by a TIPS alone (7.8). He fails only on time.',
        },
      ],
    },
  },
  'tipping/injury': {
    prompt: 'A flare of his hepatitis B injures the liver again. Over two weeks on carvedilol, what happens to his HVPG and his ascites?',
    commit: {
      kind: 'choose',
      options: [
        {
          text: 'The HVPG stays down and no ascites forms',
          why: 'The HVPG still rises. Carvedilol lowers the pressure, but it does not undo the injury.',
        },
        {
          text: 'The HVPG rises, but little ascites forms',
          right: true,
          why: 'In the model the drug lowers the pressure the injury raises, so far less fluid leaves the sinusoids. Press No carvedilol for the same two weeks without it.',
        },
        {
          text: 'The same ascites forms as without the drug',
          why: 'With carvedilol the pressure is lower at every step, so the same injury makes less ascites.',
        },
      ],
    },
  },
  'tipping/infection': {
    prompt: 'A bacterial infection dilates his arteries. On carvedilol, what does his heart rate do, compared with the same man off the drug?',
    commit: {
      kind: 'choose',
      options: [
        {
          text: 'It rises less, so the blood pressure falls further',
          right: true,
          why: 'A faster heart is how he would keep his pressure up, and carvedilol limits it. A real infection can take the pressure lower still, which the model does not show.',
        },
        {
          text: 'It rises just as far',
          why: 'It does not. Carvedilol blocks the beta-receptors that speed the heart, so the rise is smaller.',
        },
        {
          text: 'It falls',
          why: 'Vasodilation lowers the pressure, and the heart rate rises in response. Carvedilol blunts that response; it does not reverse it.',
        },
      ],
    },
  },
  'tipping/antibiotic': {
    prompt: 'After his first ascites, should he start a long-term antibiotic to prevent the next decompensation?',
    commit: {
      kind: 'choose',
      options: [
        {
          text: 'No',
          right: true,
          why: 'Baveno VIII 4.12 advises against it, SBP included. Older guidance still allows primary SBP prophylaxis in selected patients; the next card shows it.',
        },
        {
          text: 'Yes, a daily antibiotic',
          why: 'Baveno VIII 4.12 advises against a long-term antibiotic to prevent further decompensation.',
        },
        {
          text: 'Yes, if his ascitic protein is low',
          why: 'Older guidance allows that in selected patients, but SBP is a further decompensation, and Baveno VIII advises against it (4.12).',
        },
      ],
    },
  },
  // (Kidney rebuild, deck review approved 11 Dec: Unikowsky 1983, J Clin Invest, PMID 6630520, numbers from the abstract)
  'kidney/dogs': {
    prompt: 'Dogs with biliary cirrhosis were given a side-to-side portacaval shunt that drained the liver. On 35 mEq of sodium a day, how many with an open shunt formed ascites?',
    commit: {
      kind: 'choose',
      options: [
        { text: 'None of them', right: true, why: 'None did: on 35 mEq a day all 11 with an open shunt kept their balance. The 2 whose shunt closed formed ascites.' },
        { text: 'About a quarter', why: 'Fewer than that: on that diet no dog with an open shunt retained sodium.' },
        { text: 'About half', why: 'Far fewer: on that diet retention came only in the dogs whose shunt closed.' },
        { text: 'Nearly all', why: 'The cirrhosis was there in every dog, but on that diet none with a drained liver retained sodium.' },
      ],
    },
  },
  // (Kidney rebuild, deck review approved 11 Dec: Jalan 1997, Gut, PMID 9203948, numbers from the abstract)
  'kidney/jalan': {
    prompt: 'In patients with a TIPS, the shunt was occluded during a routine portogram. What happened to renal blood flow?',
    commit: {
      kind: 'choose',
      options: [
        { text: 'It did not change', why: 'It changed a great deal, although the blood pressure did not.' },
        { text: 'It rose a little', why: 'It went the other way: it fell as the portal pressure rose.' },
        { text: 'It fell by a tenth', why: 'That is nearer the fall in cardiac output. Renal blood flow fell much further.' },
        { text: 'It fell by almost half', right: true, why: 'Renal blood flow fell by 43.5%, in step with the rise in the portal-atrial gradient.' },
      ],
    },
  },
  // (the paper card's multiple choice on Bureau 2004, Gastroenterology, PMID 14762784: Mohammad, 11 Dec, "agree with all six", then "Make it multiple Choice not slider")
  'tips-complete/covered': {
    prompt: 'Over a median of 300 days, what share of the bare stents became dysfunctional?',
    commit: {
      kind: 'choose',
      options: [
        { text: 'About one in ten', why: 'That is nearer the covered stents, at 13%. The bare stents did far worse.' },
        { text: 'About one in four', why: 'Fewer than happened: the bare stents failed more often than that.' },
        { text: 'Nearly half', right: true, why: '44% of the bare stents became dysfunctional, against 13% of the covered ones.' },
        { text: 'Nearly all', why: 'Too many: most bare stents still worked over the follow-up, but nearly half did not.' },
      ],
    },
  },
  // Guess the reading before the model measures it (25 Dec 2026, his pick); the keyed option is held to the recorded reading (tests/deck-interact.test.ts)
  'prehepatic/cath': {
    prompt: 'Her portal vein is blocked and its pressure is {pv}. What will her HVPG read?',
    commit: {
      kind: 'choose',
      options: [
        { text: 'About 2 mmHg', right: true, why: 'The wedged catheter reads the sinusoids, which lie beyond the clot. Press Next to watch the model measure it.' },
        { text: 'About 12 mmHg', why: 'The wedged catheter reads the sinusoids, which lie beyond the clot, so the portal pressure never reaches it.' },
        { text: 'About 20 mmHg', why: 'A block inside the liver would raise it. This clot sits before the sinusoids.' },
        { text: 'About 28 mmHg', why: 'That is close to the portal pressure gradient, which the hepatic vein catheter cannot read here.' },
      ],
    },
  },
  'sites/presin': {
    prompt: 'What will his HVPG show?',
    commit: {
      kind: 'choose',
      options: [
        {
          text: 'As high as in cirrhosis',
          why: 'The wedged catheter reads the sinusoids. The eggs block the portal venules, so little of that pressure reaches the catheter.',
        },
        {
          text: 'It cannot be measured',
          why: 'The hepatic veins are open, so the catheter wedges as usual. What it misses is a block upstream of the sinusoids.',
        },
        { text: 'Normal or close to it', right: true, why: 'The block is in the portal tracts, upstream of the sinusoids that the wedged catheter reads.' },
        { text: 'High, because his varices are large', why: 'Large varices show that the portal pressure is high, but the wedged catheter does not read the portal vein.' },
      ],
    },
  },
  'sites/postsin': {
    prompt: 'What will her HVPG show?',
    commit: {
      kind: 'choose',
      options: [
        {
          text: 'Normal, as in schistosomiasis',
          why: 'Schistosomiasis blocks the portal venules, upstream of the wedged catheter. Here the block is in the sinusoids and central veins.',
        },
        {
          text: 'Normal, as in heart failure',
          why: 'Heart failure raises the free and wedged pressures together. Here the block lies inside the liver, between the two.',
        },
        { text: 'It cannot be measured', why: 'The large hepatic veins are open, unlike in Budd–Chiari syndrome, so the catheter can wedge.' },
        { text: 'Raised, as in cirrhosis', right: true, why: 'The injury lies between the free hepatic vein and the sinusoids that the wedged catheter reads.' },
      ],
    },
  },
  'sites/cardiac': {
    prompt: 'What will his HVPG show?',
    commit: {
      kind: 'choose',
      options: [
        { text: 'High, as in cirrhosis', why: 'His sinusoidal pressure is high, as his ascites shows, but the right atrium raises the free pressure just as much.' },
        { text: 'Normal', right: true, why: 'The right atrium pushes the free and wedged pressures up together, so their difference stays small.' },
        { text: 'It cannot be measured', why: 'That is Budd–Chiari syndrome, where the catheter cannot enter the veins. Here they are open.' },
        { text: 'Raised, from congested sinusoids', why: 'The sinusoids are congested and their pressure is high, but the free hepatic vein pressure is just as high.' },
      ],
    },
  },
};
