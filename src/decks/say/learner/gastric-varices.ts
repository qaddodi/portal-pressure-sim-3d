// Gastric varices: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const GASTRIC_VARICES: Readonly<Record<string, LearnerFields>> = {
  classes: {
    title: 'Classification of gastric varices',
    line: 'Gastric varices are classified by location and by continuity with esophageal varices. The varix in this patient is isolated in the fundus (IGV1) and '
      + 'measures {gv}. There are no esophageal varices.',
    notes: 'Baveno VIII recommends the Sarin classification for every gastric varix. It is used to report the varices in the same way, to judge the bleeding risk and '
      + 'to choose the treatment. GOV1 extend from the esophagus along the lesser curvature and are managed like esophageal varices. GOV2 and IGV1 are the '
      + 'cardiofundal varices. They bleed less often than esophageal varices, but when they bleed, treatment failure, rebleeding and death are more common. Gastric '
      + 'varices are more common in prehepatic portal hypertension, above all with splenic vein thrombosis, so the finding of a gastric varix is an indication for '
      + 'contrast-enhanced CT or MRI. '
      + '¶ Before a first bleed, patients with gastric varices have CSPH and benefit from a nonselective beta-blocker (NSBB), particularly carvedilol. Baveno VIII '
      + 'wrote this statement for compensated cirrhosis, and the advice of AASLD also covers this patient, who has ascites. AASLD calls a cardiofundal varix high '
      + 'risk when it is ≥10 mm, when it has red wale marks, or when the patient is Child–Pugh B or C. The varix in this patient is just under that size, and her '
      + 'ascites places her in class B (score 9), which is sufficient. The treatment does not change, because she can take an NSBB. '
      + '¶ Local therapy (endoscopic cyanoacrylate, EUS-guided therapy or transvenous obliteration) may be considered for high-risk GOV2 or IGV1 varices only when '
      + 'an NSBB cannot be taken, in centers with expertise. There is little evidence for adding it to an NSBB. AASLD recommends neither TIPS nor balloon-occluded '
      + 'retrograde transvenous obliteration (BRTO) to prevent a first bleed. Source: Baveno VIII 3.21, 5.38; AASLD 40 to 42.',
  },
  shunt: {
    title: 'Drainage of fundal varices',
    line: 'Most fundal varices drain through a gastrorenal shunt into the [left renal vein](lrv). The shunt diverts portal flow from the cirrhotic liver, and the '
      + 'liver blood flow is {liver} of normal.',
    notes: 'The short and posterior gastric veins feed these varices. The spontaneous shunt often runs by way of the left inferior phrenic vein. AASLD notes that this '
      + 'system competes with the portal vein for blood. '
      + '¶ The veins of the gastric fundus have a large lumen, and they carry a large flow into the shunt. The wall stress of a varix is proportional to its radius '
      + 'and to its transmural pressure, so a wide varix has a high wall stress even at a modest gradient. According to AASLD, gastric varices form and bleed at a '
      + 'lower portal pressure than esophageal varices. '
      + '¶ The portal blood that flows through the shunt reaches the systemic circulation without passing through the liver, and this raises the risk of hepatic '
      + 'encephalopathy (HE). '
      + '¶ On contrast-enhanced CT or MRI, the collateral vessels are followed from the fundal varix to see where it drains and whether a gastrorenal shunt is '
      + 'present. This anatomy helps to determine which interventions are feasible, because BRTO uses the shunt as its route. Source: AASLD 2024; Giri 2026; Biswas '
      + '2026.',
  },
  bleed: {
    title: 'Initial treatment of a fundal bleed',
    line: 'The initial treatment is the same as for any variceal bleed. It consists of octreotide or terlipressin, ceftriaxone, restrictive transfusion and, after '
      + 'resuscitation, endoscopy {fact:endoscopy.within-12-hours} (sooner if unstable). Carvedilol blunts the heart rate ({hr}) as the blood pressure falls to '
      + '{map}. The NSBB is held during the bleed and in hypotension.',
    notes: 'She was already taking carvedilol when she bled. Blood loss activates the sympathetic nervous system, which normally raises the heart rate. Carvedilol '
      + 'blocks the beta-1 receptors of the heart, so the heart rate rises less, and a normal heart rate can mask a large bleed. '
      + '¶ Contrast-enhanced CT or MRI is a strong recommendation of Baveno VIII in every variceal bleed, because the map of the shunts and any thrombosis guide the '
      + 'choice of treatment. If the first measures fail, a gastric balloon (Linton–Nachlas or the gastric balloon of a Minnesota tube) bridges to definitive '
      + 'treatment. Source: Baveno VIII 5.30, 5.39; AASLD 43, 44; Garbuzenko 2024.',
  },
  gastric: {
    title: 'Algorithm for a fundal bleed',
    line: 'An IGV1 bleed is high risk. Coils with cyanoacrylate, or cyanoacrylate alone, control it. A TIPS as soon as possible, with or without embolization, is '
      + 'preferred (5.41).',
    notes: 'The figure shows the gastric half of the Baveno VIII algorithm for acute variceal bleeding (Fig. 3), applied to this patient. A GOV2 bleed is high risk '
      + 'too, and either one needs a team. Treatment has two phases that start in parallel, or as close together as possible. The acute phase stops the bleeding, '
      + 'and the definitive phase gives lasting control. EUS-guided coils are a weak recommendation, for experienced centers. '
      + '¶ The TIPS in the algorithm is the definitive phase. It needs Child–Pugh C <14, so classes A and B also qualify, with age {fact:tips.preemptive.trial-age}, a creatinine '
      + '{fact:creatinine.lt-3-mgdl} and no heart failure (the footnote of Fig. 3). It is not called preemptive, because that word and its Child–Pugh and HVPG '
      + 'criteria belong to esophageal and GOV1 bleeds. This patient is fit for a TIPS. '
      + '¶ When a TIPS is contraindicated, transvenous obliteration, endoscopic (including EUS-guided) or surgical methods follow after a team discussion that '
      + 'weighs the anatomy and the bleeding site. Source: Baveno VIII 5.31, 5.39, 5.40, 5.41.',
  },
  tips: {
    title: 'Cyanoacrylate and TIPS',
    line: 'After EUS-guided coils with cyanoacrylate, or cyanoacrylate alone, have controlled the bleeding, a TIPS as soon as possible prevents rebleeding. The '
      + 'portosystemic gradient (PSG) falls to {ppg} and the fundal varix to {gv}.',
    notes: 'Cyanoacrylate is a liquid that polymerizes when it comes into contact with blood. It becomes solid inside the varix and closes the lumen. Baveno VIII '
      + 'judges conventional cyanoacrylate injection and EUS-guided therapy about equally effective at achieving hemostasis. EUS-guided coils with cyanoacrylate may '
      + 'obliterate more varices and reduce late rebleeding in experienced centers. '
      + '¶ The cyanoacrylate does not lower the portal pressure. A TIPS lowers it, because portal blood flows through the stent to the systemic veins. According to '
      + 'AASLD, embolizing the varix at the same time lowers rebleeding and encephalopathy. The fundal varix is measured just after the TIPS and has shrunk only a '
      + 'little. A varix becomes smaller over weeks or longer after the gradient falls. '
      + '¶ For gastric varices, AASLD 2024 does not require a beta-blocker once the PSG is {fact:hvpg.lt-12-mmhg}. The TIPS also diverts portal blood from the '
      + 'liver, and for this reason HE follows some shunts. Source: Baveno VIII 5.40, 5.41; AASLD 2024; Chen 2026.',
  },
  brto: {
    title: 'Balloon-occluded retrograde transvenous obliteration',
    line: 'When a TIPS is contraindicated and the varix drains through a gastrorenal shunt, balloon-occluded retrograde transvenous obliteration (BRTO) closes the '
      + 'shunt from the left renal vein. The varix is obliterated ({gv}), but the PPG rises to {ppg}.',
    notes: 'The inflated balloon stops the flow in the shunt, and sclerosant is injected behind it until it fills the fundal varix. The sclerosant injures the '
      + 'endothelium, and the shunt and the varices behind it thrombose. In classic BRTO the balloon stays inflated for hours while the sclerosant sets. '
      + '¶ The shunt was an outflow for portal blood. After it is occluded, more blood flows to the liver through the portal vein, and the portal pressure rises. '
      + 'The higher pressure can worsen ascites and esophageal varices. '
      + '¶ Baveno VIII keeps transvenous obliteration for patients in whom a TIPS is contraindicated. AASLD lists it with cyanoacrylate and TIPS as a first-line '
      + 'option. AASLD prefers retrograde obliteration when a TIPS is contraindicated, and favors it with HE, a MELD-Na >20 or a FIPS >0.92. A TIPS is favored '
      + 'instead with ascites, large esophageal varices or portal vein thrombosis. This patient has ascites, so BRTO is her second choice. Source: Baveno VIII 5.41; '
      + 'AASLD 45; Masood 2023; Waguri 2021.',
  },
  'brto-2': {
    title: 'Follow-up after BRTO',
    line: 'In some patients the esophageal varices grow as the PPG rises. In this patient they stay {varix} at this gradient, and repeat endoscopy follows.',
    notes: 'In case series esophageal varices worsen in about a third of patients, over months to years.',
  },
  variants: {
    title: 'Other methods of closing the shunt',
    line: 'Plug-assisted retrograde transvenous obliteration (PARTO, shown) uses a vascular plug and gelatin sponge. Coil-assisted retrograde transvenous obliteration '
      + '(CARTO) uses coils and gelatin sponge, and balloon-occluded antegrade transvenous obliteration (BATO) works from the portal side. Each obliterates the '
      + 'varix ({gv}), and the PPG rises to {ppg} as after BRTO.',
    notes: 'AASLD 2024 names PARTO, CARTO and BATO as variants of BRTO. The same gastrorenal shunt is closed in all three, so the fundal varix and the PPG in this '
      + 'patient follow the same course as after BRTO. '
      + '¶ In PARTO a vascular plug (an Amplatzer-type plug) is opened in the shunt near the renal vein, and the varix is filled behind it with gelatin sponge and '
      + 'contrast. No sclerosant is used and no balloon is held up for hours, so the case can be shorter. In the series by Cho, bleeding control and technical '
      + 'success were similar to those of BRTO. The drawbacks were a larger sheath, less often complete obliteration on follow-up CT, and more post-embolization '
      + 'syndrome. The series was retrospective, came from a single center, and left the choice of technique to the operator, so it cannot say which is better. A '
      + 'shunt too wide for the largest plug cannot be treated in this way (Yamamoto 2020). '
      + '¶ In CARTO coils are packed into the shunt first, in place of a balloon, and stay there, and the varix is filled with gelatin sponge (Lee 2014). CARTO-II '
      + 'uses sclerosant and coils. A balloon catheter is still used, and the coils go in after the sclerosant to keep it from escaping, so the balloon comes out '
      + 'sooner than in classic BRTO. The evidence is a retrospective single-center series that had no head-to-head comparison with BRTO or PARTO (Yamamoto 2020). '
      + '¶ BATO is used when the gastrorenal shunt cannot be catheterized retrograde, because it is too large, too tortuous or has no usable outflow. The catheter '
      + 'is passed through the liver into the right portal vein, along the portal and splenic veins and into the feeding short gastric vein. A balloon occludes the '
      + 'feeding vein, and sclerosant fills the varices. '
      + '¶ Ascites can worsen and esophageal varices can grow after each of these procedures, so a surveillance endoscopy follows. Source: AASLD 2024; Cho et al., J '
      + 'Belg Soc Radiol 2025; Yamamoto et al., Cardiovasc Intervent Radiol 2020; Lee et al. 2014; Saad, Tech Vasc Interv Radiol 2012, PMID 23021832.',
  },
  svt: {
    title: 'Splenic vein thrombosis',
    line: 'When the [splenic vein](sv) is thrombosed, the outflow from the spleen is diverted through the short gastric veins into fundal varices of {gv}. The portal '
      + 'vein pressure remains {pv}.',
    notes: 'Pancreatitis, a pseudocyst or a pancreatic tumor can cause splenic vein thrombosis. The splenic artery is still patent, and blood continues to enter the '
      + 'spleen. The pressure rises upstream of the thrombus, and the collaterals that carry this blood dilate. The portal vein lies beyond the thrombus, and its '
      + 'pressure stays normal. '
      + '¶ Only the splenic side of the portal system is hypertensive, so the condition is called left-sided or sinistral portal hypertension. It produces fundal '
      + 'varices with a normal liver and often no esophageal varices. AASLD advises looking for splenic vein thrombosis whenever gastric varices are found. '
      + '¶ Doppler of the splenic vein at the thrombus shows no flow. The spleen stiffness is high because the splenic venous outflow is obstructed. The pancreatic '
      + 'cause is treated as well. Source: AASLD 40, 47; Kim 2016.',
  },
  eusglue: {
    title: 'EUS-guided coils and cyanoacrylate',
    line: 'Transgastric EUS guides coils and cyanoacrylate into the bleeding fundal varix. The varix is obliterated and now measures {gv}. The splenic vein remains '
      + 'thrombosed, so the splenic venous pressure stays high.',
    notes: 'The echoendoscope locates the varix through the gastric wall with color Doppler. A 19-gauge needle enters the varix, and coils are deployed through the '
      + 'needle and coil within it. Cyanoacrylate is then injected over the coils and forms a cast. Doppler then shows no flow in the varix. In this patient the '
      + 'gastrorenal shunt stays open, and the portal vein pressure does not change. Source: Baveno VIII 5.40; AASLD 2024.',
  },
  splenectomy: {
    title: 'Treatment of the spleen',
    line: 'Cyanoacrylate obliterated the varix and left its cause untreated. Removing or partially embolizing the spleen decompresses the splenic bed, so fundal '
      + 'varices do not recur and the platelet count, {plt} now, rises.',
    notes: 'When the spleen is removed, or when part of its arterial supply is embolized, less blood enters the obstructed splenic vein. The pressure in the short '
      + 'gastric veins falls. Fewer platelets are held in the spleen, and the platelet count in the blood rises. '
      + '¶ AASLD advises that bleeding gastric varices from isolated splenic vein thrombosis be considered for splenectomy, a splenic vein stent or splenic artery '
      + 'embolization. A TIPS decompresses the portal vein, so it does not relieve hypertension that is confined to the splenic venous outflow. '
      + '¶ Partial splenic embolization infarcts half to two thirds of the splenic parenchyma through a catheter in the splenic artery. Pain and fever for a few '
      + 'days are common afterward, and splenic abscess and portal vein thrombosis are rarer. Splenectomy carries real risk. Blood is stagnant in the splenic vein '
      + 'stump after the operation, and splenic and portal vein thrombosis is common, so imaging for thrombosis follows in the weeks after it. Source: AASLD 47; Kim '
      + '2016.',
  },
  relation: {
    title: 'Fundal and esophageal varices with the shunt open and closed',
    line: 'With the gastrorenal shunt (GRS) open, the fundal varix grows with the HVPG, here to {gv}. After the GRS is occluded, the fundal varix stays small and the '
      + 'esophageal varix grows instead.',
    notes: 'Each point in the figure is the same liver, with a gastrorenal shunt, at a different degree of cirrhosis, after 120 days at steady state. The varix '
      + 'diameters are plotted against the HVPG. The solid line is the shunt open, with part of the portal flow leaving through it, and the dashed lines are '
      + 'the shunt occluded by BRTO. The ring is the patient with the 9 mm fundal varix, with the shunt open. The other two rings show the effect of closing the '
      + 'shunt at the same HVPG. '
      + '¶ After BRTO the fundal varix falls under {fact:varix.none}, too small to count as a varix, at every HVPG. In the figure the esophageal varix then ranges '
      + 'from none (under {fact:varix.none}) to 9.2 mm. AASLD 2024 notes that BRTO can bring more ascites and bleeding from esophageal varices, and this is the '
      + 'reason for the surveillance endoscopy. Real patients vary far more than this single liver does. Source: Baveno VIII 5.41; AASLD 2024.',
  },
  summary: {
    title: 'Summary of treatment',
    line: 'In cirrhosis, cyanoacrylate stops a fundal bleed and a TIPS prevents the next. If a TIPS is contraindicated, the team chooses BRTO, endoscopic or surgical '
      + 'methods by the anatomy of the shunt and the bleeding site. In isolated splenic vein thrombosis, coils and cyanoacrylate stop the bleeding, and splenectomy '
      + 'treats the cause.',
    notes: 'The class of the varix and the anatomy of its shunt determine the treatment. GOV1 are treated as esophageal varices. Cardiofundal varices are treated with '
      + 'an NSBB before a bleed, and a TIPS is preferred after one.',
  },
  'summary-2': {
    title: 'Treatment when a TIPS is contraindicated',
    line: 'In cirrhosis, cyanoacrylate stops a fundal bleed and a TIPS prevents the next. If a TIPS is contraindicated, the team chooses BRTO, endoscopic or surgical '
      + 'methods by the anatomy of the shunt and the bleeding site. In isolated splenic vein thrombosis, coils and cyanoacrylate stop the bleeding, and splenectomy '
      + 'treats the cause.',
    notes: 'A TIPS lowers every pressure and diverts portal flow from the liver, so the HE risk rises. BRTO preserves that flow and lowers the risk, but the PPG and '
      + 'the esophageal varix rise.',
  },
  'summary-3': {
    title: 'Splenic vein thrombosis, coils with cyanoacrylate',
    line: 'In cirrhosis, cyanoacrylate stops a fundal bleed and a TIPS prevents the next. If a TIPS is contraindicated, the team chooses BRTO, endoscopic or surgical '
      + 'methods by the anatomy of the shunt and the bleeding site. In isolated splenic vein thrombosis, coils and cyanoacrylate stop the bleeding, and splenectomy '
      + 'treats the cause.',
    notes: 'Fundal varices in a patient with a normal liver point to splenic vein thrombosis.',
  },
  'summary-4': {
    title: 'Splenic vein thrombosis, treatment of the cause',
    line: 'In cirrhosis, cyanoacrylate stops a fundal bleed and a TIPS prevents the next. If a TIPS is contraindicated, the team chooses BRTO, endoscopic or surgical '
      + 'methods by the anatomy of the shunt and the bleeding site. In isolated splenic vein thrombosis, coils and cyanoacrylate stop the bleeding, and splenectomy '
      + 'treats the cause.',
    notes: 'The hypertension in these patients is relieved at the spleen or the splenic vein. Source: Baveno VIII 5.41; AASLD 47.',
  },
};
