// The Child–Pugh and MELD card in the gallery (1 Dec 2026, the slide's liver-function card, charts/scores, fed the patient on screen): the model holds the albumin and the ascites; the
// bilirubin, INR, creatinine, sodium and encephalopathy are not in the model, so they are what the card's back says (kept on this device), never made up: one not given is named on the
// card and no total is guessed (charts/scores/model.ts scoresOf).
import type { ScoresIn, Level } from '../charts/scores/model.ts';

/** The labs the card's back sets (undefined: not given). */
export interface ScoreLabs { bili?: number; inr?: number; he?: Level }
/** The back picks a Child–Pugh band in words (Fable rec 68, owner 1 Dec 2026): bilirubin < 2, 2 to 3, > 3 mg/dL; INR < 1.7, 1.7 to 2.3, > 2.3. Each band is held as one value inside it, which scores
 *  that band's points and is never shown as a measurement; the card makes no MELD from them (it needs measured values, and the back gives none). */
export const LAB_CHOICES = { bili: [1.0, 2.5, 4.0], inr: [1.2, 2.0, 2.6] } as const;
export const LAB_BANDS = {
  bili: ['< 2 mg/dL', '2 to 3 mg/dL', '> 3 mg/dL'], inr: ['< 1.7', '1.7 to 2.3', '> 2.3'],
} as const;
export const HE_CHOICES = [['none', 'None'], ['mild', 'Grade 1 to 2'], ['severe', 'Grade 3 to 4']] as const;

/** The model's ascites (mL) as Child–Pugh's level: none under grade 1, mild at grade 1 (seen on ultrasound only), moderate to severe at grades 2 and 3 (metrics.js ASCITES_CUTS). */
export function ascitesLevel(ml: number | null | undefined): Level | undefined {
  if (!Number.isFinite(ml)) return undefined;
  return ml! < 150 ? 'none' : ml! < 1500 ? 'mild' : 'moderate';
}

/** The card's input: the labs from its back, the ascites from the model (the albumin is passed on its own, as a slide passes it). */
/** `onDiuretics`: ascites controlled on diuretics scores 2 even where no fluid shows (Child–Pugh's convention, rec 67). */
export function liveScoreFacts(labs: ScoreLabs | undefined, ascMl: number | null | undefined, onDiuretics = false): ScoresIn {
  const level = ascitesLevel(ascMl), controlled = onDiuretics && level === 'none';
  return { bili: labs?.bili, inr: labs?.inr, he: labs?.he, banded: true, ascites: controlled ? 'mild' : level, ...(controlled ? { ascitesNote: 'controlled on diuretics' } : {}) };
}
