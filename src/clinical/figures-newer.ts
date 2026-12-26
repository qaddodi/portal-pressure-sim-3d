// The US label and newer guidance the speaker notes set beside Baveno VIII and AASLD (his card "Add all seven", 23 Dec 2026): part of FACTS (facts.ts).
// The same rules as figures.ts: edit a fact here, never in a talk; do not rename a key without changing every {fact:key}.
import type { Fact } from './facts.ts';

export const NEWER = {
  "hrs-aki.definition": {
    text: "HRS-AKI is acute kidney injury in cirrhosis with ascites (creatinine up 0.3 mg/dL within 48 hours, or 50% from baseline)",
    value: 0.3, unit: "mg/dL",
    means: "HRS-AKI starts as acute kidney injury in cirrhosis with ascites: a creatinine rise of 0.3 mg/dL within 48 hours, or 50% from baseline.",
    source: { doc: "AASLD 2021", ref: "diagnosis of acute kidney injury and of HRS-AKI", quote: null },
    scope: 'words',
    guard: ["creatinine up 0\\.3 mg/dL within 48 hours"],
  },
  "band.hvpg-return": {
    text: "within 48 hours", value: 48, unit: "hours",
    means: "After band ligation of bleeding varices the HVPG rises at once and is back to its earlier level within 48 hours.",
    source: { doc: "Avgerinos, Hepatology 2004", ref: "PMID 15185303: HVPG after band ligation", quote: null },
    scope: 'words',
    guard: ["back to its earlier level within 48 hours"],
  },
  "terlipressin.label.dose": {
    text: "0.85 mg", value: 0.85, unit: "mg",
    means: "The US label starts terlipressin for hepatorenal syndrome at 0.85 mg by slow intravenous bolus every 6 hours on days 1 to 3.",
    source: { doc: "US prescribing information for Terlivaz (terlipressin), revised 2026", ref: "recommended dosage: the starting dose", quote: null },
    scope: 'words',
    guard: ["0\\.85 mg(?![\\w/])"],
  },
  "terlipressin.label.every": {
    text: "every 6 hours", value: 6, unit: "hours",
    means: "The US label repeats the terlipressin bolus every 6 hours.",
    source: { doc: "US prescribing information for Terlivaz (terlipressin), revised 2026", ref: "recommended dosage: the interval", quote: null },
    scope: 'words',
    guard: ["\\bevery 6 hours(?![\\w/])"],
  },
  "terlipressin.label.raise": {
    text: "1.7 mg", value: 1.7, unit: "mg",
    means: "On day 4 the US label allows terlipressin 1.7 mg every 6 hours when creatinine has fallen by less than 30%.",
    source: { doc: "US prescribing information for Terlivaz (terlipressin), revised 2026", ref: "recommended dosage: the day 4 dosing chart", quote: null },
    scope: 'words',
    guard: ["(?<![\\w.,])1\\.7 mg(?![\\w/])"],
  },
  "terlipressin.label.continue": {
    text: "at least 30%", value: 30, unit: "%",
    means: "On day 4 the US label continues terlipressin unchanged when creatinine has fallen by at least 30% from baseline.",
    source: { doc: "US prescribing information for Terlivaz (terlipressin), revised 2026", ref: "recommended dosage: the day 4 creatinine rule", quote: null },
    scope: 'words',
    guard: ["creatinine has fallen by at least 30%"],
  },
  "terlipressin.label.max": {
    text: "14 days", value: 14, unit: "days",
    means: "The US label limits terlipressin for hepatorenal syndrome to a maximum of 14 days.",
    source: { doc: "US prescribing information for Terlivaz (terlipressin), revised 2026", ref: "recommended dosage: when to stop", quote: null },
    scope: 'words',
    guard: ["maximum (?:of|is) 14 days"],
  },
  "terlipressin.label.spo2": {
    text: "below 90%", value: 90, unit: "%",
    means: "The US label says not to start terlipressin while the oxygen saturation is below 90%, and to stop it if it falls below 90%.",
    source: { doc: "US prescribing information for Terlivaz (terlipressin), revised 2026", ref: "boxed warning: hypoxia, before and during treatment", quote: null },
    scope: 'words',
    guard: ["saturation (?:is )?below 90%"],
  },
  "bleed.antibiotic.short": {
    text: "2 to 3 days", value: [2, 3], unit: "days",
    means: "The ACG suggests a short course of 2 to 3 days of prophylactic antibiotics for upper gastrointestinal bleeding in cirrhosis.",
    source: { doc: "ACG preventive care guideline 2026 (Tapper, PMID 42831646)", ref: "antibiotic prophylaxis in upper GI bleeding: conditional, low certainty", quote: null },
    scope: 'words',
    guard: ["(?<![\\w.,])2 to 3 days(?![\\w/])"],
  },
  "albumin.hrs.daily": {
    text: "20 to 40 g", value: [20, 40], unit: "g a day",
    means: "During terlipressin treatment of HRS-AKI, albumin 20 to 40 g a day is recommended and adjusted to the volume status.",
    source: { doc: "ADQI and International Club of Ascites consensus 2024 (PMC11193657)", ref: "albumin during vasoconstrictor treatment", quote: null },
    scope: 'words',
    guard: ["(?<![\\w.,])20 to 40 g(?![\\w/])"],
  },
  "aki.albumin.reassess": {
    text: "at 24 hours", value: 24, unit: "hours",
    means: "The 2024 consensus judges the response of AKI to volume at 24 hours and does not require 48 hours of albumin.",
    source: { doc: "ADQI and International Club of Ascites consensus 2024 (PMC11193657)", ref: "diagnostic criteria for HRS-AKI, and albumin before the diagnosis", quote: null },
    scope: 'words',
    guard: ["\\bat 24 hours(?![\\w/])"],
  },
  // (23 Dec 2026, the spleen talk: the US labels, the 2026 adult immunization schedule and the papers behind its doses, timings and cut-offs; quotes as saved with the approved notes)
  "avatrombopag.dose-60-mg": {
    text: "60 mg", value: 60, unit: "mg",
    means: "Avatrombopag before a planned procedure is 60 mg once daily when the platelet count is below 40K.",
    source: {
      doc: "US prescribing information for Doptelet (avatrombopag), August 2025",
      ref: "dosage for a platelet count below 40K",
      quote: "For platelet count less than 40×109/L, the dose is 60 mg (3 tablets) orally once daily",
    },
    scope: 'words',
    guard: ["avatrombopag 60 mg", "60 mg (?:of )?avatrombopag", "60 mg daily below 40K"],
  },
  "avatrombopag.dose-40-mg": {
    text: "40 mg", value: 40, unit: "mg",
    means: "Avatrombopag before a planned procedure is 40 mg once daily when the platelet count is 40K to below 50K.",
    source: {
      doc: "US prescribing information for Doptelet (avatrombopag), August 2025",
      ref: "dosage for a platelet count of 40K to below 50K",
      quote: "for platelet count 40 to less than 50×109/L the dose is 40 mg (2 tablets) orally once daily",
    },
    scope: 'words',
    guard: ["avatrombopag 40 mg", "40 mg (?:of )?avatrombopag", "40 mg daily from 40K"],
  },
  "avatrombopag.for-5-days": {
    text: "5 days", value: 5, unit: "days",
    means: "Avatrombopag before a planned procedure is taken once daily with food for 5 consecutive days.",
    source: {
      doc: "US prescribing information for Doptelet (avatrombopag), August 2025",
      ref: "dosage: the duration",
      quote: "DOPTELET tablets should be taken orally once daily for 5 consecutive days with food",
    },
    scope: 'words',
    guard: ["avatrombopag[^.{]{0,40}?for 5 days", "with food for 5 days"],
  },
  "avatrombopag.window-10-to-13-days": {
    text: "10 to 13 days", value: [10, 13], unit: "days",
    means: "Avatrombopag is started 10 to 13 days before the procedure, the interval after which its effect on the platelet count peaks.",
    source: {
      doc: "US prescribing information for Doptelet (avatrombopag), August 2025",
      ref: "dosage: when to begin; pharmacodynamics: the peak effect",
      quote: "Begin DOPTELET tablets dosing 10 days to 13 days prior to the scheduled procedure",
    },
    scope: 'words',
    guard: ["10 to 13 days"],
  },
  "avatrombopag.onset-3-to-5-days": {
    text: "3 to 5 days", value: [3, 5], unit: "days",
    means: "The platelet count begins to rise 3 to 5 days after avatrombopag is started.",
    source: {
      doc: "US prescribing information for Doptelet (avatrombopag), August 2025",
      ref: "pharmacodynamics: the onset of the platelet response",
      quote: "The onset of the platelet count increase was observed within 3 to 5 days of the start of treatment, with peak effect after 10 to 13 days",
    },
    scope: 'words',
    guard: ["rise after 3 to 5 days", "within 3 to 5 days of the start"],
  },
  "platelets.lt-40k": {
    text: "below 40K", value: 40, unit: "K",
    means: "A platelet count below 40K is the lower of the two bands by which avatrombopag is dosed before a procedure.",
    source: {
      doc: "US prescribing information for Doptelet (avatrombopag), August 2025",
      ref: "dosage: the lower platelet band",
      quote: "For platelet count less than 40×109/L, the dose is 60 mg (3 tablets) orally once daily",
    },
    scope: 'words',
    guard: ["below 40K"],
  },
  "platelets.lt-50k": {
    text: "below 50K", value: 50, unit: "K",
    means: "A platelet count below 50K is the count at which avatrombopag and lusutrombopag were tested and are labeled before a planned procedure.",
    source: {
      doc: "US prescribing information for Doptelet (avatrombopag), August 2025",
      ref: "dosage: the upper platelet band",
      quote: "for platelet count 40 to less than 50×109/L the dose is 40 mg (2 tablets) orally once daily",
    },
    scope: 'words',
    guard: ["below 50K"],
  },
  "lusutrombopag.dose-3-mg": {
    text: "3 mg", value: 3, unit: "mg",
    means: "Lusutrombopag before a planned procedure is 3 mg once daily.",
    source: {
      doc: "US prescribing information for Mulpleta (lusutrombopag), December 2025",
      ref: "recommended dosage",
      quote: "The recommended dosage of MULPLETA is 3 mg taken orally once daily with or without food for 7 days",
    },
    scope: 'words',
    guard: ["lusutrombopag 3 mg", "3 mg (?:of )?lusutrombopag", "taken as 3 mg daily"],
  },
  "lusutrombopag.for-7-days": {
    text: "7 days", value: 7, unit: "days",
    means: "Lusutrombopag before a planned procedure is taken for 7 days.",
    source: {
      doc: "US prescribing information for Mulpleta (lusutrombopag), December 2025",
      ref: "recommended dosage: the duration",
      quote: "The recommended dosage of MULPLETA is 3 mg taken orally once daily with or without food for 7 days",
    },
    scope: 'words',
    guard: ["3 mg daily for 7 days", "lusutrombopag[^.{]{0,40}?for 7 days"],
  },
  "lusutrombopag.procedure-2-to-8-days": {
    text: "2 to 8 days", value: [2, 8], unit: "days",
    means: "After lusutrombopag the procedure is done 2 to 8 days after the last dose.",
    source: {
      doc: "US prescribing information for Mulpleta (lusutrombopag), December 2025",
      ref: "recommended dosage: the timing of the procedure",
      quote: "Patients should undergo their procedure 2-8 days after the last dose",
    },
    scope: 'words',
    guard: ["2 to 8 days after"],
  },
  "pse.target-50-to-70": {
    text: "50% to 70%", value: [50, 70], unit: "%",
    means: "One five-year series advised limiting the share of the spleen infarcted by partial splenic embolization to 50% to 70%.",
    source: {
      doc: "Zhu 2009",
      ref: "Dig Liver Dis 2009;41:411-6, PMID 19070555 (abstract)",
      quote: "the splenic infarction rate should be limited to 50%-70% in order to ensure the long-term efficacy in alleviating hypersplenism and reduce "
        + "complications",
    },
    scope: 'words',
    guard: ["target of 50% to 70%", "limited to 50% ?(?:to|-|–) ?70%"],
  },
  "hib.before-14-days": {
    text: "at least 14 days", value: 14, unit: "days",
    means: "Haemophilus influenzae type b vaccine is given preferably at least 14 days before an elective splenectomy.",
    source: {
      doc: "CDC recommended adult immunization schedule, United States, 2025 (revised 2 July 2025, amended 27 April 2026)",
      ref: "Haemophilus influenzae type b vaccination: elective splenectomy",
      quote: "Elective splenectomy: 1 dose preferably at least 14 days before splenectomy.",
    },
    scope: 'words',
    guard: ["at least 14 days before"],
  },
  "menacwy.apart-8-weeks": {
    text: "at least 8 weeks", value: 8, unit: "weeks",
    means: "In asplenia the two doses of meningococcal ACWY vaccine are given at least 8 weeks apart.",
    source: {
      doc: "CDC recommended adult immunization schedule, United States, 2025 (revised 2 July 2025, amended 27 April 2026)",
      ref: "meningococcal vaccination: anatomical or functional asplenia",
      quote: "2-dose primary series Menveo or MenQuadfi at least 8 weeks apart; 1 booster dose 5 years after primary series and every 5 years if risk "
        + "remains",
    },
    scope: 'words',
    guard: ["at least 8 weeks apart"],
  },
  "menacwy.every-5-years": {
    text: "every 5 years", value: 5, unit: "years",
    means: "In asplenia meningococcal ACWY vaccine is repeated every 5 years while the risk remains.",
    source: {
      doc: "CDC recommended adult immunization schedule, United States, 2025 (revised 2 July 2025, amended 27 April 2026)",
      ref: "meningococcal vaccination: anatomical or functional asplenia",
      quote: "2-dose primary series Menveo or MenQuadfi at least 8 weeks apart; 1 booster dose 5 years after primary series and every 5 years if risk "
        + "remains",
    },
    scope: 'words',
    guard: ["repeated every 5 years", "revaccinate every 5 years"],
  },
  "menb.at-0-1to2-6-months": {
    text: "0, 1 to 2 and 6 months", value: [0, 6], unit: "months",
    means: "In asplenia the primary series of meningococcal B vaccine is three doses at 0, 1 to 2 and 6 months.",
    source: {
      doc: "CDC recommended adult immunization schedule, United States, 2025 (revised 2 July 2025, amended 27 April 2026)",
      ref: "meningococcal B vaccination: anatomical or functional asplenia",
      quote: "3-dose primary series at 0, 1–2, 6 months",
    },
    scope: 'words',
    guard: ["0, 1 to 2 and 6 months"],
  },
  "menb.every-2-to-3-years": {
    text: "every 2 to 3 years", value: [2, 3], unit: "years",
    means: "In asplenia a meningococcal B booster is given one year after the primary series and then every 2 to 3 years while the risk remains.",
    source: {
      doc: "CDC recommended adult immunization schedule, United States, 2025 (revised 2 July 2025, amended 27 April 2026)",
      ref: "meningococcal B vaccination: boosters",
      quote: "1 booster dose one year after primary series and every 2–3 years if risk remains",
    },
    scope: 'words',
    guard: ["every 2 to 3 years"],
  },
  "ppsv23.after-8-weeks": {
    text: "at least 8 weeks", value: 8, unit: "weeks",
    means: "When PCV15 is used in an adult without a spleen, PPSV23 follows after a minimum interval of 8 weeks.",
    source: {
      doc: "CDC recommended adult immunization schedule, United States, 2025 (revised 2 July 2025, amended 27 April 2026)",
      ref: "pneumococcal vaccination: immunocompromising conditions",
      quote: "If PCV15 is used, administer 1 dose PPSV23 at least 1 year after the PCV15 dose (may use minimum interval of 8 weeks",
    },
    scope: 'words',
    guard: ["PPSV23 after at least 8 weeks", "PPSV23 at least 8 weeks"],
  },
  "aneurysm.gt-2-to-2p5-cm": {
    text: "larger than 2 to 2.5 cm", value: [2, 2.5], unit: "cm",
    means: "Outside pregnancy and transplantation, a true splenic artery aneurysm is treated when it is symptomatic, fast-growing or larger than 2 to 2.5 cm.",
    source: {
      doc: "EASL 2025 vascular liver diseases guideline",
      ref: "splenic artery aneurysm: indications for treatment",
      quote: "In patients with symptomatic or large (above 2–2.5 cm in",
    },
    scope: 'words',
    guard: ["larger than 2 to 2\\.5 cm", "above 2 to 2\\.5 cm"],
  },
  "aneurysm.gt-2-to-3-cm": {
    text: "larger than 2 to 3 cm", value: [2, 3], unit: "cm",
    means: "Guidelines differ on the size at which a true splenic artery aneurysm without symptoms is treated: above 2 to 2.5 cm or above 3 cm.",
    source: {
      doc: "EASL 2025 vascular liver diseases guideline",
      ref: "splenic artery aneurysm: indications for treatment",
      quote: "In patients with symptomatic or large (above 2–2.5 cm in",
    },
    also: [{
      doc: "Society for Vascular Surgery 2020 clinical practice guidelines on the management of visceral aneurysms",
      ref: "J Vasc Surg 2020;72(1S):3S-39S, splenic artery aneurysm: size for treatment (read in the guideline summary, not the full text)",
      quote: "We recommend treating nonruptured splenic artery true aneurysms >3 cm, with a demonstrable increase in size, or with associated symptoms in "
        + "patients of acceptable risk because of the risk of rupture.",
    }],
    note: 'Owner ruled 23 Dec 2026 (card "2 to 3 cm, guidelines differ"): the card shows the range of the two guidelines; the speaker notes name each.',
    scope: 'words',
    guard: ["larger than 2 to 3 cm"],
  },
  "aneurysm.gt-3-cm": {
    text: "larger than 3 cm", value: 3, unit: "cm",
    means: "The US vascular surgery guideline treats a true splenic artery aneurysm that is larger than 3 cm, growing or symptomatic.",
    source: {
      doc: "Society for Vascular Surgery 2020 clinical practice guidelines on the management of visceral aneurysms",
      ref: "J Vasc Surg 2020;72(1S):3S-39S, splenic artery aneurysm: size for treatment (read in the guideline summary, not the full text)",
      quote: "We recommend treating nonruptured splenic artery true aneurysms >3 cm, with a demonstrable increase in size, or with associated symptoms in "
        + "patients of acceptable risk because of the risk of rupture.",
    },
    scope: 'words',
    guard: ["larger than 3 cm", "above 3 cm"],
  },
  "graft.small-lt-0p8-percent": {
    text: "less than 0.8%", value: 0.8, unit: "%",
    means: "A partial liver graft is usually called small for size when it weighs less than 0.8% of the recipient's body weight.",
    source: {
      doc: "Yoshizumi 2020",
      ref: "Surg Today 2020;50:21-29, PMID 31555908 (full text)",
      quote: "a donor liver is considered a SFSG when the graft-to-recipient weight ratio (GRWR) is less than 0.8%",
    },
    scope: 'words',
    guard: ["less than 0\\.8% of"],
  },
  "csph.trials.hvpg": {
    text: "14.7 mmHg", value: 14.7, unit: "mmHg",
    means: "In the 194 patients with compensated cirrhosis and clinically significant portal hypertension of Villanueva 2016, the mean HVPG was 14.7 mmHg.",
    source: { doc: "Villanueva, Hepatology 2016", ref: "PMID 26422126: baseline hemodynamics of the patients with CSPH", quote: "HVPG (mm Hg) 14.7 ± 4.0" },
    scope: 'words',
    guard: ["14\\.7 mmHg"],
  },
  "csph.trials.hvpg-placebo": {
    text: "14.8 mmHg", value: 14.8, unit: "mmHg",
    means: "In the placebo arm of PREDESCI (101 patients with compensated cirrhosis and clinically significant portal hypertension), the mean HVPG at baseline was 14.8 mmHg.",
    source: { doc: "PREDESCI (Villanueva, Lancet 2019)", ref: "PMID 30910320: baseline HVPG of the placebo arm", quote: "Placebo 14·8 (14 to 16)" },
    scope: 'words',
    guard: ["14\\.8 mmHg"],
  },
} as const satisfies Record<string, Fact>;
