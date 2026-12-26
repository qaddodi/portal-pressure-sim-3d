// "The spleen in portal hypertension" (id spleen), built 23 Dec 2026 from the notes Mohammad approved that day; each card is one point in the figure-legend voice.
// The printed notes keep the approved text (say/learner/spleen.ts), each study card was read against its PubMed abstract, and tests/spleen.test.ts holds it.
import type { CopiedDeck } from '../hp/types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

/** Her liver and spleen today: MASH cirrhosis on carvedilol, Child–Pugh A, no ascites (spleen 17 cm, platelets 40K, HVPG 14 mmHg in the model). */
const NOW = { cirrhosis: 0.88, albumin: 4.0, plateletOutput: 0.65, fibrosis: { R: { pre: 6 }, L: { pre: 6 } }, drugs: { carvedilol: true } } as const;
/** The same liver two years earlier, compensated and untreated: the visit at which her spleen stiffness was measured. */
const EARLIER = { plateletOutput: 0.65, fibrosis: { R: { pre: 6 }, L: { pre: 6 } } } as const;

const SPLEEN_DATA: CopiedDeck = {
  id: "spleen",
  level: "advanced",
  title: "The spleen: stiffness, embolization and splenectomy",
  short: "The spleen in portal hypertension",
  head: "The spleen",
  topic: "more",
  minutes: 18,
  summary: "How portal hypertension enlarges and stiffens the spleen, what spleen stiffness shows, and what embolization and splenectomy do to pressure, "
        + "platelets, thrombosis and infection.",
  objectives: [
    "Explain why the spleen enlarges; why platelets estimate portal pressure poorly",
    "Read spleen stiffness against the Baveno VIII cut-offs; name its pitfalls",
    "Compare embolization with splenectomy: pressure, bleeding, thrombosis, infection",
  ],
  checks: [
    [
      "Why does spleen stiffness rise in portal vein thrombosis although liver stiffness is normal?",
      "The spleen drains into the portal vein upstream of the obstruction, so its pressure rises. The liver itself is not fibrotic.",
    ],
    [
      "Which volumes after partial splenic embolization predict benefit and harm?",
      "A residual spleen of about 139 cm³ or less predicts a fall in HVPG of 20% or more. An infarct of 540 mL or more predicts complications.",
    ],
    [
      "A patient with cirrhosis has 45K platelets, no bleeding and no planned procedure. What treatment does the count need?",
      "None. The count is a reason to assess portal hypertension.",
    ],
    [
      "What should be planned before an elective splenectomy in cirrhosis?",
      "Pneumococcal, meningococcal ACWY, meningococcal B and Haemophilus influenzae type b vaccines, prophylaxis against portal vein thrombosis, "
        + "and early imaging of the portal vein.",
    ],
  ],
  sections: [
    ["The enlarged spleen", ["The enlarged spleen"]],
    ["Spleen stiffness", ["Spleen stiffness"]],
    ["Treatment of the spleen", ["Before a procedure", "Embolization", "Splenectomy", "The splenic artery"]],
  ],
  slides: [
    {
      id: "flow",
      preset: "masld-csph",
      params: NOW,
      days: 540,
      cam: "splenic",
      lens: "flow",
      labels: ["SV"],
      terms: ["spleen", "sv", "pv"],
      data: "tiles",
      tiles: ["pv", "spleen", "plt", "hvpg"],
      key: ["spleen"],
      kicker: "The enlarged spleen",
      site: "sin",
      title: "A woman with a large spleen and a low platelet count",
      vignette: "A 58-year-old woman with MASH cirrhosis has a 2.2 cm hepatocellular carcinoma. She bled from esophageal varices a year ago and takes "
        + "carvedilol after band ligation. She is Child–Pugh class A without ascites. Her platelet count is {plt}, her spleen is {spleen} long, and her "
        + "hepatic venous pressure gradient (HVPG) is {hvpg}.",
      line: "Her [spleen](spleen) drains through the [splenic vein](sv) into the [portal vein](pv). While blood flows toward the liver, the pressure in "
        + "the spleen cannot fall below portal pressure.",
      caseQ: "Why can the pressure in her spleen not be lower than her portal pressure?",
      notes: "Start with the anatomy. In 22 healthy people total splenic blood flow was about 170 mL/min, and portal vein flow in 45 healthy people averaged "
        + "864 mL/min, so the normal spleen supplies about one fifth of portal flow; the two flows were measured in different people by different methods. "
        + "That is the flow through the spleen's own tissue. The splenic artery also supplies part of the pancreas and the stomach, and 4D flow MRI in 21 "
        + "healthy adults measured about 440 mL/min in that artery, which is the flow the figure shows in the vessel. "
        + "Splenic venous blood enters the portal vein directly, so splenic pressure rises with portal pressure whether the obstruction lies in the portal "
        + "vein, the liver or the hepatic veins. Obstruction of the splenic vein alone raises the pressure in the spleen and leaves portal pressure normal. "
        + "Sources: Huchzermeyer 1977, PMID 411664; Brown 1989, PMID 2653973; Levesque 1980, PMID 7419954; Wadenvik 1987, PMID 3676107; "
        + "Brunsing 2021, PMID 33594733.",
      ask: [
        "What share of portal flow does a normal spleen supply?",
        "About one fifth: about 170 mL/min of a portal flow near 864 mL/min, measured in different people by different methods.",
      ],
    },
    {
      id: "enlargement",
      cam: "spleen",
      terms: ["spleen"],
      glow: ["spleen"],
      calipers: ["spleen"],
      normalOutline: ["spleen"],
      tool: {
        kind: "study", authors: "Oguro", year: 1993, journal: "Ann Nucl Med", pmid: "8292451",
        who: "55 patients: 24 with cirrhosis, 6 with chronic hepatitis and 25 with no evidence of cirrhosis.",
        counted: "Splenic blood flow per 100 g of spleen by positron emission tomography with oxygen-15 water, and splenic volume.",
        found: "Flow per 100 g of spleen was 117.5 mL/min in cirrhosis and 160.3 mL/min without cirrhosis, and it was lower in larger spleens (r = −0.39).",
        result: {
          what: "Splenic blood flow per 100 g of spleen",
          numbers: [{ value: "117.5", label: "mL/min in cirrhosis (24)" }, { value: "160.3", label: "mL/min without cirrhosis (25)" }],
        },
        limit: "It measured flow per gram; a larger organ can still carry a total flow above normal.",
      },
      data: "tiles",
      tiles: ["spleen", "hvpg"],
      key: ["spleen"],
      kicker: "The enlarged spleen",
      site: "sin",
      title: "Why does the spleen enlarge?",
      line: "Congestion is only part of the cause: lymphoid tissue, new vessels and fibrous tissue grow as well. Spleen size therefore follows portal flow "
        + "more closely than it follows the pressure gradient.",
      notes: "The thin outline is a normal spleen. Venous congestion was long taken as the full explanation. In rats with a ligated portal vein the spleen was "
        + "congested, and its lymphoid tissue was also enlarged, with new vessels and new fibrous tissue; rapamycin, which blocks mTOR, reduced spleen size by "
        + "44%, an animal result. In 25 patients with cirrhosis and a large spleen, spleen volume did not correlate with the gradient between the portal and "
        + "hepatic veins. In a second study, spleen volume correlated with portal vein flow (r = 0.57) and not with the portal pressure gradient. Splenomegaly "
        + "supports the diagnosis of portal hypertension without measuring its severity: her spleen fits her cirrhosis and does not predict her HVPG. "
        + "Sources: Mejias 2010, PMID 20206401; Bolognesi 2002, PMID 11926560; Merkel 1985, PMID 4092413; Shah 1996, PMID 8946990; Oguro 1993, PMID 8292451.",
      ask: [
        "Does the size of the spleen measure the severity of portal hypertension?",
        "No. Splenomegaly supports the diagnosis, but spleen volume followed portal vein flow and not the pressure gradient.",
      ],
    },
    {
      id: "inflow",
      cam: ["splenic", "portal"],
      lens: "flow",
      labels: ["SV", "SMV", "CONF"],
      terms: ["sv", "smv", "pv"],
      compare: [
        { label: "Open", short: "Open", own: true },
        { label: "Balloon inflated", short: "Balloon", params: { stenosis: { A_SPL: 0.9 } } },
      ],
      tool: {
        kind: "study", authors: "Nishida", year: 1987, journal: "Hepatology", pmid: "3570155",
        who: "20 patients with liver disease.",
        counted: "Splenic, mesenteric and portal venous flow by duplex ultrasound, and portal venous pressure through a transhepatic catheter.",
        found: "Splenic venous flow fell from 708 to 241 mL/min, portal flow from 993 to 807 mL/min and portal pressure from 17.4 to 14.4 mmHg. "
        + "Mesenteric venous flow rose from 475 to 630 mL/min.",
        result: {
          what: "Venous flow before and during occlusion, mL/min",
          numbers: [
            { value: "708→241", label: "splenic vein" },
            { value: "475→630", label: "mesenteric vein" },
            { value: "993→807", label: "portal vein" },
          ],
        },
        limit: "The occlusion was transient; later effects were not measured.",
      },
      data: "tiles",
      tiles: ["pvFlow", "pv", "hvpg"],
      key: ["pv"],
      kicker: "The enlarged spleen",
      site: "sin",
      title: "Why does occluding the splenic artery lower pressure so little?",
      line: "Flow in the [mesenteric vein](smv) rises and replaces part of the lost splenic inflow.",
      interact: {
        prompt: "A balloon in the splenic artery cut splenic venous flow by about 470 mL/min, but portal flow fell by only about 190 mL/min. Why?",
        commit: {
          kind: "choose",
          options: [
            {
              text: "Mesenteric venous flow rose",
              why: "It rose from 475 to 630 mL/min and replaced part of the lost splenic inflow.",
              right: true,
            },
            {
              text: "Hepatic arterial flow rose",
              why: "Arterial blood enters the liver beyond the portal vein, so it cannot add to portal venous flow.",
            },
            {
              text: "The balloon leaked",
              why: "Splenic venous flow fell by two thirds, so the artery was occluded. The lost inflow was replaced from the mesenteric vein.",
            },
          ],
        },
      },
      notes: "Ask the question, then inflate the balloon in the model. In cirrhosis with a large spleen the splenic vein can carry most of the portal flow: "
        + "contrast-enhanced imaging in eight patients estimated portal vein flow at 764 mL/min, of which the spleen contributed about three quarters. "
        + "The pressure gradient across the liver is the product of portal flow and resistance, so a fall in splenic inflow should lower portal pressure, "
        + "and in the balloon study it did, by less than expected. Investigators disagree about ordinary patients: a study of 25 found no relation between "
        + "total splenic flow and the gradient. Both can be true, because patients differ in hepatic resistance and collateral flow, and the effect appears "
        + "when splenic flow alone is changed in the same patient. Sources: Koh 2011, PMID 21776814; Nishida 1987, PMID 3570155; Merkel 1985, PMID 4092413; "
        + "Bolognesi 2002, PMID 11926560.",
      ask: [
        "Balloon occlusion of the splenic artery cut splenic venous flow by about 470 mL/min, but portal flow fell by only about 190 mL/min. Why?",
        "Mesenteric venous flow rose at the same time, from 475 to 630 mL/min, and replaced part of the lost splenic inflow.",
      ],
    },
    {
      id: "platelets",
      cam: "spleen",
      terms: ["spleen"],
      glow: ["spleen"],
      compare: [
        { label: "Before", short: "Before", own: true },
        { label: "One year after", short: "1 year", params: { tips: { on: true } }, days: 365 },
      ],
      tool: {
        kind: "study", authors: "Gschwantler", year: 1999, journal: "J Hepatol", pmid: "10068105",
        who: "55 patients with cirrhosis given a TIPS and 110 matched controls without a shunt.",
        counted: "Platelet counts at 1 and 3 months and then at 3-month intervals for one year.",
        found: "The median count rose from 104K to 124.5K after TIPS and fell from 102.5K to 85K in controls. No patient who began at 100K or below "
        + "reached 150K.",
        result: {
          what: "Change in the median platelet count over one year",
          numbers: [{ value: "+19.7%", label: "after a TIPS (55)" }, { value: "−17.1%", label: "in controls (110)" }],
        },
        limit: "The gradient after the TIPS did not predict whose platelet count would rise.",
      },
      data: "tiles",
      tiles: ["plt", "spleen", "ppg"],
      key: ["plt"],
      kicker: "The enlarged spleen",
      site: "sin",
      title: "Does a TIPS return the platelet count to normal?",
      line: "Probably not. The count rises, but the liver still makes too little thrombopoietin.",
      interact: {
        prompt: "A transjugular intrahepatic portosystemic shunt (TIPS) lowers a patient's gradient from 18 to 8 mmHg. Will a platelet count of 70K become normal?",
        commit: {
          kind: "choose",
          options: [
            {
              text: "Yes, within a few months",
              why: "Decompression raised the median count by about one fifth over a year. It did not make the count normal.",
            },
            {
              text: "Only if the gradient falls far enough",
              why: "The gradient after TIPS did not predict the platelet response.",
            },
            {
              text: "Probably not",
              why: "Reduced thrombopoietin production continues. In a controlled study no patient who began at 100K or below reached 150K in the year after TIPS.",
              right: true,
            },
          ],
        },
      },
      notes: "A normal spleen holds about one third of the circulating platelets, and the fraction rises when the spleen enlarges. Thrombopoietin is made mainly in "
        + "the liver: patients with cirrhosis and thrombocytopenia had a median level of 121 pg/mL against 756 pg/mL in healthy controls. After liver "
        + "transplantation in 18 patients the platelet count became normal in most within 14 days, whatever happened to the size of the spleen. In 213 patients "
        + "with compensated cirrhosis the count correlated with the HVPG, but changes in the count could not stand in for changes in the HVPG, and 15% still "
        + "had more than 150K when varices first appeared. AASLD (2024) gives the count alone only a modest predictive value for clinically significant portal "
        + "hypertension, so it is combined with liver stiffness. Sources: Maan 2015, PMID 26501978; Rios 2005, PMID 15929762; Peck-Radosavljevic 2000, "
        + "PMID 10648388; Gschwantler 1999, PMID 10068105; Qamar 2008, PMID 18161700; AASLD 2024.",
      ask: [
        "A TIPS lowers a patient's gradient from 18 to 8 mmHg. Will a platelet count of 70K become normal?",
        "Probably not. Reduced thrombopoietin production continues, and in a controlled study no patient who began at 100K or below reached 150K in the "
        + "year after TIPS.",
      ],
    },
    {
      id: "stiffness",
      preset: "masld-csph",
      params: EARLIER,
      days: 365,
      cam: "spleen",
      terms: ["spleen"],
      glow: ["spleen"],
      tool: { kind: "fibroscan", organ: "spleen" },
      data: "tiles",
      tiles: ["ssm", "lsm", "hvpg"],
      key: ["ssm"],
      cite: "Baveno VIII 1.13, 1.16, 1.19",
      kicker: "Spleen stiffness",
      site: "sin",
      title: "What did her spleen stiffness establish two years earlier?",
      vignette: "Two years earlier, before any decompensation, her spleen stiffness with the 100 Hz probe was {ssm} and her liver stiffness was {lsm}.",
      line: "It ruled in clinically significant portal hypertension (CSPH), because the value was {fact:ssm.rulein|pill}. Spleen stiffness follows "
        + "portal pressure, and liver stiffness mainly fibrosis.",
      notes: "The spleen result alone ruled in CSPH. Transient elastography calculates stiffness from the speed of a low-frequency wave. The standard liver probe "
        + "vibrates at 50 Hz and fails in about 16% of spleens; the spleen module vibrates at 100 Hz and failed in 3.2% of examinations in 420 people. The "
        + "frequency is reported with the value because the cut-offs depend on it. In compensated disease Baveno VIII uses a spleen stiffness {fact:ssm.rulein} to "
        + "rule in CSPH and one {fact:ssm.spare} to spare endoscopy in patients who cannot take a beta-blocker; it gives no spleen stiffness that rules out CSPH "
        + "at a first visit. Healthy volunteers had a median of 16.1 kPa, and people with normal liver stiffness ranged from 15 to 31 kPa, so a value of 25 or "
        + "30 kPa does not prove disease. AASLD (2024) states that above an HVPG of {fact:hvpg.above-10-mmhg} spleen stiffness correlates with the HVPG more "
        + "strongly than liver stiffness does. Sources: Zhang 2026, PMID 41922905; Rigamonti 2022, PMID 36082990; Reiberger 2022, PMID 34904404; AASLD 2024; "
        + "Jachs 2024, PMID 39326431; Dajti 2026, PMID 42874711; Baveno VIII 1.13, 1.16, 1.19; Jindal 2024, PMID 39285091.",
      ask: [
        "A patient with compensated cirrhosis has a spleen stiffness of 46 kPa with the 100 Hz probe. What does it establish?",
        "Neither CSPH nor its absence. The value is neither {fact:ssm.rulein} nor {fact:ssm.spare}, so it is combined with liver stiffness, platelets and "
        + "body mass index.",
      ],
    },
    {
      id: "change",
      preset: "masld-csph",
      params: NOW,
      days: 540,
      cam: "spleen",
      terms: ["spleen"],
      glow: ["spleen"],
      compare: [
        { label: "Carvedilol", short: "Carvedilol", own: true },
        { label: "No drug", short: "No drug", params: { drugs: { carvedilol: false } } },
        { label: "28 days after a TIPS", short: "TIPS", params: { tips: { on: true } }, days: 28 },
      ],
      tool: {
        kind: "study", authors: "Buechter", year: 2018, journal: "Dig Liver Dis", pmid: "29102174",
        who: "24 patients measured before and after a TIPS.",
        counted: "Spleen and liver stiffness by transient elastography, and the HVPG before the TIPS.",
        found: "Median spleen stiffness fell from 67.1 kPa to 44.7 kPa the next day and 35.6 kPa at 28 days. The fall in liver stiffness was not significant.",
        result: {
          what: "Median spleen stiffness around a TIPS",
          numbers: [{ value: "67.1", label: "kPa the day before" }, { value: "35.6", label: "kPa at 28 days" }],
        },
        limit: "Retrospective, 24 patients. At 28 days the value was still above the range of healthy spleens.",
      },
      data: "tiles",
      tiles: ["ssm", "hvpg", "ppg"],
      key: ["ssm"],
      cite: "Baveno VIII 7.19, 8.44",
      kicker: "Spleen stiffness",
      site: "sin",
      title: "Does spleen stiffness fall when portal pressure falls?",
      line: "It does, most clearly after a TIPS. After a beta-blocker the fall is smaller, and it does not yet replace the HVPG.",
      notes: "After a beta-blocker the studies disagree. In 20 patients treated for three months the change in spleen stiffness followed the change in HVPG closely "
        + "(r = 0.78); in 31 patients measured by acoustic radiation force impulse imaging no correlation was found. In 94 patients given intravenous "
        + "propranolol, the change in spleen stiffness separated those whose HVPG fell by at least 10% with an area under the curve of 0.72, which the authors "
        + "judged insufficient for clinical use. A 2026 meta-analysis of 8 studies with 445 patients gave an area of 0.79, and AASLD (2024) sees no role for "
        + "spleen stiffness in monitoring the response to a beta-blocker. Cure of hepatitis C lowered spleen stiffness from 45.7 to 33.8 kPa by week 4 in 41 "
        + "patients, yet CSPH persisted in 54% of a second group of 146 after cure. In recompensated cirrhosis Baveno VIII accepts a spleen stiffness "
        + "{fact:ssm.lt-25-kpa} with a liver stiffness {fact:lsm.lt-15-kpa} as possible evidence that CSPH has resolved. Myeloproliferative neoplasms, splenic "
        + "vein thrombosis and splenic infarcts make the value misleading, so it cannot be read against these cut-offs after partial splenic embolization. "
        + "Sources: Buechter 2018, PMID 29102174; Marasco 2020, PMID 32557193; Binzberger 2022, PMID 36117519; Thöne 2026, PMID 42424093; Tambaki 2026, PMID "
        + "40783458; AASLD 2024; Baveno VIII 7.19, 8.44; Pons 2017, PMID 28835776; Ravaioli 2018, PMID 30386466; Xu 2024, PMID 39944747; Atzori 2026, PMID "
        + "42287016.",
      ask: [
        "Which conditions make a spleen stiffness misleading?",
        "Myeloproliferative neoplasms, splenic vein thrombosis and splenic infarcts, as after partial splenic embolization. A deep held breath also lowers "
        + "its accuracy.",
      ],
    },
    {
      id: "procedure",
      cam: "spleen",
      terms: ["spleen"],
      tool: {
        kind: "criteria",
        title: "Raising the count before a planned procedure",
        short: "Before a procedure",
        ticks: false,
        ordered: true,
        lead: "A thrombopoietin receptor agonist, taken by mouth.",
        rule: "US prescribing information, 2025",
        rows: [
          "**Avatrombopag** for {fact:avatrombopag.for-5-days}: {fact:avatrombopag.dose-60-mg} daily for a count {fact:platelets.lt-40k}, "
        + "{fact:avatrombopag.dose-40-mg} daily from 40K to {fact:platelets.lt-50k}",
          "It is started {fact:avatrombopag.window-10-to-13-days} before the procedure",
          "**Lusutrombopag**: {fact:lusutrombopag.dose-3-mg} daily for {fact:lusutrombopag.for-7-days}, with the procedure "
        + "{fact:lusutrombopag.procedure-2-to-8-days} after the last dose",
        ],
      },
      data: "tiles",
      tiles: ["plt", "spleen"],
      key: ["plt"],
      cite: "Baveno VIII 5.24; Terrault, Gastroenterology 2018",
      kicker: "Before a procedure",
      site: "sin",
      title: "Does her platelet count need treatment before ablation?",
      vignette: "Thermal ablation of the tumor is planned. Because her platelet count is {plt} and the needle track cannot be compressed, her team gives "
        + "avatrombopag {fact:avatrombopag.dose-40-mg} daily for {fact:avatrombopag.for-5-days}, starting 12 days before the procedure.",
      line: "Avatrombopag raises the count for a few weeks and reduces platelet transfusion. Its trials did not show less bleeding, so a low count "
        + "alone needs no treatment.",
      notes: "Hypersplenism is a large spleen, a low count of one or more blood cells, a marrow that responds appropriately, and the potential for correction by "
        + "splenectomy. Major spontaneous bleeding is generally not seen until the platelet count is below 10K. Among 1,187 hospitalized patients with cirrhosis "
        + "who had 3,006 procedures, major bleeding followed 0.9%, and the platelet count did not predict it. In two randomized trials of 435 patients with "
        + "counts {fact:platelets.lt-50k}, avatrombopag allowed 66% to 69% of patients with counts {fact:platelets.lt-40k} to avoid platelet transfusion and "
        + "rescue treatment for bleeding, against 23% to 35% with placebo; the proportions were 88% against 33% to 38% from 40K to {fact:platelets.lt-50k}. "
        + "Lusutrombopag gave 65% against 29% in 215 patients. Portal vein thrombosis occurred in 1 of 274 patients taking avatrombopag and in 2 of 171 taking "
        + "lusutrombopag, against 2 of 170 taking placebo. None of the original trials showed a difference in procedural bleeding, and guidelines differ for "
        + "this reason. AASLD (2021) and AGA (2021) advise against routine use. EASL (2022) considers platelets or these drugs case by case when the count is "
        + "{fact:platelets.lt-50k}, the risk is high and local hemostasis is impossible. ACG (2025) recommends one of these drugs before an invasive procedure "
        + "at such a count, to reduce transfusion. Sources: Mitchell 2016, PMID 27186144; Intagliata 2023, PMID 37271290; Baveno VIII 5.24; Terrault 2018, PMID "
        + "29778606; Peck-Radosavljevic 2019, PMID 30762895; Doptelet label 2025; Mulpleta label 2025; Davis 2025, PMID 40629245; AASLD 2021; AGA 2021; ACG 2025.",
      ask: [
        "Why must avatrombopag be started {fact:avatrombopag.window-10-to-13-days} before the procedure?",
        "It acts by increasing platelet production. The count begins to rise after {fact:avatrombopag.onset-3-to-5-days} and peaks after "
        + "{fact:avatrombopag.window-10-to-13-days}.",
      ],
    },
    {
      id: "pse",
      params: { plateletOutput: 0.56, splenicRx: 1 },
      cam: "spleen",
      terms: ["spleen"],
      glow: ["spleen"],
      tool: {
        kind: "study", authors: "Ishikawa", year: 2021, journal: "J Gastroenterol", pmid: "33629147",
        who: "68 patients with cirrhosis and hypersplenism, embolized at one department from 2007 to 2020.",
        counted: "The HVPG before the embolization and immediately after it.",
        found: "The HVPG fell from 12.2 to 9.4 mmHg, a mean fall of 22.2%. It fell by 20% or more in 55.9%, and the volume of spleen left alive predicted "
        + "this response (cut-off 139.2 cm³).",
        result: {
          what: "HVPG before and immediately after embolization",
          numbers: [{ value: "12.2", label: "mmHg before" }, { value: "9.4", label: "mmHg just after" }],
        },
        limit: "The pressure was measured only at the time of the procedure, so the study does not show how long the fall lasts.",
        where: "Yamaguchi University, Japan.",
      },
      data: "tiles",
      tiles: ["hvpg", "pvFlow", "plt"],
      key: ["hvpg"],
      delta: "procedure",
      kicker: "Embolization",
      site: "sin",
      title: "Does partial splenic embolization lower portal pressure?",
      vignette: "Nine months after ablation the tumor recurs at several sites. Her platelet count is {plt}, and systemic treatment is held for this reason. "
        + "Partial splenic embolization infarcts 60% of the spleen.",
      line: "Splenic inflow falls immediately, and the HVPG falls with it. In 68 patients the mean fall was 22%.",
      notes: "A catheter is passed into the splenic artery and particles are injected until part of the spleen has lost its blood supply and infarcts. The rest "
        + "continues to filter blood, which preserves some protection against infection. In 18 patients the wedged hepatic venous pressure fell by 10% and the "
        + "HVPG by 17%. Reports of portal flow conflict: four-dimensional flow MRI after 16 procedures showed a fall in median portal flow from 751 to "
        + "442 mL/min, while Doppler ultrasound in 95 patients showed no significant change in portal flow volume during the first week. In the model "
        + "part of the fall in HVPG comes from the lost splenic inflow and part from a fall in hepatic resistance, which was measured after splenectomy and "
        + "is assumed here after embolization. Sources: Ishikawa 2021, PMID 33629147; Liu 2020, PMID 33076704; Kato 2026, PMID 42089988; Helaly 2015, PMID 26547369; Nishida 1987, "
        + "PMID 3570155; Kawanaka 2014, PMID 25200126.",
      ask: [
        "What predicted a fall in HVPG of 20% or more after embolization?",
        "The volume of spleen left alive, with a cut-off of about 139 cm³.",
      ],
    },
    {
      id: "pse-month",
      days: 30,
      lapse: { seconds: 7, from: "Embolization", to: "1 month later" },
      cam: "spleen",
      terms: ["spleen"],
      glow: ["spleen"],
      calipers: ["spleen"],
      data: "tiles",
      tiles: ["plt", "spleen", "hvpg"],
      key: ["plt"],
      delta: "procedure",
      kicker: "Embolization",
      site: "sin",
      title: "What has changed one month later?",
      line: "The infarcted part has shrunk and the spleen holds fewer platelets, so the count has risen. Part of this early gain is usually lost over the "
        + "following months.",
      notes: "A larger infarct gives a longer hematologic effect. Among 40 patients hypersplenism returned in seven, and all seven had less than 50% of the spleen "
        + "embolized. In 62 patients followed for five years, counts stayed improved after infarction of more than 50%, but only for six months after a "
        + "smaller infarct; the authors advised a target of {fact:pse.target-50-to-70}. A 2026 series of 47 patients disagrees, reporting similar long-term "
        + "benefit and fewer complications below 50%. Part of the early gain is usually lost: in one series the count had risen by 185% at one month and by "
        + "95% at six months. In this patient the count rises from {plt@pse} to {plt} in the month after the embolization, and systemic treatment can be "
        + "given. Sources: Amin 2009, PMID 19513783; Sangro 1993, PMID 8340060; Zhu 2009, "
        + "PMID 19070555; Srivastava 2026, PMID 41689742; N'Kontchou 2005, PMID 15674095.",
      ask: [
        "How much of the spleen is embolized?",
        "One group advised a target of {fact:pse.target-50-to-70}, because counts stayed improved for years only after an infarct above 50%. A 2026 series "
        + "reported similar benefit and fewer complications below 50%.",
      ],
    },
    {
      id: "pse-outcomes",
      cam: "spleen",
      terms: ["spleen"],
      tool: {
        kind: "study", authors: "Zhu", year: 2009, journal: "Dig Liver Dis", pmid: "19070555",
        who: "62 patients with cirrhosis and hypersplenism.",
        counted: "Blood counts and complications during 5 years after partial splenic embolization.",
        found: "Severe complications occurred in 6 of 12 with an infarct above 70%, in 3 of 34 with 50% to 70%, and in none of 16 below 50%.",
        result: {
          what: "Severe complications by infarct size",
          numbers: [{ value: "6 of 12", label: "above 70%" }, { value: "3 of 34", label: "50% to 70%" }, { value: "0 of 16", label: "below 50%" }],
        },
        limit: "One center and small groups. Below 50% the gain in blood counts lasted only six months.",
      },
      data: "tiles",
      tiles: ["plt", "hvpg"],
      key: ["plt"],
      delta: "procedure",
      kicker: "Embolization",
      site: "sin",
      title: "Does embolization prevent rebleeding, and at what cost?",
      line: "Added to endoscopic treatment it lowered rebleeding in randomized trials, but not mortality. Severe complications rise with infarct volume "
        + "and with Child–Pugh class C.",
      notes: "Among 108 patients followed for two years, rebleeding occurred in 16% with embolization and 31% without it. Among 114 patients followed for five "
        + "years, rebleeding occurred in 19.3% and 40.4%, and mortality was comparable. Both reports carry the same trial registration number, so they may share "
        + "patients and should not be counted as two independent confirmations. Neither compared embolization with TIPS. Baveno VIII does not include "
        + "embolization of the spleen among its recommendations for variceal bleeding in cirrhosis, and AASLD (2024) names splenic artery embolization only for "
        + "bleeding from isolated splenic vein thrombosis. Pain and fever for several days, the postembolization syndrome, are usual. Severe complications "
        + "include splenic abscess, thrombosis of the splenic or portal vein, ascites and liver failure. In another 70 patients, class C disease and an infarct "
        + "of 540 mL or more each predicted complications, so the volume is calculated before the procedure and not the percentage alone. Sources: Sun 2021, "
        + "PMID 33638769; Wei 2023, PMID 37486372; Pavel 2023, PMID 37226088; Sakai 2002, PMID 11855556; N'Kontchou 2005, PMID 15674095; Zhu 2009, PMID "
        + "19070555; Hayashi 2008, PMID 18412294; AASLD 2024.",
      ask: [
        "Two patients each have 60% of the spleen infarcted. Their spleens measure 500 mL and 1,000 mL. Which patient has the higher risk?",
        "The patient with the 1,000 mL spleen. The infarct is 600 mL, above the 540 mL associated with complications, against 300 mL in the other patient.",
      ],
    },
    {
      id: "splenectomy",
      params: { splenicRx: 2 },
      days: 7,
      cam: "splenic",
      lens: "flow",
      labels: ["SV"],
      terms: ["sv", "pv"],
      tool: {
        kind: "study", authors: "Kawanaka", year: 2014, journal: "Br J Surg", pmid: "25200126",
        who: "59 patients with cirrhosis who had laparoscopic splenectomy from 2006 to 2009.",
        counted: "Portal hemodynamics before and 7 to 10 days after the operation; the HVPG in 18 of the patients.",
        found: "Portal venous flow fell. The HVPG fell by 25% in the 18 patients in whom it was measured, and portal vascular resistance fell by 21%.",
        result: {
          what: "Change 7 to 10 days after splenectomy",
          numbers: [{ value: "−25%", label: "HVPG (18 patients)" }, { value: "−21%", label: "portal resistance" }],
        },
        limit: "Retrospective, with the HVPG measured in 18 of 59 patients and only in the first 10 days.",
        where: "Kyushu University Hospital, Fukuoka, Japan.",
      },
      data: "tiles",
      tiles: ["hvpg", "pvFlow", "plt"],
      key: ["plt"],
      delta: "procedure",
      kicker: "Splenectomy",
      site: "sin",
      title: "What would splenectomy have done instead?",
      line: "It removes all splenic inflow and raises platelets more than embolization. In small series the HVPG fell by about one quarter.",
      notes: "The plasma concentration of endothelin-1, a vasoconstrictor, fell after splenectomy, which may explain the lower resistance. The effect varies: in "
        + "57 patients measured again after splenectomy with devascularization of the stomach and esophagus, the mean fall was 3.6 mmHg with a standard "
        + "deviation of 8.1 mmHg, and the HVPG did not fall in 19 of them. In one randomized trial of 40 patients, portal vein thrombosis occurred in one "
        + "after embolization and three after splenectomy. Across 23 studies, splenectomy raised the platelet count more and embolization caused fewer "
        + "complications (odds ratio 0.53). For a patient whose only need is a platelet count that permits treatment, embolization is the smaller intervention. "
        + "Sources: Kawanaka 2014, PMID 25200126; Zhang 2024, PMID 39427122; Amin 2009, PMID 19513783; Huang 2022, PMID 34106805.",
      ask: [
        "A patient needs only a platelet count that permits treatment. Which is the smaller intervention?",
        "Embolization. Across 23 studies splenectomy raised the platelet count more, and embolization caused fewer complications.",
      ],
    },
    {
      id: "splenectomy-pvt",
      params: { thrombus: { SV_CONF: 1, PV_TRUNK: 0.7 } },
      cam: ["splenic", "portal"],
      labels: ["SV", "CONF"],
      terms: ["sv", "pv"],
      mark: { edges: ["SV_CONF", "PV_TRUNK"], clot: true },
      tool: { kind: "lumen", vessel: "PV_TRUNK" },
      data: "tiles",
      tiles: ["pvFlow", "pv"],
      key: ["pvFlow"],
      delta: "splenectomy",
      cite: "Kawanaka, Ann Surg 2010",
      kicker: "Splenectomy",
      site: "sin",
      title: "Why does portal vein thrombosis follow splenectomy?",
      line: "Portal flow is lower, blood is nearly static in the stump of the [splenic vein](sv), and antithrombin activity falls after surgery. "
        + "Anticoagulation reduces the risk without abolishing it.",
      notes: "In 25 patients with cirrhosis given no prophylaxis, 36% had portal vein thrombosis by day 7. When the splenic vein measured 15 mm or more, 8 of 11 "
        + "patients developed thrombosis despite prophylaxis, although it cleared within three months. In a randomized trial of 80 patients, 38.5% of those "
        + "given warfarin and 12.8% of those given aspirin remained free of thrombosis at one year. A network analysis of 19 studies with 1,968 patients ranked "
        + "rivaroxaban with an antiplatelet drug highest, without more bleeding. Apixaban for six months was followed by thrombosis in 7.8%, against 36.8% in "
        + "earlier patients given aspirin, a nonrandomized comparison. One meta-analysis found no gain beyond three months of treatment and another favored "
        + "six. Most of these studies come from China and Japan, and neither Baveno VIII nor AASLD (2024) gives a regimen. The thrombus on this slide is set by "
        + "the slide; the model does not form one by itself. Sources: Kawanaka 2010, PMID 19864937; Kawanaka 2014, PMID 25256370; Bai 2019, PMID 30851458; "
        + "Cao 2025, PMID 40961230; Chen 2026, PMID 42815197; Liao 2023, PMID 37582105.",
      ask: [
        "How often did portal vein thrombosis follow splenectomy in cirrhosis without prophylaxis?",
        "In 9 of 25 patients, 36%, by the seventh day after the operation.",
      ],
    },
    {
      id: "infection",
      params: { thrombus: { SV_CONF: 0, PV_TRUNK: 0 } },
      cam: "fit",
      tool: {
        kind: "criteria",
        title: "Vaccines for an adult without a spleen",
        short: "Vaccines",
        ticks: false,
        lead: "All four.",
        rule: "CDC adult immunization schedule, 2025",
        rows: [
          "**Pneumococcal**: one dose of PCV20 or PCV21, or PCV15 then PPSV23 {fact:ppsv23.after-8-weeks} later",
          "**Meningococcal ACWY**: two doses {fact:menacwy.apart-8-weeks} apart, repeated {fact:menacwy.every-5-years}",
          "**Meningococcal B**: doses at {fact:menb.at-0-1to2-6-months}, then boosters",
          "**Haemophilus influenzae type b**: one dose, preferably {fact:hib.before-14-days} before elective splenectomy",
        ],
      },
      data: "tiles",
      tiles: ["plt", "pvFlow"],
      key: ["plt"],
      delta: "procedure",
      kicker: "Splenectomy",
      site: "sin",
      title: "What protects a patient after the spleen is removed?",
      line: "Vaccination against encapsulated bacteria, and immediate antibiotics for any fever. The spleen removes these bacteria from the blood and makes "
        + "antibody against their capsules.",
      notes: "After splenectomy encapsulated bacteria, most often Streptococcus pneumoniae, can multiply in the blood quickly. In 8,149 US veterans who had "
        + "undergone splenectomy, the rate of hospitalization for pneumonia, meningitis or septicemia was 1.9 to 3.4 times that of other veterans, and many of "
        + "the risks persisted for more than ten years. A review of older reports found severe infection in 0.9% of adults and death in 0.8%, so most adults who "
        + "became infected died; coexisting liver disease raises the risk substantially. Fever in a person without a spleen is an emergency: blood cultures are "
        + "drawn and empirical antibiotics are started without delay, and the patient should know this before discharge. Meningococcal B vaccine has a booster one "
        + "year after the series and then {fact:menb.every-2-to-3-years}. The CDC adult immunization schedule (2025, amended in April 2026) lists these entries, "
        + "and the 2026 schedule of the American Academy of Family Physicians agrees. Neither mentions partial embolization. Sources: Tahir "
        + "2020, PMID 32195065; Kristinsson 2014, PMID 24056815; Holdsworth 1991, PMID 1933181; CDC adult immunization schedule 2025; AAFP adult immunization "
        + "schedule 2026.",
      ask: [
        "A patient without a spleen has a fever. What is done?",
        "It is treated as an emergency. Blood cultures are drawn and empirical antibiotics are started without delay.",
      ],
    },
    {
      id: "indications",
      preset: "svt",
      cam: "splenic",
      terms: ["sv", "gv", "spleen"],
      labels: ["SV"],
      compare: [
        { label: "In place", short: "In place", own: true },
        { label: "Removed", short: "Removed", params: { splenicRx: 2 } },
      ],
      tool: { kind: "flows" },
      data: "tiles",
      tiles: ["gv", "spleen", "pv"],
      key: ["gv"],
      kicker: "Splenectomy",
      site: "pre",
      title: "Splenic vein thrombosis: when is splenectomy still used?",
      line: "For variceal bleeding when a thrombosed [splenic vein](sv) diverts splenic blood through the [fundal varices](gv), and with devascularization in "
        + "hepatosplenic schistosomiasis. In both, liver function is usually preserved and removal of the spleen treats the bleeding itself.",
      notes: "This is a different patient: isolated splenic vein thrombosis with a normal liver and a normal portal pressure. A low platelet count from portal "
        + "hypertension is not by itself an indication for splenectomy; a surgical report in 1985 called it contraindicated for that purpose. Bleeding occurred "
        + "in 12.3% of 805 reported patients with splenic vein thrombosis from pancreatitis, and in only 4% of a single-center series of 53, whose authors "
        + "advised against routine splenectomy. After a bleed, AASLD (2024) advises evaluation for splenectomy, splenic vein stenting or splenic artery "
        + "embolization without ranking them. A 2024 meta-analysis of 624 patients found less bleeding after splenectomy than after other treatments (odds ratio "
        + "0.12) and no significant difference in mortality; all but one of its 18 studies were retrospective. The same analysis favored splenectomy over "
        + "partial splenic artery embolization. In 22 patients with hepatosplenic schistosomiasis, splenectomy with ligation of the left gastric vein lowered "
        + "esophageal variceal pressure from 24.4 to 17.3 mmHg within eight days. Sources: El-Khishen 1985, PMID 3975794; Butler 2011, PMID 22081918; Heider "
        + "2004, PMID 15166967; AASLD 2024; Liu 2024, PMID 38450104; Lacerda 2002, PMID 12125910; Costa Lacet 2016, PMID 27493113.",
      ask: [
        "Is a low platelet count from portal hypertension an indication for splenectomy?",
        "Not by itself. Splenectomy remains for variceal bleeding from isolated splenic vein thrombosis and, with devascularization, for bleeding in "
        + "hepatosplenic schistosomiasis.",
      ],
    },
    {
      id: "graft",
      preset: "masld-csph",
      params: NOW,
      days: 540,
      cam: "liver",
      lens: "flow",
      compare: [
        { label: "Open", short: "Open", own: true },
        { label: "Embolized", short: "Embolized", params: { splenicRx: 1 } },
      ],
      tool: { kind: "flows", of: "inflow" },
      data: "tiles",
      tiles: ["pvFlow", "pv"],
      key: ["pvFlow"],
      kicker: "The splenic artery",
      site: "sin",
      title: "Why embolize the splenic artery after some transplants?",
      line: "A small graft must accept the whole portal inflow of the recipient's enlarged spleen. Excess portal flow injures it and constricts the hepatic "
        + "artery, and a lower splenic inflow relieves both.",
      caveat: "Shown in her own cirrhotic liver: the model has no graft.",
      notes: "A partial graft is usually called small when it weighs {fact:graft.small-lt-0p8-percent} of the recipient's body weight. Excess portal flow can "
        + "produce small-for-size syndrome, with prolonged jaundice and ascites, in up to 20% of living donor transplants. In 154 recipients of living donor "
        + "grafts, splenectomy during the operation lowered portal pressure from 24.0 to 19.1 mmHg. Among 39 recipients of small grafts, the syndrome occurred "
        + "in 1 of 21 whose splenic artery had been embolized or ligated and in 5 of 18 without this step; neither study was randomized. High portal flow "
        + "washes out adenosine, a vasodilator, and the hepatic artery constricts: the hepatic arterial buffer response. The poor arterial signal was formerly "
        + "called splenic artery steal. Splenic artery embolization, needed in 54 of 681 recipients in one series, lowered the hepatic arterial resistive "
        + "index from 0.92 to 0.76. Sources: Yoshizumi 2020, PMID 31555908; Hakeem 2023, PMID 37635285; Wang 2015, PMID 25080864; Umeda 2008, PMID 18791439; "
        + "Quintini 2008, PMID 18306381; Presser 2015, PMID 25604488.",
      ask: [
        "What happens to the hepatic artery when portal flow is too high?",
        "It constricts, because the high portal flow washes out adenosine: the hepatic arterial buffer response. Splenic artery embolization lowered the "
        + "arterial resistive index from 0.92 to 0.76.",
      ],
    },
    {
      id: "artery",
      preset: "pvt-chronic",
      cam: "splenic",
      terms: ["spleen", "pv"],
      labels: ["SV"],
      tool: {
        kind: "criteria",
        title: "Splenic artery aneurysm: when to treat",
        short: "Aneurysm",
        ticks: false,
        lead: "Any one of these.",
        rows: [
          "A **transplant candidate**, at any size",
          { text: "A **woman who may become pregnant**, at any size", lit: true },
          "**Symptoms** or fast growth",
          "A true aneurysm {fact:aneurysm.gt-2-to-3-cm}, depending on the guideline",
        ],
        verdict: "She plans a pregnancy, so hers is treated at 1.6 cm.",
      },
      data: "tiles",
      tiles: ["spleen", "pv", "plt"],
      key: ["spleen"],
      kicker: "The splenic artery",
      site: "pre",
      title: "A splenic artery aneurysm before pregnancy",
      vignette: "A 29-year-old woman with chronic portal vein thrombosis and a spleen of {spleen} plans a pregnancy. CT shows a 1.6 cm true aneurysm of the "
        + "splenic artery near the hilum. She has no symptoms.",
      line: "It is treated before she conceives, by endovascular embolization. Portal hypertension favors these aneurysms, and they rupture most often in late "
        + "pregnancy and after liver transplantation.",
      caseQ: "Does a 1.6 cm aneurysm without symptoms need treatment?",
      caveat: "The figure does not draw the splenic artery or the aneurysm.",
      notes: "Portal hypertension increases the risk of true aneurysms of the splenic artery. Pregnancy accounts for 20% to 50% of reported ruptures of splanchnic "
        + "artery aneurysms, especially in the third trimester. In 86 transplant candidates whose aneurysms were left alone, four ruptured after transplantation "
        + "and two of these patients died. EASL (2025) therefore recommends intervention at any size in transplant candidates and in women of childbearing "
        + "potential, on low-level evidence. In other patients it recommends treatment when a true aneurysm is symptomatic, fast-growing or "
        + "{fact:aneurysm.gt-2-to-2p5-cm}, and it prefers the endovascular route. US guidance differs on the size. The Society for Vascular Surgery (2020) also "
        + "treats any size in women of childbearing age but treats other true aneurysms when they are {fact:aneurysm.gt-3-cm}, growing or symptomatic. AASLD "
        + "(2021) states that no size is agreed and that the added risk in transplant candidates is unclear. Sources: EASL 2025; Phan 2022, PMID 35272877; SVS "
        + "2020; AASLD 2021.",
      ask: [
        "Why is a splenic artery aneurysm treated at any size in a transplant candidate?",
        "In 86 candidates whose aneurysms were left alone, four ruptured after transplantation and two of these patients died.",
      ],
    },
    {
      id: "summary",
      visual: "table",
      cols: ["hvpg", "pvFlow", "spleen", "plt"],
      asc: false,
      vs: "first",
      rowHead: "State",
      of: [
        { id: "flow", kicker: "Before", title: "Before any procedure", note: "Large spleen, low platelets" },
        { id: "pse", kicker: "Embolization", title: "Just after embolization", note: "Splenic inflow and HVPG fall" },
        { id: "pse-month", kicker: "Embolization", title: "One month later", note: "Smaller spleen, more platelets" },
        { id: "splenectomy", kicker: "Splenectomy", title: "Splenectomy", note: "No splenic inflow, no spleen" },
        { id: "splenectomy-pvt", kicker: "Splenectomy", title: "Portal vein thrombosis", note: "Portal flow falls further" },
      ],
      kicker: "Summary",
      title: "The spleen before and after each procedure",
      line: "Embolization and splenectomy both lower splenic inflow and raise the platelet count. Splenectomy does more of each, and it adds portal vein "
        + "thrombosis and a lasting risk of infection.",
      notes: "Run down the table. The fall in HVPG varies in the studies, in part because mesenteric flow rises when splenic inflow falls. "
        + "The platelet count responds to both procedures, and far more to splenectomy. Hypersplenism without a clinical consequence needs no treatment; when "
        + "treatment is needed for a procedure, a thrombopoietin receptor agonist is the smallest step, embolization the next, and splenectomy remains for "
        + "bleeding from isolated splenic vein thrombosis and for hepatosplenic schistosomiasis. Sources: Nishida 1987, PMID 3570155; Ishikawa 2021, "
        + "PMID 33629147; Kawanaka 2014, PMID 25200126; Huang 2022, PMID 34106805.",
      ask: [
        "A patient with cirrhosis has 45K platelets, no bleeding and no planned procedure. What treatment does the count need?",
        "None. The count is a reason to assess portal hypertension.",
      ],
    },
  ],
};

export const SPLEEN: CopiedDeck = expandFactsIn(SPLEEN_DATA);
