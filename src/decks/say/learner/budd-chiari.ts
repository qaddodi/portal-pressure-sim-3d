// Budd–Chiari's Lecture notes in the manner of a physiology textbook (Mohammad's card, 22 Dec 2026; docs/decisions.md). The slides and the Presenter view keep the talk's own words.
import { factText } from '../../../clinical/facts.ts';
import type { LearnerFields } from '../learner.ts';

export const BUDD_CHIARI: Readonly<Record<string, LearnerFields>> = {
  'budd-chiari/bcs': {
    title: 'Obstruction of the hepatic venous outflow',
    line: 'When the [hepatic veins](hv) are occluded, the liver becomes congested. In this patient the portal pressure rises to {pv}, and {asc} of ascites accumulates.',
    notes: 'Budd–Chiari syndrome (BCS) is obstruction of the hepatic venous outflow at any level from the small hepatic veins to the cavoatrial junction, where '
      + 'the inferior vena cava (IVC) enters the right atrium, '
      + 'and it is the preferred name for any obstruction of the hepatic venous outflow tract. It is secondary when a vein is compressed from outside '
      + 'or when a tumor or parasite obstructs the lumen, and primary otherwise. In this patient all three hepatic veins are occluded. '
      + '¶ Blood from the portal vein and the hepatic artery flows through the hepatic sinusoids and leaves the liver through the hepatic veins. '
      + 'The normal pressure in the sinusoids is only about 5 mmHg. When the hepatic veins are occluded, blood continues to enter the sinusoids '
      + 'but can leave only through small collateral veins, and the sinusoids become congested. The sinusoidal pressure rises. The portal pressure rises with it, '
      + 'because blood flows from the portal vein into the sinusoids only when the portal pressure is higher than the sinusoidal pressure. '
      + 'In this patient the portal pressure is {pv} (normal, 5 to 10 mmHg). The congestion also enlarges the liver, which is why he has tender hepatomegaly. '
      + '¶ The increase in sinusoidal pressure causes ascites because the hepatic sinusoids are highly permeable to protein. In most other capillaries the plasma proteins '
      + 'remain in the blood, and their colloid osmotic pressure, about 25 mmHg, opposes the filtration of fluid. In the hepatic sinusoids the proteins pass through '
      + 'the fenestrae into the space of Disse, so the colloid osmotic pressure is almost the same on both sides of the sinusoidal wall. '
      + 'Therefore, when the sinusoidal pressure increases, fluid filters into the liver tissue with little osmotic force to oppose it. '
      + '¶ The hepatic lymphatics return this fluid to the blood, and lymph flow increases as filtration increases. When filtration exceeds the capacity of the lymphatics, '
      + 'the excess fluid passes through the surface of the liver into the peritoneal cavity. In animals, raising the hepatic venous pressure from 6 to 11 mmHg '
      + 'almost tripled the flow of fluid through the liver surface. Because this fluid is filtered through the sinusoids, the ascites in BCS can have a high protein concentration. '
      + 'The loss of fluid into the peritoneal cavity also decreases the effective arterial blood volume, and the kidneys respond by retaining sodium and water. '
      + 'The plasma volume is restored, filtration continues, and more ascites forms. '
      + '¶ Vascular liver diseases in adults without cirrhosis often have one or more causes, which may be occult, so the work-up is thorough. '
      + 'Source: Baveno VIII 8.3, 8.21 to 8.23; Witte and Witte 1969; Levitt and Levitt 2012; Dongaonkar 2018; Montes López 2025; Amjad and Thuluvath 2026.',
  },
  'budd-chiari/dx': {
    title: 'Diagnosis',
    line: 'BCS is considered in any acute, acute-on-chronic or chronic liver disease. Imaging that shows the obstructed vein or collaterals makes the diagnosis without a biopsy. '
      + 'An enlarged [caudate lobe](caudate) supports it.',
    notes: 'The presentation is highly variable because it depends on how many veins are occluded and how rapidly the occlusion develops. '
      + 'When all the veins are occluded rapidly, few collateral veins have formed, and severe congestion and ascites develop early. '
      + 'When the occlusion develops slowly, collateral veins carry part of the blood out of the liver, and the symptoms are milder. '
      + '¶ Blood cannot flow normally through an occluded hepatic vein, and Doppler ultrasound shows that the flow in the vein is absent or reversed. '
      + 'Collateral veins on imaging are evidence of BCS only when no hepatic vein is patent. A biopsy is reserved for suspected disease of the small hepatic veins, '
      + 'when imaging finds no obstruction of a large vein. '
      + '¶ The caudate lobe drains directly into the IVC through its own short veins. When the three main hepatic veins are occluded, '
      + 'blood continues to flow through the caudate lobe, and the lobe hypertrophies while the congested parts of the liver atrophy. '
      + 'An enlarged caudate lobe therefore supports the diagnosis, but it is not itself diagnostic. '
      + 'This is a clinical imaging sign, not a Baveno VIII statement. Source: Baveno VIII 8.24 to 8.27; Amjad and Thuluvath 2026.',
  },
  'budd-chiari/cause': {
    title: 'Causes of hepatic vein thrombosis',
    line: 'There may be one cause or several, and some are occult. The tests are for thrombophilia, antiphospholipid antibodies, JAK2 V617F (then CALR and bone marrow) '
      + 'and paroxysmal nocturnal hemoglobinuria. The patient is also asked about hormones.',
    notes: 'A thrombus forms in a vein when the blood flow is slow, when the blood is hypercoagulable, or when the vessel wall is injured. '
      + 'In polycythemia vera the number of red blood cells is increased, and this increases the viscosity of the blood. The viscous blood flows more slowly through the veins, '
      + 'and platelets are activated more readily at the vessel wall. Both effects favor thrombosis. '
      + '¶ This patient is already known to have polycythemia vera, but finding one cause does not end the search. In adults without cirrhosis, '
      + 'vascular liver diseases are often associated with one or more causes, which may be occult at presentation, and Baveno VIII makes a strong recommendation '
      + 'for a comprehensive work-up. The European Association for the Study of the Liver (EASL) lists the tests in its 2025 guideline. '
      + 'Inherited and acquired thrombophilia is tested with protein S, protein C, antithrombin, factor V Leiden, the prothrombin gene variant '
      + 'and antiphospholipid antibodies, which are repeated later if they are positive. A myeloproliferative neoplasm is tested first with JAK2 V617F, then '
      + 'with CALR if JAK2 V617F is negative, '
      + 'and then with bone marrow histology and referral to a hematologist. Paroxysmal nocturnal hemoglobinuria and autoimmune disorders are also considered. '
      + 'Oral contraceptives and pregnancy are risk factors, and for this reason women with vascular liver disease are counseled on nonestrogen contraception. '
      + '¶ The cause also changes the treatment. In a patient with a myeloproliferative neoplasm, anticoagulation is continued indefinitely and the neoplasm is treated. '
      + 'Source: Baveno VIII 8.3, 8.15; EASL 2025, vascular liver diseases; Grenier 2024.',
  },
  'budd-chiari/ladder': {
    title: 'Order of treatment',
    line: 'Baveno VIII sets four steps in order: anticoagulation, recanalization, transjugular intrahepatic portosystemic shunt (TIPS) and liver transplant. '
      + 'Each is added only when the previous step is insufficient.',
    notes: 'Anticoagulation prevents the thrombus from extending. Recanalization restores the flow of blood through a hepatic vein. A TIPS leaves the hepatic veins occluded '
      + 'and decompresses the liver through a new channel between the portal vein and the systemic veins. Liver transplant replaces the congested liver. '
      + '¶ When anticoagulation is insufficient, the next question is whether the hepatic venous outflow can be restored directly. A short focal stenosis may '
      + 'be amenable to percutaneous recanalization '
      + 'by interventional radiology, with or without a stent, and such stenoses are sought and treated. When the occlusion is diffuse, there is no short segment to open. '
      + 'If medical management is insufficient and recanalization is not an option or has failed, a TIPS is the next step. '
      + '¶ Acute liver failure can develop when the hepatic veins are occluded so rapidly that few collateral veins have formed. The congestion and hypoxia '
      + 'then cause extensive necrosis of hepatocytes. '
      + 'Baveno VIII makes a strong recommendation that this patient is considered for urgent liver transplant, with a salvage TIPS placed if possible, regardless of listing. '
      + 'In all other patients the steps are taken one at a time. '
      + 'Source: Baveno VIII 8.31, 8.33, 8.34, 8.37; Amjad and Thuluvath 2026.',
  },
  'budd-chiari/anticoag': {
    title: 'Anticoagulation',
    line: 'Anticoagulation is started as soon as the diagnosis is made. After two months the portal pressure in this patient is {pv}, and {asc} of ascites remains.',
    notes: 'Anticoagulation prevents the thrombus from extending, but it does not recanalize the three veins that are already occluded. The resistance to the outflow of blood '
      + 'from the liver therefore remains high, and the sinusoidal pressure and the portal pressure change very little. Filtration into the liver tissue '
      + 'continues, and the ascites remains. '
      + 'For this reason the next step in this patient is angioplasty and stenting. '
      + '¶ Anticoagulation should not be postponed to wait for endoscopic prophylaxis of variceal bleeding, because the thrombus can extend during the delay. '
      + 'Therapeutic anticoagulation is continued long term. It is also continued after a liver transplant, because thrombosis can recur. '
      + 'Source: Baveno VIII 8.10, 8.32; Amjad and Thuluvath 2026.',
  },
  'budd-chiari/agent': {
    title: 'Choice of anticoagulant',
    notes: 'The type of vascular liver disease does not determine the anticoagulant. The choice depends on the complications of each drug and on how the '
      + 'patient’s condition changes its safety. '
      + '¶ Heparin binds to platelet factor 4 in the blood, and some patients form antibodies against this complex. The antibodies activate platelets, '
      + 'which causes thrombosis and decreases the platelet count. This is heparin-induced thrombocytopenia. For this reason unfractionated heparin is '
      + 'generally not recommended and is reserved for special situations, '
      + 'such as a GFR <30 mL/min or an upcoming invasive procedure. '
      + '¶ A DOAC may be used after LMWH, with the exceptions listed above. In advanced liver disease the pharmacokinetics of these drugs are altered, and '
      + 'Child–Pugh C is one of the exceptions. '
      + '¶ Vitamin K antagonists cross the placenta, and there is preclinical evidence that DOACs also cross it. LMWH does not. '
      + 'Therefore, a vitamin K antagonist or DOAC is stopped as soon as a pregnancy is detected and is replaced with therapeutic LMWH for the pregnancy. '
      + '¶ The anticoagulation plan is reviewed regularly. Band ligation can be performed without interrupting heparin or a vitamin K antagonist. '
      + 'Source: Baveno VIII 8.4 to 8.7, 8.10, 8.11, 8.16; Almeqdadi 2018; Amjad and Thuluvath 2026; Zachariah 2024. '
      + 'The LMWH start and the DOAC exceptions are weak recommendations, and the change in pregnancy is strong.',
  },
  'budd-chiari/stent': {
    title: 'Recanalization of a short stenosis',
    line: 'A short stenosis amenable to angioplasty is sought. If a stent opens the right hepatic vein, the portal pressure falls to {pv} and the ascites to {asc} after two months.',
    notes: 'A short stenosis of a hepatic vein or of the IVC is treated by angioplasty, usually with stenting, and anticoagulation is continued. '
      + '¶ One patent hepatic vein can drain the whole liver. Collateral veins connect the obstructed regions with the region that drains into the open vein, '
      + 'and blood from the other regions flows through them to the stent. When this outflow is restored, the sinusoidal pressure falls and the portal pressure falls with it. '
      + 'Less fluid filters into the liver tissue, and the lymphatics can again return all of it to the blood. No new ascites forms, and the ascites already '
      + 'in the peritoneal cavity is gradually absorbed. '
      + '¶ In this patient the right hepatic vein is still open through the stent after two months. In most patients the recovery is slower. '
      + 'Source: Baveno VIII 8.31, 8.33; Levitt and Levitt 2012; Montes López 2025.',
  },
  'budd-chiari/shunt': {
    title: 'Decompression through a shunt',
    line: 'If no hepatic vein can be opened, a TIPS is the next step (Baveno VIII 8.34). The shunt then runs from the IVC through the [caudate lobe](caudateLobe), '
      + 'a DIPS, and the portal pressure falls to {pv}.',
    notes: 'When medical management is insufficient and recanalization is not an option or has failed, a TIPS is recommended. A standard TIPS runs from a hepatic '
      + 'vein to the portal vein. '
      + 'When no hepatic vein is usable, the stent is placed from the IVC to the portal vein, and this is called a direct intrahepatic portosystemic shunt (DIPS). '
      + '¶ The hepatic veins remain occluded after the shunt is placed, and blood leaves the liver by another route. The shunt has a low resistance, so most '
      + 'of the portal blood flows through it to the IVC and less enters the congested sinusoids. Blood that reaches the sinusoids from the hepatic artery can '
      + 'leave them through the portal vein and the shunt, and in this way the portal vein becomes the hepatic outflow tract. '
      + 'The sinusoidal pressure falls, less fluid filters into the liver tissue, and the ascites resolves. '
      + '¶ The shunt also diverts portal flow from the liver. Portal blood carries ammonia from the intestine, and the ammonia that passes through the shunt '
      + 'reaches the systemic circulation without first passing through the liver. Patients are therefore monitored for hepatic encephalopathy, as after any portosystemic shunt. '
      + 'Source: Baveno VIII 8.34, which names TIPS and not DIPS; Amjad and Thuluvath 2026; Xu 2025.',
  },
  'budd-chiari/response': {
    title: 'Assessment of the response to treatment',
    line: 'Improvement is shown by slower reaccumulation of ascites and by falling bilirubin, creatinine and INR. After the DIPS, {asc} of ascites remains.',
    notes: 'Each of these markers reflects one effect of the decrease in sinusoidal pressure. The ascites reaccumulates more slowly because less fluid filters into the liver tissue. '
      + 'The creatinine falls because the effective arterial blood volume increases, and the renal blood flow increases with it. The bilirubin and the INR '
      + 'fall as the congestion and hypoxia resolve and the hepatocytes recover '
      + 'their ability to excrete bilirubin and to synthesize clotting factors. '
      + `¶ The markers are evaluated periodically, for example ${factText('interval.every-2-weeks')}. The INR is used only when it is elevated. `
      + 'It cannot be used in patients on a vitamin K antagonist, because the drug itself raises the INR by inhibiting the synthesis of factors II, VII, IX and X. '
      + 'Factor V does not depend on vitamin K, and in these patients a rising factor V replaces the INR as the sign of recovery. '
      + '¶ Prognostic scores are available, but they are for research and should not decide an individual patient’s management on their own. '
      + 'Source: Baveno VIII 8.35, 8.36; Islam 2022; Montes López 2025. The periodic evaluation is a strong recommendation.',
  },
  'budd-chiari/hcc': {
    title: 'Nodules and hepatocellular carcinoma',
    line: `Nodules are frequent in chronic BCS and mostly benign, but hepatocellular carcinoma (HCC) occurs. Surveillance is imaging and AFP about ${factText('afp.every-6-months')}.`,
    notes: 'In chronic BCS the flow of portal blood is decreased in the congested parts of the liver, and the flow of hepatic arterial blood increases to compensate. '
      + 'Hepatocytes proliferate in the regions that still have venous drainage, and they form regenerative nodules. These nodules receive mostly arterial blood, '
      + 'so they enhance in the arterial phase of CT and MRI. '
      + '¶ HCC also enhances in the arterial phase, and a benign nodule can look the same as HCC on imaging. For this reason the LI-RADS classification, which '
      + 'is used in cirrhosis, cannot be applied. '
      + 'MRI with a hepatobiliary contrast agent helps to distinguish benign from malignant lesions, and a lesion suspected to be HCC needs histological confirmation. '
      + '¶ The 6-month interval is proposed by analogy with cirrhosis. An AFP over 15 ng/mL raises suspicion of HCC. '
      + 'Source: Baveno VIII 8.28 to 8.30; Rizzetto 2023; García-Criado 2024.',
  },
  'budd-chiari/summary': {
    title: 'Summary of treatment',
    line: 'Anticoagulation comes first, and a stent treats a short stenosis. A TIPS or DIPS decompresses the liver when no vein can be recanalized, and transplant follows treatment failure.',
    notes: 'The portal pressure in BCS depends on the resistance to the outflow of blood from the liver. '
      + 'Anticoagulation prevents the thrombus from extending and lowers the pressure in this patient only slightly. '
      + 'A stent in one hepatic vein can decompress the whole liver, and a shunt can decompress it when no vein can be opened. In both cases the ascites '
      + 'resolves because the sinusoidal pressure falls. '
      + '¶ Acute liver failure is the other indication for liver transplant. The response to treatment is assessed on ascites, bilirubin, creatinine and INR, '
      + `and chronic disease needs HCC surveillance ${factText('surveillance.every-6-months')}.`,
  },
};
