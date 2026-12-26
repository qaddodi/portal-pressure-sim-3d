// "How we learned portal hypertension": eleven papers, 1981 to 2010, each asked as a choice before it is shown (11 Dec 2026, deck review talk A, approved by Mohammad).
// A talk written for the 3D app (written for it alone). Every number on a paper's card was read from its PubMed abstract on 11 Dec 2026 (the record's `pmid`);
// the list, and the papers left out for want of an abstract, are in the project's history-talk-11dec/papers.md. The figure's numbers are the engine's.
import type { CopiedDeck } from '../hp/types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';
import { DRAWS } from '../study-draws.ts';

// A paper's slide: the room picks one of three or four answers (interact choose; Mohammad 11 Dec: multiple choice, never a slider),
// then the card (tool kind 'study', decks/study.ts) and the figure set to the finding.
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
    ['In 1985, no patient who had bled from varices had an HVPG below which value?', '12 mmHg (Garcia-Tsao, Hepatology 1985).'],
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
        result: {
          what: 'Free of GI rebleeding at one year',
          numbers: [{ value: '96%', label: 'on propranolol (38)' }, { value: '50%', label: 'on placebo (36)' }],
        },
        limit: 'A small trial that counted any GI rebleeding. Propranolol was dosed to cut the heart rate by 25%.',
        where: 'Not given in the PubMed record.',
      },
      interact: {
        prompt: 'What share on propranolol were free of rebleeding at one year?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'About one in four', why: 'Even with no drug, half stayed free of rebleeding, so a quarter would mean propranolol did harm.' },
            { text: 'About half', why: 'Half is the placebo arm: that is how many stayed free of rebleeding with no drug.' },
            { text: 'About three in four', why: 'A fair guess for a single drug. The trial found 96%, though it was small and set the dose by the heart rate.' },
            { text: 'Nearly all', right: true, why: 'It was 96%. The dose was set by the heart rate, a 25% fall, not by the pressure.' },
          ],
        },
      },
      line: 'A month after his bleed, on propranolol, his heart rate is {hr} and his HVPG {hvpg}.',
      notes: 'Let the room choose before you go on. Most pick lower. In this trial propranolol was dosed to reduce the heart rate by 25%, not to reach a '
        + 'portal pressure target; the pressure targets come from the next three papers. With hepatologists, skip the question and press Next. Source: '
        + 'Lebrec, N Engl J Med 1981 (abstract read). The model shows the drug slowing the heart and lowering the HVPG; it cannot count bleeds.',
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
        draw: DRAWS.hvpg,
        who: '93 patients with alcohol-associated cirrhosis: 49 had bled from varices, 44 had not.',
        counted: 'HVPG by hepatic vein catheterization, against varices, their size and variceal bleeding.',
        found: 'No one who had bled had an HVPG of less than 12 mmHg. All 72 with varices were over 12.',
        result: {
          what: 'HVPG against bleeding and varices',
          numbers: [{ value: '0 of 49', label: 'who had bled had less than 12 mmHg' }, { value: '72 of 72', label: 'with varices were over 12 mmHg' }],
        },
        limit: 'One look at each patient: it shows who had bled, not who would bleed, and only in alcohol-associated cirrhosis.',
        where: 'Not given in the PubMed record.',
      },
      interact: {
        prompt: 'No patient who had bled had an HVPG below which value?',
        commit: {
          kind: 'choose',
          options: [
            { text: '8 mmHg', why: 'The line is higher: none of the 49 who had bled had an HVPG of less than 12 mmHg.' },
            { text: '12 mmHg', right: true, why: 'Mean HVPG was 20.4 mmHg in those who had bled and 16.0 in those who had not.' },
            { text: '16 mmHg', why: 'Lower than that: 16.0 mmHg was the mean in those who had not bled.' },
            { text: '20 mmHg', why: 'Lower than that: 20.4 mmHg was the mean in those who had bled.' },
          ],
        },
      },
      line: 'This man\'s HVPG is {hvpg}: on the side of the line where all 49 who had bled were.',
      notes: 'Wait for the room to choose. The threshold comes from a single examination of each patient, made before any trial aimed for it. Six of the '
        + '15 patients without varices were under 12. Mean HVPG was much the same with small and large varices. With hepatologists, skip the question. '
        + 'Source: Garcia-Tsao, Hepatology 1985 (abstract read).',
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
        found: 'In 21 whose HVPG fell to 12 or less, none bled. All 13 who bled had an HVPG over 12.',
        result: {
          what: 'Variceal bleeding by HVPG on follow-up',
          numbers: [{ value: '0 of 21', label: 'who reached 12 mmHg or less bled' }, { value: '13 of 13', label: 'who bled had an HVPG over {fact:hvpg.above-12-mmhg}' }],
        },
        limit: 'Only 13 bleeds in all, and 7 of the 21 who reached 12 or less were on placebo.',
        where: 'West Haven VA Medical Center, Connecticut (first author).',
      },
      interact: {
        prompt: 'In 21 patients the HVPG fell to 12 mmHg or less. How many of them bled?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'None', right: true, why: 'Of the 21, 14 were on propranolol and 7 on placebo.' },
            { text: 'One', why: 'A threshold can sound too good to be absolute, but none of the 21 bled. All 13 who did bleed had an HVPG over 12 mmHg.' },
            { text: 'Two or three', why: 'Every one of the 13 patients who bled in the trial had an HVPG over 12 mmHg, so none of these 21 was among them.' },
            { text: 'About half', why: 'That would make the threshold useless. None of the 21 bled, on propranolol or on placebo.' },
          ],
        },
      },
      line: 'Propranolol takes his HVPG to {hvpg}: under the line.',
      notes: 'The same man as the slide before, now on propranolol. The point to draw out: the threshold of 1985 held up as a treatment target. Wait for '
        + 'the room to choose; most expect a few bleeds. On propranolol the HVPG fell from 18.1 to 15.7 mmHg at 3 months. Today a response in primary '
        + 'prophylaxis is {fact:nsbb.response}; after a bleed, the paper that follows set a stricter target. With hepatologists, skip the question. '
        + 'Source: Groszmann, Gastroenterology 1990 (abstract read).',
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
        draw: DRAWS.feu,
        who: '69 patients with cirrhosis on propranolol after a variceal bleed.',
        counted: 'HVPG before and after 3 months of propranolol, then rebleeding over 28 months on average.',
        found: 'Rebleeding in 2 of 25 whose HVPG fell 20% or more, against 23 of 44 with smaller falls.',
        result: {
          what: 'Rebleeding by the HVPG fall at 3 months',
          numbers: [{ value: '2 of 25', label: 'with a fall of 20% or more' }, { value: '23 of 44', label: 'with a smaller fall' }],
        },
        limit: 'One center and 69 patients, and it needs a second hepatic vein catheterization at 3 months.',
        where: 'Hospital Clínic, Barcelona, Spain.',
      },
      interact: {
        prompt: 'Of the 25 whose HVPG fell 20% or more on propranolol, what share rebled?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'About 1 in 12', right: true, why: 'Rebleeding at 3 years was 9% with a fall of 20% or more and 66% with less.' },
            { text: 'About 1 in 4', why: 'Fewer than that: 2 of the 25 rebled.' },
            { text: 'About half', why: 'That is nearer the 44 whose HVPG fell less: 23 of them rebled.' },
            { text: 'Most of them', why: 'Far fewer: 2 of the 25 rebled, against 23 of the 44 with smaller falls.' },
          ],
        },
      },
      line: 'After his bleed, 3 months of propranolol bring his HVPG to {hvpg}.',
      notes: 'Another man, after a variceal bleed. The question beat shows his HVPG before the drug; the answer shows it at 3 months, a fall well short of '
        + '20%. None of the 8 who reached 12 mmHg or less rebled. The primary prophylaxis response ({fact:nsbb.response.primary}) should not be carried '
        + 'over to patients who have bled; after a bleed the response is {fact:nsbb.response.after-bleed}. With hepatologists, skip the question. '
        + 'Source: Feu, Lancet 1995 (abstract read).',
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
        result: {
          what: 'Three stent shunts',
          numbers: [{ value: '2 of 3', label: 'benefited' }, { value: '1 of 3', label: 'died on day 11' }],
        },
        limit: 'Three patients and no comparison: it showed the procedure could be done, nothing more.',
        where: 'Freiburg, Germany, most likely (first author).',
      },
      interact: {
        prompt: 'Of the three patients, how many benefited?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'None', why: 'A fair guess for a first attempt in patients this sick, but two of the three benefited.' },
            { text: 'One', why: 'Only one of the three died: a patient in severe hepatorenal failure before the shunt, on day 11.' },
            { text: 'Two', right: true, why: 'Balloon-expandable stents held the tract open.' },
            { text: 'All three', why: 'One patient, already in severe hepatorenal failure, died on day 11 of pulmonary complications.' },
          ],
        },
      },
      line: 'From the jugular vein, through a hepatic vein and the liver, into a portal vein branch, with a metal stent holding the tract open: the transjugular '
        + 'intrahepatic portosystemic shunt (TIPS).',
      notes: 'The idea is older than the stent. Rösch, Hanafee and Snow published experimental work on this route in Radiology in 1969 and in the American '
        + 'Journal of Surgery in 1971. In 1982 Colapinto and colleagues followed with a Grüntzig balloon catheter (CMAJ). None of those three has an '
        + 'abstract on PubMed, so only their titles were read and none of their details are given here. Palmaz is among the authors of this paper. '
        + 'Source: Richter, Radiology 1990 (abstract read).',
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
        result: {
          what: 'After the stent shunt',
          numbers: [{ value: '57%', label: 'fall in the portal pressure gradient' }, { value: '82%', label: 'free of variceal rebleeding at a year' }, { value: '85%', label: 'alive at a year' }],
        },
        limit: 'No control group. 21 shunts narrowed and 10 closed, and 25% developed HE.',
        where: 'Freiburg, Germany.',
      },
      interact: {
        prompt: 'By how much did the stent lower the portal pressure gradient?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'By a tenth', why: 'A shunt does far more than a small adjustment: the gradient fell by 57%.' },
            { text: 'By a quarter', why: 'The fall was more than twice that: the shunt lowered the gradient by 57%.' },
            { text: 'By more than half', right: true, why: 'The shunt was placed in 93%, and 30-day mortality was 3%.' },
            { text: 'Nearly all of it', why: 'A gradient remains across the shunt: the fall was 57%.' },
          ],
        },
      },
      line: 'An 8 mm stent brings his portosystemic gradient (PSG) to {ppg}, with {shunt} of the blood going around the liver.',
      notes: 'The stents were Palmaz stents of metallic mesh, expanded to 8 to 12 mm. The weak point was '
        + 'the stent itself: 21 stenoses and 10 occlusions, and 10 of those 31 patients rebled; all were reopened by dilation, thrombolysis or another stent. '
        + 'With hepatologists, skip the question. Source: Rössle, N Engl J Med 1994 (abstract read).',
      ask: ['What was the main problem with the first stent shunts?', 'They narrowed or closed: 31 of 93 within about a year.'],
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
        draw: DRAWS.tips,
        who: '80 patients with cirrhosis and uncontrolled or recurrent bleeding or refractory ascites: covered stent (39) or bare (41).',
        counted: 'Shunt dysfunction (lumen narrowed by more than half, or a gradient over 12 mmHg) over a median 300 days.',
        found: 'Dysfunction in 13% with the covered stent and 44% with the bare one; clinical relapse 8% and 29%.',
        result: {
          what: 'Shunt dysfunction',
          numbers: [{ value: '13%', label: 'with the covered stent (39)' }, { value: '44%', label: 'with the bare stent (41)' }],
        },
        limit: '80 patients. HE (21% and 41%) and survival did not differ significantly.',
        where: 'Toulouse, France (first author).',
      },
      interact: {
        prompt: 'With the covered stent, what share had shunt dysfunction?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'Almost none', why: 'A covered stent can still narrow: 5 of 39, or 13%, had dysfunction.' },
            { text: 'About one in eight', right: true, why: 'The covered stent kept its lumen open far more often than the bare one.' },
            { text: 'About two in five', why: 'That is the figure for the bare stent, 44%. The covering brought it down to 13%.' },
            { text: 'About two in three', why: 'That is worse than even the bare stent, at 44%. With the covered stent it was 13%.' },
          ],
        },
      },
      line: 'A month on, his bare stent has narrowed: the gradient is back to {ppg}, over 12, and less blood takes the shunt ({shunt}). The trial counted that as dysfunction.',
      notes: 'This is the same patient a month later, with the bare stent narrowed inside. The paper opens on the problem it set out to solve: dysfunction '
        + 'in about half of shunts at a year. Actuarial hepatic encephalopathy (HE) at one year was 21% with covered stents and 41% with bare ones, not '
        + 'significant; survival 71% and 60% at one year, also not significant. With hepatologists, skip the question. Source: Bureau, Gastroenterology '
        + '2004 (abstract read).',
      ask: ['How did this trial define shunt dysfunction?', 'A lumen narrowed by more than half, or a portosystemic gradient over 12 mmHg.'],
    },
    {
      id: 'early-tips',
      kicker: 'The stent',
      title: 'An early TIPS',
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
        result: {
          what: 'Alive at one year',
          numbers: [{ value: '86%', label: 'with an early covered TIPS (32)' }, { value: '61%', label: 'with drugs and banding (31)' }],
        },
        limit: '63 patients, all at high risk: it says nothing about the lower-risk bleed.',
        where: 'A cooperative study group; first author in Barcelona, Spain.',
      },
      interact: {
        prompt: 'With drugs and banding, 61% were alive at one year. What share were alive with an early TIPS?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'About 50%', why: 'A fair fear with an urgent shunt, but survival was higher with it: 86% were alive at one year.' },
            { text: 'About 60%', why: 'That was drugs and banding. More were alive with the early TIPS.' },
            { text: 'About 70%', why: 'A smaller gain is a fair guess. There were 4 deaths among 32 patients with an early TIPS, against 12 among 31.' },
            { text: 'Over 80%', right: true, why: 'Bleeding failed to stop or came back in 1 patient with the early TIPS and in 14 without.' },
          ],
        },
      },
      line: 'A covered stent in the first days after his bleed: his gradient is {ppg}.',
      notes: 'Twenty years after the first stent shunt, the question moved from whether a TIPS works to when. Patients were randomized in the first '
        + '24 hours after admission, and the stent was placed in the 72 hours after that. Seven in the drug and banding arm needed a TIPS after '
        + 'treatment failure (the trial called it rescue; Baveno VIII now calls it salvage), and four of them died. The current recommendation is in '
        + 'Baveno VIII. With hepatologists, skip the question. Sources: García-Pagán, N Engl J Med 2010 (abstract read); Baveno VIII 5.31.',
      ask: ['Who did the early TIPS trial enroll?', 'Child C, or Child B with active bleeding at endoscopy, after vasoactive drugs and endoscopic therapy.'],
    },
    // ── Albumin ──
    {
      id: 'gines-1987',
      kicker: 'Albumin',
      title: 'Tense ascites: paracentesis, or diuretics?',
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
        result: {
          what: 'Complications in the first hospital stay',
          numbers: [{ value: '10', label: 'with paracentesis and albumin (58)' }, { value: '36', label: 'on diuretics (59)' }],
        },
        limit: 'Survival and readmission did not differ. Every paracentesis came with albumin, so this trial could not say whether albumin mattered.',
        where: 'Not given in the PubMed record.',
      },
      interact: {
        prompt: 'Which arm had more complications in the first hospital stay?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'Diuretics', right: true, why: 'Ascites also cleared more often with paracentesis: 96.5% against 72.8% on diuretics.' },
            { text: 'Paracentesis', why: 'A fair worry, with liters coming off at once. But encephalopathy, renal impairment and electrolyte disturbances came with the diuretics.' },
            { text: 'No difference', why: 'Survival and readmission did not differ, which is easy to remember. Complications in the first stay did.' },
            { text: 'Too few to tell', why: 'A fair doubt with 117 patients, but the gap in complications was far too wide to be chance.' },
          ],
        },
      },
      line: 'Off diuretics for 4 months, he has {asc} of ascites.',
      notes: 'The trial asked whether paracentesis could replace diuretics for tense ascites. The paracentesis arm should not be read as paracentesis '
        + 'alone: every paracentesis in that arm was given with albumin, which is why the next paper asked whether the albumin was needed. With '
        + 'hepatologists, skip the question. Source: Ginès, Gastroenterology 1987 (abstract read).',
      ask: ['What did the 1987 trial leave open?', 'Whether the albumin given with each paracentesis was needed.'],
    },
    {
      id: 'gines-1988',
      kicker: 'Albumin',
      title: 'Does a large-volume paracentesis need albumin?',
      params: { albumin: 2.74 },
      action: { kind: 'paracentesis', mL: 6000 },
      procedure: 'paracentesis',
      cam: 'fit',
      data: 'tiles',
      tiles: ['asc', 'salb'],
      key: ['asc'],
      tool: {
        kind: 'study', authors: 'Ginès', year: 1988, journal: 'Gastroenterology', pmid: '3360270',
        draw: DRAWS.gines,
        who: '105 patients with cirrhosis and tense ascites, paracentesis with albumin after each one (52) or without (53).',
        counted: 'Renal function, plasma renin and aldosterone, serum sodium, and survival.',
        found: 'Renal impairment or severe hyponatremia in 1 with albumin and 11 without; renin and aldosterone rose only without it.',
        result: {
          what: 'Renal impairment or severe hyponatremia',
          numbers: [{ value: '1 of 52', label: 'with albumin' }, { value: '11 of 53', label: 'without albumin' }],
        },
        limit: 'Survival was similar in the two groups. The benefit was in kidney function and sodium.',
        where: 'Hospital Clínic, Barcelona, Spain.',
      },
      interact: {
        prompt: 'What happened to the patients given no albumin?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'Nothing different', why: 'Without albumin, urea nitrogen, renin and aldosterone rose and serum sodium fell.' },
            { text: 'Fewer complications', why: 'Leaving albumin out brought more of them: 11 of 53 developed renal impairment or severe hyponatremia, against 1 of 52.' },
            { text: 'More renal impairment or low sodium', right: true, why: 'Survival was similar in the two groups.' },
            { text: 'More deaths', why: 'Survival was similar. The kidneys and the sodium differed.' },
          ],
        },
      },
      lineAhead: 'Paracentesis will drain 6 L.',
      line: 'Paracentesis drains 6 L and leaves {asc}.',
      notes: 'This is the same patient after paracentesis. In the investigators\' multivariate analysis, renal impairment or hyponatremia after the first '
        + 'paracentesis, together with other complications in that admission, predicted death, although survival by arm was similar. Today\'s dose is '
        + 'per liter removed; see {talk:albumin}. With hepatologists, skip the question. Source: Ginès, Gastroenterology 1988 (abstract read).',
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
        draw: DRAWS.sort,
        who: '126 patients with cirrhosis and SBP, all on cefotaxime: albumin added (63) or not (63).',
        counted: 'Renal impairment that did not reverse in hospital, and death in hospital and at 3 months.',
        found: 'Renal impairment 10% with albumin and 33% without; death in hospital 10% and 29%.',
        result: {
          what: 'Renal impairment',
          numbers: [{ value: '10%', label: 'with albumin (63)' }, { value: '33%', label: 'on cefotaxime alone (63)' }],
        },
        limit: 'Albumin was given by weight to everyone in its arm, so it does not say who can go without it.',
        where: 'Hospital Clínic, Barcelona, Spain.',
      },
      interact: {
        prompt: 'On cefotaxime alone, what share developed renal impairment?',
        commit: {
          kind: 'choose',
          options: [
            { text: 'Almost none', why: 'SBP often injures the kidney even when the antibiotic works: 33% developed renal impairment on cefotaxime alone.' },
            { text: 'One in ten', why: 'That is the albumin arm, 10%. On cefotaxime alone it was 33%.' },
            { text: 'One in three', right: true, why: 'The infection resolved in nearly all of both arms, so the antibiotic was not the difference.' },
            { text: 'Two in three', why: 'Renal impairment developed in 21 of 63, or 33%.' },
          ],
        },
      },
      line: 'Albumin expands his plasma volume: his MAP is {map}.',
      notes: 'The infection resolved in 94% and 98% of the two arms, so the benefit of albumin was not in clearing the infection. Death at 3 months was '
        + '41% without albumin and 22% with it. The model has no infection; it shows only what the albumin does to his circulation. For the dose see '
        + '{talk:albumin}. With hepatologists, skip the question. Source: Sort, N Engl J Med 1999 (abstract read).',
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
        { id: 'garcia-tsao', kicker: 'Garcia-Tsao 1985', title: 'Above the line', ref: true, note: 'None of the 49 who had bled was under 12' },
        { id: 'groszmann', kicker: 'Groszmann 1990', title: 'On propranolol', vs: 'garcia-tsao', note: 'No bleeds in the 21 who reached 12 or less' },
        { id: 'feu', kicker: 'Feu 1995', title: 'After a bleed, on propranolol', note: 'Rebled: 2 of 25 with a 20% fall, 23 of 44 without' },
        { id: 'rossle', kicker: 'Rössle 1994', title: 'Bare stent', ref: true, note: 'Gradient down 57%; 31 of 93 narrowed or closed' },
        { id: 'bureau', kicker: 'Bureau 2004', title: 'Bare stent, narrowed', vs: 'rossle', note: 'Dysfunction: 44% bare, 13% covered' },
        { id: 'gines-1987', kicker: 'Ginès 1987', title: 'Tense ascites', ref: true, note: 'Complications: 10 of 58 with paracentesis, 36 of 59 on diuretics' },
        { id: 'gines-1988', kicker: 'Ginès 1988', title: 'After paracentesis', vs: 'gines-1987', note: 'Kidney or sodium trouble: 1 with albumin, 11 without' },
      ],
      line: 'The model shows the pressures each paper turned on. The papers counted the bleeds, the narrowed stents, the kidneys and the deaths.',
      notes: 'Each row is one of the papers above. Read in order, they follow one clinical question as it changed. The 1985 study asked whether portal '
        + 'pressure could identify patients at risk of bleeding: none of the 49 who had bled had an HVPG below the threshold it found. The propranolol '
        + 'studies that followed asked whether lowering the HVPG with propranolol prevented a bleed, first or further, and in them no patient who reached that '
        + 'threshold had a bleed. The stent studies added a longer-term question: would the lower gradient persist if the shunt narrowed? With the bare '
        + 'stent it often did not, and the covered stent was tested against that problem. The albumin papers moved the kidney and the sodium, which '
        + 'this table does not show. Close by asking which of these numbers the room uses every week.',
      ask: [
        'Which of these papers set a number you use at the bedside?',
        'Garcia-Tsao and Groszmann (12 mmHg), Feu (a 20% fall after a bleed), Bureau (covered stents), Ginès (albumin with large-volume paracentesis) and Sort (albumin in SBP).',
      ],
    },
  ],
};

export const HISTORY: CopiedDeck = expandFactsIn(HISTORY_DATA);
