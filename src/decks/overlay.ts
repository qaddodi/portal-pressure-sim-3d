// What the 3D app adds to a slide, in ONE place. The 3D files (src/decks/*/…copied.ts) hold a talk's own words and are edited directly
// (since 28 Nov 2026 no copy elsewhere is their master). What the 3D app adds to a slide sits here, keyed by "deck/slide", and is merged
// onto the slide's own fields when the deck loads (`withOverlay`, called by source.ts for every deck, whoever wrote it).
// A slide then carries its 3D additions as ordinary fields (`frame`, `also`, `scores`, `split`, `interact`), and nothing downstream looks a deck
// or a slide up by name: a deck you author yourself writes the same fields and gets the same behaviour.
// Word amendments (a line that disagrees with its own card) are the AMEND functions below, applied in the same pass.
//
// Rules held by tests/deck-overlay.test.ts: every key names a slide that exists; every field is one of OVERLAY_FIELDS; applying the overlay twice changes nothing; a deck that is loaded
// any other way has no overlay fields at all unless its author wrote them.
import type { CopiedDeck, CopiedSlide } from './hp/types.ts';
import { FRAME_FIXES, HOLD, resolvedCam, sameCam, type FrameFix } from './overlay/frames.ts';
import { amendComparisons } from './overlay/comparisons.ts';
import { SCORES, type SlideScores } from './overlay/scores.ts';
import type { SplitSlide } from './split-slides.ts';
import type { Interact } from './interact.ts';
import { expandFactsIn } from '../clinical/expand.ts';
import { amendAscites } from './ag/ascites-amend.ts';
import { amendAlbumin } from './ag/albumin-amend.ts';
import { amendStain } from './lobule-stain.ts';
import { amendSliderDays } from './slider-days.ts';
import { amendNoteLabels } from './note-labels.ts';
import { SHORT_PHONE_PAGES, SHORT_PHONE_NEEDS, SHORT_PHONE_H, SHORT_PHONE_WORDS_FIRST, shortPhonePagesAt, uprightPhoneHeight } from './short-phone.ts';
import { SHORT_PHONE_PANELS, SHORT_PHONE_WINDOWS } from './short-phone.ts';
export { SHORT_PHONE_PAGES, SHORT_PHONE_NEEDS, SHORT_PHONE_H, SHORT_PHONE_WORDS_FIRST, shortPhonePagesAt };
import { amendControls } from './overlay/controls.ts';
import { amendLadder } from './overlay/ladder.ts';
import { amendInstruments, amendStentCurves } from './overlay/instruments.ts';
import { amendLobule } from './overlay/lobule.ts';
import { amendLimits } from './overlay/limits.ts';
import { amendSex } from './overlay/case-sex.ts';
import { expandTalksIn } from './talk-links.ts';
import { setBakedCut } from './hp/copied-of.ts';
import { screenClass, screenCutsAt, eachPagesAt, eachTool, toolPartsAt, isBare, type ToolPart } from './screen-cuts.ts';
import { pairOf, pairLine } from './overlay/pair-words.ts';

/** The 3D fields a slide may carry beyond the deck's own. */
export interface SlideOverlay {
  /** a second level tab beside the slide's `site` (a level id) */
  also?: string;
  /** the camera policy of a slide framed on its subject (overlay/frames.ts) */
  frame?: FrameFix;
  /** the liver-function card under the criteria */
  scores?: SlideScores;
  /** the split orbit: the healthy liver on the left, this slide's patient on the right */
  split?: SplitSlide;
  /** a question the room answers before the model reveals (decks/interact.ts) */
  interact?: Interact;
}
export const OVERLAY_FIELDS = ['also', 'frame', 'scores', 'split', 'interact'] as const satisfies readonly (keyof SlideOverlay)[];

/** Slides about two levels at once: the second level's tab beside the first (the deck names one level per slide). Prehepatic 13: carvedilol is the cirrhosis beta-blocker (Baveno VIII), so the
 *  sinusoidal pressure problem carries a prehepatic clot (owner, 25 Nov). */
const ALSO: Readonly<Record<string, string>> = { 'prehepatic/carv': 'pre' };

// The split orbit's slides (Mohammad took it off HVPG slides 7 and 11 on 24 Nov). Add a line `'deck/slide': { label, against }`, with `with: '<earlier slide id>'` for "then and now".
// Then and now (Mohammad, 3 Dec, "Meso-Rex and Cause treated"): the left figure is the talk's first slide's patient. The words are the slides' own (tests/split-then.test.ts reads them in the
// slides' titles): Meso-Rex 1 "Chronic PVT explains the child's variceal bleed", 8 "Months later spleen size decreases ..."; Cause treated 1 "... before treatment", 3 "Two years after cure, ...".
const SPLIT: Readonly<Record<string, SplitSlide>> = {
  'meso-rex/months': { against: 'Chronic PVT', againstNote: 'Before the bypass', label: 'Months later', labelNote: 'After the Rex bypass', with: 'child' },
  'cause-treated/year2': { against: 'Start carvedilol', againstNote: 'Before the virus is cured', label: 'Two years after cure', labelNote: 'After the cause was cured', with: 'before' },
  // (owner, 8 Dec, "do it" on the ascites recs: a high portal pressure on both sides, ascites on one; the left figure is the lobule slide's schistosomiasis patient)
  'ascites/where-fig': { against: 'Schistosomiasis', againstNote: 'Block before the sinusoids', label: 'Develops ascites', labelNote: 'Cirrhosis, a sinusoidal block', with: 'where' },
};

/** Questions inside the talk, by slide (decks/interact.ts). His 11 Dec 2026 picks (ask first, a decision a year in Ten years); the words come from the slides' own notes and statements. */
const INTERACT_DATA: Readonly<Record<string, Interact>> = {
  'variceal-bleed/path': {
    prompt: 'Band ligation controlled the bleed. He is 54, Child–Pugh C 10, and otherwise fit for a TIPS. Does he qualify for a preemptive TIPS?',
    commit: { kind: 'choose', options: [
      { text: 'Yes, within {fact:tips.window.max}', right: true, why: 'Child–Pugh C 10 to 13 meets a preemptive TIPS criterion, ideally {fact:tips.within-24-hours} (Baveno VIII 5.31).' },
      { text: 'No: the bleed is controlled, so carvedilol and banding', why: 'Control of the bleed does not decide it. If he meets the criteria, a preemptive TIPS is indicated (5.31).' },
      { text: 'Only if his HVPG is {fact:tips.preemptive.hvpg}', why: 'The HVPG is one of three routes in. Child–Pugh C 10 to 13 alone qualifies (5.31).' },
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
    prompt: "Without albumin after each paracentesis, what happened?",
    commit: {
      kind: "choose",
      options: [
        {
          text: "Nothing different",
          why: "11 of 53 without albumin developed renal impairment or severe hyponatremia, against 1 of 52 with it."
        },
        {
          text: "More renal impairment or low sodium",
          right: true,
          why: "11 of 53 without albumin, against 1 of 52 with it."
        },
        {
          text: "More deaths",
          why: "Survival was the same in both groups. Renal impairment or severe hyponatremia: 11 of 53 without albumin, 1 of 52 with it."
        },
        {
          text: "A longer hospital stay",
          why: "The stay was about 11 days in both groups. Renal impairment or severe hyponatremia: 11 of 53 without albumin, 1 of 52 with it."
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
    prompt: 'In 69 patients on propranolol after a bleed, the HVPG had fallen 20% or more at 3 months in 25. What share of those 25 rebled over a mean of 28 months?',
    commit: { kind: 'choose', options: [
      { text: 'Almost none: about 1 in 12', right: true, why: '2 of the 25 rebled, against 23 of the 44 whose HVPG fell less (Feu 1995).' },
      { text: 'About 1 in 4', why: 'Fewer than that: 2 of the 25 rebled, against 23 of the 44 whose HVPG fell less (Feu 1995).' },
      { text: 'About 1 in 2', why: 'That is closer to the patients whose HVPG fell less: 23 of 44 rebled (Feu 1995).' },
      { text: 'Most of them', why: 'The reverse: 2 of the 25 rebled, and 23 of the 44 whose HVPG fell less (Feu 1995).' },
    ] },
  },
  'variceal-bleed/blood-paper': {
    prompt: 'In 921 patients with severe upper gastrointestinal bleeding, transfusing below {fact:hemoglobin.below-7-gdl} was compared with below {fact:hemoglobin.below-9-gdl}. What share of the restrictive group was alive at 6 weeks?',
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
      { text: 'Stop carvedilol and add diuretics',
        why: 'Carvedilol stays unless the systolic pressure stays {fact:carvedilol.hold.sbp}, the MAP {fact:carvedilol.hold.map}, or HRS-AKI develops (Baveno VIII 4.4, 4.6).' },
      { text: 'Diuretics and less sodium; continue carvedilol', right: true, why: 'Ascites with varices is a reason to keep carvedilol, not to stop it (Baveno VIII 4.4).' },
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
      { text: 'Reduce the stent', why: 'Reduction comes last: a narrower stent raises the portal pressure again and brings back the risk of bleeding.' },
      { text: 'Look for a precipitant and start lactulose', right: true,
        why: 'Infection, GI bleeding, constipation, sedatives, hyponatremia and hypokalemia are treated while lactulose is given.' },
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
    prompt: 'Which HVPG did the paper report that none of the 49 who bled fell below?',
    commit: {
      kind: 'choose',
      options: [
        { text: '8 mmHg', why: 'In this cohort, none of the 49 who bled had an HVPG less than 12 mmHg, so 8 is not the threshold the paper reports.' },
        { text: '10 mmHg', why: 'In this cohort, none of the 49 who bled had an HVPG less than 12 mmHg. Ten is the CSPH threshold, not the one this paper reports.' },
        { text: '12 mmHg', right: true, why: 'In this cohort, none of the 49 who bled had an HVPG less than 12 mmHg. The abstract gives that threshold, not the lowest value.' },
        { text: '16 mmHg', why: 'Sixteen is the mean of the 44 who had not bled. None of those who bled was under 12.' },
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
          text: 'A shunt from the IVC through the caudate lobe (DIPS)',
          right: true,
          why: 'Baveno VIII names a TIPS as the third step (8.34); with no usable hepatic vein the stent runs from the IVC, and the portal pressure falls.',
        },
        {
          text: 'A stent in a hepatic vein',
          why: 'That is the second step, for a short stenosis. All three veins are occluded, so there is nothing to open.',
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
          text: 'The thrombus persists; only extension is prevented',
          why: 'Early anticoagulation is what recanalizes the vein (Baveno VIII 9.6). Press No anticoagulation to see the clot that does persist.',
        },
        {
          text: 'The vein reopens and the PPG falls; the HVPG was normal and stays so',
          right: true,
          why: 'In the model it shows the favorable case: real veins reopen less often. The HVPG never moved, because the clot sits upstream of the sinusoids.',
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
          text: 'It rises just as far',
          why: 'It does not. Carvedilol blocks the beta-receptors that speed the heart, so the rise is smaller.',
        },
        {
          text: 'It rises less, so the blood pressure falls further',
          right: true,
          why: 'A faster heart is how he would keep his pressure up, and carvedilol limits it. A real infection can take the pressure lower still, which the model does not show.',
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
          text: 'Yes, a daily antibiotic',
          why: 'Baveno VIII 4.12 advises against a long-term antibiotic to prevent further decompensation.',
        },
        {
          text: 'No',
          right: true,
          why: 'Baveno VIII 4.12 advises against it, SBP included. Older guidance still allows primary SBP prophylaxis in selected patients; the next card shows it.',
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
    prompt: 'Dogs were given biliary cirrhosis and, at the same operation, a side-to-side portacaval shunt that let the liver drain. ' +
      'On 35 mEq of sodium a day, how many retained sodium and formed ascites while the shunt stayed open?',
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
    prompt: 'In patients with a TIPS, the shunt was occluded at a routine portogram while the blood flow to one kidney was measured. What happened to it?',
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
    prompt: 'Eighty patients were given a TIPS with a covered or a bare stent and followed for a median of 300 days. What share of the bare stents failed?',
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
};
/** The words, with the clinical facts filled in. */
const INTERACT: Readonly<Record<string, Interact>> = expandFactsIn(INTERACT_DATA);

const put = <K extends keyof SlideOverlay>(out: Record<string, SlideOverlay>, field: K, table: Readonly<Record<string, SlideOverlay[K]>>): void => {
  for (const [key, v] of Object.entries(table)) (out[key] ??= {})[field] = v;
};
/** Every 3D addition, by "deck/slide". */
export const OVERLAY: Readonly<Record<string, SlideOverlay>> = (() => {
  const out: Record<string, SlideOverlay> = {};
  put(out, 'also', ALSO); put(out, 'frame', FRAME_FIXES); put(out, 'scores', SCORES); put(out, 'split', SPLIT); put(out, 'interact', INTERACT);
  return out;
})();

/** Word amendments by deck: these make a slide agree with itself, anchored on its words (a test fails when an edit to the words moves an anchor). */
const AMEND: Readonly<Record<string, (c: CopiedDeck) => CopiedDeck>> = {
  ascites: amendAscites, albumin: amendAlbumin, stiffness: amendStain, masld: amendStain, sites: amendStain,
  'budd-chiari': (c) => amendNoteLabels(amendSliderDays(c)), 'tips-complete': amendNoteLabels,
};

/** The deck with the 3D additions merged onto its slides (a copy; the loaded module is never changed). A key that names a slide the deck does not have is an error, so a re-copy that drops
 *  or renames a slide cannot leave an addition pointing at nothing. */
export function withOverlay(cIn: CopiedDeck, cut = true): CopiedDeck {
  // (another talk named in the words, {talk:id}, is that talk's title from the menu: decks/talk-links.ts)
  const c0 = expandTalksIn(cIn);
  const c1 = AMEND[c0.id] ? AMEND[c0.id]!(c0) : c0;
  // (the controls' changes, for every deck: decks/overlay/controls.ts)
  // (and the pressure ladder in place of side-by-side station tiles: decks/overlay/ladder.ts; then a tiles-only card's instrument, by slide: decks/overlay/instruments.ts;
  // then the lobule strip on the slides that cross the lobule: lobule.ts; each case's sex on the slide that opens it: case-sex.ts; a comparison's colors and stations: comparisons.ts)
  const c = amendComparisons(amendSex(amendLimits(amendLobule(amendStentCurves(amendInstruments(amendLadder(amendControls(c1))))))));
  const mine = Object.entries(OVERLAY).filter(([k]) => k.startsWith(`${c.id}/`));
  if (!mine.length) return cut ? cutFor(c) : c;
  const ids = new Set(c.slides.map((s) => s.id));
  for (const [k] of mine) if (!ids.has(k.slice(c.id.length + 1))) throw new Error(`the 3D overlay has an entry for "${k}", and deck "${c.id}" has no such slide`);
  const by = new Map(mine.map(([k, v]) => [k.slice(c.id.length + 1), v] as const));
  // (and last, a slide whose words do not fit its card becomes more slides: overlay.ts)
  const laid = { ...c, slides: holdFrames(c.id, c.slides.map((s): CopiedSlide => (by.has(s.id) ? { ...s, ...by.get(s.id) } : s))) };
  return cut ? cutFor(laid) : laid;
}

/** The deck cut for this screen, and kept beside it at the cuts the build baked (every screen's, SPLIT_PAGES), whose file this screen reads (hp/copied-of.ts bakedCutOf). */
function cutFor(c: CopiedDeck): CopiedDeck {
  const table = splitPages(), shown = amendSplitPages(c, table);
  // (the cut the build baked is the table's own, with none of this screen's model cuts laid on: the build runs where no screen class is, so a card cut for this class would give this deck
  //  another signature than its file's, trustBaked would drop the file and the whole talk's charts would be worked out live, 17 Dec: Landmark trials on the notes' sheet)
  setBakedCut(table === SPLIT_PAGES ? shown : amendSplitPages(c, SPLIT_PAGES, new Set(), new Set(), new Map(), new Set(), new Set()));
  return shown;
}

/** A slide whose frame is HOLD takes the camera the slide before it shows, in order, so a run of held slides keeps one picture (camera audit item 17). It holds the camera as the slide before
 *  RESOLVES it (overlay/frames.ts resolvedCam: its own frame with its floor and its depth turn, or a summary table's whole figure) and that slide's view, so a HOLD after a turned slide stays turned
 *  and one after a lobule slide stays in the lobule (C-20, 3 Dec review: it copied the cam and the floor only). */
function holdFrames(deck: string, slides: CopiedSlide[]): CopiedSlide[] {
  const out: CopiedSlide[] = [];
  for (const s of slides) {
    const f = s.frame;
    if (f?.cam === HOLD && sameCam(s.cam, f.was)) {
      const p = out[out.length - 1];
      if (!p) throw new Error(`the 3D overlay holds "${deck}/${s.id}" on the slide before it, and it is the first slide`);
      const r = resolvedCam(p);
      out.push({ ...s, ...((p.view ?? null) !== (s.view ?? null) ? { view: p.view ?? null } : {}), frame: { was: f.was, cam: r.cam, floor: r.floor, ...(r.turn ? { turn: r.turn } : {}) } });
    } else out.push(s);
  }
  return out;
}

// ---- a slide cut into several (was overlay.ts; kept in this file so the boot entry gains no file, tests/boot-entry.test.ts) -----------------------------------------
// A slide whose words do not fit its card is cut into more slides, never into pages (Mohammad, 28 Nov: no "1 of 2", no card that changes size on a turn; "make it a whole new slide with a new
// card"). The copied deck stays as it is; this is laid on when the deck loads (decks/overlay.ts withOverlay, last), by "deck/slide": the slide becomes `n` slides in a row, the first keeping
// its id and the others `<id>-2`, `<id>-3`. They stand on the same figure and keep the same instrument card (the card layer keeps a data card whose instrument is the same, ui/cards/keep.ts).
//
// The words are shared out by whole sentences, evenly, earlier slides taking the extra one: exactly what the page turn showed (ui/cards/pages.ts), so no word is added, dropped or reworded.
// What a page showed where, the slide shows where:
//   first slide   the patient (preset, params, action, days, relax, ramp, sameAs), the time-lapse, a procedure and its words ahead of the result, the equation, the case and the question
//   last slide    the foot of the card: caveat, cite, the buttons (compare, what-if) with each button's words for this slide, the level rail, the causes, the two guidelines side by side
//   every slide   the figure, the cards' instruments and tiles, the title, the notes
// A summary table (a `visual` slide) keeps its words on every slide and shares out its ROWS: `table.window` is the rows a slide shows
// (the columns, heads and every row's numbers stay the whole table's).

/** How many slides a slide becomes, by "deck/slide" (the number of pages it paged into on the screens the walk measured, 28 Nov: iPhone 390x844, iPad 1180x820, Mac 1440x900).
 *  tips-candidacy/heart (3 Dec): its case and words filled an iPhone's card and left the route's veins 7.2 px (framing rule S6, tests/camera-framing-rules.test.ts), as treatment/prop did. */
export const SPLIT_PAGES: Readonly<Record<string, number>> = {
  'albumin/path': 2, 'ascites/path-asc': 2, 'carvedilol/ascites': 2, 'day/breath': 2, 'gastric-varices/brto': 2, 'gastric-varices/summary': 4,
  'kidney/pressure': 2, 'kidney/carv': 2, 'landmark-trials/predesci-arms': 2, 'landmark-trials/transfusion-arms': 2, 'landmark-trials/summary': 2,
  'masld/bmi': 2, 'prehepatic/carv': 2, 'stiffness/ssm': 2, 'ten-years/he-answer': 2, 'tips-candidacy/heart': 2,
  'ten-years/path-ladder-end': 2, 'tips-complete/waist': 2, 'treatment/prop': 2, 'treatment/carv': 2, 'treatment/terli': 2,
  'two-inflows/path-pvtgrid': 2, 'variceal-bleed/path': 2, 'variceal-bleed/path2': 2,
  // (summary tables still past their card at Mac size after the units moved under the heads, the no-GPU walk of 5 Dec; Gastric varices went from three slides to four
  // when every part came to show the rows its arrows read against, so no part shows more rows than the three it was measured at: tests/table-parts.test.ts)
  'prehepatic/summary': 2, 'carvedilol/summary': 2, 'cause-treated/summary': 2, 'variceal-bleed/summary': 2, 'same-gradient/summary': 2,
};

/** What a table slide carries that the words-alone slide of a "words, then table" cut leaves out. */
const TABLE_KEYS = ['visual', 'cols', 'asc', 'rowHead', 'of', 'vs', 'window'] as const;

/** The titles of those later parts (the table's own title, then the rows the part holds). */
export const SHORT_PHONE_TITLES: Readonly<Record<string, string>> = {
  'albumin/summary-2': 'What albumin changes: terlipressin and three infusions',
  'treatment/summary-2': 'Effect of each treatment on the gradient: octreotide, terlipressin and TIPS',
  'where-resistance/ladders-2': 'Six levels of resistance: the other three cases',
  'tips-candidacy/summary-2': 'The indication, liver, heart and brain decide: ascites and the heart',
  'same-gradient/summary-2': 'One HVPG: high inflow',
  'same-gradient/summary-3': 'One HVPG: a splenorenal shunt',
  'ncph/path-psvdscore-2': 'When is PSVD only possible, not definite?',
  'pregnancy/scope-2': 'What does the varix look like on propranolol?',
  'varices/primary-2': 'When is band ligation used instead of a beta-blocker?',
  'ascites/walls-2': 'Why is congestive ascites protein-rich?',
  'ascites/walls-3': 'Why does cirrhosis keep the ascites protein-poor?',
  'treatment/lad-2': 'Where does the pressure fall with terlipressin, octreotide and a TIPS?',
  'cause-treated/allpatients': 'Who still has CSPH?',
  'cause-treated/allpatients-2': 'Who sits on the CSPH line?',
  // (Gastric varices' summary on a short phone: the words first under the table's own title, then the four table parts under the tall screen's titles)
  'gastric-varices/summary': 'Gastric varices: each treatment against its own starting point',
  'gastric-varices/summary-2': 'Gastric varices: before treatment, and a TIPS',
  'gastric-varices/summary-3': 'Gastric varices: when a TIPS is not an option',
  'gastric-varices/summary-4': 'Splenic vein thrombosis: coils with cyanoacrylate',
  'gastric-varices/summary-5': 'Splenic vein thrombosis: treating the cause',
};
/** The data card of each part of a slide cut for a short phone, where the card cannot stand whole on both: Varices 8's two trials read across become one trial a slide (the same card the single
 *  trial slides use). By "deck/slide", the tool of part 1, part 2 ...; a slide with no entry keeps the card on every part. */
export const SHORT_PHONE_TOOLS: Readonly<Record<string, readonly { kind: string; id: string }[]>> = {
  'varices/primary': [{ kind: 'trial', id: 'tripathi' }, { kind: 'trial', id: 'shah' }],
};
/** The table of cuts for this screen: the table above, on an upright phone the extra ones its height asks for, and the ones the model decided for this class of screen (screen-cuts.ts),
 *  each slide cut into the most slides any of them asks. */
export const splitPages = (): Readonly<Record<string, number>> => {
  const extra = shortPhonePagesAt(uprightPhoneHeight()), model = screenCutsAt(screenClass());
  if (!Object.keys(extra).length && !Object.keys(model).length) return SPLIT_PAGES;
  const out: Record<string, number> = { ...SPLIT_PAGES, ...extra };
  for (const [k, c] of Object.entries(model)) out[k] = Math.max(out[k] ?? 1, c.n);
  return out;
};
/** The slides whose compare buttons stand on the last of their slides only on this screen (every part's buttons would leave it too tall beside its card: screen-cuts.ts `buttonsLast`). */
export const buttonsLastPages = (table: Readonly<Record<string, number>> = splitPages()): ReadonlySet<string> =>
  new Set(Object.entries(screenCutsAt(screenClass())).filter(([k, c]) => c.buttonsLast && table[k] === c.n).map(([k]) => k));
/** The slides whose data card stands on the first of their slides only on this screen (a card that plays with the first words stays on the part that plays it: screen-cuts.ts `cardFirst`). */
export const cardFirstPages = (table: Readonly<Record<string, number>> = splitPages()): ReadonlySet<string> =>
  new Set(Object.entries(screenCutsAt(screenClass())).filter(([k, c]) => c.cardFirst && table[k] === c.n).map(([k]) => k));
/** The slides whose data card stands on the last of their slides only on this screen (the words first: screen-cuts.ts `cardLast`), where the model's cut is the one laid on. */
export const cardLastPages = (table: Readonly<Record<string, number>> = splitPages()): ReadonlySet<string> =>
  new Set(Object.entries(screenCutsAt(screenClass())).filter(([k, c]) => c.cardLast && table[k] === c.n).map(([k]) => k));

/** The cards of each part where this screen's cut names them (screen-cuts.ts `tools`), where the model's cut is the one laid on. */
export const toolPartsOf = (table: Readonly<Record<string, number>> = splitPages()): ReadonlyMap<string, readonly ToolPart[]> =>
  new Map([...toolPartsAt(screenClass())].filter(([k, t]) => table[k] === t.length));

/** The slides whose card is cut into its own items on this screen (screen-cuts.ts `each`), where the model's cut is the one laid on. */
export const eachPages = (table: Readonly<Record<string, number>> = splitPages()): ReadonlySet<string> =>
  new Set([...eachPagesAt(screenClass())].filter((k) => table[k] === screenCutsAt(screenClass())[k]?.n));

/** The title of a part where it differs from the slide it was cut from, by "deck/part id" (owner, 3 Dec 2026, C6: a part that says something else says it under its own title).
 *  Every later part has one (tests/split-titles.test.ts): a part's words are the next sentences of the slide, so the slide's title fits at most one of them. A first part has one where the slide's
 *  title names what only the later part says (albumin: the TIPS comes first, the albumin without a TIPS second).
 *  Kidney's terlipressin slide is not split any more: its second sentence is the first slide's caveat. */
export const SPLIT_TITLES: Readonly<Record<string, string>> = {
  'albumin/path': 'For refractory ascites, the algorithm recommends a TIPS',
  'albumin/path-2': 'When a TIPS is not possible',
  'ascites/path-asc-2': 'What if a TIPS is not possible?',
  'carvedilol/ascites-2': 'When to reduce or stop carvedilol',
  'day/breath-2': 'Breathing moves the portal pressure, not the HVPG',
  'gastric-varices/brto-2': 'What do we watch for after BRTO?',
  'gastric-varices/summary': 'Gastric varices: before treatment, and a TIPS',
  'gastric-varices/summary-2': 'Gastric varices: when a TIPS is not an option',
  'gastric-varices/summary-3': 'Splenic vein thrombosis: coils with cyanoacrylate',
  'gastric-varices/summary-4': 'Splenic vein thrombosis: treating the cause',
  'kidney/pressure-2': 'His IAP lowers his APP below his MAP',
  'kidney/carv-2': 'When to reduce or stop carvedilol',
  'landmark-trials/predesci-arms': 'What does propranolol do to his HVPG?',
  'landmark-trials/transfusion-arms': 'What do two more units do to his portal pressure?',
  'landmark-trials/summary': 'What propranolol and transfusion moved, and what trials counted',
  'landmark-trials/summary-2': 'What a covered TIPS moved, and what each trial counted',
  'masld/bmi': 'Where do her liver stiffness and platelets stand?',
  'prehepatic/carv-2': 'Choose the anticoagulant by liver function',
  'prehepatic/summary': 'PVT raises the PPG and not the HVPG: occlusion and cavernoma',
  'prehepatic/summary-2': 'PVT raises the PPG and not the HVPG: in cirrhosis',
  'carvedilol/summary': 'One drug, from CSPH to a bleed',
  'carvedilol/summary-2': 'One drug, from the bleed to recompensation',
  'cause-treated/summary-2': 'Treating the cause: weight loss and abstinence',
  'variceal-bleed/summary': 'Vital signs and portal pressure: rupture to the second unit',
  'variceal-bleed/summary-2': 'Vital signs and portal pressure: banding, TIPS and the rebleed',
  'same-gradient/summary': 'One HVPG: sinusoidal and MASLD cirrhosis',
  'same-gradient/summary-2': 'One HVPG: high inflow and a splenorenal shunt',
  'stiffness/ssm-2': 'Spleen stiffness can rule CSPH in or spare an endoscopy',
  'ten-years/he-answer': 'Year 9: what comes first for the encephalopathy?',
  'ten-years/he-answer-2': 'When is the stent reduced?',
  'ten-years/path-ladder-end': 'Where did he begin?',
  'tips-candidacy/heart-2': 'Congestion, not only the sinusoids, drives his ascites',
  'tips-complete/waist-2': 'A short waist restricts flow at one point',
  'treatment/prop-2': 'How a response is judged',
  'treatment/carv-2': 'How carvedilol is judged',
  'treatment/terli': 'Terlipressin in HRS-AKI',
  'treatment/terli-2': 'Terlipressin in a variceal bleed',
  'two-inflows/path-pvtgrid': 'Does the arterial buffer treat the clot?',
  'two-inflows/path-pvtgrid-2': 'His permanent risk factor calls for long-term anticoagulation',
  'variceal-bleed/path-2': 'Child–Pugh C 10 and the preemptive TIPS criteria',
  'variceal-bleed/path2-2': 'Where next when banding does not control the bleeding?',
};

/** What a later part shows on the figure that the part before it does not, by "deck/part id"
 *  (capture 94f3447 S18, his pick "show the stent": Variceal bleed's two algorithm parts stood on
 *  one figure and read as a repeat; the second says "a covered esophageal stent as a bridge", so
 *  the figure marks the varices it would cover, as the bridge slide marks the tamponade tube).
 *  Only fields the figure reads (FIELD_HOME 'figure'); a part's figure differs from the one
 *  before it wherever this table says so (tests/split-figures.test.ts). */
export const SPLIT_OWN: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  'variceal-bleed/path2-2': { mark: { edges: ['C1a', 'C1b'], label: 'Covered esophageal stent (preferred bridge)', kind: 'treat' } },
};

/** How many slides a talk has more than the deck: every slide that became several adds the rest (the menu's count). */
export const splitExtra = (deckId: string, table: Readonly<Record<string, number>> = splitPages()): number =>
  Object.entries(table).reduce((a, [k, n]) => a + (k.startsWith(`${deckId}/`) ? n - 1 : 0), 0);

/** The slide a later part stands on: `brto-2` is a part of `brto` (null for a slide that is not a later part). */
export const partBaseOf = (deckId: string, id: string): string | null => {
  const base = id.replace(/-\d+$/, '');
  return base !== id && splitPages()[`${deckId}/${base}`] != null ? base : null;
};

/** The id of slide `i` (0-based) of a slide that became several. */
export const partId = (id: string, i: number): string => (i === 0 ? id : `${id}-${i + 1}`);

export const FIRST = [
  'eq', 'eqLegend', 'vignette', 'caseQ', 'question', 'interact', 'preset', 'presetDays', 'params', 'action',
  'days', 'relax', 'sameAs', 'ramp', 'lapse', 'procedure', 'lineAhead',
] as const;
// (the question for the room is asked once, on the last part, after all the slide's words: a part never asks what its own words have not reached; 3 Dec review X1, D16.7)
// (the compare buttons stand on every part, each part with its share of each button's words: his pick of 17 Dec, "Cut each button's words too"; partWords)
const LAST = ['caveat', 'cite', 'controls', 'whatIf', 'sides', 'rail', 'causes', 'causesHead', 'ask', 'ruler'] as const;

type Loose = Record<string, any>;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const share = (text: string, n: number, i: number): string => pageOf(sentences(text), n, i).join(' ');

/** Do a cut slide's compare buttons stand on every part? Only a row where every button that changes the model has words of its own (or names a slide whose words it takes): a button that
 *  speaks the slide's own words would stand beside a share that names another treatment (tests/compare-words-name-own.test.ts). Any other row stands on the last part, as before. */
export function buttonsOnEveryPart(s: { compare?: unknown }, apart = false): boolean {
  const opts = Array.isArray(s.compare) ? (s.compare as Loose[]) : [];
  const says = (o: Loose) => typeof o?.line === 'string' || (apart && typeof o?.slide === 'string');
  return opts.some(says) && opts.every((o) => o?.own || o?.lens || o?.gate || o?.tool || typeof o?.line === 'string' || typeof o?.slide === 'string');
}

/** Part `i` of `n` of a button's words: its sentences shared out as the slide's are, each part with at least one (a button with fewer sentences than the slide has parts says its
 *  nearest one again rather than leave a part with none of its words). */
function partShare(text: string, n: number, i: number): string {
  const all = sentences(text);
  if (all.length >= n) return pageOf(all, n, i).join(' ');
  return all[Math.min(all.length - 1, Math.floor((i * all.length) / n))] ?? text;
}
/** One compare button's words on part `i` of `n`: its own words, or the words of the slide it names, by that part's share (the slide's own button keeps the slide's words, already shared). */
function partWords(o: Loose, ref: (id: string) => CopiedSlide | undefined, n: number, i: number): Loose {
  if (o.own) return o;
  const from = typeof o.line === 'string' ? o.line : typeof o.slide === 'string' ? ref(o.slide)?.line : undefined;
  return typeof from === 'string' ? { ...o, line: partShare(from, n, i) } : o;
}

/** The deck with its slides cut where SPLIT_PAGES says (a copy; the loaded module is never changed). A key that names a slide the deck does not have is an error. */
export function amendSplitPages(
  c: CopiedDeck, table: Readonly<Record<string, number>> = splitPages(), cardLast: ReadonlySet<string> = cardLastPages(table), each: ReadonlySet<string> = eachPages(table),
  toolParts: ReadonlyMap<string, readonly ToolPart[]> = toolPartsOf(table), cardFirst: ReadonlySet<string> = cardFirstPages(table),
  buttonsLast: ReadonlySet<string> = buttonsLastPages(table),
): CopiedDeck {
  const mine = Object.entries(table).filter(([k]) => k.startsWith(`${c.id}/`));
  if (!mine.length) return c;
  const ids = new Set(c.slides.map((s) => s.id));
  for (const [k] of mine) if (!ids.has(k.slice(c.id.length + 1))) throw new Error(`the split table has an entry for "${k}", and deck "${c.id}" has no such slide`);
  const by = new Map(mine.map(([k, n]) => [k.slice(c.id.length + 1), n] as const));
  // (laying it on twice changes nothing: a slide whose second part is already there is left as it is)
  for (const [id] of [...by]) if (ids.has(partId(id, 1))) by.delete(id);
  const ref = (id: string) => c.slides.find((s) => s.id === id);
  const slides: CopiedSlide[] = [];
  for (const s of c.slides) {
    const n = by.get(s.id);
    if (!n || n < 2) { slides.push(s); continue; }
    const rows = s.visual === 'table' && Array.isArray((s as Loose).of) ? ((s as Loose).of as unknown[]).length : 0;
    const wordsFirst = !!rows && ((SHORT_PHONE_WORDS_FIRST.has(`${c.id}/${s.id}`) && SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n) || cardLast.has(`${c.id}/${s.id}`));
    for (let i = 0; i < n; i++) {
      const p = clone(s) as Loose;
      p.id = partId(s.id, i);
      // (a short phone's cut of the slide has its own titles; a slide cut the same way on every screen has the tall table's)
      const own = (SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n ? SHORT_PHONE_TITLES[`${c.id}/${p.id}`] : undefined) ?? SPLIT_TITLES[`${c.id}/${p.id}`];
      if (own) p.title = own;
      Object.assign(p, SPLIT_OWN[`${c.id}/${p.id}`] ?? {});
      // (a slide cut for a short phone whose card is one thing per part: each part its own, as the table above says)
      const ownTool = SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n ? SHORT_PHONE_TOOLS[`${c.id}/${s.id}`]?.[i] : undefined;
      // (and which drawing of the chart it shows: a cut walls slide, one panel a part)
      const panel = SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n ? SHORT_PHONE_PANELS[`${c.id}/${s.id}`]?.[i] : undefined;
      if (panel) p.panel = panel;
      const win = SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n && s.visual !== 'table' ? SHORT_PHONE_WINDOWS[`${c.id}/${s.id}`]?.[i] : undefined;
      if (win) p.window = [...win];
      // (or the model's cut for this screen: the card's own items one a part, two trials read across become one trial a slide: screen-cuts.ts `each`)
      const parts = toolParts.get(`${c.id}/${s.id}`), partTool = parts?.length === n ? parts[i] : undefined;
      const eachOwn = !ownTool && !partTool && each.has(`${c.id}/${s.id}`) ? eachTool((s as Loose).tool, i) : null;
      // (a part's own card from the cut: the slide's tool with that trial, and the rows it draws)
      if (partTool && partTool.kind !== 'card') p.tool = { ...((s as Loose).tool as object), ...partTool, ...('only' in partTool && partTool.only ? {} : { only: undefined }) };
      if (p.tool && partTool && 'bare' in partTool) delete p.tool.bare;
      else if (ownTool ?? eachOwn) p.tool = { ...(ownTool ?? eachOwn)! };
      if (p.tool && 'ids' in p.tool && partTool && partTool.kind === 'trial') delete p.tool.ids;
      // (a card that stands whole on a part of its own: the caveat and the source stay under the words, the card's part has its title and buttons, the words of each button on the parts before it)
      const apart = parts?.length === n && cardLast.has(`${c.id}/${s.id}`) && isBare(parts[n - 1]!);
      const sayAt = parts ? Math.max(0, parts.findLastIndex((x) => !isBare(x))) : n - 1;
      const pair = pairOf(`${c.id}/${s.id}`, parts, n);
      const everyPart = !buttonsLast.has(`${c.id}/${s.id}`) && buttonsOnEveryPart(s as Loose, apart);
      for (const k of FIRST) if (i > 0) delete p[k];
      // (the words first, the data card with the last of them: an earlier part shows no data card, and holds none over from the slide before it, ui/cards/keep.ts; it keeps the card's
      //  fields, so its patient's step is the slide's own, hp/numbers.ts stepOf)
      if (i < n - 1 && cardLast.has(`${c.id}/${s.id}`) && !(partTool && partTool.kind !== 'card')) p.cardLater = true;
      // (a card that plays with the first words stands on the first part only: the later parts, words alone, show none)
      if (i > 0 && cardFirst.has(`${c.id}/${s.id}`)) p.cardLater = true;
      // (the procedure's graph is drawn from the procedure it follows: a later part names it in `follows`, where it is read to draw, and not in `procedure`, where it would play again)
      if (i > 0 && typeof (s as Loose).procedure === 'string') p.follows = (s as Loose).procedure;
      for (const k of LAST) if (i !== ((apart || pair) && (k === 'caveat' || k === 'cite') ? sayAt : n - 1) && (i < n - 1 || apart || (pair && sayAt < n - 1))) delete p[k];
      if (i < n - 1 && !everyPart) { delete p.compare; delete p.compareNoun; }
      if (rows) {
        // (a summary table: the words stand on every slide, the rows are shared out, each part with the rows its own read against: partRowsOf)
        if (wordsFirst) {
          // ("words, then table", a short phone: the first slide is the words alone; the table is cut as on a tall screen over the slides after it, each its table and its own title)
          if (i === 0) for (const k of TABLE_KEYS) delete p[k];
          else { delete p.line; p.window = tableCuts(rowRefs((s as Loose).of as RowLike[], (s as Loose).vs), n - 1)[i - 1] ?? [rows, rows]; }
        } else p.window = tableCuts(rowRefs((s as Loose).of as RowLike[], (s as Loose).vs), n)[i] ?? [rows, rows];
      } else {
        // (a part that only carries the rest of its card, cut at a row, has no sentence of its own: the words are shared over the parts before it)
        const lead = parts?.length === n ? [...Array(n).keys()].filter((j) => !isBare(parts[j]!)) : null;
        const whole = !!win && typeof s.line === 'string' && sentences(s.line).length < n;   // (a chart cut by rows with too few sentences keeps its words on every part)
        if (typeof s.line === 'string') p.line = whole ? s.line : pair ? pairLine(pair, parts!, i, sentences(s.line)) : share(s.line, lead?.length ?? n, lead?.indexOf(i) ?? i);
        if (typeof s.line === 'string' && lead && !pair && !lead.includes(i)) p.line = '';
        // (the words ahead of a procedure's result stand on the slide that plays it, shared out the same way: ui/deck/step-words.ts)
        if (typeof s.lineAhead === 'string' && i === 0) p.lineAhead = share(s.lineAhead, n, 0);
        // (every part's buttons say that part's share of their words, over the parts that have words, none on a part that carries the card alone)
        const at = lead ? lead.indexOf(i) : i, of = lead ? lead.length : n;
        const buttonWords = (o: Loose) => (at < 0 && !o.own ? { ...o, line: '' } : partWords(o, ref, of, Math.max(0, at)));
        if (Array.isArray(p.compare) && everyPart) p.compare = p.compare.map((o: Loose) => (o && typeof o === 'object' ? buttonWords(o) : o));
        if (Array.isArray(p.responseLines)) p.responseLines = p.responseLines.map((l: unknown) => (typeof l === 'string' ? partShare(l, n, i) : l));
        if (i === n - 1 && p.controls?.compare?.opts) p.controls.compare.opts = p.controls.compare.opts.map(buttonWords);
      }
      slides.push(p as CopiedSlide);
    }
  }
  return { ...c, slides };
}

/** Sentences of a line's markup: a full stop, ? or ! then a capital, a { or a [ starts the next one. */
export function sentences(line: string): string[] {
  return line.split(/(?<=[.!?])\s+(?=[A-Z{\[])/).map((s) => s.trim()).filter(Boolean);
}

/** Where page `page` (0-based) of `n` pages starts and ends in a list of `len` whole items: shared out evenly, earlier pages taking the extra one. */
export function pageSpan(len: number, n: number, page: number): { from: number; to: number } {
  const pages = Math.max(1, Math.min(n, len));
  const per = Math.floor(len / pages), extra = len % pages;
  const from = page * per + Math.min(page, extra);
  return { from, to: from + per + (page < extra ? 1 : 0) };
}

/** Page `page` (0-based) of `n` pages: the sentences (or a table's rows) shared out evenly, earlier pages taking the extra one. */
export function pageOf<T>(list: readonly T[], n: number, page: number): T[] {
  const { from, to } = pageSpan(list.length, n, page);
  return list.slice(from, to);
}

// ---- a summary table cut into parts: every part shows the rows its arrows read against (root-cause audit, 5 Dec 2026) ----------------------------------------------
// A part of a table cut by rows printed "vs before the bleed" or arrows read against a first row that stood on another slide (Gastric varices' coils and splenectomy read
// against a splenic vein thrombosis two slides back). One rule for every table: a part shows its own rows and, above them in table order, every row they read against
// (and the rows those read against), so no arrow is ever read against a row that is not on the screen. The cut itself is chosen so the tallest part is as short as it can be.

/** A row of a table as the deck writes it: a slide id, or a row of its own. */
type RowLike = string | { id?: string; key?: string; vs?: string; ref?: boolean };

/** The row each row of a table reads its arrows against (an index into `of`), or null: a reference row, the first row of a table read against its first row, a row of a
 *  table read against a normal liver, or a row read against a slide the table does not list. The same rule as the table's own (ui/talk/table-model.ts: isRef, refOfRow). */
export function rowRefs(of: readonly RowLike[], vs?: string): (number | null)[] {
  const sp = of.map((o) => (typeof o === 'string' ? { id: o } : o));
  const rel = vs === 'first' || sp.some((r) => r.vs);
  return sp.map((r, n) => {
    if (!rel || r.ref) return null;
    if (r.vs) {
      const j = sp.findIndex((x) => x.key === r.vs || (!!x.id && x.id === r.vs));
      return j >= 0 && j !== n ? j : null;
    }
    return n === 0 ? null : 0;
  });
}

/** The rows a part shows, by index into `of`: its own share [from, to) and every row they read against, in table order. */
export function partRowsOf(refs: readonly (number | null)[], win: readonly [number, number]): number[] {
  const want = new Set<number>();
  for (let i = win[0]; i < win[1]; i++) want.add(i);
  for (let grew = true; grew;) {
    grew = false;
    for (const i of [...want]) { const r = refs[i]; if (r != null && !want.has(r)) { want.add(r); grew = true; } }
  }
  return [...want].sort((a, b) => a - b);
}

/** Where a table of `refs.length` rows is cut into `n` parts, as [from, to) each: the cut whose tallest part (its rows and the rows they read against) is shortest, then the one that
 *  repeats the fewest rows, then the most even (in rows shown, then in its own rows); earlier parts take the extra row, as pageSpan does. */
export function tableCuts(refs: readonly (number | null)[], n: number): Array<[number, number]> {
  const len = refs.length, parts = Math.max(1, Math.min(n, len));
  let best: Array<[number, number]> = [], score: number[] = [];
  const walk = (from: number, left: number, acc: Array<[number, number]>): void => {
    if (left === 1) {
      const cut = [...acc, [from, len] as [number, number]];
      const shown = cut.map((w) => partRowsOf(refs, w).length);
      // (tallest part, rows shown twice, the spread of the parts, the spread of their own rows, then earlier parts larger: the first cut found keeps a tie, tried largest first part first)
      const s = [Math.max(...shown), shown.reduce((a, b) => a + b, 0) - len, shown.reduce((a, b) => a + b * b, 0), cut.reduce((a, [f, t]) => a + (t - f) ** 2, 0)];
      const k = s.findIndex((v, j) => v !== score[j]);
      if (!score.length || (k >= 0 && s[k]! < score[k]!)) { best = cut; score = s; }
      return;
    }
    for (let to = len - (left - 1); to > from; to--) walk(to, left - 1, [...acc, [from, to]]);
  };
  walk(0, parts, []);
  return best;
}
