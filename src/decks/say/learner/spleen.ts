// The spleen in portal hypertension: the printed Lecture notes in the manner of a physiology textbook, the text Mohammad approved on 23 Dec 2026
// (/mnt/project-files/new-talks-notes-23dec/notes/spleen.md). The slides keep the talk's own words; a model reading is a token, never typed.
import type { LearnerFields } from '../learner.ts';

export const SPLEEN: Readonly<Record<string, LearnerFields>> = {
  flow: {
    title: 'Splenic blood flow and the portal vein',
    vignette: 'A 58-year-old woman with cirrhosis from metabolic dysfunction-associated steatohepatitis (MASH) has a 2.2 cm hepatocellular carcinoma. She bled from '
      + 'esophageal varices a year ago and takes carvedilol after completing band ligation. She is Child–Pugh class A without ascites. Her platelet count is '
      + '{plt}, her spleen is {spleen} long, and her hepatic venous pressure gradient (HVPG) is {hvpg}.',
    line: 'The normal spleen receives about 170 mL of blood per minute and returns it to the portal vein. It supplies about one fifth of portal flow, and its '
      + 'pressure cannot fall below portal pressure.',
    notes: 'In 22 healthy people studied with inhaled xenon-133, total splenic blood flow was about 170 mL/min. Portal vein flow in 45 healthy people lying supine'
      + ' averaged 864 mL/min by Doppler ultrasound. The spleen therefore supplies about one fifth of portal flow at rest. This fraction is an estimate, '
      + 'because the two flows were measured in different people by different methods. It is the flow through the tissue of the spleen itself. The splenic '
      + 'artery also supplies part of the pancreas and the stomach, and four-dimensional flow magnetic resonance imaging in 21 healthy adults measured about '
      + '440 mL/min in that artery. The figure shows the flow in the vessel. ¶ Splenic venous blood enters the portal vein directly. While blood '
      + 'flows from the spleen to the liver, the pressure in the spleen must be at least as high as the pressure in the portal vein. For this reason splenic '
      + 'pressure rises with portal pressure whether the obstruction lies in the portal vein, the liver or the hepatic veins. Obstruction of the splenic vein '
      + 'alone raises the pressure in the spleen and leaves portal pressure normal (see "Gastric varices"). ¶ A high venous pressure also changes the route '
      + 'that blood takes through the organ. In isolated cat spleens perfused at a normal venous pressure, part of the flow crossed by a fast route and the '
      + 'rest passed slowly through the red pulp, the meshwork of sinuses and cords that makes up most of the spleen. When the venous pressure was raised to 25'
      + ' cm H2O, about 18 mmHg, the fast route was lost and all the blood appeared to pass through the pulp. The investigators presumed that the same happens '
      + 'in portal hypertension. ¶ Splenic flow sets the number of platelets held in the spleen. In seven healthy men a platelet took 11.5 minutes to cross the'
      + ' organ. An infusion of epinephrine reduced splenic flow from 7.0% to 1.3% of the blood volume per minute, and the splenic pool of platelets became '
      + 'smaller. Source: Huchzermeyer 1977, PMID 411664; Brown 1989, PMID 2653973; Levesque 1980, PMID 7419954; Wadenvik 1987, PMID 3676107.',
  },
  enlargement: {
    title: 'Enlargement of the spleen',
    line: 'Congestion, growth of lymphoid tissue, new vessels and fibrosis all enlarge the spleen in portal hypertension. Spleen size follows portal flow more '
      + 'closely than it follows the pressure gradient.',
    notes: 'Venous congestion was long taken as the full explanation for the large spleen of portal hypertension. Rats with a ligated portal vein show that growth'
      + ' of tissue contributes as well. Their spleens were congested, and the lymphoid tissue was also enlarged and overactive, with new vessels and new '
      + 'fibrous tissue. A signaling protein called mTOR, which promotes the growth of lymphocytes and vessels, was overactive. Rapamycin, which blocks it, '
      + 'reduced spleen size by 44%. This is an animal result. ¶ Human studies agree that congestion is only part of the cause. A review of cirrhosis '
      + 'attributed splenomegaly mainly to tissue hyperplasia and fibrosis. In 25 patients with cirrhosis and a large spleen, spleen volume did not correlate '
      + 'with the gradient between the portal and hepatic veins, and the investigators concluded that hyperplasia of the pulp was the likely cause. In a second'
      + ' study, spleen volume correlated with portal vein flow (r = 0.57) and not with the portal pressure gradient. ¶ Flow per gram of spleen falls while '
      + 'total flow rises. Splenic flow measured by positron emission tomography was 117.5 mL/min per 100 g in cirrhosis and 160.3 mL/min per 100 g in patients'
      + ' without cirrhosis. The enlarged organ contains more tissue, so its total flow is still higher than normal. ¶ At the bedside, splenomegaly supports '
      + 'the diagnosis of portal hypertension without measuring its severity. The enlarged spleen of this patient fits her cirrhosis and does not predict her '
      + 'HVPG. Source: Mejias 2010, PMID 20206401; Bolognesi 2002, PMID 11926560; Merkel 1985, PMID 4092413; Shah 1996, PMID 8946990; Oguro 1993, PMID 8292451;'
      + ' Huchzermeyer 1977, PMID 411664.',
  },
  inflow: {
    title: 'The splenic share of portal inflow',
    line: 'In cirrhosis with a large spleen, the splenic vein can carry most of the portal flow. Occlusion of the splenic artery lowers portal pressure by less '
      + 'than expected, because mesenteric flow rises.',
    notes: 'Contrast-enhanced imaging in eight patients with cirrhosis estimated portal vein flow at 764 mL/min, of which the spleen contributed about three '
      + 'quarters. Doppler measurement in 20 patients with liver disease gave a splenic venous flow of 708 mL/min. Both groups were small and the values varied'
      + ' widely. They show how large the splenic share can become, compared with about one fifth in health. ¶ The pressure gradient across the liver is the '
      + 'product of portal flow and resistance. A fall in splenic inflow should therefore lower portal pressure. This was tested in the same 20 patients by '
      + 'inflating a balloon in the splenic artery while portal pressure was measured directly. With the balloon inflated, splenic venous flow fell to 241 '
      + 'mL/min, portal flow fell from 993 to 807 mL/min, and portal pressure from 17.4 to 14.4 mmHg. Both falls were smaller than expected, because mesenteric'
      + ' venous flow rose from 475 to 630 mL/min. This compensation limits what any treatment of the spleen can do for portal pressure. ¶ Investigators '
      + 'disagree about how much splenic flow contributes in ordinary patients. The 1985 study of 25 patients found no relation between total splenic flow and '
      + 'the pressure gradient and concluded that the contribution was not significant. A later review and the balloon study support a contribution. Both '
      + 'findings can be true. Patients differ in hepatic resistance and collateral flow, and this variation may hide the effect of splenic flow in a '
      + 'comparison between patients. The effect appears when splenic flow alone is changed in the same patient. Source: Koh 2011, PMID 21776814; Nishida 1987,'
      + ' PMID 3570155; Merkel 1985, PMID 4092413; Bolognesi 2002, PMID 11926560.',
  },
  platelets: {
    title: 'Platelet count and portal pressure',
    line: 'The platelet count falls in cirrhosis because the enlarged spleen holds more platelets and the liver makes less thrombopoietin. A single count, or a '
      + 'change in the count, therefore estimates portal pressure poorly.',
    notes: 'A normal spleen holds about one third of the circulating platelets, and the fraction rises when the spleen enlarges. Whether platelets also die sooner'
      + ' is disputed. One review states that their survival is unchanged in splenomegaly, but labeled platelets had a shortened survival in 22 patients with '
      + 'cirrhosis. ¶ Thrombopoietin, the hormone that stimulates platelet production in the marrow, is made mainly in the liver. Patients with cirrhosis and '
      + 'thrombocytopenia had a median level of 121 pg/mL, against 756 pg/mL in healthy controls. The level was lower when the spleen was larger, which '
      + 'suggests that platelets held in the spleen also degrade the hormone. After liver transplantation in 18 patients, thrombopoietin rose on the first day '
      + 'and the platelet count became normal in most within 14 days, whatever happened to the size of the spleen. ¶ Decompression alone has a smaller effect. '
      + 'In 55 patients followed for a year after a transjugular intrahepatic portosystemic shunt (TIPS), the median count rose from 104K to 124.5K, while it '
      + 'fell from 102.5K to 85K in 110 matched controls. No patient who began at 100K or below reached a normal count, and the gradient after TIPS did not '
      + 'predict the response. ¶ In 213 patients with compensated cirrhosis, the platelet count correlated with the HVPG, but changes in the count could not '
      + 'stand in for changes in the HVPG. When varices first appeared, 15% of patients still had more than 150K. AASLD (2024) gives the count alone only a '
      + 'modest predictive value for clinically significant portal hypertension (CSPH), an HVPG of {fact:hvpg.ormore-10-mmhg} or more. It is therefore combined'
      + ' with liver stiffness (see "Stiffness, platelets and the first visit"). A very low count still carries prognostic information. Severe hypersplenism, '
      + 'below 75K platelets or 2,000 white cells per mm³ with splenomegaly, predicted variceal bleeding (hazard ratio 4.1) and death (hazard ratio 2.0) in 329'
      + ' patients referred for transplantation. Source: Maan 2015, PMID 26501978; Noguchi 1995, PMID 7489974; Rios 2005, PMID 15929762; Peck-Radosavljevic '
      + '2000, PMID 10648388; Gschwantler 1999, PMID 10068105; Qamar 2008, PMID 18161700; AASLD 2024; Liangpunsakul 2003, PMID 14501224.',
  },
  stiffness: {
    title: 'Measurement of spleen stiffness',
    vignette: 'Two years earlier, before any decompensation, her spleen stiffness with the 100 Hz probe was {ssm} and her liver stiffness was {lsm}. The spleen '
      + 'result alone ruled in CSPH.',
    line: 'Spleen stiffness rises with portal pressure. In compensated disease, Baveno VIII uses a value {fact:ssm.rulein|pill} to rule in CSPH, and one '
      + '{fact:ssm.spare} to spare endoscopy in patients who cannot take a beta-blocker.',
    notes: 'Transient elastography sends a low-frequency wave into the tissue and calculates stiffness from its speed. The standard liver probe vibrates at 50 Hz '
      + 'and fails in about 16% of spleens. The spleen module vibrates at 100 Hz, and it failed in 3.2% of examinations in a study of 420 people. The '
      + 'frequency must be reported with the value because the cut-offs depend on it. With the 100 Hz probe, raising the rule-in value from 50 to 55 kPa '
      + 'raised its specificity from 85% to 92%. ¶ Liver stiffness reflects mainly the fixed resistance of hepatic fibrosis. Spleen stiffness may also respond '
      + 'to congestion of the portal inflow and to vasoconstriction within the liver. AASLD (2024) states that above an HVPG of {fact:hvpg.above-10-mmhg}, '
      + 'spleen stiffness correlates with the HVPG more strongly than liver stiffness does. In 24 patients studied before TIPS, median spleen stiffness was '
      + '19.7 kPa below an HVPG of 13 mmHg, 45.0 kPa from 13 to 24 mmHg, and 75.0 kPa above 24 mmHg. ¶ As a single test for CSPH the two measurements perform '
      + 'alike, with an area under the curve of 0.78 for each in the first half of a study of 407 patients. In the second half, a score that combined both '
      + 'with platelets and body mass index reached 0.91, against 0.86 without spleen stiffness. The maker of the device funded this study. ¶ For high-risk '
      + 'varices, a pooled analysis of 2,257 patients added a spleen stiffness of 40 kPa or less to the older rule based on liver stiffness and platelets. The '
      + 'share of patients spared endoscopy rose from 17% to 35%, with a negative predictive value of 98%. Baveno VIII gives no spleen stiffness value that '
      + 'rules out CSPH at a first visit. Healthy volunteers had a median of 16.1 kPa in one study, and people with normal liver stiffness ranged from 15 to '
      + '31 kPa in another. A value of 25 or 30 kPa therefore does not prove disease. Source: Zhang 2026, PMID 41922905; Rigamonti 2022, PMID 36082990; '
      + 'Reiberger 2022, PMID 34904404; AASLD 2024; Buechter 2018, PMID 29102174; Jachs 2024, PMID 39326431; Dajti 2026, PMID 42874711; Baveno VIII 1.13, '
      + '1.16, 1.19; Jindal 2024, PMID 39285091.',
  },
  change: {
    title: 'Changes in spleen stiffness with treatment',
    line: 'Spleen stiffness falls when portal pressure falls, most clearly after TIPS. The change is not yet accurate enough to replace HVPG measurement when a '
      + 'beta-blocker is judged in one patient.',
    notes: 'TIPS produces a large and fast change. In the 24 patients described above, median spleen stiffness fell from 67.1 kPa before the procedure to 44.7 '
      + 'kPa the next day and 35.6 kPa at 28 days, while liver stiffness did not change significantly. The value at 28 days remained above the healthy range, '
      + 'as expected in a spleen that also contains new fibrous tissue. ¶ After a beta-blocker the change is smaller, and the studies disagree. In 20 patients '
      + 'treated for three months, the change in spleen stiffness followed the change in HVPG closely (r = 0.78). In 31 patients measured by a different '
      + 'ultrasound method, acoustic radiation force impulse imaging, no correlation was found. The largest study gave intravenous propranolol to 94 patients. '
      + 'The change in spleen stiffness separated those whose HVPG fell by at least 10% from the others with an area under the curve of 0.72, which the '
      + 'authors judged insufficient for clinical use. A 2026 meta-analysis of 8 studies with 445 patients gave an area of 0.79. AASLD (2024) sees no role for '
      + 'spleen stiffness in monitoring the response to a beta-blocker, and Baveno VIII lists monitoring of the HVPG with noninvasive tests as a question for '
      + 'research. ¶ Cure of hepatitis C lowers spleen stiffness within weeks. In 41 patients it fell from 45.7 to 33.8 kPa by week 4 of treatment, and the '
      + 'authors attributed the change to less inflammation. In a second group of 146 patients, CSPH persisted in 54% after cure. An early fall therefore does '
      + 'not show that portal hypertension has resolved. In recompensated cirrhosis, Baveno VIII accepts a spleen stiffness {fact:ssm.lt-25-kpa} with a liver '
      + 'stiffness {fact:lsm.lt-15-kpa} as possible evidence that CSPH has resolved (see "Treating the cause"). ¶ Several conditions make the measurement '
      + 'misleading. Myeloproliferative neoplasms raise it without portal hypertension. Splenic vein thrombosis and splenic infarcts alter it independently of '
      + 'portal pressure, so a value measured after partial splenic embolization cannot be read against these cut-offs. The patient should breathe quietly '
      + 'during the examination, because a deep held breath lowered its accuracy for varices in 83 patients. Source: Buechter 2018, PMID 29102174; Marasco '
      + '2020, PMID 32557193; Binzberger 2022, PMID 36117519; Thöne 2026, PMID 42424093; Tambaki 2026, PMID 40783458; AASLD 2024; Baveno VIII 7.19, 8.44; Pons '
      + '2017, PMID 28835776; Ravaioli 2018, PMID 30386466; Rigamonti 2022, PMID 36082990; Xu 2024, PMID 39944747; Atzori 2026, PMID 42287016.',
  },
  procedure: {
    title: 'Hypersplenism and platelets before a procedure',
    line: 'Hypersplenism without a clinical consequence needs no treatment. Avatrombopag and lusutrombopag raise the platelet count before a planned procedure '
      + 'and reduce transfusion, but their trials did not show less procedural bleeding.',
    notes: 'Hypersplenism is the combination of a large spleen, a low count of one or more blood cells, a marrow that responds appropriately, and the potential '
      + 'for correction by splenectomy. Major spontaneous bleeding is generally not seen until the platelet count is below 10K, so a moderately low count does '
      + 'not by itself call for treatment. Among 1,187 hospitalized patients with cirrhosis who had 3,006 procedures, major bleeding followed 0.9%, and the '
      + 'platelet count did not predict it. In acute variceal bleeding, Baveno VIII does not recommend routine platelet transfusion. Treatment has been given '
      + 'when the low count prevents another necessary treatment, when bleeding occurs because of it, or when the spleen is painful. ¶ For a single planned '
      + 'procedure, a thrombopoietin receptor agonist can raise the count for a few weeks. In two randomized trials of 435 patients with counts '
      + '{fact:platelets.lt-50k}, avatrombopag allowed 66% to 69% of patients with counts {fact:platelets.lt-40k} to avoid platelet transfusion and rescue '
      + 'treatment for bleeding, against 23% to 35% with placebo. The proportions were 88% against 33% to 38% when the count was 40K to 50K. Lusutrombopag '
      + 'gave 65% against 29% in 215 patients. ¶ Avatrombopag is taken with food for {fact:avatrombopag.for-5-days}, {fact:avatrombopag.dose-60-mg} daily for '
      + 'a count {fact:platelets.lt-40k} and {fact:avatrombopag.dose-40-mg} daily from 40K to {fact:platelets.lt-50k}, beginning '
      + '{fact:avatrombopag.window-10-to-13-days} before the procedure. Lusutrombopag is taken as {fact:lusutrombopag.dose-3-mg} daily for '
      + '{fact:lusutrombopag.for-7-days}, with the procedure {fact:lusutrombopag.procedure-2-to-8-days} after the last dose. Portal vein thrombosis occurred '
      + 'in 1 of 274 patients taking avatrombopag and in 2 of 171 taking lusutrombopag, against 2 of 170 taking placebo. Neither drug should be used to make '
      + 'the count normal. ¶ None of the original trials showed a difference in procedural bleeding, and guidelines differ for this reason. AASLD (2021) and '
      + 'AGA (2021) advise against routine use. EASL (2022) considers platelets or these drugs case by case when the count is {fact:platelets.lt-50k}, the '
      + 'risk is high and local hemostasis is impossible. ACG (2025) recommends one of these drugs before an invasive procedure at such a count, to reduce '
      + 'transfusion. Source: Mitchell 2016, PMID 27186144; Maan 2015, PMID 26501978; Intagliata 2023, PMID 37271290; Baveno VIII 5.24; Sangro 1993, PMID '
      + '8340060; N\'Kontchou 2005, PMID 15674095; Terrault 2018, PMID 29778606; Peck-Radosavljevic 2019, PMID 30762895; Doptelet label 2025; Mulpleta label '
      + '2025; Davis 2025, PMID 40629245; AASLD 2021; AGA 2021; ACG 2025.',
  },
  pse: {
    title: 'Partial splenic embolization: the hemodynamic effect',
    line: 'Partial splenic embolization infarcts part of the spleen and reduces splenic inflow. In 68 patients the HVPG fell immediately from 12.2 to 9.4 mmHg, and '
      + 'more than half had a fall of at least 20%.',
    notes: 'A catheter is passed into the splenic artery, and particles are injected until the chosen share of the organ has lost its blood supply. The rest '
      + 'continues to filter blood, which preserves some protection against infection. ¶ Portal pressure falls immediately. In 68 patients the HVPG fell by a '
      + 'mean of 22%. The volume of spleen left alive predicted a fall of 20% or more, with a cut-off of 139 cm³. In 18 patients the wedged hepatic venous '
      + 'pressure fell by 10% and the HVPG by 17%. Both studies measured pressure at the time of the procedure, so they do not show how long the fall lasts. ¶ '
      + 'Reports of portal flow conflict. Four-dimensional flow MRI after 16 procedures showed a fall in median portal flow from 751 to 442 mL/min and in '
      + 'splenic venous flow from 483 to 323 mL/min. Doppler ultrasound in 95 patients showed no significant change in portal flow volume during the first '
      + 'week, although the portal vein narrowed and the velocity in it rose. The methods and timing differed. A compensating rise in mesenteric flow, as in '
      + 'the balloon study, may conceal part of the effect, although mesenteric flow did not change in the MRI study. Source: Ishikawa 2021, PMID 33629147; Liu'
      + ' 2020, PMID 33076704; Kato 2026, PMID 42089988; Helaly 2015, PMID 26547369; Nishida 1987, PMID 3570155.',
  },
  'pse-month': {
    title: 'Partial splenic embolization: the volume infarcted',
    line: 'A larger infarct gives a longer rise in the blood counts. One group advised a target of {fact:pse.target-50-to-70} of the spleen, and part of the '
      + 'early gain is usually lost.',
    notes: 'Among 40 patients, hypersplenism returned in seven, and all seven had less than 50% of the spleen embolized. In 62 patients followed for five years, '
      + 'counts stayed improved after infarction of more than 50%, but only for six months after a smaller infarct, and the advised target comes from this '
      + 'study. A 2026 series of 47 patients disagrees, reporting similar long-term benefit and fewer complications below 50%. In one series the count had '
      + 'risen by 185% at one month and by 95% at six months. ¶ In this patient the platelet count rises from {plt@pse} to {plt} in the month after the '
      + 'embolization, and systemic treatment can be given. Source: Amin 2009, PMID 19513783; Sangro 1993, PMID 8340060; Zhu 2009, PMID 19070555; Srivastava '
      + '2026, PMID 41689742; N\'Kontchou 2005, PMID 15674095.',
  },
  'pse-outcomes': {
    title: 'Bleeding and complications after embolization',
    line: 'Adding partial splenic embolization to endoscopic treatment lowered variceal rebleeding in randomized comparisons without lowering mortality. Severe '
      + 'complications increase with the volume infarcted and with Child–Pugh class C.',
    notes: 'Two randomized reports compared endoscopic and drug treatment with the same treatment plus embolization in patients with cirrhosis, variceal bleeding '
      + 'and hypersplenism. Among 108 patients followed for two years, rebleeding occurred in 16% with embolization and 31% without it. The five-year report '
      + 'on 114 patients gave 19.3% and 40.4%, with comparable mortality. Both reports carry the same trial registration number, so they may share patients '
      + 'and should not be counted as two independent confirmations. Neither compared embolization with TIPS. Baveno VIII does not include embolization of the '
      + 'spleen among its recommendations for variceal bleeding in cirrhosis, and AASLD (2024) names splenic artery embolization only for bleeding from '
      + 'isolated splenic vein thrombosis. ¶ As a rescue, partial splenic embolization was followed by no rebleeding over six months in 25 patients who could '
      + 'not have a TIPS or in whom one had failed. This was an uncontrolled series, and about half of the patients did not have cirrhosis. ¶ Pain and fever '
      + 'for several days, called the postembolization syndrome, are usual. In 17 patients abdominal pain occurred in 82% and fever in 94%. Severe '
      + 'complications include splenic abscess, thrombosis of the splenic or portal vein, ascites and liver failure. In one series five of 32 patients had '
      + 'one. Two of them died of a splenic abscess, and in both more than 70% of the spleen had necrosed. ¶ The risk rises with the size of the infarct. In '
      + 'the 62 patients followed for five years, severe complications occurred in 6 of 12 with an infarct above 70%, in 3 of 34 with 50% to 70%, and in none '
      + 'below 50%. In another 70 patients, class C disease and an infarct of 540 mL or more each predicted complications. The same percentage infarcts far '
      + 'more tissue in a very large spleen, so the volume should be calculated before the procedure and not the percentage alone. Source: Sun 2021, PMID '
      + '33638769; Wei 2023, PMID 37486372; Pavel 2023, PMID 37226088; Sakai 2002, PMID 11855556; N\'Kontchou 2005, PMID 15674095; Zhu 2009, PMID 19070555; '
      + 'Hayashi 2008, PMID 18412294; AASLD 2024.',
  },
  splenectomy: {
    title: 'Splenectomy and portal pressure',
    line: 'Splenectomy lowered the HVPG by about one quarter in small series, although the effect varies. It raises the platelet count more than embolization '
      + 'does and causes more complications.',
    notes: 'In 59 patients with cirrhosis measured 7 to 10 days after laparoscopic splenectomy, portal flow fell. The HVPG fell by 25% in the 18 patients in whom '
      + 'it was measured, and portal vascular resistance fell by 21%. The plasma concentration of endothelin-1, a vasoconstrictor, fell as well, which may '
      + 'explain the lower resistance. The effect varies. In 57 patients measured again after splenectomy with devascularization of the stomach and esophagus, '
      + 'the mean fall was 3.6 mmHg with a standard deviation of 8.1 mmHg, and the HVPG did not fall in 19 of them. ¶ In one randomized trial of 40 patients, '
      + 'portal vein thrombosis occurred in one after embolization and three after splenectomy. A meta-analysis of 23 studies supports both statements, with an'
      + ' odds ratio of 0.53 for complications after embolization. For a patient whose only need is a platelet count that permits treatment, embolization is '
      + 'the smaller intervention. Source: Kawanaka 2014, Br J Surg, PMID 25200126; Zhang 2024, PMID 39427122; Amin 2009, PMID 19513783; Huang 2022, PMID '
      + '34106805.',
  },
  'splenectomy-pvt': {
    title: 'Portal vein thrombosis after splenectomy',
    line: 'Portal vein thrombosis follows splenectomy in many patients with cirrhosis, more than a third in one untreated group, and anticoagulation reduces it.',
    notes: 'Splenectomy favors thrombosis. Portal flow is lower, blood is nearly static in the stump of the splenic vein, and antithrombin activity falls after '
      + 'surgery. Of 25 patients given no prophylaxis, 36% had a thrombus by day 7. When the splenic vein measured 15 mm or more, 8 of 11 patients developed '
      + 'thrombosis despite prophylaxis, although it cleared within three months. ¶ Anticoagulation reduces the risk without abolishing it. In a randomized '
      + 'trial of 80 patients, 38.5% of those given warfarin and 12.8% of those given aspirin remained free of thrombosis at one year. A network analysis of 19'
      + ' studies with 1,968 patients ranked rivaroxaban with an antiplatelet drug highest, without more bleeding. Apixaban for six months was followed by '
      + 'thrombosis in 7.8%, against 36.8% in earlier patients given aspirin, a nonrandomized comparison. One meta-analysis found no gain beyond three months '
      + 'of treatment and another favored six. Most of these studies come from China and Japan, and neither Baveno VIII nor AASLD (2024) gives a regimen. '
      + 'Source: Kawanaka 2010, PMID 19864937; Kawanaka 2014, J Am Coll Surg, PMID 25256370; Bai 2019, PMID 30851458; Cao 2025, PMID 40961230; Chen 2026, PMID '
      + '42815197; Liao 2023, PMID 37582105.',
  },
  infection: {
    title: 'Infection after splenectomy and vaccination',
    line: 'Removal of the spleen raises the risk of severe infection for more than ten years. Four vaccines against encapsulated bacteria are given, before '
      + 'elective surgery when possible.',
    notes: 'The spleen removes bacteria from the blood and makes antibody against the polysaccharide capsules that protect some of them. After splenectomy '
      + 'encapsulated bacteria, most often Streptococcus pneumoniae, can therefore multiply in the blood quickly. In 8,149 US veterans who had undergone '
      + 'splenectomy, the rate of hospitalization for pneumonia, meningitis or septicemia was 1.9 to 3.4 times that of other veterans, and many of the risks '
      + 'persisted for more than ten years. A review of older reports found severe infection in 0.9% of adults and death in 0.8%, so most adults who became '
      + 'infected died. The same review noted that coexisting liver disease raises the risk substantially. ¶ Fever in a person without a spleen is an '
      + 'emergency. Blood cultures are drawn and empirical antibiotics are started without delay. The patient should know this before discharge. ¶ The CDC adult '
      + 'immunization schedule (2025, amended in April 2026) lists asplenia as an indication for four vaccines, and the 2026 schedule of the American Academy '
      + 'of Family Physicians gives the same entries. One dose of Haemophilus influenzae type b vaccine is given to an adult who has not had it, preferably '
      + '{fact:hib.before-14-days} before elective splenectomy. Meningococcal ACWY vaccine is given as two doses {fact:menacwy.apart-8-weeks} apart and '
      + 'repeated {fact:menacwy.every-5-years}. Meningococcal B vaccine is given at {fact:menb.at-0-1to2-6-months}, with a booster one year later and then '
      + '{fact:menb.every-2-to-3-years}. An adult who has never had a pneumococcal conjugate vaccine receives one dose of PCV20 or PCV21, or PCV15 followed by '
      + 'PPSV23 after {fact:ppsv23.after-8-weeks}. Neither schedule mentions partial embolization. Source: Tahir 2020, PMID 32195065; Kristinsson 2014, PMID '
      + '24056815; Holdsworth 1991, PMID 1933181; CDC adult immunization schedule 2025; AAFP adult immunization schedule 2026.',
  },
  indications: {
    title: 'Remaining indications for splenectomy',
    line: 'Splenectomy is still used for variceal bleeding caused by isolated splenic vein thrombosis and, with devascularization, for bleeding in hepatosplenic '
      + 'schistosomiasis. A low platelet count from portal hypertension is not by itself an indication.',
    notes: 'A surgical report in 1985 called splenectomy contraindicated for hypersplenism caused by portal hypertension, because variceal bleeding was the '
      + 'greatest threat to life and its control came first. The findings on thrombosis and infection support the same caution. In two diseases, however, '
      + 'hepatic function is usually preserved and removal of the spleen treats the bleeding itself. ¶ The first is sinistral portal hypertension, in which a '
      + 'thrombosed splenic vein diverts splenic blood through the short gastric veins (see "Gastric varices"). Bleeding occurred in 12.3% of 805 reported '
      + 'patients with splenic vein thrombosis from pancreatitis, and in only 4% of a single-center series of 53, whose authors advised against routine '
      + 'splenectomy. After a bleed, AASLD (2024) advises evaluation for splenectomy, splenic vein stenting or splenic artery embolization without ranking '
      + 'them. A 2024 meta-analysis of 624 patients found less bleeding after splenectomy than after other treatments (odds ratio 0.12) and no significant '
      + 'difference in mortality. All but one of its 18 studies were retrospective. The same analysis favored splenectomy over partial splenic artery '
      + 'embolization. ¶ The second is hepatosplenic schistosomiasis, in which eggs obstruct the portal venules (see "Presinusoidal portal hypertension"). In '
      + '22 patients, splenectomy with ligation of the left gastric vein lowered esophageal variceal pressure from 24.4 to 17.3 mmHg within eight days. A '
      + 'randomized trial of 47 patients who had bled compared sclerotherapy alone with devascularization and splenectomy followed by sclerotherapy. '
      + 'Rebleeding occurred in 36% and 9%, and ascites and portal vein thrombosis occurred in the surgical group. The trial did not test band ligation or '
      + 'beta-blockers. Source: El-Khishen 1985, PMID 3975794; Butler 2011, PMID 22081918; Heider 2004, PMID 15166967; AASLD 2024 statement 47; Liu 2024, PMID '
      + '38450104; Lacerda 2002, PMID 12125910; Costa Lacet 2016, PMID 27493113.',
  },
  graft: {
    title: 'The splenic artery in transplantation',
    line: 'A small liver graft can receive too much portal flow, and reducing splenic inflow lowers it.',
    caveat: 'This illustration uses her own cirrhotic liver, not a graft.',
    notes: 'After transplantation the enlarged spleen of the recipient still drains into the portal vein. A partial graft, usually called small when it weighs '
      + '{fact:graft.small-lt-0p8-percent} of the recipient\'s body weight, must accept this whole inflow. Excess portal flow injures it and can produce '
      + 'small-for-size syndrome, with prolonged jaundice and ascites, in up to 20% of living donor transplants. In 154 recipients of living donor grafts, '
      + 'splenectomy during the operation lowered portal pressure from 24.0 to 19.1 mmHg. Among 39 recipients of small grafts, the syndrome occurred in 1 of 21'
      + ' whose splenic artery had been embolized or ligated and in 5 of 18 without this step. Neither study was randomized. ¶ High portal flow also reduces '
      + 'hepatic arterial flow. It washes out adenosine, a vasodilator, and the hepatic artery constricts, which is called the hepatic arterial buffer '
      + 'response. The poor arterial signal that results was formerly called splenic artery steal, on the view that the spleen diverted arterial blood. Splenic'
      + ' artery embolization, needed in 54 of 681 recipients in one series, lowered the hepatic arterial resistive index from 0.92 to 0.76. Source: Yoshizumi '
      + '2020, PMID 31555908; Hakeem 2023, PMID 37635285; Wang 2015, PMID 25080864; Umeda 2008, PMID 18791439; Quintini 2008, PMID 18306381; Presser 2015, PMID'
      + ' 25604488.',
  },
  artery: {
    title: 'Splenic artery aneurysm',
    vignette: 'A 29-year-old woman with chronic portal vein thrombosis and a spleen of {spleen} plans a pregnancy. CT shows a 1.6 cm true aneurysm of the splenic '
      + 'artery near the hilum. She has no symptoms, and it is treated by endovascular embolization before she conceives.',
    line: 'A splenic artery aneurysm of any size is treated in transplant candidates and in women who may become pregnant.',
    notes: 'Portal hypertension increases the risk of true aneurysms of the splenic artery. Pregnancy accounts for 20% to 50% of reported ruptures of splanchnic '
      + 'artery aneurysms, especially in the third trimester. In 86 transplant candidates whose aneurysms were left alone, four ruptured after transplantation '
      + 'and two of these patients died. EASL (2025) therefore recommends intervention at any size in transplant candidates and in women of childbearing '
      + 'potential, on low-level evidence. In other patients it recommends treatment when a true aneurysm is symptomatic, fast-growing or '
      + '{fact:aneurysm.gt-2-to-2p5-cm}, and it prefers the endovascular route. US guidance differs on the size. The Society for Vascular Surgery (2020) also '
      + 'treats any size in women of childbearing age but treats other true aneurysms when they are {fact:aneurysm.gt-3-cm}, growing or symptomatic. AASLD '
      + '(2021) states that no size is agreed and that the added risk in transplant candidates is unclear. Source: EASL 2025; Phan 2022, PMID 35272877; SVS '
      + '2020; AASLD 2021.',
  },
  summary: {
    notes: 'The fall in HVPG after either procedure varies in the studies, in part because mesenteric flow rises when splenic inflow falls. '
      + 'The platelet count responds to both procedures, and far more to splenectomy. Hypersplenism without a clinical consequence needs no treatment. When '
      + 'treatment is needed for a procedure, a thrombopoietin receptor agonist is the smallest step and embolization the next. Splenectomy remains for '
      + 'bleeding from isolated splenic vein thrombosis and for hepatosplenic schistosomiasis. Source: Nishida 1987, PMID 3570155; Ishikawa 2021, PMID '
      + '33629147; Kawanaka 2014, PMID 25200126; Huang 2022, PMID 34106805.',
  },
};
