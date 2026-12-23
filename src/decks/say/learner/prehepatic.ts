// Portal vein thrombosis: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const PREHEPATIC: Readonly<Record<string, LearnerFields>> = {
  clot: {
    title: 'Acute portal vein thrombosis',
    line: 'The portal pressure rises steeply upstream of the thrombus. Contrast CT defines the thrombus and shows any extension into the superior mesenteric vein, '
      + 'which risks mesenteric ischemia.',
    notes: 'Acute portal vein thrombosis presents with abdominal pain, sometimes with fever, or is found incidentally on imaging. The portal vein carries the '
      + 'blood of the intestine and the spleen to the liver. When a thrombus occludes the vein, this blood continues to arrive, and the pressure rises in all the '
      + 'veins upstream of the occlusion. ¶ When the thrombus extends into the superior mesenteric vein, blood cannot leave the intestine normally. The wall of '
      + 'the bowel becomes congested and edematous, its arterial perfusion decreases, and it can infarct. Mesenteric extension is therefore especially relevant '
      + 'in a patient with new abdominal pain, and clinical and radiological signs of intestinal ischemia are looked for. ¶ Doppler ultrasound is the first-line '
      + 'test. Multiphase CT also assesses local factors. The consultant needs to know which vessels are involved, how much of the lumen is occluded, and whether '
      + 'earlier imaging helps to date the thrombus. ¶ A cause is sought in every patient. The causes are a myeloproliferative neoplasm (tested with JAK2), an '
      + 'inherited thrombophilia, local inflammation (pancreatitis, appendicitis, diverticulitis), abdominal surgery and cirrhosis. Activated protein C normally '
      + 'limits the formation of thrombin by inactivating factor V. Factor V Leiden is resistant to this inactivation, so more thrombin forms in this patient, '
      + 'and the oral contraceptive further reduces the sensitivity to activated protein C. ¶ Without cirrhosis, recent portal vein thrombosis (PVT) rarely '
      + 'resolves spontaneously, and recanalization is more likely the earlier anticoagulation is started. Therapeutic anticoagulation is therefore started as '
      + 'soon as the diagnosis is made, and it is continued for {fact:anticoagulation.atleast-6-months}. Source: Baveno VIII 9.2, 9.4 to 9.8; Yuan 2026; Yadav '
      + '2026; Khizroeva 2025.',
  },
  'path-pvtocc': {
    title: 'Grades of portal vein occlusion on CT',
    line: 'On CT, the occlusion is graded by the remnant portal lumen. In this patient no lumen remains, which is a complete occlusion. A remnant lumen {>=50%} would '
      + 'be a minimal occlusion.',
    notes: 'Doppler ultrasound suggests the thrombus, and multiphase CT defines it. The VALDIG criteria express the remnant lumen (RL) as a percentage of the largest '
      + 'diameter of the vein. It is measured on CT or MRI in the portal venous phase, in a plane strictly perpendicular to the main portal vein. A partial '
      + 'occlusion is an RL under {fact:share.under-50-pct} but not 0%, and a complete occlusion is an RL of 0%. Source: Baveno VIII 9.2, 9.3.',
  },
  cath: {
    title: 'The HVPG and the PPG in prehepatic obstruction',
    line: 'The thrombus is prehepatic, so the wedged and free hepatic venous pressures (WHVP, FHVP) stay normal and the HVPG is {hvpg}. The PPG of {ppg} shows the '
      + 'resistance.',
    notes: 'The WHVP reflects the pressure in the sinusoids. The sinusoids lie downstream of the thrombus, so the WHVP remains normal however high the pressure rises '
      + 'in the portal vein. The FHVP is measured still farther downstream, so the difference between the two is also normal. '
      + '¶ The PPG spans the thrombus, and it rises with the portal pressure. It requires a direct measurement of the pressure in the portal vein, which is made by '
      + 'a transhepatic puncture, at TIPS, or by EUS. In practice the diagnosis is made on imaging, and a hemodynamic study is rarely needed.',
  },
  anticoag: {
    title: 'Early anticoagulation and recanalization',
    line: 'This patient is anticoagulated early in the course of the thrombosis and for {fact:interval.ge-6-months}. The vein recanalizes and the PPG falls to '
      + '{ppg}. With a normal liver the portal flow velocity is {pvVel}.',
    notes: 'In recent PVT without cirrhosis, treatment at a therapeutic dose is a strong recommendation, and so is the minimum duration. The thrombophilia workup '
      + 'should not delay it. Anticoagulation limits the growth of the thrombus, and the patient’s own fibrinolytic system lyses it over days to weeks when lysis is '
      + 'possible. '
      + '¶ Baveno VIII and AASLD 2024 give no recanalization rate, but EASL 2025 does. In a European prospective study of recent PVT without cirrhosis, '
      + 'anticoagulation recanalized the portal vein in 39%, the splenic vein in 80% and the superior mesenteric vein in 73%. Splenic vein obstruction and ascites '
      + 'predicted failure. In a retrospective study, recanalization was 62% when treatment began within a week of symptoms and under {fact:share.under-20-pct} when '
      + 'it began later. '
      + '¶ In this patient the thrombus clears completely over 6 months, and the cross-section at 6 months shows a fully patent lumen with no residual thrombus. '
      + 'This is the favorable case and is better than the average. If this patient’s thrombus is left untreated, the vein stays occluded and the varices enlarge '
      + '{fact:anticoagulation.within-6-months}. Splenomegaly and thrombocytopenia can also result from the portal hypertension. A network of venous channels then '
      + 'forms in or around the thrombosed portal vein, and this is called cavernous transformation (De Gaetano, PMID 7572494). Source: Baveno VIII 9.6, 9.8; '
      + 'Mogielnicki 2026.',
  },
  'path-pvtgrid': {
    title: 'Duration of anticoagulation',
    line: 'Her OCP use was a reversible risk factor. Homozygous factor V Leiden is a permanent major risk factor, so anticoagulation is continued long term at '
      + 'the therapeutic dose.',
    notes: 'Baveno VIII Fig. 5 applies to PVT without cirrhosis. It classifies the patient by two kinds of risk factor. A reversible factor counts if it provoked the '
      + 'thrombosis in the last 3 months. A permanent factor is either major or not major. The guideline gives thrombophilia and myeloproliferative neoplasm as '
      + 'examples of major permanent factors. Its supplement (Table S4) lists the factors, and only an isolated heterozygous factor V G1691A or factor II G20210A '
      + 'mutation is among the permanent factors that are not major. In that figure, blue cells mark a low risk of recurrence, gray cells an intermediate or '
      + 'undetermined risk, and red cells a high risk. '
      + '¶ A homozygous mutation remains after the contraceptive is stopped, and the resistance to activated protein C remains with it. This patient is therefore in '
      + 'the red cell whether or not the thrombosis was provoked, and the recommendation there is strong. With an isolated heterozygous mutation she would be in the '
      + 'not-major column, where long-term direct oral anticoagulants (DOACs) at a lower dose can be considered (a weak recommendation). '
      + '¶ Stopping can be considered after a reversible factor has resolved completely, when there is no permanent factor (a weak recommendation). An open vein '
      + 'alone does not end the treatment, and a permanent factor rules out an early stop. If the thrombus extended into the superior mesenteric or splenic vein and '
      + 'that vein is still occluded at 6 months, full-dose treatment may continue for 6 more months, because late recanalization can still happen (a weak '
      + 'recommendation). Source: Baveno VIII Fig. 5, Table S4, 9.5, 9.8, 9.9, 9.10a, 9.10b, 9.10c; Yadav 2026.',
  },
  cavernoma: {
    title: 'Cavernous transformation of the portal vein',
    line: 'In another patient, never anticoagulated, a cavernoma forms around the occluded vein. It is a network of porto-portal collaterals that carries the flow the '
      + 'trunk cannot. Varices also develop. They are looked for with endoscopy and treated as in cirrhosis, with a nonselective beta-blocker or band ligation.',
    notes: 'Cavernous transformation develops within weeks to months. The cavernoma does not carry enough flow to decompress the portal system, so the pressure in the '
      + 'splanchnic veins remains high. This pressure enlarges the varices and congests the spleen. The enlarged spleen holds more platelets, and thrombocytopenia '
      + 'follows. '
      + '¶ Collateral veins also develop around the extrahepatic bile ducts. When these pericholedochal collaterals are large, they can compress the bile duct, and '
      + 'this is called portal cholangiopathy. '
      + '¶ Long-term anticoagulation is advised when a thrombophilia persists. In children, PVT often follows umbilical vein catheterization or sepsis in infancy. '
      + 'Source: Pinto 2025.',
  },
  liver: {
    title: 'Liver and spleen stiffness in portal vein thrombosis',
    line: 'Liver stiffness (LSM) is {lsm} and the HVPG is normal, but spleen stiffness is {ssm}. Varices with normal liver stiffness indicate prehepatic or '
      + 'presinusoidal resistance.',
    notes: 'The thrombus lies outside the liver, and the parenchyma is spared. The albumin and the INR are therefore usually normal too, and hepatic '
      + 'decompensation is rare. The spleen drains into the portal system upstream of the thrombus, where the pressure is high. Its stiffness tracks the portal '
      + 'venous pressure and remains elevated. ¶ An LSM {fact:lsm.lt-10-kpa} with signs of portal hypertension should raise suspicion of vascular liver disease, '
      + 'which includes PVT, schistosomiasis and porto-sinusoidal vascular disorder (PSVD). Doppler or CT distinguishes PVT from the others. ¶ In PVT without '
      + 'cirrhosis, upper endoscopy (EGD) is performed at diagnosis. It can be omitted only when the spleen stiffness is {fact:ssm.spare}. In this patient the '
      + 'spleen stiffness is well above that, so EGD is indicated. Source: Baveno VIII 1.6, 9.11.',
  },
  base: {
    title: 'Risk of portal vein thrombosis in cirrhosis',
    line: 'This patient has CSPH, with a portal pressure of {pv} and a portal vein velocity of {pvVel}. Slower flow raises the risk of PVT, especially '
      + '{fact:flow.lt-15-cms}, and an elevated INR does not protect.',
    notes: 'PVT becomes more common as cirrhosis advances. The resistance within the liver increases, and collateral veins divert blood away from the portal vein, so '
      + 'the blood in the vein flows more slowly. Slow flow favors thrombosis. In one matched case-control study (Stine 2018, 50 pairs) it was the strongest of the '
      + 'local risk factors. A portal vein velocity {fact:flow.lt-15-cms} carried a hazard ratio of 6.0 for later PVT, and the patients who stayed free of it had '
      + 'faster flow. Abdominal surgery, especially splenectomy, adds to the risk. '
      + '¶ The liver synthesizes both procoagulant factors and natural anticoagulants. In cirrhosis the synthesis of both decreases, and the INR reflects only the '
      + 'fall in the procoagulant factors. The fall in protein C and antithrombin compensates for it, and this state is called rebalanced hemostasis. Many of the '
      + 'thrombi that form are partial. Source: Mantaka 2018; Prakash 2023; Lisman 2021.',
  },
  tumor: {
    title: 'Bland thrombus and tumor thrombus',
    line: 'Ultrasound shows the thrombus but does not show its nature. Contrast CT or MRI distinguishes the two, because a tumor thrombus enhances and expands '
      + 'the vein and a bland thrombus does not.',
    notes: 'The main portal vein is always examined on the 6-month surveillance ultrasound, because many thrombi are found there by chance. In this patient the '
      + 'vein is distended by echogenic material and has no flow. The grayscale image alone does not separate a bland thrombus from a tumor thrombus. ¶ A tumor '
      + 'thrombus is macrovascular invasion by hepatocellular carcinoma (HCC). Tumor tissue is supplied with arterial blood, and contrast reaches it in this '
      + 'blood. The most characteristic signs of tumor on contrast CT or MRI are unequivocal enhancing soft tissue within the vein and expansion of the vessel '
      + '(Cannella 2020, Diagn Interv Radiol 26:531, a review of the imaging). ¶ When the thrombus is tumor, the decision is about treating the cancer, and the '
      + 'anticoagulation described in the following sections does not apply. Those sections concern a bland thrombus. Source: Boccatonda 2024.',
  },
  gradients: {
    title: 'Partial portal vein thrombosis in cirrhosis',
    line: 'The thrombus fills over half of the lumen. The WHVP reflects the sinusoids downstream, so the HVPG stays near {hvpg} and the PPG rises to {ppg}.',
    notes: 'This patient now has two resistances in series. The cirrhosis raises the resistance of the sinusoids, and the thrombus adds a second, prehepatic '
      + 'resistance. A second, smaller pressure drop lies at the thrombus, beside the larger sinusoidal one. The pressure upstream of the thrombus rises, and the '
      + 'varices enlarge. '
      + '¶ The HVPG spans only the sinusoidal resistance, so it underestimates the portal pressure in this patient. A TIPS gradient is measured from the portal vein '
      + 'itself and includes both. '
      + '¶ On ultrasound a partial thrombus is echogenic material in the lumen with color flow around it. The blood passes through a narrower lumen at the thrombus, '
      + 'so its velocity there is higher. An occlusive thrombus shows no flow. Contrast CT or MRI follows. It is used first to exclude a tumor thrombus from HCC, '
      + 'which enhances in the arterial phase, and then to map any extension into the splenic and superior mesenteric veins, which guides treatment.',
  },
  carv: {
    title: 'Variceal prophylaxis before anticoagulation',
    line: 'This patient responds to carvedilol less than most patients. It still lowers his portal pressure from {pv@gradients} to {pv} and prevents first variceal '
      + 'bleeding, so anticoagulation can be started without waiting for a course of band ligation.',
    notes: 'Anticoagulation should be started early, because in vascular liver disease recanalization follows early treatment. The risk of variceal bleeding is reduced '
      + 'at the same time with a beta-blocker. A nonselective beta-blocker (NSBB) decreases the cardiac output and constricts the splanchnic arterioles, so less '
      + 'blood flows into the portal system and the portal pressure falls. In cirrhosis with CSPH, Baveno VIII recommends an NSBB, preferably carvedilol, regardless '
      + 'of varices, and a patient who takes one needs no screening EGD. '
      + '¶ Endoscopic variceal ligation (EVL) is for a patient who cannot take an NSBB. It takes several sessions and leaves post-banding ulcers that can bleed on '
      + 'anticoagulation. Source: Baveno VIII 3.15 and 3.18 for the NSBB, 8.10 for not delaying anticoagulation for band ligation, 9.6 for early anticoagulation; '
      + 'Brujats and Villanueva 2024.',
  },
  'carv-2': {
    title: 'Choice of anticoagulant by liver function',
    line: 'The anticoagulant is chosen by liver function. It is low-molecular-weight heparin, a vitamin K antagonist, or a DOAC. The DOAC is used in Child–Pugh A and '
      + 'with caution in B, but not in C.',
    notes: 'The choice depends on liver function because the pharmacokinetics of DOACs are altered in advanced liver disease. Source: Baveno VIII 3.15 and 3.18 for the '
      + 'NSBB, 8.10 for not delaying anticoagulation for band ligation, 9.6 for early anticoagulation; Zachariah 2024.',
  },
  untreated: {
    title: 'Indications for anticoagulation in cirrhosis',
    line: 'This thrombus fills more than half of the trunk. For a recent partial thrombus of this size Baveno VIII advises considering anticoagulation, and this '
      + 'patient receives it. When a smaller thrombus is left untreated, imaging is repeated {fact:imaging.within-6-weeks} and '
      + '{fact:anticoagulation.every-3-months} after that, and anticoagulation is started if the thrombus progresses. Main portal vein thrombosis that does not '
      + 'improve may need a TIPS.',
    notes: 'Baveno VIII advises this surveillance of an untreated PVT in cirrhosis, with anticoagulation if it progresses, especially in patients listed for transplant '
      + '(a weak recommendation). When an anticoagulant is chosen, the guideline names no preferred DOAC. It advises weighing age, frailty, renal function, '
      + 'decompensation and platelets <50K case by case. '
      + '¶ A TIPS gives the portal blood a path of low resistance to the hepatic vein. The flow through the portal vein increases, and this relief of stasis favors '
      + 'the resolution of the thrombus. When the main vein fails to improve, the procedure can be considered in patients with complications of portal hypertension '
      + 'and in transplant candidates. When anticoagulation is contraindicated, a TIPS may be considered first for those complications (a weak recommendation). '
      + 'Routine anticoagulation is not recommended after a TIPS. '
      + '¶ Variceal bleeding with PVT is managed as in patients without PVT. A TIPS with portal vein recanalization is for selected patients with ascites, '
      + 'documented progression or transplant candidacy. Source: Baveno VIII 5.45, 9.22, 9.23, 9.25, 9.26, 9.27, 9.28; Sancio 2025.',
  },
  'pvt-anticoag': {
    title: 'Six months of anticoagulation in cirrhosis',
    line: 'Anticoagulation can recanalize the portal vein {fact:anticoagulation.within-6-months}. In this patient the portal pressure falls to {pv}. The blood in the '
      + 'vein flows more slowly, at {pvVel}, because the cirrhotic liver resists inflow.',
    notes: 'Baveno VIII advises anticoagulation for transplant candidates with any PVT. It considers anticoagulation for recent partial ({fact:share.lt-50-pct} remnant '
      + 'lumen) or complete thrombosis of the main portal vein and for symptomatic PVT. Transplant candidates continue it until transplant, and other patients '
      + 'receive at least six months. '
      + '¶ When the thrombus clears, the prehepatic resistance disappears, but the cirrhosis and the slow portal flow remain, so a thrombus can form again. For this '
      + 'reason long-term use is considered whether or not the vein recanalizes. If anticoagulation is stopped, imaging at 1 month and then '
      + '{fact:anticoagulation.every-3-months} looks for recurrence or progression. '
      + '¶ In this patient the lumen is fully patent in cross-section at 6 months, which is faster than in most patients. Baveno VIII and the AASLD 2024 portal '
      + 'hypertension guidance give no recanalization rate for cirrhosis. EASL 2025 and the AASLD 2020 vascular guidance do. In a meta-analysis of 353 patients, '
      + 'anticoagulation gave recanalization in 71%, and the rate was 42% without it. Recanalization was complete in 53% with it and 33% without it, and the '
      + 'thrombus progressed in 9% and 33%. '
      + '¶ An individual-patient meta-analysis of 500 patients, most of whom had nonocclusive PVT, gave recanalization in 58% with anticoagulation and 33% without '
      + 'it. Anticoagulation also lowered all-cause mortality (subdistribution HR 0.6), independent of recanalization, and this is a reason to treat. The AASLD 2020 '
      + 'vascular guidance adds that PVT in cirrhosis recanalizes spontaneously in up to 40% (Northup, Hepatology 2021). Source: Baveno VIII 9.18 to 9.21; PMID '
      + '33219529.',
  },
  course: {
    title: 'Pressures during thrombosis and recanalization',
    line: 'The gap between the portal pressure and WHVP lines is the pressure drop across the thrombus. Imaging shows whether the vein has recanalized, and the HVPG '
      + 'does not.',
    notes: 'The figure plots the portal pressure, the WHVP, the FHVP and the HVPG at each step. When the thrombus forms, the portal pressure rises and the WHVP does '
      + 'not follow it, so the two lines separate. When the vein recanalizes, they approach each other again. In a patient this is followed with Doppler or CT, on '
      + 'the schedule given in the previous section. Source: Baveno VIII 9.21.',
  },
  relation: {
    title: 'Thrombus size, the PPG and the HVPG',
    line: 'The PPG barely changes until the thrombus fills half of the lumen. It then climbs steeply, to {ppg} at complete occlusion. The HVPG stays normal throughout '
      + 'and is {hvpg} at occlusion.',
    notes: 'The pressure gradient along a vessel is proportional to the flow and to the inverse fourth power of the radius. A small thrombus in the wide portal vein '
      + 'therefore adds little resistance, and the gradient hardly changes. When the remaining lumen is narrow, a small further decrease in its radius raises the '
      + 'resistance greatly, and the thrombus accounts for most of the pressure drop. Complete occlusion raises the PPG about sevenfold. '
      + '¶ Each point in the figure is the same normal liver with a thrombus that fills more of the portal vein lumen, and the PPG and the HVPG are on the same '
      + 'scale. No collaterals have formed yet, as in recent PVT. The steep part of the curve is the range of remnant lumen ({fact:share.lt-50-pct}) in which Baveno '
      + 'VIII considers anticoagulation for a recent partial thrombosis. Source: Baveno VIII 9.19; AASLD 2024 Table 1; Rössle 2026.',
  },
  summary: {
    title: 'Summary: portal vein thrombosis with and without cirrhosis',
    line: 'The resistance is prehepatic, so the HVPG barely changes. The PPG rises because the resistance is in the portal vein itself.',
    notes: 'Without cirrhosis, the LSM and the hepatic synthetic function are normal. The thrombus is treated with early anticoagulation, and the varices are managed '
      + 'as in cirrhosis.',
  },
  'summary-2': {
    title: 'Summary: portal vein thrombosis in cirrhosis',
    line: 'The resistance is prehepatic, so the HVPG barely changes. The PPG rises because the resistance is in the portal vein itself.',
    notes: 'In cirrhosis, PVT adds to the sinusoidal resistance without changing the WHVP. PVT is looked for on every surveillance ultrasound.',
  },
};
