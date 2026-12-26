// Carvedilol, from the first visit to stopping: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';
import { HRS_AKI } from '../../hrs-aki.ts';

export const CARVEDILOL: Readonly<Record<string, LearnerFields>> = {
  first: {
    title: 'Exclusion of CSPH at the first visit',
    line: 'Her liver stiffness (LSM) is {lsm} and her platelet count is {plt}, and these values rule out CSPH. Carvedilol does not prevent decompensation without '
      + 'CSPH, so the LSM is repeated in a year.',
    notes: 'The liver becomes stiffer as fibrosis progresses. The platelet count falls when the portal pressure rises, because the spleen becomes congested and holds '
      + 'more platelets. A low stiffness with a normal platelet count therefore makes a high portal pressure unlikely. The rule-out thresholds are an LSM '
      + '{fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets}. '
      + '¶ Clinically significant portal hypertension (CSPH) is a hepatic venous pressure gradient (HVPG), the wedged minus the free hepatic venous pressure, of '
      + '{fact:gradient.ge-10-mmhg}. In compensated cirrhosis an adequate fall in the HVPG with a beta-blocker is less common when the gradient is below this '
      + 'threshold than when the portal pressure is high and the circulation is hyperdynamic. The first-visit algorithm of Baveno VIII, applied to her LSM and '
      + 'platelet count, ends without carvedilol. '
      + '¶ She already has cirrhosis, so the cause is treated with weight loss and glycemic control. Ultrasound {fact:afp.every-6-months} is used for hepatocellular '
      + 'carcinoma (HCC) surveillance. Source: Baveno VIII 1.15, 3.16; Møller 2025; Sauerbruch 2022.',
  },
  rise: {
    title: 'Diagnosis of CSPH two years later',
    line: 'Her LSM is now {lsm} ({fact:lsm.rulein|pill}), with platelets of {plt}. On the first-visit algorithm this rules in CSPH without an HVPG measurement, and '
      + 'she starts carvedilol.',
    notes: 'Over two years the fibrosis has progressed and her HVPG has risen above {fact:hvpg.above-12-mmhg}. The rule applies to non-obese MASLD, as in this '
      + 'patient ({fact:lsm.rulein.bmi}). With obesity it does not apply, and a validated model that includes the BMI is used. ¶ LSM and platelet count are '
      + 'inexpensive and repeatable. For this reason they are used to follow patients between HVPG measurements. Source: Baveno VIII 1.16.',
  },
  forward: {
    title: 'Splanchnic inflow and portal pressure',
    line: 'Dilated splanchnic arteries increase the inflow into the [portal vein](pv) and keep its pressure at {pv}. Splanchnic vasoconstriction lowers the '
      + 'pressure, as nonselective beta-blockers do.',
    notes: 'The portal pressure is equal to the portal inflow multiplied by the resistance that it meets. The intrahepatic resistance rises first, in the '
      + 'fibrotic liver. Once the gradient reaches about {fact:hvpg.below-10-mmhg}, collaterals form and the splanchnic arteries dilate, and the additional inflow '
      + 'raises the portal pressure further. In the figure, her portal pressure is plotted against the splanchnic arterial inflow. ¶ Nonselective beta-blockers '
      + '(NSBBs) reduce the portal inflow because they decrease the cardiac output and constrict the splanchnic arteries. '
      + HRS_AKI + ' '
      + 'Source: AASLD 2024, Figure 2; Qaqish '
      + '2024.',
  },
  'carv-sin': {
    line: 'Carvedilol’s α1 blockade may also relax sinusoidal stellate cells, so the HVPG falls further than with propranolol.',
    notes: 'In cirrhosis the activated hepatic stellate cells around the sinusoids are contractile, and when they relax, the intrahepatic resistance decreases. '
      + 'Because both the inflow and the resistance fall, carvedilol lowers the HVPG more than propranolol does. In trials the difference is about 2 mmHg (Aguilar-Olivos 2014). It is '
      + 'smaller in mild cirrhosis and widens as the sinusoidal resistance grows. Source: Baveno VIII 3.15.',
  },
  start: {
    title: 'Start of carvedilol',
    line: 'Baveno VIII recommends carvedilol at CSPH to prevent decompensation and to improve survival. Before any bleed, a fall of 10% or more or an HVPG of 12 mmHg '
      + 'or less counts as a response.',
    notes: 'Carvedilol is the preferred nonselective beta-blocker (NSBB). It blocks the β1 receptors of the heart, which lowers the cardiac output, and the β2 '
      + 'receptors of the splanchnic arterioles, which constricts them. Both effects reduce the portal inflow. It also blocks the α1 receptors and lowers the '
      + 'intrahepatic resistance, so it lowers the HVPG more than propranolol. '
      + '¶ AASLD 2024 gives a dose of 6.25 to {fact:carvedilol.dose-12p5-mgday}, started low and increased if the blood pressure allows. In practice carvedilol is '
      + 'started on the LSM result without an HVPG measurement. The HVPG is measured here to show the fall. In this patient the fall is about 2% if she is a '
      + 'nonresponder, about 15% if she is a usual responder and about 26% if she is a strong responder. '
      + '¶ Baveno VIII retains the cut-offs for a response from earlier consensus meetings for primary prophylaxis. After a bleed the cut-off is higher '
      + '({fact:nsbb.response.secondary}, Feu 1995). Source: Baveno VIII 3.15; AASLD 2024; Yoon 2021.',
  },
  scope: {
    title: 'Screening endoscopy during carvedilol treatment',
    line: 'Endoscopy would not change her treatment, because she already takes an NSBB. Only a patient who cannot take one needs endoscopy, unless the LSM with the '
      + 'platelet count, or the spleen stiffness, makes it unnecessary.',
    notes: 'Screening endoscopy looks for varices that need treatment to prevent a first bleed, and an NSBB already gives this treatment. A patient who cannot take an '
      + 'NSBB, from a contraindication or intolerance, has an endoscopy if CSPH cannot be ruled out, and large varices are banded. '
      + '¶ The cut-offs are a liver stiffness {fact:lsm.spare} with a platelet count {fact:lsm.ruleout.platelets}, or a spleen stiffness {fact:ssm.spare}. Source: '
      + 'Baveno VIII 1.19, 3.18, 3.19.',
  },
  ascites: {
    title: 'Carvedilol in ascites with large varices',
    line: 'After six years, four of them on carvedilol, she has {asc} of ascites and varices of {varix}. The ascites developed despite carvedilol. Baveno VIII still '
      + 'advises the drug, to prevent a first bleed, as long as her blood pressure is maintained.',
    notes: 'Carvedilol also lowers the risk of ascites-related complications, and it is preferred over the other nonselective beta-blockers. AASLD 2024 adds that these '
      + 'drugs are safe and probably beneficial in ascites, although the survival benefit may be attenuated below the same systolic limit. '
      + '¶ In ascites the effective arterial blood volume is low, and the kidneys retain sodium and water in response. Renin rises, and the urine sodium falls. '
      + 'These two values show how her kidneys handle sodium as the ascites develops. An NSBB decreases the cardiac output, and when the arterial pressure is '
      + 'already low this can reduce the renal perfusion further. For this reason the blood pressure is checked at every visit. '
      + '¶ Ascites is her first decompensation, and from this point she should also be considered for liver transplantation. Source: Baveno VIII 4.3, 4.4; AASLD '
      + '2024; Garbuzenko and Arefyev 2019; Qaqish 2024.',
  },
  'ascites-2': {
    title: 'Dose reduction and interruption of carvedilol',
    line: 'When the systolic pressure stays {fact:carvedilol.hold.sbp} or the mean arterial pressure {fact:carvedilol.hold.map}, or when HRS-AKI develops, the dose is '
      + 'reduced or the drug is stopped. It is restarted once these recover.',
  },
  mapbleed: {
    title: 'Hemorrhage during carvedilol treatment',
    line: 'After 1.3 L of blood loss her blood pressure is {map} and her heart rate rises. Baveno VIII sets two thresholds for holding carvedilol, a systolic pressure '
      + '{fact:carvedilol.hold.sbp|pill} and a MAP {fact:carvedilol.hold.map|pill}.',
    notes: 'When blood is lost, the stroke volume falls. The pulse pressure therefore narrows, and the arterial pressure falls. The perfusion pressure of the kidneys '
      + 'and their blood flow fall with it, and for this reason a large bleed puts the kidneys at risk. Infection and overdiuresis can cause the same hypotension. '
      + '¶ Either threshold is enough to hold carvedilol. She was taking it when she bled, and it is held while the bleeding is active. '
      + 'If acute kidney injury develops, the blood loss is assessed, and the '
      + 'patient is reassessed after resuscitation before the injury is attributed to HRS-AKI. Source: Baveno VIII 4.6.',
  },
  restart: {
    title: 'Restart of carvedilol after recovery',
    line: 'After two units her blood pressure has recovered to {map} and her abdominal perfusion pressure (APP) to {rpp}. She has no HRS-AKI, so carvedilol is '
      + 'restarted and re-titrated once banding has controlled the bleed.',
    notes: 'After a variceal bleed the beta-blocker starts once endoscopy has controlled the bleeding. A patient whose drug is held and who still has hypotension or '
      + 'HRS-AKI stays off it. '
      + '¶ The packed red cells replace part of the 1.3 L lost earlier, and they also restore blood volume. The transfusion is restrictive because rapid restoration '
      + 'of the blood volume raises the portal pressure, and the bleeding can continue or recur. Baveno VIII aims for a hemoglobin of {fact:hb.transfuse.target}, '
      + 'never to replace the volume lost. '
      + '¶ Plasma and red cells are lost together in a hemorrhage, so the hemoglobin does not fall at that moment. An early value cannot yet guide the 7 g/dL '
      + 'transfusion threshold. Source: Baveno VIII 4.7, 5.4, 5.8; Zanetto 2019.',
  },
  evl: {
    title: 'Carvedilol with band ligation after a bleed',
    line: 'The bleeding source was esophageal varices. Baveno VIII makes carvedilol with endoscopic variceal ligation (EVL) the first-line treatment, even if she took '
      + 'carvedilol before. Three sessions shrink the varices to {varix}.',
    notes: 'The two treatments act at different points. EVL obliterates the varix but leaves the portal pressure high. Carvedilol lowers the portal pressure that '
      + 'refills the varix. Baveno VIII makes this combination a strong recommendation for the prevention of rebleeding, and a patient who cannot receive one of '
      + 'the two continues the other. ¶ The variceal bleed is her second decompensating event, so TIPS and liver transplantation may also be considered, a weak '
      + 'recommendation. Source: Baveno VIII 4.8, 4.9, 4.10; AASLD 2024.',
    caveat: 'Her systolic pressure is borderline. With the bleeding over, it is not persistently below the limit at which carvedilol is held, and she has no '
      + 'HRS-AKI, so she takes a low dose.',
  },
  tips: {
    title: 'Beta-blockers after a TIPS',
    line: 'She rebleeds despite carvedilol and EVL and undergoes TIPS. Her portosystemic gradient (PSG) falls to {ppg} ({fact:hvpg.lt-12-mmhg|pill}). Carvedilol can '
      + 'now stop unless she needs it for another reason.',
    notes: 'The shunt connects the portal vein to a hepatic vein, and portal blood reaches the inferior vena cava (IVC) without passing through the sinusoids. The '
      + 'gradient is now measured across the stent. The PSG is the portal pressure minus the IVC pressure. '
      + '¶ AASLD 2016 says that a functional TIPS needs no other treatment for portal hypertension. The AASLD 2024 TIPS guidance adds a nonselective beta-blocker '
      + 'only if the gradient does not reach {fact:hvpg.lt-12-mmhg}. Baveno VIII has no separate statement on carvedilol after a TIPS. '
      + '¶ A TIPS also diverts portal flow from the liver, so she is monitored for hepatic encephalopathy. Source: Baveno VIII 4.13; AASLD 2016; AASLD 2024.',
  },
  cure: {
    title: 'Recompensation after two years of abstinence',
    line: 'He has been abstinent for two years, and his HVPG on carvedilol is {hvpg}. Baveno VIII judges resolution by the HVPG off the drug, so this reading '
      + 'cannot confirm resolution of CSPH.',
    notes: 'When the cause of the liver injury is removed, the intrahepatic resistance decreases over months to years and the portal pressure falls. He meets the '
      + 'recompensation criteria, with his liver function back to Child–Pugh A. '
      + '¶ The threshold for resolution of CSPH is an HVPG {fact:gradient.lt-10-mmhg}, measured off any NSBB, because the drug itself lowers the HVPG. Carvedilol is '
      + 'therefore stopped for a month, and the HVPG is measured again. Source: Baveno VIII 7.4, 7.16.',
  },
  stop: {
    title: 'Discontinuation of carvedilol',
    line: 'A month off carvedilol his HVPG is {hvpg}, not {fact:csph.hvpg|pill}. CSPH has resolved, so carvedilol may be stopped, even where varices remain.',
    notes: 'Carvedilol is stopped only in a recompensated patient in whom the resolution of CSPH is confirmed. Baveno VIII makes this a weak recommendation. Where the '
      + 'HVPG is not measured, an LSM {fact:lsm.lt-10-kpa}, or {fact:lsm.lt-15-kpa} with a spleen stiffness measurement (SSM) {fact:ssm.lt-25-kpa}, may rule out '
      + 'CSPH. Where no test shows resolution, carvedilol is continued. '
      + '¶ Varices and collaterals can persist after the portal pressure has fallen, so they do not confirm or exclude CSPH. HCC surveillance continues. Source: '
      + 'Baveno VIII 7.14, 7.16 to 7.19.',
  },
  summary: {
    title: 'Carvedilol from CSPH to recompensation',
    line: 'Carvedilol is started at CSPH and continued through ascites and varices. It is held for a persistent systolic {fact:carvedilol.hold.sbp}, MAP '
      + '{fact:carvedilol.hold.map} or HRS-AKI. After recompensation it is stopped once CSPH has resolved.',
    notes: 'Carvedilol is not started before CSPH is demonstrated. It replaces screening endoscopy, it is combined with EVL after a bleed, and it is restarted after a '
      + 'hold. For gastric varices, a TIPS that brings the portosystemic gradient (PSG) to {fact:hvpg.lt-12-mmhg} can replace it. The evidence that CSPH has '
      + 'resolved is an HVPG {fact:gradient.lt-10-mmhg} off the drug or, less reliably, a low LSM. Source: Baveno VIII 7.16, 7.19.',
  },
  'summary-2': {
    title: 'Carvedilol from a bleed to recompensation',
    line: 'Carvedilol is started at CSPH and continued through ascites and varices. It is held for a persistent systolic {fact:carvedilol.hold.sbp}, MAP '
      + '{fact:carvedilol.hold.map} or HRS-AKI. After recompensation it is stopped once CSPH has resolved.',
  },
};
