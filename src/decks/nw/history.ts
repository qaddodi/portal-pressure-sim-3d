// "How we learned portal hypertension": eleven papers, 1981 to 2010, each asked before it is shown (11 Dec 2026, deck review talk A, approved by Mohammad).
// A talk written for the 3D app (no 2D copy). Every number on a paper's card was read from its PubMed abstract on 11 Dec 2026 (the record's `pmid`);
// the list, and the papers left out for want of an abstract, are in the project's history-talk-11dec/papers.md. The figure's numbers are the engine's.
import type { CopiedDeck } from '../hp/types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

// A paper's slide: the room guesses (interact), then the card (tool kind 'study', decks/study.ts) and the figure set to the finding.
const HISTORY_DATA: CopiedDeck = {
  id: 'history',
  level: 'advanced',
  title: 'How we learned portal hypertension',
  short: 'How we learned PH',
  head: 'History',
  topic: 'more',
  minutes: 14,
  sections: [
    ['The pressure', ['The pressure']],
    ['The stent', ['The stent']],
    ['Albumin', ['Albumin']],
  ],
  objectives: [
    'Name the studies behind the HVPG numbers used today',
    'Trace the TIPS from the first stent shunts to the covered stent',
    'Give the trials behind albumin with paracentesis and in SBP',
  ],
  summary: 'Eleven papers from 1981 to 2010 that set the pressure numbers, the stent shunt and albumin as we use them: who was studied, what was counted, what was found and its limit.',
  checks: [
    ['In 1985, below what HVPG had none of the 49 patients who had bled from varices?', '12 mmHg (Garcia-Tsao, Hepatology 1985).'],
    [
      'After a variceal bleed, what HVPG response on propranolol predicted a low risk of rebleeding?',
      'A fall of 20% or more at 3 months: 2 of 25 rebled, against 23 of 44 with smaller falls. None of the 8 who reached 12 mmHg or less rebled (Feu, Lancet 1995).',
    ],
    ['What did covering the stent change in 2004?', 'Shunt dysfunction fell from 44% with bare stents to 13% (Bureau, Gastroenterology 2004).'],
    ['Why is albumin given with a large-volume paracentesis?', 'Without it, 11 of 53 developed renal impairment or severe hyponatremia, against 1 of 52 with it (Ginès, Gastroenterology 1988).'],
  ],
  slides: [
    // ── The pressure ──
    {
      id: 'lebrec',
      kicker: 'The pressure',
      title: 'Can a drug prevent the next variceal bleed?',
      preset: 'cirr-decomp',
      params: { drugs: { propranolol: true } },
      action: [{ kind: 'hemorrhage', mL: 1300 }, { kind: 'infuse', fluid: 'prbc' }, { kind: 'band' }],
      days: 30,
      cam: 'fit',
      data: 'tiles',
      tiles: ['hr', 'hvpg'],
      key: ['hr'],
      tool: {
        kind: 'study', authors: 'Lebrec', year: 1981, journal: 'N Engl J Med', pmid: '7029276',
        who: '74 patients with cirrhosis admitted with GI bleeding: propranolol (38) or placebo (36).',
        counted: 'Patients free of recurrent GI bleeding one year after inclusion.',
        found: 'Free of rebleeding at one year: 96% on propranolol, 50% on placebo.',
        limit: 'A small trial that counted any GI rebleeding. Propranolol was dosed to cut the heart rate by 25%.',
        where: 'Not given in the PubMed record.',
      },
      interact: {
        prompt: 'What share on propranolol were free of rebleeding at one year?',
        commit: { kind: 'predict', answer: 96, min: 0, max: 100, step: 1, unit: '%' },
      },
      line: 'A month after his bleed, on propranolol, his heart rate is {hr} and his HVPG {hvpg}. In 1981, 96% on propranolol were free of rebleeding at a year, against 50% on placebo.',
      notes: 'Ask the room for a number before Lock in. Most guess well under 96%. The trap: the trial set the dose by heart rate, a 25% fall, not by portal '
        + 'pressure; the pressure target comes from the next three papers. With hepatologists, skip the guess and press Next. Source: Lebrec, N Engl J Med 1981 '
        + '(abstract read). The model shows the drug slowing the heart and lowering the HVPG; it cannot count bleeds.',
      ask: ['What did Lebrec and colleagues use to set the propranolol dose?', 'The heart rate: a 25% fall. The HVPG was not the target.'],
    },
    {
      id: 'garcia-tsao',
      kicker: 'The pressure',
      title: 'HVPG in 93 patients with alcohol-associated cirrhosis',
      preset: 'csph',
      params: { cirrhosis: 0.66 },
      cam: 'liver',
      data: 'tiles',
      tiles: ['hvpg', 'varix'],
      key: ['hvpg'],
      tool: {
        kind: 'study', authors: 'Garcia-Tsao', year: 1985, journal: 'Hepatology', pmid: '3873388',
        who: '93 patients with alcohol-associated cirrhosis: 49 had bled from varices, 44 had not.',
        counted: 'HVPG by hepatic vein catheterization, against varices, their size and variceal bleeding.',
        found: 'No one who had bled had an HVPG of less than 12 mmHg. All 72 with varices were over 12.',
        limit: 'One look at each patient: it shows who had bled, not who would bleed, and only in alcohol-associated cirrhosis.',
        where: 'Not given in the PubMed record.',
      },
      interact: {
        prompt: 'Below what HVPG had none of the 49 bled?',
        commit: { kind: 'predict', answer: 12, min: 4, max: 24, step: 1, unit: 'mmHg' },
      },
      line: 'Mean HVPG was 20.4 mmHg in those who had bled and 16.0 in those who had not, and no one under 12 had bled. This man\'s HVPG is {hvpg}: on the side of the line where all 49 were.',
      notes: 'Wait for numbers from the room. Here the line comes from one look at each patient, before any trial aimed for it. Six of the 15 patients without '
        + 'varices were under 12. Mean HVPG did not differ between small and large varices (19.8 against 18.3 mmHg). With hepatologists, skip the guess. Source: '
        + 'Garcia-Tsao, Hepatology 1985 (abstract read).',
      ask: ['Why can a cross-sectional study not tell you that 12 mmHg protects?', 'It shows who had bled, not what lowering the HVPG does. That took a trial.'],
    },
    {
      id: 'groszmann',
      kicker: 'The pressure',
      title: 'Does the HVPG on propranolol matter?',
      params: { drugs: { propranolol: true } },
      cam: 'liver',
      data: 'tiles',
      tiles: ['hvpg', 'hr'],
      key: ['hvpg'],
      tool: {
        kind: 'study', authors: 'Groszmann', year: 1990, journal: 'Gastroenterology', pmid: '2210246',
        who: '102 patients with varices that had not bled: propranolol (51) or placebo (51).',
        counted: 'HVPG at the start, 3, 12 and 24 months, and the first variceal bleed.',
        found: 'In 21 whose HVPG fell to 12 or less, none bled. All 13 who bled stayed over 12.',
        limit: 'Only 13 bleeds in all, and 7 of the 21 who reached 12 or less were on placebo.',
        where: 'West Haven VA Medical Center, Connecticut (first author).',
      },
      interact: {
        prompt: 'In 21 patients the HVPG fell to 12 mmHg or less. How many of them bled?',
        commit: { kind: 'predict', answer: 0, min: 0, max: 21, step: 1, unit: 'patients' },
      },
      line: 'Propranolol takes his HVPG to {hvpg}: under the line. In this trial no one who reached 12 or less bled from varices.',
      notes: 'The same man as the slide before, now on propranolol. The point to draw out: the 1985 line held up as a target. Wait for the room to say a number; '
        + 'most expect a few bleeds. On propranolol the HVPG fell from 18.1 to 15.7 mmHg at 3 months. Today the response in primary prophylaxis is '
        + '{fact:nsbb.response}; after a bleed, the paper on the next slide set the bar higher. With hepatologists, skip the guess. Source: Groszmann, '
        + 'Gastroenterology 1990 (abstract read).',
      ask: ['What HVPG target came out of this trial?', '12 mmHg or less: no one who reached it bled.'],
    },
    {
      id: 'feu',
      kicker: 'The pressure',
      title: 'The HVPG again, 3 months after a bleed',
      preset: 'cirr-decomp',
      params: { drugs: { propranolol: true } },
      action: [{ kind: 'hemorrhage', mL: 1300 }, { kind: 'infuse', fluid: 'prbc' }, { kind: 'band' }],
      days: 90,
      cam: 'liver',
      data: 'tiles',
      tiles: ['hvpg', 'hr'],
      key: ['hvpg'],
      tool: {
        kind: 'study', authors: 'Feu', year: 1995, journal: 'Lancet', pmid: '7564785',
        who: '69 patients with cirrhosis on propranolol after a variceal bleed.',
        counted: 'HVPG before and after 3 months of propranolol, then rebleeding over 28 months on average.',
        found: 'Rebleeding in 2 of 25 whose HVPG fell 20% or more, against 23 of 44 with smaller falls.',
        limit: 'One center and 69 patients, and it needs a second hepatic vein catheterization at 3 months.',
        where: 'Hospital Clínic, Barcelona, Spain.',
      },
      interact: {
        prompt: 'What fall in HVPG at 3 months separated those who rebled from those who did not?',
        commit: { kind: 'predict', answer: 20, min: 5, max: 50, step: 1, unit: '%' },
      },
      line: 'After his bleed, 3 months of propranolol bring his HVPG to {hvpg}. A fall that small would have put him with the 23 of 44 who rebled.',
      notes: 'Another man, after a variceal bleed. The question beat shows his HVPG before the drug; the answer shows it at 3 months, a fall well short of 20%. '
        + 'Cumulative rebleeding at 3 years was 9% with a fall of 20% or more and 66% with less. None of the 8 who reached 12 mmHg or less rebled. The trap: the '
        + 'room carries over the primary prophylaxis response ({fact:nsbb.response.primary}); after a bleed it is {fact:nsbb.response.after-bleed}. With '
        + 'hepatologists, skip the guess. Source: Feu, Lancet 1995 (abstract read).',
      ask: ['After a bleed, what HVPG response on propranolol predicts a low risk of rebleeding?', 'The risk was lowest with {fact:nsbb.response.after-bleed}.'],
    },
    // ── The stent ──
    {
      id: 'richter',
      kicker: 'The stent',
      title: 'Three patients with life-threatening variceal bleeding',
      lens: 'flow',
      preset: 'cirr-decomp',
      params: { diuretics: false, albumin: 2.5 },
      relax: 200,
      cam: 'liver',
      procedure: 'tips',
      data: 'tiles',
      tiles: ['ppg', 'liver'],
      key: ['ppg'],
      tool: {
        kind: 'study', authors: 'Richter', year: 1990, journal: 'Radiology', pmid: '2305084',
        who: '3 patients with Child C cirrhosis and life-threatening variceal bleeding.',
        counted: 'Whether a shunt from the jugular vein, held open by balloon-expandable stents, could be made and what followed.',
        found: 'Two of the three benefited. One, in hepatorenal failure before the shunt, died on day 11 of pulmonary complications.',
        limit: 'Three patients and no comparison: it showed the procedure could be done, nothing more.',
        where: 'Heidelberg, Germany (first author).',
      },
      interact: {
        prompt: 'Of the first three patients, how many benefited?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'None', why: 'Two of the three benefited.' },
            { text: 'One', why: 'Two of the three benefited.' },
            { text: 'Two', right: true, why: 'The third was in hepatorenal failure before the shunt and died on day 11.' },
            { text: 'All three', why: 'One, in hepatorenal failure before the shunt, died on day 11.' },
          ],
        },
      },
      line: 'From the jugular vein, through a hepatic vein and the liver, into a portal vein branch, with a metal stent holding the tract open: the transjugular '
        + 'intrahepatic portosystemic shunt (TIPS).',
      notes: 'The idea is older than the stent. Rösch, Hanafee and Snow published experimental work on this route in Radiology in 1969 '
        + 'and the American Journal of Surgery in 1971, and in 1982 Colapinto and colleagues used a Grüntzig balloon catheter (CMAJ). '
        + 'None of those three has an abstract on PubMed, so only their titles were read and none of their details are given here. Palmaz is '
        + 'among the authors of this paper. Source: Richter, Radiology 1990 (abstract read).',
      ask: ['What did the stent add to the older balloon shunt?', 'It held the tract open.'],
    },
    {
      id: 'rossle',
      kicker: 'The stent',
      title: 'The stent shunt in 100 consecutive patients',
      lens: 'flow',
      params: { tips: { on: true, d: 8 } },
      days: 1,
      cam: 'liver',
      data: 'tiles',
      tiles: ['ppg', 'shunt'],
      key: ['ppg'],
      tool: {
        kind: 'study', authors: 'Rössle', year: 1994, journal: 'N Engl J Med', pmid: '8264738',
        who: '100 of 112 consecutive patients with variceal bleeding from cirrhosis; 22 were Child C.',
        counted: 'Technical success, the portal pressure gradient, shunt narrowing, rebleeding, HE and survival over about a year.',
        found: 'The shunt lowered the portal pressure gradient by 57%. At a year, 82% were free of variceal rebleeding and 85% alive.',
        limit: 'No control group. 21 shunts narrowed and 10 closed, and 25% developed HE.',
        where: 'Freiburg, Germany.',
      },
      interact: {
        prompt: 'By how much did the stent lower the portal pressure gradient?',
        commit: { kind: 'predict', answer: 57, min: 0, max: 100, step: 1, unit: '%' },
      },
      line: 'An 8 mm stent takes his portal pressure gradient to {ppg}, with {shunt} of portal blood going around the liver. In 1994, 31 of 100 shunts narrowed or closed within the year.',
      notes: 'The stents were Palmaz stents of metallic mesh, expanded to 8 to 12 mm. The shunt was placed in 93% and 30-day mortality was 3%. The weak point was '
        + 'the stent itself: 21 stenoses and 10 occlusions, and 10 of those 31 patients rebled; all were reopened by dilation, thrombolysis or another stent. '
        + 'With hepatologists, skip the guess. Source: Rössle, N Engl J Med 1994 (abstract read).',
      ask: ['What was the main problem with the first stent shunts?', 'They narrowed or closed: 31 of 100 within about a year.'],
    },
    {
      id: 'bureau',
      kicker: 'The stent',
      title: 'Bare metal stent or a covered one?',
      lens: 'flow',
      params: { stenosis: { TIPS: 0.7 } },
      days: 30,
      cam: 'liver',
      data: 'tiles',
      tiles: ['ppg', 'shunt'],
      key: ['ppg'],
      tool: {
        kind: 'study', authors: 'Bureau', year: 2004, journal: 'Gastroenterology', pmid: '14762784',
        who: '80 patients with cirrhosis and uncontrolled or recurrent bleeding or refractory ascites: covered stent (39) or bare (41).',
        counted: 'Shunt dysfunction (lumen narrowed by more than half, or a gradient over 12 mmHg) over a median 300 days.',
        found: 'Dysfunction in 13% with the covered stent and 44% with the bare one; clinical relapse 8% and 29%.',
        limit: '80 patients. HE (21% and 41%) and survival did not differ significantly.',
        where: 'Toulouse, France (first author).',
      },
      interact: {
        prompt: 'With the covered stent, what share had shunt dysfunction?',
        commit: { kind: 'predict', answer: 13, min: 0, max: 60, step: 1, unit: '%' },
      },
      line: 'A month on, his bare stent has narrowed: the gradient is back to {ppg}, over 12, and less blood takes the shunt ({shunt}). The trial counted that as dysfunction.',
      notes: 'The same man a month later, with the bare stent narrowed inside. The paper opens on the problem it set out to solve: dysfunction in about half of '
        + 'shunts at a year. Actuarial HE at one year was 21% with covered stents and 41% with bare ones, not significant; survival 71% and 60% at one year, also '
        + 'not significant. With hepatologists, skip the guess. Source: Bureau, Gastroenterology 2004 (abstract read).',
      ask: ['How did this trial define shunt dysfunction?', 'A lumen narrowed by more than half, or a portosystemic gradient over 12 mmHg.'],
    },
    {
      id: 'early-tips',
      kicker: 'The stent',
      title: 'A TIPS in the first 72 hours',
      lens: 'flow',
      preset: 'cirr-decomp',
      params: { tips: { on: true, d: 8 } },
      action: [{ kind: 'hemorrhage', mL: 1300 }, { kind: 'infuse', fluid: 'prbc' }, { kind: 'band' }],
      days: 3,
      cam: 'liver',
      data: 'tiles',
      tiles: ['ppg', 'shunt'],
      key: ['ppg'],
      tool: {
        kind: 'study', authors: 'García-Pagán', year: 2010, journal: 'N Engl J Med', pmid: '20573925',
        who: '63 with cirrhosis and acute variceal bleeding, Child C or Child B bleeding at endoscopy, after drugs and endoscopic therapy.',
        counted: 'Failure to control bleeding or rebleeding, and survival, over a median 16 months.',
        found: 'One-year survival 86% with a covered TIPS in the first 72 hours, 61% with drugs and banding.',
        limit: '63 patients, all at high risk: it says nothing about the lower-risk bleed.',
        where: 'A cooperative study group; first author in Barcelona, Spain.',
      },
      interact: {
        prompt: 'With drugs and banding, 61% were alive at a year. With a TIPS in the first 72 hours?',
        commit: { kind: 'predict', answer: 86, min: 40, max: 100, step: 1, unit: '%' },
      },
      line: 'A covered stent in the first days after his bleed: his gradient is {ppg}. Bleeding failed to stop or came back in 1 patient with the early TIPS and in 14 without.',
      notes: 'Twenty years after the first stent shunt, the question moved from whether a TIPS works to when. Patients were randomized in the first 24 hours after '
        + 'admission, and the stent was placed in the 72 hours after that. Seven in the drug and banding arm needed a rescue TIPS, and four of them died. '
        + 'Today\'s rule is Baveno VIII 5.31. With hepatologists, skip the guess. Source: García-Pagán, N Engl J Med 2010 (abstract read).',
      ask: ['Who did the early TIPS trial enroll?', 'Child C, or Child B with active bleeding at endoscopy, after vasoactive drugs and endoscopic therapy.'],
    },
    // ── Albumin ──
    {
      id: 'gines-1987',
      kicker: 'Albumin',
      title: 'Tense ascites: tap it, or diuretics?',
      preset: 'cirr-decomp',
      params: { diuretics: false },
      days: 120,
      cam: 'fit',
      data: 'tiles',
      tiles: ['asc', 'salb'],
      key: ['asc'],
      tool: {
        kind: 'study', authors: 'Ginès', year: 1987, journal: 'Gastroenterology', pmid: '3297907',
        who: '117 patients with cirrhosis and tense ascites: paracentesis of 4 to 6 L a day with albumin (58) or diuretics (59).',
        counted: 'Ascites cleared, complications in the first hospital stay, its length, readmission and survival.',
        found: 'Complications in 10 with paracentesis and 36 on diuretics; the stay was 11.7 days against 31.',
        limit: 'Survival and readmission did not differ. Every tap came with albumin, so this trial could not say whether albumin mattered.',
        where: 'Not given in the PubMed record.',
      },
      interact: {
        prompt: 'Which arm had more complications in the first hospital stay?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'Paracentesis', why: 'It was the other way: 36 of 59 on diuretics, 10 of 58 with paracentesis.' },
            { text: 'Diuretics', right: true, why: '36 of 59 on diuretics against 10 of 58 with paracentesis, mostly HE, renal impairment and electrolyte disturbances.' },
            { text: 'No difference', why: '36 of 59 on diuretics against 10 of 58 with paracentesis.' },
          ],
        },
      },
      line: 'Off diuretics for 4 months, he has {asc} of ascites. In 1987, paracentesis with albumin cleared tense ascites in 96.5%, diuretics in 72.8%.',
      notes: 'The trial asked whether paracentesis could replace diuretics for tense ascites. The trap is to read it as paracentesis alone: every tap in the '
        + 'paracentesis arm came with albumin, which is why the next paper asked whether the albumin was needed. With hepatologists, skip the choice. Source: '
        + 'Ginès, Gastroenterology 1987 (abstract read).',
      ask: ['What did the 1987 trial leave open?', 'Whether the albumin given with each tap was needed.'],
    },
    {
      id: 'gines-1988',
      kicker: 'Albumin',
      title: 'Does a large-volume tap need albumin?',
      params: { albumin: 2.74 },
      action: { kind: 'paracentesis', mL: 6000 },
      procedure: 'paracentesis',
      cam: 'fit',
      data: 'tiles',
      tiles: ['asc', 'salb'],
      key: ['asc'],
      tool: {
        kind: 'study', authors: 'Ginès', year: 1988, journal: 'Gastroenterology', pmid: '3360270',
        who: '105 patients with cirrhosis and tense ascites, paracentesis with albumin after each tap (52) or without (53).',
        counted: 'Renal function, plasma renin and aldosterone, serum sodium, and survival.',
        found: 'Renal impairment or severe hyponatremia in 1 with albumin and 11 without; renin and aldosterone rose only without it.',
        limit: 'Survival was similar in the two groups. The benefit was in kidney function and sodium.',
        where: 'Hospital Clínic, Barcelona, Spain.',
      },
      interact: {
        prompt: 'Without albumin, what happened?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'Nothing different', why: '11 of 53 without albumin developed renal impairment or severe hyponatremia, against 1 of 52 with it.' },
            { text: 'More renal impairment or low sodium', right: true, why: '11 of 53 without albumin against 1 of 52 with it.' },
            { text: 'More deaths', why: 'Survival was similar. Renal impairment or severe hyponatremia: 11 of 53 without albumin, 1 of 52 with it.' },
          ],
        },
      },
      line: 'The tap drains 6 L and leaves {asc}. Without albumin, 11 of 53 developed renal impairment or severe hyponatremia; with it, 1 of 52.',
      notes: 'The same man, tapped. Renal impairment or hyponatremia after the first tap, with other complications in that admission, predicted death in their '
        + 'multivariate analysis, though survival by arm was similar. Today\'s dose is per liter removed; see the Albumin talk. With hepatologists, skip the '
        + 'choice. Source: Ginès, Gastroenterology 1988 (abstract read).',
      ask: ['What does albumin prevent after a large-volume paracentesis?', 'Renal impairment, hyponatremia and the rise in renin and aldosterone.'],
    },
    {
      id: 'sort',
      kicker: 'Albumin',
      title: 'SBP: the antibiotic alone, or albumin too?',
      preset: 'cirr-decomp',
      action: [{ kind: 'infuse', fluid: 'albumin' }],
      cam: 'fit',
      data: 'tiles',
      tiles: ['map', 'salb'],
      key: ['map'],
      tool: {
        kind: 'study', authors: 'Sort', year: 1999, journal: 'N Engl J Med', pmid: '10432325',
        who: '126 patients with cirrhosis and SBP, all on cefotaxime: albumin added (63) or not (63).',
        counted: 'Renal impairment that did not reverse in hospital, and death in hospital and at 3 months.',
        found: 'Renal impairment 10% with albumin and 33% without; death in hospital 10% and 29%.',
        limit: 'Albumin was given by weight to everyone in its arm, so it does not say who can go without it.',
        where: 'Hospital Clínic, Barcelona, Spain.',
      },
      interact: {
        prompt: 'On cefotaxime alone, what share developed renal impairment?',
        commit: { kind: 'predict', answer: 33, min: 0, max: 60, step: 1, unit: '%' },
      },
      line: 'Albumin expands his plasma volume: his MAP is {map}. In 1999, 33% on cefotaxime alone developed renal impairment, against 10% with albumin added.',
      notes: 'The infection resolved in nearly all of both arms (94% and 98%), so the antibiotic was not the difference. Death at 3 months was 41% without albumin '
        + 'and 22% with it. The model has no infection; it shows only what the albumin does to his circulation. For the dose see the Albumin talk. With '
        + 'hepatologists, skip the guess. Source: Sort, N Engl J Med 1999 (abstract read).',
      ask: ['In SBP, what did albumin add to cefotaxime?', 'Less renal impairment (10% against 33%) and fewer deaths in hospital (10% against 29%).'],
    },
    // ── Summary ──
    {
      id: 'summary',
      kicker: 'Summary',
      title: 'Each paper on one patient',
      visual: 'table',
      cols: ['hvpg', 'ppg', 'asc'],
      asc: false,
      rowHead: 'Paper',
      of: [
        { id: 'garcia-tsao', kicker: 'Garcia-Tsao 1985', title: 'Above the line', ref: true },
        { id: 'groszmann', kicker: 'Groszmann 1990', title: 'On propranolol', vs: 'garcia-tsao' },
        { id: 'feu', kicker: 'Feu 1995', title: 'After a bleed, on propranolol' },
        { id: 'rossle', kicker: 'Rössle 1994', title: 'Bare 8 mm stent', ref: true },
        { id: 'bureau', kicker: 'Bureau 2004', title: 'Bare stent, narrowed', vs: 'rossle' },
        { id: 'gines-1987', kicker: 'Ginès 1987', title: 'Tense ascites', ref: true },
        { id: 'gines-1988', kicker: 'Ginès 1988', title: 'After the tap', vs: 'gines-1987' },
      ],
      line: 'The model shows the pressures each paper turned on. The papers counted the bleeds, the narrowed stents, the kidneys and the deaths.',
      notes: 'Each row is a slide of this talk. Read across: 12 mmHg from 1985, the drug that takes a man under it, the stent that takes the gradient lower still, '
        + 'and the narrowed bare stent that brings it back. The albumin papers moved the kidney and the sodium, which this table does not show. Close by asking '
        + 'which of these numbers the room uses every week.',
      ask: [
        'Which of these papers set a number you use at the bedside?',
        'Garcia-Tsao and Groszmann (12 mmHg), Feu (a 20% fall after a bleed), Bureau (covered stents), Ginès (albumin with a large tap) and Sort (albumin in SBP).',
      ],
    },
  ],
};

export const HISTORY: CopiedDeck = expandFactsIn(HISTORY_DATA);
