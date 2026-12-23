// The US label and newer guidance the speaker notes set beside Baveno VIII and AASLD (his card "Add all seven", 23 Dec 2026): part of FACTS (facts.ts).
// The same rules as figures.ts: edit a fact here, never in a talk; do not rename a key without changing every {fact:key}.
import type { Fact } from './facts.ts';

export const NEWER = {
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
    means: "The US label says not to start terlipressin while the oxygen saturation is below 90%.",
    source: { doc: "US prescribing information for Terlivaz (terlipressin), revised 2026", ref: "boxed warning and contraindications: hypoxia", quote: null },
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
} as const satisfies Record<string, Fact>;
