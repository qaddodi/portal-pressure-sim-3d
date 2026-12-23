// Preventing the next variceal bleed: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const NEXT_BLEED: Readonly<Record<string, LearnerFields>> = {
  after: {
    title: 'Risk of rebleeding after the first bleed',
    line: 'One band stopped the bleeding, but the varices are still {varix} and the HVPG is {hvpg}. Without secondary prophylaxis, up to 60% of patients rebleed '
      + 'within a year, and the risk is highest in the first 6 weeks.',
    notes: 'The prevention of another bleed is called secondary prophylaxis, and it starts before discharge, {fact:interval.within-7-days} of admission. It is needed '
      + 'because the acute treatment did not lower the portal pressure. Octreotide runs for 2 to 5 days and then stops, and the band treats one varix. The hepatic '
      + 'venous pressure gradient (HVPG), which is the wedged minus the free hepatic venous pressure, stays high, and blood continues to flow into the varices. '
      + '¶ Patients who had a preemptive TIPS need no further prophylaxis, and everyone else needs a plan before discharge. This patient is Child–Pugh B 8 and was '
      + 'not actively bleeding at endoscopy. The criteria for a preemptive TIPS are Child–Pugh C 10 to 13, or B 8 to 9 with active bleeding. '
      + '¶ His varices are esophageal. A fundal bleed (GOV2 or IGV1) is high risk and is managed differently, and the “Gastric varices” talk explains it. Source: '
      + 'AASLD 2024.',
  },
  bands: {
    title: 'Band ligation and the portal pressure',
    line: 'EVL every {fact:bleed.range-2-to-4-weeks} until eradication shrinks the varices to {varix}. The portal pressure behind them does not fall, and the HVPG is '
      + '{hvpg}, up from {hvpg@after}.',
    notes: 'Each band ligates a variceal column. The band strangulates the vein, and the banded tissue becomes necrotic and sloughs over the next days. An ulcer '
      + 'remains at the site. AASLD favors the 4-week interval, to let these ulcers heal. '
      + '¶ The varices are collaterals, and they carry portal blood to the systemic veins. When they are obliterated, this route for decompression is lost, and the '
      + 'portal pressure in this patient rises slightly. The evidence for such a rise in patients is weak. Source: AASLD 2024 statement 20; Qiao 2015.',
  },
  slough: {
    title: 'Recurrence of varices after band ligation',
    line: 'Without surveillance for ten months, the varices regrow to {varix} while the HVPG stays high, at {hvpg}. For this reason endoscopy is repeated '
      + '{fact:eradication.every-6-to-12-months} after eradication.',
    notes: 'EVL is a local treatment. As long as the portal pressure stays high, portal flow keeps reopening the left gastric (coronary) vein and the esophageal '
      + 'collaterals, and new varices form where the old ones were. Surveillance endoscopy finds them, and they are banded again. EVL alone is therefore not enough '
      + 'after a bleed. The regrowth in this patient is calculated with the effect of one banding session lost about {fact:banding.every-50-days}, which is a '
      + 'simplification of how varices return. '
      + '¶ Post-banding ulcers can bleed, and Baveno VIII calls this rare but serious. The risk is highest with a MELD score >18 or after emergency banding. '
      + 'Management is individualized, with a vasoactive drug, endoscopic hemostasis, a temporary stent or balloon tamponade, and a rescue TIPS when needed. There '
      + 'is not enough evidence to give a PPI routinely to prevent these ulcers. Source: Baveno VIII 5.47, 5.48; AASLD 2024 statement 20.',
  },
  nsbb: {
    title: 'Carvedilol and the HVPG',
    line: 'Once titrated, carvedilol lowers the HVPG and the heart rate to {hr}. After a bleed, a response is a fall of 20% or more or an HVPG of 12 mmHg or less.',
    notes: 'Carvedilol blocks the beta-1 receptors of the heart, and the cardiac output falls. It also blocks the beta-2 receptors that dilate the splanchnic '
      + 'arterioles, so these arterioles constrict. Both effects reduce the portal inflow, and propranolol acts in the same way. Carvedilol blocks the alpha-1 '
      + 'receptors as well, and this lowers the intrahepatic resistance. It therefore lowers the HVPG more than propranolol does, and Baveno VIII prefers it after a '
      + 'bleed. '
      + '¶ Carvedilol is started at {fact:carvedilol.dose-6p25-mgday} and increased to {fact:carvedilol.dose-12p5-mgday} if blood pressure allows. It is reduced or '
      + 'stopped if the systolic blood pressure stays {fact:carvedilol.hold.sbp}, the MAP {fact:carvedilol.hold.map}, or hepatorenal syndrome with acute kidney '
      + 'injury (HRS-AKI) develops. '
      + '¶ This patient is a clear responder, with a large fall in the HVPG, and many patients respond less. The HVPG is rarely measured in practice, so the '
      + 'response is usually assumed. Before any bleed, Baveno VIII keeps a lower cut-off from earlier consensus, a fall of {fact:nsbb.response.primary} or an HVPG '
      + '{fact:nsbb.response.hvpg}. '
      + '¶ A beta-blocker does not shrink the varices within days. The portal pressure falls first, and the varices become smaller over weeks. Source: Baveno VIII '
      + '4.6, 4.8; Garbuzenko 2024; Brujats and Villanueva 2024.',
  },
  'nsbb-paper': {
    title: 'HVPG response and the rate of rebleeding',
    line: 'After three months of a beta-blocker, the patients whose HVPG had responded rebled far less than those whose HVPG had not.',
    notes: 'The response rule after a bleed comes from the study by Feu and colleagues (Lancet 1995). The drug was propranolol, and carvedilol was not studied. '
      + 'Cumulative rebleeding at 1, 2 and 3 years was 4%, 9% and 9% when the HVPG had fallen by 20% or more, and 28%, 39% and 66% when it had not (relative risk '
      + '0.09). Source: PMID 7564785.',
  },
  secprop: {
    title: 'Secondary prophylaxis in a patient with ascites',
    line: 'After a bleed, the first-line treatment is carvedilol with EVL. This patient also has ascites, which makes two decompensating events, so Baveno VIII '
      + 'adds that TIPS and liver transplant may be considered.',
    notes: 'The figure shows the Baveno VIII algorithm for a patient who is recovering from an esophageal variceal bleed and is not eligible for rescue or preemptive '
      + 'TIPS. When the bleed is the only decompensating event, carvedilol is preferred over the other beta-blockers, with EVL, whether or not the patient took one '
      + 'before (a strong recommendation). A patient who cannot receive one of the two continues the other alone (a strong recommendation). '
      + '¶ The algorithm has a separate branch for a nonbleeding decompensating event, such as ascites or encephalopathy, and this branch is a weak recommendation. '
      + 'The path of this patient ends on that branch. It does not withdraw carvedilol and EVL, and he can take both treatments. Source: Baveno VIII 4.8 to 4.10.',
  },
  both: {
    title: 'Carvedilol with band ligation',
    line: 'EVL shrinks the varices to {varix}. On both treatments the HVPG is {hvpg}. This is a little above {hvpg@nsbb} on carvedilol alone, as banding closes a '
      + 'collateral, and below {hvpg@bands} on EVL alone.',
    notes: 'Compared with EVL alone, adding an NSBB lowered rebleeding in every subgroup and improved survival in Child–Pugh B and C. Source: Baveno VIII 4.8; AASLD '
      + '2024 statement 38.',
  },
  held: {
    title: 'Recurrence of varices on carvedilol',
    line: 'Ten months later, the varices have regrown only to {varix}, compared with {varix@slough} after EVL alone, because carvedilol keeps the portal pressure '
      + 'lower. Surveillance endoscopy bands any recurrent varices.',
    notes: 'The bands slough on carvedilol as they do without it, and the collaterals can reopen. The flow through them is lower, so the varices regrow less.',
  },
  relation: {
    title: 'Varix size and the HVPG with each treatment',
    line: 'EVL shrinks the varix from {varix@after} to {varix@bands} without lowering the HVPG, and ten months later it is back at {varix@slough}. Carvedilol lowers '
      + 'the HVPG to {hvpg@nsbb}.',
    notes: 'The line in the figure runs through cirrhosis from mild to severe. Each point on it is the same patient at a different severity, after a year at steady '
      + 'state. The varix (left) and its wall stress as a fraction of the rupture stress (right) are plotted against the HVPG, as in the “Collaterals and varices” '
      + 'talk. The dots are the visits of this patient, along two paths. '
      + '¶ On the EVL path, three sessions put the varix below the line, while the HVPG rises to {hvpg@bands}. Ten months later the bands have sloughed and the '
      + 'varix is back on the line. On the carvedilol path, with EVL added, his HVPG is {hvpg@both} and the varix {varix@both}. Ten months later (the ring) the '
      + 'varix has regrown only to {varix@held}, because the portal pressure is lower. Real patients vary far more than this one patient. Source: Baveno VIII 4.8; '
      + 'AASLD 2024 p. 1193.',
  },
  summary: {
    title: 'Summary of secondary prophylaxis',
    line: 'EVL obliterates the varices but leaves the portal pressure unchanged, so the varices recur. Carvedilol lowers the pressure and slows recurrence. Rebleeding '
      + 'despite both is an indication for a TIPS.',
    notes: 'After a first esophageal variceal bleed, carvedilol (or propranolol) is combined with repeated EVL, and surveillance endoscopy follows the eradication of '
      + 'the varices. A TIPS can come earlier when another indication exists. '
      + '¶ A covered TIPS lowers the portosystemic gradient (PSG) to {fact:hvpg.lt-12-mmhg}. Carvedilol can then stop unless it is needed for another reason. AASLD '
      + '2016 says that a functional TIPS needs no other treatment for portal hypertension, and the AASLD 2024 TIPS guidance adds a beta-blocker only if the '
      + 'gradient does not reach that target. '
      + '¶ After a TIPS most of the portal blood flows through the stent, and the portal perfusion of the liver falls sharply. Hepatic encephalopathy is therefore '
      + 'the main risk, and rifaximin is considered beforehand. The “TIPS: indication to follow-up” talk explains the TIPS itself. '
      + '¶ Fundal varices (GOV2, IGV1) follow another path, with cyanoacrylate, balloon-occluded retrograde transvenous obliteration (BRTO) or a TIPS. Source: '
      + 'Baveno VIII 4.13, 6.16; AASLD 2016; AASLD 2024 statement 39.',
  },
};
